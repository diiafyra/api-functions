const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));
const { db } = require('../firebase');

let cachedAppToken = null;
let appTokenExpiry = 0;

// Lấy token theo client_credentials (fallback)
async function getClientToken() {
  if (cachedAppToken && Date.now() < appTokenExpiry) return cachedAppToken;

  const res = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: {
      Authorization: `Basic ${Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString('base64')}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });

  if (res.status !== 200) {
    throw new Error(`Failed to get client token: ${res.status} ${await res.text()}`);
  }

  const data = await res.json();
  cachedAppToken = data.access_token;
  appTokenExpiry = Date.now() + data.expires_in * 1000;
  return cachedAppToken;
}

// Lấy accessToken hợp lệ từ Firestore hoặc refresh lại
async function getUserSpotifyToken(uid) {
  const userDoc = await db.collection('users').doc(uid).get();
  if (!userDoc.exists) return null;

  const userData = userDoc.data();
  const spotify = userData.spotify;

  if (!spotify?.accessToken || !spotify?.refreshToken || !spotify?.expiredAt) {
    console.warn(`User ${uid} missing Spotify token info. Falling back to client token.`);
    return null;
  }

  if (Date.now() < spotify.expiredAt) {
    return spotify.accessToken;
  }

  const res = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${Buffer.from(`${process.env.SPOTIFY_CLIENT_ID}:${process.env.SPOTIFY_CLIENT_SECRET}`).toString('base64')}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: spotify.refreshToken,
    }),
  });

  if (res.status !== 200) {
    console.error('Refresh token failed:', await res.text());
    return null;
  }

  const data = await res.json();
  if (!data.access_token) {
    console.error('Refresh token failed:', data);
    return null;
  }

  const newExpiredAt = Date.now() + (data.expires_in || 3600) * 1000;
  await db.collection('users').doc(uid).set({
    spotify: {
      ...spotify,
      accessToken: data.access_token,
      expiredAt: newExpiredAt,
      updatedAt: new Date(),
    },
    updatedAt: new Date(),
  }, { merge: true });

  return data.access_token;
}

// Lấy tracks từ playlist (hỗ trợ phân trang client-side)
async function fetchTracksFromPlaylist(playlistId, uid, limit = 100, offset = 0) {
  if (!playlistId || !uid) {
    throw new Error('Missing playlistId or uid');
  }

  const accessToken = await getUserSpotifyToken(uid) || await getClientToken();
  const url = `https://api.spotify.com/v1/playlists/${playlistId}/tracks?limit=${limit}&offset=${offset}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (response.status !== 200) {
    throw new Error(`Failed to fetch tracks: ${response.status} ${await response.text()}`);
  }

  const data = await response.json();
  const items = data.items || [];

  const tracks = items
    .map(item => item.track)
    .filter(track => track !== null)
    .map(track => ({
      id: track.id,
      name: track.name,
      artists: track.artists.map(artist => ({ name: artist.name, id: artist.id })),
      album: {
        id: track.album.id,
        name: track.album.name,
        images: track.album.images,
      },
      duration_ms: track.duration_ms,
      preview_url: track.preview_url,
    }));

  return {
    result: tracks,
    next: data.next,
    total: data.total,
  };
}

// Tìm playlist theo từ khóa
async function searchPlaylists(keywords, uid = null, maxPerKeyword = 2, maxTotal = 5) {
  const token = uid ? await getUserSpotifyToken(uid) : await getClientToken();
  const playlists = [];
  const seenIds = new Set();

  for (const keyword of keywords) {
    const res = await fetch(`https://api.spotify.com/v1/search?q=${encodeURIComponent(keyword)}&type=playlist&limit=5`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (res.status !== 200) {
      console.error(`Search failed for keyword ${keyword}: ${res.status} ${await res.text()}`);
      continue;
    }

    const data = await res.json();
    const items = data.playlists?.items || [];

    let added = 0;
    for (const item of items) {
      if (!item || seenIds.has(item.id)) continue;
      playlists.push({ playlist: item });
      seenIds.add(item.id);
      added++;
      if (added >= maxPerKeyword) break;
    }

    if (playlists.length >= maxTotal) break;
  }

  return playlists;
}

module.exports = {
  fetchTracksFromPlaylist,
  searchPlaylists,
  getUserSpotifyToken,
  getClientToken,
};