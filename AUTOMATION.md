# AuraAI — Auto-Publish Studio

Turn one idea into a finished video, then auto-publish it to **YouTube, YouTube Shorts, TikTok, Instagram Reels, Facebook, X, LinkedIn, and Pinterest** — with AI-generated titles, descriptions, hashtags, and tags pulled from live trending data.

```
Topic / Script  ──►  AI Script + TTS  ──►  AI Video Render  ──►  Auto SEO Pack
                                                                      │
                                                                      ▼
                              YouTube  ◄── Multi-channel uploader ──► TikTok
                              Reels    ◄──                       ──► X
                              Facebook ◄──                       ──► LinkedIn
                                                                      Pinterest
```

---

## What you have now

The repo ships in **two layers**:

| Layer | Status | Purpose |
|---|---|---|
| Frontend (`automate.html` + `js/automate.js` + `css/automate.css`) | **Fully working prototype** with mock data | Demos the entire UX end-to-end without any keys |
| Backend (`server/`) | **Scaffold with real SDK calls** behind feature flags | Drop in API keys → real publishing goes live |

The frontend probes `GET /api/health` on load. If the backend is reachable it routes every action (script, SEO, trending, OAuth, render, publish, autopilot) through real APIs. Otherwise it falls back to a deterministic mock pipeline so the demo always works.

---

## Run the prototype (no keys, 30 seconds)

The page is pure static HTML/CSS/JS — open `automate.html` directly in a browser, or serve the folder with anything (Live Server, `python -m http.server`, Vercel, Netlify). You'll get:

- AI script writer (mock)
- Trending hashtag feeds for 5 platforms (mock)
- SEO pack generator (mock)
- "OAuth" connect for 8 channels (mock)
- Publish pipeline with per-step progress (mock)
- Autopilot modal that queues recurring jobs (mock)

---

## Run the real backend

```bash
cd server
cp .env.example .env       # fill in keys you want to enable
npm install
npm start                  # http://localhost:3000
```

The server also serves the static frontend at `/`, so `http://localhost:3000/automate.html` becomes the live app.

The keys are **all optional and independent** — fill in only the ones you want active. Everything else stays on its mock branch.

---

## Wiring real APIs — checklist

### 1. LLM (script + SEO)

