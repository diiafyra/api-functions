
const { getSearchKeywordsFromMood } = require("../services/vertexService");
const { generateKeywordsFromInput } = require("../services/keywordGenerator");
const { searchPlaylists } = require("../services/spotifyService");
const { getUserProfile, logRecommendation } = require("../services/firestoreService");
const { FieldValue } = require("../firebase");
const {uploadImageToStorage} = require('../services/storageService')
/**
 * Controller chính để xử lý recommendation
 * @param {Object} params
 * @param {string} params.uid - UID người dùng (nếu có)
 * @param {string} params.moodText - Văn bản mô tả cảm xúc
 * @param {Object|null} params.circumplex - Các chỉ số valence, arousal (nếu có)
 * @returns {Object} - { keywords, playlists }
 */
async function recommendPlaylists({ uid = null, moodText, circumplex = null, imageFile = null }) {

  let musicProfile = null;
  let keywords = [];
  let imageUrl = null;

  if (imageFile && uid) {
    console.log('tải ảnh');
    const { buffer, originalname } = imageFile;
    imageUrl = await uploadImageToStorage(buffer, originalname, uid);
    console.log(`imageurl trong recom control ${imageUrl}`)
  }

  try {
    if (uid) {
      musicProfile = await getUserProfile(uid);
    }

    // Ưu tiên dùng AI nếu có
    const aiResult = await getSearchKeywordsFromMood(moodText, circumplex, musicProfile);

    if (aiResult.success && aiResult.data?.keywords?.length) {
      keywords = aiResult.data.keywords;
    } else {
      // Nếu AI fail hoặc chưa train thì dùng fallback logic
      keywords = generateKeywordsFromInput({
        mood: moodText,
        activities: musicProfile?.activities || [],
        genres: musicProfile?.genres || [],
        valence: circumplex?.valence,
        arousal: circumplex?.arousal,
      });
    }

    if (!keywords.length) {
      throw new Error("Không thể sinh từ khóa phù hợp từ cảm xúc đầu vào.");
    }

    const playlists = await searchPlaylists(keywords, uid);

    // Ghi log lại
    if (uid) {
      await logRecommendation({
        uid,
        moodText,
        circumplex,
        keywords,
        playlists,
        imageUrl,
        FieldValue,
      });
    }

    return { keywords, playlists, imageUrl };
  } catch (err) {
    console.error("recommendPlaylists error:", err);
    throw err;
  }
}

module.exports = { recommendPlaylists };
