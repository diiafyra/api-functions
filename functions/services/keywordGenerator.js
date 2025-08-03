//hiện tại chưa dùng vì chưa train ai để dùng được

/**
 * Sinh từ khóa tìm kiếm từ các yếu tố đầu vào.
 * Dùng như fallback hoặc bổ trợ cho AI.
 * @param {Object} input
 * @param {string} input.mood - mô tả cảm xúc ("chill", "vui", "buồn", ...)
 * @param {Array<string>} [input.activities] - hoạt động người dùng thích ("working", "party", ...)
 * @param {Array<string>} [input.genres] - thể loại nhạc yêu thích
 * @param {number} [input.valence] - Circumplex: mức độ tích cực
 * @param {number} [input.arousal] - Circumplex: mức độ kích thích
 * @returns {string[]} Mảng từ khóa gợi ý để tìm playlist
 */
function generateKeywordsFromInput({ mood = '', activities = [], genres = [], valence, arousal }) {
  const keywords = new Set();

  // Từ mood cơ bản
  if (mood) {
    const lowerMood = mood.toLowerCase();
    if (lowerMood.includes("sad")) keywords.add("sad");
    if (lowerMood.includes("happy")) keywords.add("happy");
    if (lowerMood.includes("chill")) keywords.add("chill");
    if (lowerMood.includes("energy")) keywords.add("energetic");
    keywords.add(lowerMood);
  }

  // Từ activities
  for (const act of activities) {
    if (act) keywords.add(act.toLowerCase());
  }

  // Từ genres
  for (const genre of genres) {
    if (genre) keywords.add(genre.toLowerCase());
  }

  // Theo circumplex
  if (typeof valence === "number" && typeof arousal === "number") {
    if (valence > 0.6 && arousal > 0.6) keywords.add("party");
    if (valence < 0.4 && arousal < 0.4) keywords.add("sleep");
    if (valence > 0.6 && arousal < 0.4) keywords.add("relax");
    if (valence < 0.4 && arousal > 0.6) keywords.add("dark");
  }

  return Array.from(keywords).slice(0, 5); // Giới hạn tối đa 5 từ khóa
}

module.exports = { generateKeywordsFromInput };