Pick **one** provider — default is OpenAI.

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o-mini
```

Files: `server/services/llm.js`

To swap providers, replace the two functions (`writeScript`, `generateSeoPack`) with Anthropic / Gemini / Groq calls. The frontend doesn't care — it just consumes JSON.

### 2. Text-to-speech

```env
TTS_PROVIDER=elevenlabs        # or openai, azure, google
ELEVENLABS_API_KEY=...
```

File: `server/services/video.js → synthesizeVoice()`

### 3. Text-to-video / scene rendering

```env
VIDEO_PROVIDER=runway          # or pika, luma, sora, fal, stability
RUNWAY_API_KEY=...
```

File: `server/services/video.js → renderVideo()`

For a faceless-channel style budget pipeline, replace `renderVideo` with a stock-footage stitcher: query Pexels/Pixabay for each scene → concat with `ffmpeg`.

### 4. Subtitles + final encode

You'll need `ffmpeg` on the host (or use an FFmpeg-as-a-service like Shotstack / Cloudinary).

```bash
# subtitle burn-in
ffmpeg -i scenes.mp4 -vf "subtitles=subs.srt:force_style='FontSize=24,Outline=2'" final.mp4
```

Subtitle SRT can be generated from the script timing or from `whisper-1` on the rendered audio.

### 5. Trending feeds

Free / paid options per platform:

| Platform | Source | Notes |
|---|---|---|
| YouTube | `youtube.videos.list({chart:'mostPopular'})` then aggregate `snippet.tags` | Free, uses YouTube Data quota |
| Google | SerpAPI `google_trends_trending_now` | Paid, very reliable |
| X | `GET /2/trends/by/woeid` | Requires paid X tier |
| TikTok | RapidAPI "TikTok Trending Hashtags" | Several community endpoints |
| Instagram | No official; scrape Explore via Graph or RapidAPI | Less reliable |

Hooks: `server/services/trends.js`. The file already imports/caches/normalizes — just fill the `fetch*` stubs.

### 6. Channel OAuth

Each platform's developer portal:

| Channel | Portal | Required scopes |
|---|---|---|
| **YouTube** | [Google Cloud Console](https://console.cloud.google.com/apis/credentials) | `youtube.upload`, `youtube` |
| **Meta (Facebook + Instagram)** | [developers.facebook.com](https://developers.facebook.com/apps/) | `pages_manage_posts`, `instagram_content_publish`, `business_management` |
| **TikTok** | [developers.tiktok.com](https://developers.tiktok.com/) | `video.upload`, `video.publish` |
| **X / Twitter** | [developer.twitter.com](https://developer.twitter.com/en/portal) | `tweet.write`, `media.write`, `offline.access` (OAuth 2.0 + PKCE) |
| **LinkedIn** | [linkedin.com/developers](https://www.linkedin.com/developers/) | `w_member_social`, `r_liteprofile` |
| **Pinterest** | [developers.pinterest.com](https://developers.pinterest.com/) | `pins:write`, `boards:read` |

Add each app's client ID/secret + redirect URI to `.env`. The redirect URIs in the example file are pre-configured for `localhost:3000`.

> ⚠️ **Production gotchas**
> - **TikTok** apps land videos in the user's drafts inbox until your app passes app review for direct-publish.
> - **Instagram** content publishing requires a Facebook Page linked to an Instagram Business or Creator account (personal accounts can't be automated).
> - **YouTube** uploads from unverified API projects are forced to private — verify your project in Cloud Console before going live.
> - **X** video tweets require the paid Basic tier ($100/mo) or higher as of 2024+.

### 7. Storage

Rendered MP4s have to live somewhere both your server and the upload APIs can reach (some require a public `video_url`).

```env
STORAGE_DRIVER=s3
S3_BUCKET=aura-renders
S3_REGION=us-east-1
S3_ACCESS_KEY=...
S3_SECRET_KEY=...
```

For Instagram and Facebook video uploads, the file *must* be at a public HTTPS URL with a known content-length. Use signed URLs with a 1-hour TTL.

---

## Architecture

```
browser (automate.html)
    │
    │  fetch /api/*
    ▼
Express server (server/index.js)
    ├── /api/script     → services/llm.js          (OpenAI)
    ├── /api/seo        → services/llm.js          (OpenAI JSON mode)
    ├── /api/trending   → services/trends.js       (SerpAPI / RapidAPI / YT API)
    ├── /api/auth/*     → services/{provider}.js   (OAuth start + callback)
    ├── /api/render/*   → services/video.js        (TTS + AI scenes + ffmpeg)
    ├── /api/publish/:p → services/{p}.js          (real upload)
    └── /api/autopilot  → services/scheduler.js    (node-cron jobs)
```

### Endpoint reference

| Method | Path | Body | Returns |
|---|---|---|---|
| `GET`  | `/api/health`                  | — | `{ok:true}` |
| `POST` | `/api/script`                  | `{topic, language, format}` | `{script}` |
| `POST` | `/api/seo`                     | `{topic, script, platform, format}` | `{title, titleVariants, desc, hashtags, tags, thumb, pinned}` |
| `GET`  | `/api/trending?platform=...`   | — | `{items:[{tag,vol}]}` |
| `POST` | `/api/auth/start`              | `{provider}` | `{url}` |
| `GET`  | `/api/auth/status?provider=`   | — | `{connected, account}` |
| `GET`  | `/api/auth/:provider/callback` | (oauth) | HTML (closes popup) |
| `POST` | `/api/render/script`           | `{script, voice, language}` | `{audio}` |
| `POST` | `/api/render/video`            | `{format, style, music}` | `{video}` |
| `POST` | `/api/render/finalize`         | `{subs}` | `{path, thumbnail}` |
| `POST` | `/api/publish/:provider`       | `{title, description, tags, hashtags, schedule}` | `{url, id}` |
| `POST` | `/api/autopilot/start`         | `{niche, count, channels}` | `{job_id, schedule}` |
| `POST` | `/api/autopilot/stop`          | `{id}` | `{ok}` |
| `GET`  | `/api/autopilot/list`          | — | `{jobs}` |

---

## Auto-pilot mode

The "Full Auto Pilot" toggle in the left rail of the studio kicks off a recurring cron job:

1. Pick a sub-topic from your niche, biased toward live trending.
2. Generate a script (LLM).
3. Generate voice over (TTS).
4. Generate or stitch video scenes.
5. Generate the SEO pack.
6. Upload to every connected & selected channel — in parallel.
7. Re-tick on the cron schedule (e.g., `0 9,13,19 * * *` for 3 videos/day).

In-process (`node-cron`) is fine for a single VPS. For a horizontally scalable setup, swap `services/scheduler.js` for **BullMQ + Redis** — the API surface is small enough to migrate in an afternoon.

---

## Production deployment notes

- **Worker separation.** Render jobs are CPU/GPU heavy. Run the API on a small VM and offload `services/video.js` calls to a queue + worker pool.
- **Rate limits.** Each platform has its own. Build a per-channel token-bucket: YouTube ~6 uploads/day, TikTok ~10/day for unaudited apps, etc.
- **Token refresh.** All providers issue refresh tokens. Store them encrypted in a real DB (`auth.js` currently uses an in-memory `Map`); refresh proactively before they expire.
- **Idempotency.** Send a unique `client_request_id` per publish so retries don't double-post.
- **Compliance.** Read each platform's automation policy. YouTube prohibits "spammy, repetitive, or low-quality content" — auto-pilot users must still follow community guidelines.

---

## What's mocked today

Until you fill in the keys above, these run on deterministic fakes (so the UI is always green):

- Script generation → templated mock script.
- SEO generation → template-driven title/desc/hashtags pulled from the static trending dataset.
- Trending feeds → static lists per platform, lightly shuffled on refresh.
- TTS / video render → instant return, no actual MP4 produced.
- Channel connect → fake popup, marks the channel "connected" with a placeholder handle.
- Publish → ~1s pretend upload, returns a `mock_*` URL.
- Autopilot → adds scheduled rows to the queue UI but does not actually run.

Every mock branch is gated behind an `if (!process.env.SOMETHING)` check, so you can graduate one platform at a time.

---

## Repo layout

```
.
├── index.html              # landing page (now links to automate.html)
├── generate.html           # text-to-image / text-to-video studio
├── automate.html           # NEW — auto-publish studio
├── css/
│   ├── style.css
│   ├── generate.css
│   └── automate.css        # NEW — studio styles
├── js/
│   ├── main.js
│   ├── generate.js
│   └── automate.js         # NEW — studio logic + AuraAPI client
├── server/                 # NEW — backend scaffold
│   ├── index.js
│   ├── package.json
│   ├── .env.example
│   ├── routes/{script,seo,trending,auth,render,publish,autopilot}.js
│   └── services/{llm,trends,video,youtube,meta,tiktok,x,linkedin,pinterest,scheduler}.js
└── AUTOMATION.md           # this file
```
