const express = require('express');
const router = express.Router();
const { getSearchKeywordsFromMood } = require("../services/vertexService");
const { generateKeywordsFromInput } = require("../services/keywordGenerator");
const { searchPlaylists } = require("../services/spotifyService");
const { getUserProfile, logRecommendation } = require("../services/firestoreService");
const { getUserSpotifyToken, getClientToken } = require('../services/spotifyService');
const { recommendPlaylists } = require('../controllers/recommendController');


// ===== TEST: Gọi Vertex AI sinh từ khóa =====
router.post('/ai-keywords', async (req, res) => {
  const { moodText, circumplex, musicProfile } = req.body;

  try {
    const result = await getSearchKeywordsFromMood(moodText, circumplex, musicProfile);
    res.json(result);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ===== TEST: Dùng fallback để sinh từ khóa thủ công =====
router.post('/fallback-keywords', (req, res) => {
  const { mood, activities, genres, valence, arousal } = req.body;

  const keywords = generateKeywordsFromInput({
    mood,
    activities,
    genres,
    valence,
    arousal,
  });

  res.json({ keywords });
});

// ===== TEST: Lấy Spotify token cho user =====
router.get('/spotify-token/:uid', async (req, res) => {
  const { uid } = req.params;

  try {
    const token = await getUserSpotifyToken(uid);
    res.json({ token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

router.get('/spotify-token-guest/:uid', async (req, res) => {

  try {
    const token = await getClientToken();
    res.json({ token });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});


// ===== TEST: Gọi Spotify search playlists với từ khóa =====
router.post('/search-playlists', async (req, res) => {
  const { keywords, uid } = req.body;

  try {
    const playlists = await searchPlaylists(keywords, uid);
    res.json({ playlists });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
