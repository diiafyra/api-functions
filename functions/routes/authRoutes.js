const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const verifyToken = require('../middlewares/verifyToken.js');
const checkAdmin = require('../middlewares/checkAdmin');

router.post('/register/email', authController.registerWithEmail);
router.post('/set-custom-claim', verifyToken, checkAdmin, authController.setCustomClaim);
router.post('/set-custom-claim-backdoor', authController.setCustomClaim);
router.get('/users', verifyToken, checkAdmin, authController.getAllUsers);
router.post('/reset-password', authController.sendResetPassword);

module.exports = router;
