/**
 * LinkedIn Marketing API — UGC video post
 *
 * Portal:  https://www.linkedin.com/developers/
 * Scopes:  w_member_social, r_liteprofile, r_emailaddress
 * Docs:    https://learn.microsoft.com/en-us/linkedin/marketing/integrations/community-management/shares/video-shares
 *
 * Flow:
 *   1. POST /rest/videos?action=initializeUpload  → uploadInstructions[].uploadUrl
 *   2. PUT bytes per part to each uploadUrl
 *   3. POST /rest/videos?action=finalizeUpload    → asset urn
 *   4. POST /rest/posts                            → publish UGC post with the asset
 */
import fetch from 'node-fetch';

export async function getAuthUrl() {
  if (!process.env.LINKEDIN_CLIENT_ID) return process.env.PUBLIC_URL + '/api/auth/linkedin/callback?mock=1';
  const params = new URLSearchParams({
    response_type: 'code',
    client_id:     process.env.LINKEDIN_CLIENT_ID,
    redirect_uri:  process.env.LINKEDIN_REDIRECT_URI,
    scope:         'w_member_social r_liteprofile r_emailaddress',
    state:         Math.random().toString(36).slice(2)
  });
  return 'https://www.linkedin.com/oauth/v2/authorization?' + params;
}

export async function exchangeCode(query) {
  if (query.mock || !process.env.LINKEDIN_CLIENT_ID) {
    return { accessToken: 'mock', urn: 'mock', account: 'your_linkedin_profile' };
  }
  // TODO: POST https://www.linkedin.com/oauth/v2/accessToken
  return { accessToken: '...', urn: 'urn:li:person:...', account: '...' };
}

export async function uploadVideo(session, { title, description, hashtags = [], videoPath }) {
  if (session.accessToken === 'mock' || !process.env.LINKEDIN_CLIENT_ID) {
    return { url: 'https://linkedin.com/feed/update/mock_' + Date.now(), id: 'mock', mock: true };
  }

  // TODO: real 4-step flow described above. Returns { url, id }.
  // Compose post body:
  const text = (title + (description ? '\n\n' + description : '')) + '\n\n' + hashtags.map(h => '#' + h).join(' ');
  /* const r = await fetch('https://api.linkedin.com/rest/posts', {
       method: 'POST',
       headers: { Authorization: 'Bearer ' + session.accessToken, 'LinkedIn-Version': '202405', 'Content-Type': 'application/json' },
       body: JSON.stringify({ author: session.urn, commentary: text, visibility: 'PUBLIC', content: { media: { id: assetUrn, title } } })
     }).then(r => r.json()); */

  return { url: 'https://linkedin.com/feed/update/<id>', id: 'todo' };
}
