const { db } = require("../firebase");

async function getUserProfile(uid) {
  const doc = await db.collection("users").doc(uid).get();
  if (!doc.exists) throw new Error("User not found");
  return doc.data()["music-profile"] || {};
}

async function logRecommendation({ uid, moodText, circumplex, keywords, playlists, FieldValue,imageUrl=null }) {
  await db.collection("recommendation_logs").add({
    uid,
    moodText,
    circumplex,
    keywords,
    playlists,
    imageUrl,
    timestamp: FieldValue.serverTimestamp(),
  });
}

module.exports = { getUserProfile, logRecommendation };
