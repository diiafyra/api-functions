const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const admin = require('firebase-admin');
const { getMessaging } = require('firebase-admin/messaging');
require('dotenv').config();



const app = initializeApp({
  credential: applicationDefault(),
  // storageBucket: `${process.env.PROJECT_ID}.appspot.com`,
  storageBucket: `careful-century-453110-s8.firebasestorage.app`,
  
});

const db = getFirestore(app);
const auth = getAuth(app);
const messaging = getMessaging(app);
const bucket = admin.storage().bucket();

module.exports = { db, auth, messaging, FieldValue,bucket, getStorage: () => admin.storage()  };
