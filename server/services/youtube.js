/**
 * YouTube Data API v3 — upload + metadata
 *
 * Console:  https://console.cloud.google.com/apis/credentials
 * Scopes:   https://www.googleapis.com/auth/youtube.upload
 *           https://www.googleapis.com/auth/youtube
 * Docs:     https://developers.google.com/youtube/v3/docs/videos/insert
 *
 * Quota: 1600 units/upload, 10000/day default.
 */
import { google } from 'googleapis';
import fs from 'fs';

const oauth2 = () => new google.auth.OAuth2(
  process.env.YOUTUBE_CLIENT_ID,
  process.env.YOUTUBE_CLIENT_SECRET,
  process.env.YOUTUBE_REDIRECT_URI
);

const SCOPES = [
  'https://www.googleapis.com/auth/youtube.upload',
  'https://www.googleapis.com/auth/youtube',
  'https://www.googleapis.com/auth/youtube.readonly'
];

export async function getAuthUrl() {
  if (!process.env.YOUTUBE_CLIENT_ID) {
    // Dev convenience: open a fake "connected" page
    return process.env.PUBLIC_URL + '/api/auth/youtube/callback?mock=1';
  }
  return oauth2().generateAuthUrl({ access_type: 'offline', prompt: 'consent', scope: SCOPES });
}

export async function exchangeCode(query) {
  if (query.mock || !process.env.YOUTUBE_CLIENT_ID) {
    return { accessToken: 'mock', refreshToken: 'mock', account: 'your_youtube_channel' };
  }
  const { tokens } = await oauth2().getToken(query.code);
  // TODO: fetch channel name with youtube.channels.list({ part:'snippet', mine:true })
  return {
    accessToken:  tokens.access_token,
    refreshToken: tokens.refresh_token,
    expiresAt:    tokens.expiry_date,
    account:      'your_channel' // replace with channel.snippet.title
  };
}

export async function uploadVideo(session, { title, description, tags, hashtags = [], videoPath, thumbPath }) {
  if (!process.env.YOUTUBE_CLIENT_ID || session.accessToken === 'mock') {
    return mockUpload(title, 'youtube');
  }

  const auth = oauth2();
  auth.setCredentials({ access_token: session.accessToken, refresh_token: session.refreshToken });
  const yt = google.youtube({ version: 'v3', auth });

  const finalDesc = description + (hashtags.length ? '\n\n' + hashtags.map(h => '#' + h).join(' ') : '');

  const r = await yt.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title: title.slice(0, 100),
        description: finalDesc.slice(0, 5000),
        tags: tags.slice(0, 500),
        categoryId: '22'
      },
      status: { privacyStatus: 'public', madeForKids: false, selfDeclaredMadeForKids: false }
    },
    media: { body: fs.createReadStream(videoPath) }
  });

  // Optional: thumbnail upload
  if (thumbPath) {
    await yt.thumbnails.set({ videoId: r.data.id, media: { body: fs.createReadStream(thumbPath) } });
  }

  return { url: 'https://youtu.be/' + r.data.id, id: r.data.id };
}

// YouTube Shorts is just a normal upload with #Shorts in the title/description
// and a vertical video <= 60 seconds. Same endpoint.
export async function uploadShort(session, payload) {
  const title = payload.title.includes('#Shorts') ? payload.title : payload.title + ' #Shorts';
  return uploadVideo(session, { ...payload, title });
}

function mockUpload(title, provider) {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  return { url: `https://${provider}.com/watch?v=mock_${slug}`, id: 'mock_' + Date.now(), mock: true };
}
