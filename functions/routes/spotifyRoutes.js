const express = require('express');
const router = express.Router();
const { customLoginWithSpotify, connectSpotifyAccount } = require('../controllers/spotifyController');
const {fetchTracksFromPlaylist} =require('../services/spotifyService')

router.post('/login', customLoginWithSpotify);
router.post('/connect', connectSpotifyAccount); // Assuming connectSpotifyAccount is the same as login for now
router.post('/fetchTracksFromPlaylist', fetchTracksFromPlaylist); // Assuming connectSpotifyAccount is the same as login for now

module.exports = router;
