/**
 * TikTok Content Posting API
 *
 * Portal:  https://developers.tiktok.com/
 * Scopes:  video.upload, video.publish, user.info.basic
 * Docs:    https://developers.tiktok.com/doc/content-posting-api-get-started
 *
 * Flow:
 *   1. INIT     → POST /v2/post/publish/video/init/  → returns publish_id, upload_url
 *   2. UPLOAD   → PUT bytes to upload_url (chunked)
 *   3. STATUS   → poll /v2/post/publish/status/fetch/ until SEND_TO_USER_INBOX or PUBLISH_COMPLETE
 *
 * Note: For unaudited apps the video lands in the user's drafts inbox.
 *       Direct-publish requires app review.
 */
import fetch from 'node-fetch';
import fs from 'fs';

export async function getAuthUrl() {
  if (!process.env.TIKTOK_CLIENT_KEY) return process.env.PUBLIC_URL + '/api/auth/tiktok/callback?mock=1';
  const params = new URLSearchParams({
    client_key:    process.env.TIKTOK_CLIENT_KEY,
    redirect_uri:  process.env.TIKTOK_REDIRECT_URI,
    scope:         'video.upload,video.publish,user.info.basic',
    response_type: 'code',
    state:         Math.random().toString(36).slice(2)
  });
  return 'https://www.tiktok.com/v2/auth/authorize/?' + params;
}

export async function exchangeCode(query) {
  if (query.mock || !process.env.TIKTOK_CLIENT_KEY) {
    return { accessToken: 'mock', openId: 'mock', account: 'your_tiktok_handle' };
  }
  // TODO: POST https://open.tiktokapis.com/v2/oauth/token/
  //   client_key, client_secret, code, grant_type=authorization_code, redirect_uri
  return { accessToken: '...', refreshToken: '...', openId: '...', account: '...' };
}

export async function uploadVideo(session, { title, description, hashtags = [], videoPath }) {
  if (session.accessToken === 'mock' || !process.env.TIKTOK_CLIENT_KEY) return mockUrl('tiktok', title);

  const stat = fs.statSync(videoPath);
  const total = stat.size;
  const chunk = Math.min(total, 10 * 1024 * 1024);

  // 1. Init
  const init = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + session.accessToken, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      post_info: {
        title: (title + ' ' + hashtags.map(h => '#' + h).join(' ')).slice(0, 2200),
        description: description?.slice(0, 2200),
        privacy_level: 'PUBLIC_TO_EVERYONE',
        disable_duet: false, disable_stitch: false, disable_comment: false
      },
      source_info: { source: 'FILE_UPLOAD', video_size: total, chunk_size: chunk, total_chunk_count: Math.ceil(total / chunk) }
    })
  }).then(r => r.json());

  if (init.error?.code && init.error.code !== 'ok') throw new Error(init.error.message);
  const { upload_url, publish_id } = init.data;

  // 2. PUT bytes (single chunk for short videos)
  const buf = fs.readFileSync(videoPath);
  await fetch(upload_url, {
    method: 'PUT',
    headers: { 'Content-Type': 'video/mp4', 'Content-Length': total, 'Content-Range': `bytes 0-${total-1}/${total}` },
    body: buf
  });

  // 3. Poll status
  for (let i = 0; i < 60; i++) {
    const s = await fetch('https://open.tiktokapis.com/v2/post/publish/status/fetch/', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + session.accessToken, 'Content-Type': 'application/json' },
      body: JSON.stringify({ publish_id })
    }).then(r => r.json());
    if (s.data?.status === 'PUBLISH_COMPLETE' || s.data?.status === 'SEND_TO_USER_INBOX') {
      return { url: s.data.publicaly_available_post_id ? `https://tiktok.com/@${session.account}/video/${s.data.publicaly_available_post_id}` : 'https://tiktok.com/inbox', id: publish_id };
    }
    if (s.data?.status === 'FAILED') throw new Error('TikTok publish failed');
    await new Promise(r => setTimeout(r, 3000));
  }
  throw new Error('TikTok publish timed out');
}

function mockUrl(p, t) {
  const slug = t.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  return { url: `https://${p}.com/@you/video/mock_${slug}`, id: 'mock_' + Date.now(), mock: true };
}
