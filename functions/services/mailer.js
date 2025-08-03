const nodemailer = require('nodemailer');
require('dotenv').config();

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.GMAIL_USER,
    pass: process.env.GMAIL_PASS,
  },
});

/**
 * Gửi email HTML
 * @param {string} to - Email người nhận
 * @param {string} subject - Tiêu đề email
 * @param {string} html - Nội dung HTML
 */
const sendMail = async (to, subject, html) => {
  await transporter.sendMail({
    from: `"Moodsic-noreply" <${process.env.GMAIL_USER}>`,
    to,
    subject,
    html, // 👉 dùng html thay vì text
  });
};

module.exports = sendMail;
