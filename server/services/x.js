/**
 * X (Twitter) API v2 — video tweet
 *
 * Portal:  https://developer.twitter.com/en/portal
 * Auth:    OAuth 2.0 with PKCE (user context, not app-only)
 * Scopes:  tweet.read tweet.write users.read media.write offline.access
 *
 * Flow for video:
 *   1. INIT     POST /1.1/media/upload.json?command=INIT&media_type=video/mp4&total_bytes=...
 *   2. APPEND   POST /1.1/media/upload.json?command=APPEND&media_id=...&segment_index=N (chunked)
 *   3. FINALIZE POST /1.1/media/upload.json?command=FINALIZE&media_id=...
 *   4. STATUS   GET  /1.1/media/upload.json?command=STATUS&media_id=...   (poll until succeeded)
 *   5. TWEET    POST /2/tweets   { text, media: { media_ids: [...] } }
 *
 * X tweets are limited to 280 chars — strip / truncate the description accordingly.
 */
import fetch from 'node-fetch';

export async function getAuthUrl() {
  if (!process.env.X_CLIENT_ID) return process.env.PUBLIC_URL + '/api/auth/x/callback?mock=1';
  // PKCE: generate code_verifier + code_challenge
  // Persist verifier per state, restore on callback.
  const params = new URLSearchParams({
    response_type: 'code',
    client_id:     process.env.X_CLIENT_ID,
    redirect_uri:  process.env.X_REDIRECT_URI,
    scope:         'tweet.read tweet.write users.read media.write offline.access',
    state:         Math.random().toString(36).slice(2),
    code_challenge:        'challenge', // TODO: real PKCE
    code_challenge_method: 'plain'
  });
  return 'https://x.com/i/oauth2/authorize?' + params;
}

export async function exchangeCode(query) {
  if (query.mock || !process.env.X_CLIENT_ID) {
    return { accessToken: 'mock', account: 'your_x_handle' };
  }
  // TODO: POST https://api.x.com/2/oauth2/token  with code, code_verifier, grant_type=authorization_code
  return { accessToken: '...', refreshToken: '...', account: '...' };
}

export async function uploadVideo(session, { title, description, hashtags = [], videoPath }) {
  if (session.accessToken === 'mock' || !process.env.X_CLIENT_ID) {
    const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
    return { url: `https://x.com/${session.account}/status/mock_${slug}`, id: 'mock_' + Date.now(), mock: true };
  }

  // 1-4: Chunked media upload (use form-data + 1.1 endpoint with bearer)
  // const mediaId = await uploadChunkedMedia(session.accessToken, videoPath);

  // 5. Tweet
  const text = truncate((title + (description ? ' — ' + description : '')) + '\n' + hashtags.map(h => '#' + h).join(' '), 270);
  const r = await fetch('https://api.x.com/2/tweets', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + session.accessToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({ text /*, media: { media_ids: [mediaId] } */ })
  }).then(r => r.json());

  if (r.errors) throw new Error(r.errors[0].message);
  return { url: `https://x.com/${session.account}/status/${r.data.id}`, id: r.data.id };
}

const truncate = (s, n) => s.length <= n ? s : s.slice(0, n - 1) + '…';
