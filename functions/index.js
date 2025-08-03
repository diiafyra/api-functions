const functions = require('firebase-functions');
const functions1 = require('firebase-functions/v1');
const { db, auth, FieldValue, messaging } = require('./firebase/index'); // 👈 THÊM `auth` vào đây
const app = require('./app');
const sendMail = require('./services/mailer');

const { onCall } = require("firebase-functions/v2/https");

exports.api = functions.https.onRequest(app);
exports.sendWelcomeEmail = functions1.auth.user().onCreate(async (user) => {
  const { email, uid, displayName = '', providerData } = user;
  const provider = providerData[0]?.providerId || 'unknown';

  const subject = '🎉 Chào mừng bạn đến với Moodsic!';
  const html = `...`; // Giữ nguyên phần email HTML

  try {
    console.log('📧 Gửi email tới:', email);
    await sendMail(email, subject, html);
    console.log('✅ Email gửi thành công.');

    // ✅ Set custom claim role: 'user' trực tiếp
    await auth.setCustomUserClaims(uid, { role: 'user' });
    console.log('✅ Đã set role là user cho UID:', uid);

    const userRef = db.collection('users').doc(uid);
    await userRef.set({
      uid,
      email,
      displayName,
      provider,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }, { merge: true });

    console.log('✅ Hồ sơ người dùng đã được tạo trong Firestore cho UID:', uid);

  } catch (error) {
    console.error('❌ Lỗi trong sendWelcomeEmail:', error.message, error.stack);
  }
});


exports.sendNotifications = onCall(
  {
    enforceAppCheck: true, 
  },
  async (request) => {
    const context = request.auth;
    const data = request.data;

    console.log('---- [sendNotification] Start ----');
    console.log('[sendNotification] Incoming data:', data);
    console.log('[sendNotification] Auth context:', context);

    // Kiểm tra xác thực
    if (!context) {
      console.error('[sendNotification] Error: User not authenticated');
      throw new Error('unauthenticated');
    }

    // Kiểm tra quyền admin
    const isAdmin = context.token?.role === 'admin';
    console.log('[sendNotification] User UID:', context.uid, 'Is Admin:', isAdmin);

    if (!isAdmin) {
      throw new Error('permission-denied');
    }

    const { message, userId, senderId, recipientType } = data;

    if (!message || !senderId || !recipientType) {
      throw new Error('invalid-argument');
    }

    if (recipientType === 'Specific User' && !userId) {
      throw new Error('invalid-argument');
    }

    let fcmTokens = [];

    if (recipientType === 'Specific User') {
      const userDoc = await db.collection('users').doc(userId).get();
      if (!userDoc.exists || !userDoc.data().fcmToken) {
        throw new Error('not-found');
      }
      fcmTokens.push(userDoc.data().fcmToken);
    } else {
      let query = db.collection('users').where('fcmToken', '!=', null);
      if (recipientType === 'Admins') query = query.where('isAdmin', '==', true);
      if (recipientType === 'Users') query = query.where('isAdmin', '==', false);

      const snapshot = await query.get();
      fcmTokens = snapshot.docs.map(doc => doc.data().fcmToken).filter(Boolean);
    }

    if (fcmTokens.length === 0) {
      throw new Error('not-found');
    }

    const payload = {
      notification: {
        title: 'Moodsic Notification',
        body: message,
      },
      data: {
        senderId: senderId,
      },
    };

    const notificationData = {
      userId: recipientType === 'Specific User' ? userId : null,
      recipientType,
      message,
      sentAt: FieldValue.serverTimestamp(),
      senderId,
      status: 'pending',
      error: null,
    };

    try {
      const notificationRef = await db.collection('notifications').add(notificationData);

      const sendPromises = fcmTokens.map(token =>
        messaging.send({ ...payload, token }).catch(error => ({
          token,
          error: error.message,
        }))
      );

      const results = await Promise.all(sendPromises);
      const errors = results.filter(r => r && r.error);

      if (errors.length > 0) {
        await notificationRef.update({
          status: 'failed',
          error: errors.map(e => e.error).join(', '),
        });
        throw new Error(`Failed to send to some tokens: ${errors.map(e => e.token).join(', ')}`);
      }

      await notificationRef.update({ status: 'success' });

      return { success: true, message: 'Notification sent and saved successfully' };
    } catch (error) {
      await db.collection('notifications').add({
        ...notificationData,
        status: 'failed',
        error: error.message || 'Unknown error',
      });
      throw new Error(`Failed to send notification: ${error.message}`);
    }
  }
)

// import dotenv from 'dotenv';
// dotenv.config();

// import { VertexAI } from '@google-cloud/vertexai';

// const vertexAI = new VertexAI({
//   project: process.env.PROJECT_ID,
//   location: process.env.REGION,
// });

// const model = vertexAI.getGenerativeModel({
//   model: process.env.MODEL_ID,
//   generationConfig: {
//     temperature: 0.7,
//     maxOutputTokens: 256,
//     topP: 0.9,
//     topK: 40,
//   },
// });

// export async function getPlaylistFromMood(moodText, vad = null) {
//   let prompt = `Tôi đang cảm thấy: "${moodText}".`;
//   if (vad) {
//     prompt += ` Các thông số cảm xúc là: Valence=${vad.valence}, Arousal=${vad.arousal}, Dominance=${vad.dominance}.`;
//   }
//   prompt += " Hãy gợi ý 5 playlist phù hợp (gồm tên playlist, mô tả ngắn và thể loại nhạc).";

//   const response = await model.generateContent(prompt);
//   const result = response.response.candidates[0].content.parts[0].text;
//   return result;
// }

// functions/index.js
// import express from "express";
// import cors from "cors";
// import dotenv from "dotenv";
// import { onRequest } from "firebase-functions/v2/https";
// import { getSearchKeywordsFromMood } from "./vertexHelper.js";

// dotenv.config();

// const app = express();
// app.use(cors({ origin: true }));
// app.use(express.json());

// app.post("/getPlaylist", async (req, res) => {
//   const { moodText, vad } = req.body;

//   if (!moodText) {
//     return res.status(400).json({ error: "moodText is required" });
//   }

//   try {
//     const playlist = await getSearchKeywordsFromMood(moodText, vad);
//     res.json({ result: playlist });
//   } catch (err) {
//     console.error("VertexAI Error:", err);
//     res.status(500).json({ error: "Failed to generate playlist", detail: err.message });
//   }
// });
