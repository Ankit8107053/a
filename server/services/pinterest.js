/**
 * Pinterest API v5 — Idea Pin (video) creation
 *
 * Portal:  https://developers.pinterest.com/
 * Scopes:  boards:read, pins:write, user_accounts:read
 * Docs:    https://developers.pinterest.com/docs/api/v5/
 *
 * Idea pins (video) flow:
 *   1. POST /v5/media — register media upload, returns upload_url + parameters
 *   2. POST upload (S3 form post)
 *   3. POST /v5/pins  — create pin referencing media_id, board_id, title, description, link
 */
import fetch from 'node-fetch';

export async function getAuthUrl() {
  if (!process.env.PINTEREST_CLIENT_ID) return process.env.PUBLIC_URL + '/api/auth/pinterest/callback?mock=1';
  const params = new URLSearchParams({
    response_type: 'code',
    client_id:     process.env.PINTEREST_CLIENT_ID,
    redirect_uri:  process.env.PINTEREST_REDIRECT_URI,
    scope:         'boards:read,pins:write,user_accounts:read',
    state:         Math.random().toString(36).slice(2)
  });
  return 'https://www.pinterest.com/oauth/?' + params;
}

export async function exchangeCode(query) {
  if (query.mock || !process.env.PINTEREST_CLIENT_ID) {
    return { accessToken: 'mock', boardId: 'mock', account: 'your_pinterest' };
  }
  // TODO: POST https://api.pinterest.com/v5/oauth/token
  return { accessToken: '...', boardId: '...', account: '...' };
}

export async function uploadPin(session, { title, description, hashtags = [], videoPath, thumbPath }) {
  if (session.accessToken === 'mock' || !process.env.PINTEREST_CLIENT_ID) {
    return { url: 'https://pinterest.com/pin/mock_' + Date.now(), id: 'mock', mock: true };
  }
  // TODO: real 3-step flow above. Compose final pin:
  const desc = (description || '') + '\n\n' + hashtags.map(h => '#' + h).join(' ');
  /* const r = await fetch('https://api.pinterest.com/v5/pins', {
       method: 'POST',
       headers: { Authorization: 'Bearer ' + session.accessToken, 'Content-Type': 'application/json' },
       body: JSON.stringify({ board_id: session.boardId, title, description: desc, media_source: { source_type: 'video_id', media_id: mediaId } })
     }).then(r => r.json()); */
  return { url: 'https://pinterest.com/pin/<id>', id: 'todo' };
}
