/**
 * Trending feeds — pulls live trending tags per platform.
 *
 * Free / paid options:
 *   - YouTube:   YouTube Data API videos.list?chart=mostPopular  → derive tags
 *   - TikTok:    Creative Center (no public API; use RapidAPI "TikTok Trending Hashtags")
 *   - Instagram: No official trends API; use RapidAPI/Apify or scrape Explore via Graph API
 *   - X:         GET /2/trends/by/woeid (paid tier required as of 2024+)
 *   - Google:    SerpAPI google_trends_trending_now or pytrends bridge
 *
 * Falls back to a static mock dataset so the frontend always renders.
 */

const MOCK = {
  youtube: [
    { tag: '#shorts',        vol: '24M' }, { tag: '#viral',     vol: '18M' },
    { tag: '#ai',            vol: '12M' }, { tag: '#tutorial',  vol: '9M'  },
    { tag: '#productivity',  vol: '7M'  }, { tag: '#chatgpt',   vol: '6M'  },
    { tag: '#tech',          vol: '5M'  }, { tag: '#explainer', vol: '4M'  },
    { tag: '#howto',         vol: '4M'  }, { tag: '#trending2026',vol:'3M' }
  ],
  tiktok: [
    { tag: '#fyp',           vol: '480M' }, { tag: '#foryou',     vol: '320M' },
    { tag: '#viralvideo',    vol: '210M' }, { tag: '#tiktoktrend', vol: '180M' },
    { tag: '#aitools',       vol: '92M'  }, { tag: '#lifehack',   vol: '78M'  },
    { tag: '#contentcreator',vol: '66M'  }, { tag: '#duet',       vol: '54M'  },
    { tag: '#asmr',          vol: '49M'  }, { tag: '#satisfying', vol: '42M'  }
  ],
  instagram: [
    { tag: '#reels',          vol: '95M' }, { tag: '#instagood',     vol: '88M' },
    { tag: '#explore',        vol: '72M' }, { tag: '#reelsinstagram',vol: '64M' },
    { tag: '#viralreels',     vol: '58M' }, { tag: '#aesthetic',     vol: '46M' },
    { tag: '#motivation',     vol: '38M' }, { tag: '#trending',      vol: '34M' },
    { tag: '#explorepage',    vol: '29M' }, { tag: '#contentcreator',vol: '22M' }
  ],
  x: [
    { tag: '#AI',           vol: '4.2M' }, { tag: '#TechTwitter',   vol: '1.8M' },
    { tag: '#BuildInPublic',vol: '920K' }, { tag: '#Productivity',  vol: '680K' },
    { tag: '#ChatGPT',      vol: '540K' }, { tag: '#OpenAI',        vol: '420K' },
    { tag: '#StartupLife',  vol: '380K' }, { tag: '#Coding',        vol: '290K' },
    { tag: '#WebDev',       vol: '240K' }, { tag: '#NoCode',        vol: '180K' }
  ],
  google: [
    { tag: 'AI tools 2026',           vol: 'Hot' },
    { tag: 'best chatgpt prompt',     vol: 'Hot' },
    { tag: 'how to make ai video',    vol: 'Rising' },
    { tag: 'youtube automation',      vol: 'Rising' },
    { tag: 'sora 2 release',          vol: 'Hot' },
    { tag: 'faceless youtube channel',vol: 'Hot' },
    { tag: 'tiktok algorithm',        vol: 'Rising' },
    { tag: 'passive income online',   vol: 'Hot' },
    { tag: 'midjourney v7',           vol: 'Rising' },
    { tag: 'gemini 2 vs gpt 5',       vol: 'Hot' }
  ]
};

// Light in-memory cache (15 min)
const cache = new Map(); // platform -> { at, items }
const TTL = 15 * 60 * 1000;

export async function getTrending(platform) {
  const c = cache.get(platform);
  if (c && Date.now() - c.at < TTL) return c.items;

  let items = null;
  try {
    if (platform === 'youtube' && process.env.YOUTUBE_CLIENT_ID) {
      items = await fetchYoutubeTrends();
    } else if (platform === 'google' && process.env.SERPAPI_KEY) {
      items = await fetchGoogleTrends();
    } else if ((platform === 'tiktok' || platform === 'instagram' || platform === 'x') && process.env.RAPIDAPI_KEY) {
      items = await fetchRapidApiTrends(platform);
    }
  } catch (err) {
    console.warn('[trends] live fetch failed for', platform, '→', err.message);
  }

  if (!items || !items.length) items = MOCK[platform] || MOCK.youtube;
  cache.set(platform, { at: Date.now(), items });
  return items;
}

// ---------- TODO: real fetchers ----------
async function fetchYoutubeTrends() {
  // Use googleapis youtube.videos.list({ chart:'mostPopular', regionCode:'US', maxResults:25 })
  // Then aggregate `snippet.tags` and rank by frequency.
  // Returning null → caller falls back to mock.
  return null;
}

async function fetchGoogleTrends() {
  // SerpAPI: https://serpapi.com/google-trends-trending-now
  // const r = await fetch(`https://serpapi.com/search.json?engine=google_trends_trending_now&api_key=${process.env.SERPAPI_KEY}`);
  // const j = await r.json();
  // return j.trending_searches.map(t => ({ tag: t.query, vol: t.formattedTraffic || 'Hot' }));
  return null;
}

async function fetchRapidApiTrends(platform) {
  // Many community APIs on RapidAPI. Example endpoint pattern:
  // https://tiktok-trending.p.rapidapi.com/hashtags
  // Set X-RapidAPI-Key + X-RapidAPI-Host headers.
  return null;
}
