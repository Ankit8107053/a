/**
 * Meta Graph API — Facebook Pages + Instagram Reels
 *
 * Apps:    https://developers.facebook.com/apps/
 * Scopes:  pages_show_list, pages_manage_posts, pages_read_engagement,
 *          instagram_basic, instagram_content_publish, business_management
 * Docs:    https://developers.facebook.com/docs/instagram-platform/content-publishing
 *          https://developers.facebook.com/docs/video-api
 *
 * The Instagram Graph API requires:
 *   1. A Facebook Page connected to an Instagram Business/Creator account.
 *   2. A page access token with the scopes above.
 */
import fetch from 'node-fetch';

const G = 'https://graph.facebook.com/v20.0';

export async function getAuthUrl() {
  if (!process.env.META_APP_ID) return process.env.PUBLIC_URL + '/api/auth/meta/callback?mock=1';
  const params = new URLSearchParams({
    client_id:     process.env.META_APP_ID,
    redirect_uri:  process.env.META_REDIRECT_URI,
    scope:         'pages_show_list,pages_manage_posts,pages_read_engagement,instagram_basic,instagram_content_publish,business_management',
    response_type: 'code'
  });
  return 'https://www.facebook.com/v20.0/dialog/oauth?' + params;
}

export async function exchangeCode(query) {
  if (query.mock || !process.env.META_APP_ID) {
    return { accessToken: 'mock', pageId: 'mock', igUserId: 'mock', account: 'your_meta_page' };
  }
  // TODO:
  //  1. GET /v20.0/oauth/access_token?code=...&client_id=...&client_secret=...&redirect_uri=...
  //  2. Exchange short-lived → long-lived: GET /oauth/access_token?grant_type=fb_exchange_token
  //  3. GET /me/accounts → pick page → page access token
  //  4. GET /<pageId>?fields=instagram_business_account → ig user id
  return { accessToken: '...', pageId: '...', igUserId: '...', account: 'your_page' };
}

/**
 * Instagram Reels publish is a TWO-step flow:
 *   1. Create container: POST /<igUserId>/media { media_type: REELS, video_url, caption }
 *   2. Wait for status_code = FINISHED
 *   3. Publish:          POST /<igUserId>/media_publish { creation_id }
 */
export async function uploadReel(session, { title, description, hashtags = [], videoUrl }) {
  if (session.accessToken === 'mock' || !process.env.META_APP_ID) return mockUrl('instagram', title);

  const caption = (description || title) + '\n\n' + hashtags.map(h => '#' + h).join(' ');

  const r1 = await postForm(`${G}/${session.igUserId}/media`, {
    media_type: 'REELS',
    video_url:  videoUrl,
    caption,
    access_token: session.accessToken
  });
  const containerId = r1.id;

  // Poll for FINISHED (Reels can take 30s+)
  for (let i = 0; i < 60; i++) {
    const s = await fetch(`${G}/${containerId}?fields=status_code&access_token=${session.accessToken}`).then(r => r.json());
    if (s.status_code === 'FINISHED') break;
    if (s.status_code === 'ERROR')    throw new Error('IG container errored');
    await new Promise(r => setTimeout(r, 3000));
  }

  const r2 = await postForm(`${G}/${session.igUserId}/media_publish`, {
    creation_id:  containerId,
    access_token: session.accessToken
  });

  return { url: `https://instagram.com/reel/${r2.id}`, id: r2.id };
}

/**
 * Facebook Page video / reel:
 *   POST /<pageId>/videos with multipart upload OR file_url.
 */
export async function uploadFacebookVideo(session, { title, description, hashtags = [], videoUrl }) {
  if (session.accessToken === 'mock' || !process.env.META_APP_ID) return mockUrl('facebook', title);

  const desc = (description || '') + '\n\n' + hashtags.map(h => '#' + h).join(' ');
  const r = await postForm(`${G}/${session.pageId}/videos`, {
    file_url:     videoUrl,
    title,
    description:  desc,
    access_token: session.accessToken
  });
  return { url: `https://facebook.com/watch/?v=${r.id}`, id: r.id };
}

async function postForm(url, body) {
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body)
  });
  const j = await r.json();
  if (j.error) throw new Error(j.error.message);
  return j;
}

function mockUrl(p, t) {
  const slug = t.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  return { url: `https://${p}.com/mock_${slug}`, id: 'mock_' + Date.now(), mock: true };
}
