
// exports.sendNotifications = functions.https.onCall(async (data, context) => {
//   console.log('---- [sendNotification] Start ----');
//   console.log('[sendNotification] Incoming data:', data);
//   console.log('[sendNotification] Auth context:', context.auth);
//   console.log('[sendNotification] Decoded token:', context.auth?.token);

//   // Kiểm tra xác thực
//   if (!context.auth) {
//     console.error('[sendNotification] Error: User not authenticated');
//     throw new functions.https.HttpsError('unauthenticated', 'User must be authenticated');
//   }

//   // Kiểm tra quyền admin
//   const isAdmin = context.auth.token.role === 'admin';
//   console.log('[sendNotification] User UID:', context.auth.uid, 'Is Admin:', isAdmin);
//   if (!isAdmin) {
//     console.error('[sendNotification] Error: Permission Denied', {
//       uid: context.auth.uid,
//       role: context.auth.token.role,
//     });
//     throw new functions.https.HttpsError('permission-denied', 'Must be an admin');
//   }

//   const { message, userId, senderId, recipientType } = data;
//   console.log('[sendNotification] Message:', message, 'User ID:', userId, 'Sender ID:', senderId, 'Recipient Type:', recipientType);

//   // Kiểm tra dữ liệu đầu vào
//   if (!message || !senderId || !recipientType) {
//     console.error('[sendNotification] Error: Missing message, senderId, or recipientType');
//     throw new functions.https.HttpsError('invalid-argument', 'Missing message, senderId, or recipientType');
//   }

//   if (recipientType === 'Specific User' && !userId) {
//     console.error('[sendNotification] Error: Missing userId for Specific User');
//     throw new functions.https.HttpsError('invalid-argument', 'Missing userId for Specific User');
//   }

//   let fcmTokens = [];
//   if (recipientType === 'Specific User') {
//     const userDoc = await admin.firestore().collection('users').doc(userId).get();
//     if (!userDoc.exists || !userDoc.data().fcmToken) {
//       console.error('[sendNotification] Error: FCM token not found for user:', userId);
//       throw new functions.https.HttpsError('not-found', 'FCM token not found for user');
//     }
//     fcmTokens.push(userDoc.data().fcmToken);
//   } else {
//     let query = admin.firestore().collection('users').where('fcmToken', '!=', null);
//     if (recipientType === 'Admins') {
//       query = query.where('isAdmin', '==', true);
//     } else if (recipientType === 'Users') {
//       query = query.where('isAdmin', '==', false);
//     }
//     const snapshot = await query.get();
//     fcmTokens = snapshot.docs.map(doc => doc.data().fcmToken).filter(token => token);
//     console.log('[sendNotification] FCM Tokens:', fcmTokens);
//   }

//   if (fcmTokens.length === 0) {
//     console.error('[sendNotification] Error: No valid FCM tokens found');
//     throw new functions.https.HttpsError('not-found', 'No valid FCM tokens found');
//   }

//   const payload = {
//     notification: {
//       title: 'Moodsic Notification',
//       body: message,
//     },
//     data: {
//       senderId: senderId,
//     },
//   };

//   const notificationData = {
//     userId: recipientType === 'Specific User' ? userId : null,
//     recipientType,
//     message,
//     sentAt: admin.firestore.FieldValue.serverTimestamp(),
//     senderId,
//     status: 'pending',
//     error: null,
//   };

//   try {
//     // Lưu thông báo với trạng thái pending
//     const notificationRef = await admin.firestore().collection('notifications').add(notificationData);
//     console.log('[sendNotification] Notification saved with ID:', notificationRef.id);

//     // Gửi thông báo tới tất cả token
//     const sendPromises = fcmTokens.map(token =>
//       admin.messaging().send({ ...payload, token }).catch(error => ({
//         token,
//         error: error.message,
//       }))
//     );
//     const results = await Promise.all(sendPromises);

//     // Kiểm tra lỗi
//     const errors = results.filter(result => result && result.error);
//     if (errors.length > 0) {
//       console.error('[sendNotification] Failed to send to some tokens:', errors);
//       await notificationRef.update({
//         status: 'failed',
//         error: `Failed to send to some tokens: ${errors.map(e => e.token).join(', ')}`,
//       });
//       throw new functions.https.HttpsError('internal', `Failed to send to some tokens: ${errors.map(e => e.error).join(', ')}`);
//     }

//     // Cập nhật trạng thái thành success
//     await notificationRef.update({ status: 'success' });
//     console.log('[sendNotification] Notification status updated to success');

//     return { success: true, message: 'Notification sent and saved successfully' };
//   } catch (error) {
//     console.error('[sendNotification] Error sending notification:', error);
//     await admin.firestore().collection('notifications').add({
//       ...notificationData,
//       status: 'failed',
//       error: error.message || 'Unknown error',
//     });
//     throw new functions.https.HttpsError('internal', `Failed to send notification: ${error.message}`);
//   }
// });