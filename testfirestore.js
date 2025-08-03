const admin = require('firebase-admin');

// Load credentials (nếu dùng file key)
const serviceAccount = require('./serviceAccountKey.json');

admin.initializeApp({
  credential: admin.credential.cert(serviceAccount),
});

const db = admin.firestore();

async function testConnection() {
  try {
    const docRef = db.collection('debug').doc('ping-test');
    await docRef.set({
      message: 'Ping test from local',
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
    });
    console.log('✅ Firestore ping: success!');
  } catch (err) {
    console.error('❌ Firestore ping failed:', err.message, err);
  }
}

testConnection();
