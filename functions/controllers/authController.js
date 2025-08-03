const { auth } = require('../firebase');
const sendMail = require('../services/mailer');

exports.registerWithEmail = async (req, res) => {
  const { email, password, displayName } = req.body;
  try {
    const user = await auth.createUser({ email, password, displayName });
    await sendMail(email, 'Chào mừng bạn!', 'Cảm ơn bạn đã đăng ký!');
    return res.status(201).json({ uid: user.uid, email: user.email });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

exports.setCustomClaim = async (req, res) => {
  const { uid, claims } = req.body;
  try {
    await auth.setCustomUserClaims(uid, claims);
    return res.json({ message: 'Custom claims set' });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};

exports.getAllUsers = async (req, res) => {
  const users = [];
  let nextPageToken;
  try {
    do {
      const listUsers = await auth.listUsers(1000, nextPageToken);
      listUsers.users.forEach(userRecord => {
        users.push({
          uid: userRecord.uid,
          email: userRecord.email,
          displayName: userRecord.displayName,
          customClaims: userRecord.customClaims,
        });
      });
      nextPageToken = listUsers.pageToken;
    } while (nextPageToken);

    return res.json(users);
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

exports.sendResetPassword = async (req, res) => {
  const { email } = req.body;
  try {
    const link = await auth.generatePasswordResetLink(email);
    await sendMail(email, 'Đặt lại mật khẩu', `Link: ${link}`);
    return res.json({ message: 'Password reset email sent' });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
};
