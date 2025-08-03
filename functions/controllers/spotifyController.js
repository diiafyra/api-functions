const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const { db, auth, FieldValue } = require('../firebase');

// Đăng nhập bằng Spotify
// exports.customLoginWithSpotify = async (req, res) => {
//   const { accessToken, refreshToken } = req.body;

//   try {
//     console.log('Received accessToken:', accessToken);

//     const profileRes = await fetch('https://api.spotify.com/v1/me', {
//       headers: { Authorization: `Bearer ${accessToken}` }
//     });

//     const profileText = await profileRes.text();
//     let profile;

//     try {
//       profile = JSON.parse(profileText);
//     } catch (jsonErr) {
//       console.error('Spotify response is not valid JSON:', profileText);
//       return res.status(500).json({ error: 'Spotify response is not valid JSON' });
//     }

//     if (!profile.id || !profile.email) {
//       console.error('Spotify profile missing required fields:', profile);
//       return res.status(400).json({ error: 'Invalid Spotify profile data' });
//     }

//     const uid = `spotify:${profile.id}`;
//     const email = profile.email ?? '';
//     const displayName = profile.display_name;

//     try {
//       await auth.getUser(uid);
//     } catch (e) {
//       await auth.createUser({ uid, displayName });
//     }

//     const firebaseToken = await auth.createCustomToken(uid, {
//       provider: 'spotify',
//     });

//     const userRef = db.collection('users').doc(uid);
//     await userRef.set({
//       uid,
//       email,
//       displayName,
//       spotifyId: profile.id,
//       accessToken,
//       refreshToken,
//       updatedAt: FieldValue.serverTimestamp(),
//     }, { merge: true });

//     return res.json({ firebaseToken });
//   } catch (error) {
//     console.error('Spotify login failed:', error);
//     return res.status(500).json({ error: 'Internal Server Error' });
//   }
// };

exports.customLoginWithSpotify = async (req, res) => {
  const { accessToken, refreshToken, expiredAt } = req.body;

  try {
    const profileRes = await fetch('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    const profileText = await profileRes.text();
    let profile;

    try {
      profile = JSON.parse(profileText);
    } catch (jsonErr) {
      console.error('Spotify response is not valid JSON:', profileText);
      return res.status(500).json({ error: 'Spotify response is not valid JSON' });
    }

    if (!profile.id) {
      return res.status(400).json({ error: 'Spotify profile missing ID' });
    }

    const spotifyId = profile.id;
    const email = profile.email; // may be undefined
    const displayName = profile.display_name || '';
    let uid;
    let isNewUser = false;

    if (email) {
      try {
        const existingUser = await auth.getUserByEmail(email);
        uid = existingUser.uid;
        console.log(`Found existing Firebase user by email: ${uid}`);
      } catch (err) {
        uid = `spotify:${spotifyId}`;
        await auth.createUser({
          uid,
          email,
          displayName,
        });
        isNewUser = true;
        console.log(`Created new Firebase user with email: ${email}`);
      }
    } else {
      uid = `spotify:${spotifyId}`;
      try {
        await auth.getUser(uid);
      } catch (err) {
        await auth.createUser({
          uid,
          displayName,
        });
        isNewUser = true;
        console.log(`Created new Firebase user without email: ${uid}`);
      }
    }

    const firebaseToken = await auth.createCustomToken(uid, {
      provider: 'spotify',
    });

    const userRef = db.collection('users').doc(uid);
    await userRef.set(
      {
        uid,
        email: email ?? null,
        displayName,
        spotify: {
          id: spotifyId,
          isActive: true,
          accessToken,
          refreshToken,
          expiredAt: new Date(expiredAt),
          updatedAt: FieldValue.serverTimestamp(),
        },
        ...(isNewUser && { createAt: FieldValue.serverTimestamp() , provider: 'spotify'}),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    );

    return res.json({ firebaseToken });
  } catch (error) {
    console.error('Spotify login failed:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};


// Kết nối tài khoản Spotify vào user đã có
exports.connectSpotifyAccount = async (req, res) => {
  const { uid, accessToken, refreshToken, expiredAt } = req.body;


  if (!uid || !accessToken || !refreshToken) {
    return res.status(400).json({ error: 'Thiếu uid hoặc token' });
  }

  try {
    console.log(`Connecting Spotify for uid=${uid}`);

    // Lấy profile từ Spotify
    const profileRes = await fetch('https://api.spotify.com/v1/me', {
      headers: { Authorization: `Bearer ${accessToken}` }
    });

    const profileText = await profileRes.text();
    let profile;
    try {
      profile = JSON.parse(profileText);
    } catch (err) {
      console.error('Spotify response is not valid JSON:', profileText);
      return res.status(500).json({ error: 'Spotify response is not valid JSON' });
    }

    if (!profile.id) {
      console.error('Không thể lấy profile từ Spotify:', profile);
      return res.status(400).json({ error: 'Không thể lấy profile từ Spotify' });
    }

    const spotifyId = profile.id;

    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
      return res.status(404).json({ error: 'User không tồn tại' });
    }

    const userData = userSnap.data();
    const oldSpotify = userData?.spotify || {};

    // Cập nhật trạng thái Spotify ID cũ nếu khác
    const updates = {
      [`spotify.${spotifyId}`]: {
        isActive: true,
        id: spotifyId,
        accessToken,
        refreshToken,
        xpiredAt: new Date(expiredAt),
        updatedAt: FieldValue.serverTimestamp(),
      },
      updatedAt: FieldValue.serverTimestamp(),
    };

    for (const id in oldSpotify) {
      if (id !== spotifyId && oldSpotify[id]?.isActive) {
        updates[`spotify.${id}.isActive`] = false;
      }
    }

    await userRef.set(updates, { merge: true });

    return res.json({
      connected: true,
      spotifyId,
      displayName: profile.display_name,
      email: profile.email,
    });
  } catch (error) {
    console.error('Kết nối Spotify thất bại:', error);
    return res.status(500).json({ error: 'Internal Server Error' });
  }
};
