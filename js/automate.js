/* ==================================================
   AURA AI — AUTO-PUBLISH STUDIO LOGIC
   ==================================================
   Frontend prototype with full mock pipeline.
   When server/ is running it will call the real
   backend endpoints automatically.
   ================================================== */

// =========================================================
// 0. API CLIENT  —  swaps to real backend if available
// =========================================================
const AuraAPI = {
  base: '/api',
  available: false,

  async probe() {
    try {
      const r = await fetch(this.base + '/health', { method: 'GET' });
      this.available = r.ok;
    } catch (_) { this.available = false; }
    return this.available;
  },

  async post(path, body) {
    if (!this.available) return null;
    try {
      const r = await fetch(this.base + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {})
      });
      if (!r.ok) return null;
      return await r.json();
    } catch (_) { return null; }
  },

  async get(path) {
    if (!this.available) return null;
    try {
      const r = await fetch(this.base + path);
      if (!r.ok) return null;
      return await r.json();
    } catch (_) { return null; }
  }
};

// =========================================================
// 1. STATE
// =========================================================
const state = {
  step: 1,
  format: 'shorts',           // shorts | long | square
  topic: '',
  language: 'English (US)',
  script: '',
  voice: 'aria',
  music: 'upbeat',
  visualStyle: 'cinematic',
  subs: 'auto-bouncy',
  pacing: 'Fast cuts (TikTok)',
  watermark: 'None',
  seo: {
    title: '',
    titleVariants: [],
    desc: '',
    hashtags: [],
    tags: [],
    thumb: '',
    pinned: ''
  },
  trendingPlatform: 'youtube',
  scheduleMode: 'now',
  channels: {},               // id -> {connected, selected, account}
  perChannel: {
    caption: false,
    translate: false,
    thumbnail: false,
    shorts: true
  },
  queue: [],
  credits: 500
};

// =========================================================
// 2. STATIC DATA
// =========================================================
const VOICES = [
  { id: 'aria',    name: 'Aria',    desc: 'Female · Warm US',     letter: 'A' },
  { id: 'liam',    name: 'Liam',    desc: 'Male · Confident US',  letter: 'L' },
  { id: 'maya',    name: 'Maya',    desc: 'Female · Friendly UK', letter: 'M' },
  { id: 'rio',     name: 'Rio',     desc: 'Male · Energetic',     letter: 'R' },
  { id: 'noor',    name: 'Noor',    desc: 'Female · Hindi',       letter: 'N' },
  { id: 'kenji',   name: 'Kenji',   desc: 'Male · JP narrator',   letter: 'K' },
  { id: 'sofia',   name: 'Sofia',   desc: 'Female · ES vibrant',  letter: 'S' },
  { id: 'omar',    name: 'Omar',    desc: 'Male · Arabic deep',   letter: 'O' }
];

const CHANNELS = [
  { id: 'youtube',         name: 'YouTube',         desc: 'Long-form videos', icon: 'fa-brands fa-youtube',    klass: 'icon-yt' },
  { id: 'youtube_shorts',  name: 'YouTube Shorts',  desc: 'Vertical 60s',     icon: 'fa-solid fa-mobile-screen-button', klass: 'icon-yts' },
  { id: 'tiktok',          name: 'TikTok',          desc: 'For You feed',     icon: 'fa-brands fa-tiktok',     klass: 'icon-tt' },
  { id: 'instagram',       name: 'Instagram Reels', desc: 'Reels + Feed',     icon: 'fa-brands fa-instagram',  klass: 'icon-ig' },
  { id: 'facebook',        name: 'Facebook',        desc: 'Page + Reels',     icon: 'fa-brands fa-facebook-f', klass: 'icon-fb' },
  { id: 'x',               name: 'X (Twitter)',     desc: 'Video tweet',      icon: 'fa-brands fa-x-twitter',  klass: 'icon-x'  },
  { id: 'linkedin',        name: 'LinkedIn',        desc: 'Pro feed',         icon: 'fa-brands fa-linkedin-in', klass: 'icon-li' },
  { id: 'pinterest',       name: 'Pinterest',       desc: 'Idea pins',        icon: 'fa-brands fa-pinterest-p', klass: 'icon-pi' }
];

// Mock trending datasets (replace with /api/trending in backend)
const TRENDING = {
  youtube: [
    { tag: '#shorts',           vol: '24M' },
    { tag: '#viral',            vol: '18M' },
    { tag: '#ai',               vol: '12M' },
    { tag: '#tutorial',         vol: '9M'  },
    { tag: '#productivity',     vol: '7M'  },
    { tag: '#chatgpt',          vol: '6M'  },
    { tag: '#tech',             vol: '5M'  },
    { tag: '#explainer',        vol: '4M'  },
    { tag: '#howto',            vol: '4M'  },
    { tag: '#trending2026',     vol: '3M'  }
  ],
  tiktok: [
    { tag: '#fyp',              vol: '480M' },
    { tag: '#foryou',           vol: '320M' },
    { tag: '#viralvideo',       vol: '210M' },
    { tag: '#tiktoktrend',      vol: '180M' },
    { tag: '#aitools',          vol: '92M'  },
    { tag: '#lifehack',         vol: '78M'  },
    { tag: '#contentcreator',   vol: '66M'  },
    { tag: '#duet',             vol: '54M'  },
    { tag: '#asmr',             vol: '49M'  },
    { tag: '#satisfying',       vol: '42M'  }
  ],
  instagram: [
    { tag: '#reels',            vol: '95M' },
    { tag: '#instagood',        vol: '88M' },
    { tag: '#explore',          vol: '72M' },
    { tag: '#reelsinstagram',   vol: '64M' },
    { tag: '#viralreels',       vol: '58M' },
    { tag: '#aesthetic',        vol: '46M' },
    { tag: '#motivation',       vol: '38M' },
    { tag: '#trending',         vol: '34M' },
    { tag: '#explorepage',      vol: '29M' },
    { tag: '#contentcreator',   vol: '22M' }
  ],
  x: [
    { tag: '#AI',               vol: '4.2M' },
    { tag: '#TechTwitter',      vol: '1.8M' },
    { tag: '#BuildInPublic',    vol: '920K' },
    { tag: '#Productivity',     vol: '680K' },
    { tag: '#ChatGPT',          vol: '540K' },
    { tag: '#OpenAI',           vol: '420K' },
    { tag: '#StartupLife',      vol: '380K' },
    { tag: '#Coding',           vol: '290K' },
    { tag: '#WebDev',           vol: '240K' },
    { tag: '#NoCode',           vol: '180K' }
  ],
  google: [
    { tag: 'AI tools 2026',     vol: 'Hot' },
    { tag: 'best chatgpt prompt', vol: 'Hot' },
    { tag: 'how to make ai video', vol: 'Rising' },
    { tag: 'youtube automation', vol: 'Rising' },
    { tag: 'sora 2 release',    vol: 'Hot' },
    { tag: 'faceless youtube channel', vol: 'Hot' },
    { tag: 'tiktok algorithm',  vol: 'Rising' },
    { tag: 'passive income online', vol: 'Hot' },
    { tag: 'midjourney v7',     vol: 'Rising' },
    { tag: 'gemini 2 vs gpt 5', vol: 'Hot' }
  ]
};

const TITLE_TEMPLATES = [
  '{n} {topic} Hacks That Will BLOW Your Mind in 2026',
  'I Tried {topic} for 30 Days — Here\'s What Happened',
  'The {topic} Secret Nobody Is Telling You',
  'Why Everyone Is Switching to {topic} (You Should Too)',
  '{topic}: Beginner to Pro in Under 60 Seconds',
  'STOP Doing {topic} Wrong — Do This Instead',
  '5 {topic} Tools That Feel Illegal to Know',
  'How {topic} Made Me $10K/Month (Step by Step)',
  '{topic} Tutorial — Even a Kid Can Do This',
  'The {topic} Trend Going VIRAL Right Now'
];

const DESC_TEMPLATE = `🚀 {hook}

In this video you'll learn:
✅ {b1}
✅ {b2}
✅ {b3}

📌 Drop a comment if you want a Part 2!
🔔 Subscribe for daily {topic} content.

⏱️ Timestamps:
0:00 Intro
0:15 The big idea
0:45 Step-by-step
2:30 Pro tip
3:00 Wrap up

🔗 Resources & links: (in pinned comment)

#shorts #viral #{topicTag}

────────────────────────
Tags: {tagList}
────────────────────────
Made with AuraAI · github.com/aura-ai`;

// =========================================================
// 3. INIT
// =========================================================
document.addEventListener('DOMContentLoaded', async () => {
  await AuraAPI.probe();
  if (AuraAPI.available) console.log('✅ Aura backend detected — using real APIs');
  else console.log('🧪 Aura backend not running — using mock pipeline');

  initStepper();
  initStep1();
  initStep2();
  initStep3();
  initStep4();
  initStep5();
  initAutopilot();
  initPublishModal();
  initPreviewTabs();
  refreshTrending();
  updatePreview();
  updateStats();
});

// =========================================================
// 4. STEPPER
// =========================================================
function initStepper() {
  document.querySelectorAll('.step-item').forEach(btn => {
    btn.addEventListener('click', () => goToStep(parseInt(btn.dataset.step)));
  });
  document.querySelectorAll('[data-next]').forEach(b => {
    b.addEventListener('click', () => goToStep(parseInt(b.dataset.next)));
  });
  document.querySelectorAll('[data-prev]').forEach(b => {
    b.addEventListener('click', () => goToStep(parseInt(b.dataset.prev)));
  });
}
function goToStep(n) {
  state.step = n;
  document.querySelectorAll('.step-item').forEach(b => {
    const num = parseInt(b.dataset.step);
    b.classList.toggle('active', num === n);
    b.classList.toggle('completed', num < n);
  });
  document.querySelectorAll('.studio-step').forEach(s => {
    s.classList.toggle('hidden', parseInt(s.dataset.step) !== n);
  });
  document.querySelector('.studio-main').scrollTo({ top: 0, behavior: 'smooth' });
}

// =========================================================
// 5. STEP 1 — SCRIPT
// =========================================================
function initStep1() {
  const topic = document.getElementById('topic');
  const lang  = document.getElementById('language');
  const script = document.getElementById('script');

  topic.addEventListener('input', () => { state.topic = topic.value; updatePreview(); });
  lang.addEventListener('change',  () => { state.language = lang.value; });
  script.addEventListener('input', () => {
    state.script = script.value;
    const words = script.value.trim().split(/\s+/).filter(Boolean).length;
    document.getElementById('script-words').textContent = words;
    document.getElementById('duration-est').textContent = Math.round(words / 2.5) + 's';
  });

  document.getElementById('ai-script-btn').addEventListener('click', aiWriteScript);

  document.querySelectorAll('.format-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.format-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      state.format = btn.dataset.format;
      updatePreview();
    });
  });
}

async function aiWriteScript() {
  const topic = document.getElementById('topic').value.trim();
  if (!topic) { toast('Enter a topic first', 'error'); shake(document.getElementById('topic')); return; }

  const btn = document.getElementById('ai-script-btn');
  const original = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Writing…';
  btn.disabled = true;

  // Try real API
  let scriptText = null;
  if (AuraAPI.available) {
    const res = await AuraAPI.post('/script', { topic, language: state.language, format: state.format });
    if (res && res.script) scriptText = res.script;
  }

  // Fallback mock
  if (!scriptText) {
    await new Promise(r => setTimeout(r, 1200));
    scriptText = mockScript(topic, state.format);
  }

  document.getElementById('script').value = scriptText;
  state.script = scriptText;
  document.getElementById('script').dispatchEvent(new Event('input'));

  btn.innerHTML = original;
  btn.disabled = false;
  toast('✨ Script generated!');
}

function mockScript(topic, format) {
  if (format === 'shorts') {
    return `Did you know most people are doing ${topic} completely wrong?

In the next 30 seconds I'll show you 3 hacks that will change everything.

Hack #1 — Stop wasting time on the basics. Use this instead.
Hack #2 — This one tool does it all in 2 clicks.
Hack #3 — The secret pros never share — automate it.

Try it today. Follow for more ${topic} tips daily!`;
  }
  if (format === 'long') {
    return `Welcome back to the channel. Today we're diving deep into ${topic} — and by the end of this video you'll know exactly what to do, what to avoid, and how to get results faster than 99% of people out there.

Let's start with the fundamentals. ${topic} is changing rapidly in 2026, and the old rules no longer apply...

[Section 1] The Foundation — what you must understand first.
[Section 2] The 3 Biggest Mistakes Beginners Make.
[Section 3] The Step-by-Step System I Use.
[Section 4] Tools, Resources & Free Templates.
[Section 5] What's Next — your action plan for this week.

If this helps, smash that like button, subscribe, and hit the bell for more.`;
  }
  return `${topic} — explained in 60 seconds.\n\nHere's everything you need to know, fast.`;
}

// =========================================================
// 6. STEP 2 — VOICE & STYLE
// =========================================================
function initStep2() {
  const grid = document.getElementById('voice-grid');
  grid.innerHTML = VOICES.map(v => `
    <div class="voice-card ${v.id === state.voice ? 'active' : ''}" data-voice="${v.id}">
      <div class="voice-avatar">${v.letter}</div>
      <div class="voice-info">
        <strong>${v.name}</strong>
        <small>${v.desc}</small>
      </div>
      <button class="voice-play" title="Preview"><i class="fa-solid fa-play"></i></button>
    </div>
  `).join('');

  grid.querySelectorAll('.voice-card').forEach(card => {
    card.addEventListener('click', () => {
      grid.querySelectorAll('.voice-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
      state.voice = card.dataset.voice;
    });
  });
  grid.querySelectorAll('.voice-play').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      btn.innerHTML = '<i class="fa-solid fa-volume-high"></i>';
      setTimeout(() => btn.innerHTML = '<i class="fa-solid fa-play"></i>', 1200);
    });
  });

  ['music', 'visual-style', 'subs', 'pacing', 'watermark'].forEach(id => {
    const el = document.getElementById(id);
    if (el) el.addEventListener('change', () => {
      const key = id.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
      state[key === 'visualStyle' ? 'visualStyle' : key] = el.value;
    });
  });
}

// =========================================================
// 7. STEP 3 — AUTO SEO + TRENDING
// =========================================================
function initStep3() {
  // Trending tabs
  document.querySelectorAll('.trend-tab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.trend-tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      state.trendingPlatform = t.dataset.platform;
      refreshTrending();
    });
  });
  document.getElementById('refresh-trends').addEventListener('click', () => {
    refreshTrending(true);
    toast('🔥 Latest trends loaded');
  });

  document.getElementById('seo-generate').addEventListener('click', generateSEO);

  // SEO regenerate buttons
  document.querySelectorAll('[data-regen]').forEach(b => {
    b.addEventListener('click', () => regenerateField(b.dataset.regen));
  });

  // Live update preview when title/desc change
  document.getElementById('seo-title').addEventListener('input', e => {
    state.seo.title = e.target.value;
    document.getElementById('title-len').textContent = e.target.value.length + '/100';
    updatePreview();
  });
  document.getElementById('seo-desc').addEventListener('input', e => {
    state.seo.desc = e.target.value;
    document.getElementById('desc-len').textContent = e.target.value.length + '/5000';
  });
  document.getElementById('seo-thumb').addEventListener('input', e => {
    state.seo.thumb = e.target.value;
    document.getElementById('preview-thumb-text').textContent = e.target.value || 'YOUR HOOK';
  });
  document.getElementById('seo-pinned').addEventListener('input', e => {
    state.seo.pinned = e.target.value;
  });
}

async function refreshTrending(forceRefresh) {
  const list = document.getElementById('trending-list');
  list.innerHTML = '<div class="muted" style="font-size:12px;padding:6px;">Loading…</div>';

  let data = null;
  if (AuraAPI.available) {
    data = await AuraAPI.get('/trending?platform=' + state.trendingPlatform);
  }
  if (!data || !data.items) {
    await new Promise(r => setTimeout(r, forceRefresh ? 500 : 200));
    // Mock: shuffle a bit on refresh
    const base = TRENDING[state.trendingPlatform] || [];
    data = { items: forceRefresh ? [...base].sort(() => Math.random() - 0.5) : base };
  }

  list.innerHTML = data.items.map((t, i) => `
    <button class="trend-pill" data-tag="${escapeAttr(t.tag)}">
      <span class="trend-rank">${i+1}</span>
      <span>${t.tag}</span>
      <span class="trend-vol">${t.vol}</span>
    </button>
  `).join('');

  list.querySelectorAll('.trend-pill').forEach(p => {
    p.addEventListener('click', () => {
      const tag = p.dataset.tag.replace(/^#/, '');
      addChip('hashtags-box', tag);
      state.seo.hashtags = readChips('hashtags-box');
      document.getElementById('hash-count').textContent = state.seo.hashtags.length;
      updatePreview();
    });
  });
}

async function generateSEO() {
  const topic = state.topic || guessTopicFromScript() || 'AI tools';
  if (!topic) { toast('Enter a topic or script first', 'error'); return; }

  const btn = document.getElementById('seo-generate');
  const original = btn.innerHTML;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generating…';
  btn.disabled = true;

  let pack = null;
  if (AuraAPI.available) {
    pack = await AuraAPI.post('/seo', {
      topic, script: state.script, language: state.language,
      platform: state.trendingPlatform, format: state.format
    });
  }
  if (!pack) {
    await new Promise(r => setTimeout(r, 1100));
    pack = mockSEO(topic);
  }

  // Apply
  state.seo = { ...state.seo, ...pack };
  document.getElementById('seo-title').value = pack.title;
  document.getElementById('seo-desc').value  = pack.desc;
  document.getElementById('seo-thumb').value = pack.thumb;
  document.getElementById('seo-pinned').value = pack.pinned;
  document.getElementById('title-len').textContent = pack.title.length + '/100';
  document.getElementById('desc-len').textContent  = pack.desc.length + '/5000';

  renderChips('hashtags-box', pack.hashtags);
  renderChips('tags-box', pack.tags);
  document.getElementById('hash-count').textContent = pack.hashtags.length;
  document.getElementById('tag-count').textContent  = pack.tags.length;

  // Title variants
  const vBox = document.getElementById('title-variants');
  vBox.innerHTML = pack.titleVariants.slice(0, 4).map(t => `<div class="seo-variant">${escapeHtml(t)}</div>`).join('');
  vBox.querySelectorAll('.seo-variant').forEach(v => {
    v.addEventListener('click', () => {
      document.getElementById('seo-title').value = v.textContent;
      state.seo.title = v.textContent;
      document.getElementById('seo-title').dispatchEvent(new Event('input'));
    });
  });

  updatePreview();
  btn.innerHTML = original;
  btn.disabled = false;
  toast('✨ SEO pack generated using ' + state.trendingPlatform + ' trends');
}

function regenerateField(field) {
  const topic = state.topic || guessTopicFromScript() || 'AI tools';
  const pack = mockSEO(topic);
  if (field === 'title') {
    document.getElementById('seo-title').value = pack.title;
    const vBox = document.getElementById('title-variants');
    vBox.innerHTML = pack.titleVariants.slice(0, 4).map(t => `<div class="seo-variant">${escapeHtml(t)}</div>`).join('');
    vBox.querySelectorAll('.seo-variant').forEach(v => {
      v.addEventListener('click', () => {
        document.getElementById('seo-title').value = v.textContent;
        state.seo.title = v.textContent;
        document.getElementById('seo-title').dispatchEvent(new Event('input'));
      });
    });
    state.seo.title = pack.title;
    document.getElementById('seo-title').dispatchEvent(new Event('input'));
  }
  if (field === 'desc')      { document.getElementById('seo-desc').value = pack.desc; state.seo.desc = pack.desc; }
  if (field === 'hashtags')  { renderChips('hashtags-box', pack.hashtags); document.getElementById('hash-count').textContent = pack.hashtags.length; state.seo.hashtags = pack.hashtags; updatePreview(); }
  if (field === 'tags')      { renderChips('tags-box', pack.tags); document.getElementById('tag-count').textContent = pack.tags.length; state.seo.tags = pack.tags; }
  if (field === 'thumb')     { document.getElementById('seo-thumb').value = pack.thumb; state.seo.thumb = pack.thumb; document.getElementById('preview-thumb-text').textContent = pack.thumb; }
}

function mockSEO(topic) {
  const topicTag = topic.toLowerCase().replace(/[^a-z0-9]/g, '');
  const titleVariants = TITLE_TEMPLATES.map(t =>
    t.replace('{n}', String(Math.floor(Math.random() * 6) + 5))
     .replace('{topic}', titleCase(topic))
  );
  const title = titleVariants[Math.floor(Math.random() * 3)];

  // Pull trending hashtags from current platform plus topic-derived
  const trend = TRENDING[state.trendingPlatform] || TRENDING.youtube;
  const trending = trend.slice(0, 6).map(t => t.tag.replace(/^#/, ''));
  const niche = [topicTag, topicTag + 'tips', topicTag + '2026', topicTag + 'tutorial', 'howto', 'explained', 'viral', 'shorts'];
  const hashtags = uniq([...trending, ...niche]).slice(0, 12);

  const tags = uniq([
    topic, topic + ' tutorial', topic + ' tips', topic + ' 2026',
    topic + ' for beginners', 'how to ' + topic, 'best ' + topic,
    topic + ' explained', topic + ' guide', topic + ' hacks',
    'ai tools', 'productivity', 'tech', 'shorts', 'viral'
  ]).slice(0, 15);

  const desc = DESC_TEMPLATE
    .replace('{hook}', title)
    .replace('{b1}', 'The #1 mistake everyone is making with ' + topic)
    .replace('{b2}', '3 free tools that automate the boring parts')
    .replace('{b3}', 'A step-by-step playbook you can copy in 10 minutes')
    .replace(/{topic}/g, topic)
    .replace('{topicTag}', topicTag)
    .replace('{tagList}', tags.join(', '));

  const thumb = pick([
    'YOU NEED THIS',
    'NOBODY KNOWS',
    'AI HACK 2026',
    'STOP DOING THIS',
    'GAME CHANGER',
    titleCase(topic).toUpperCase()
  ]);

  const pinned = `Pin 📌 — Try this for 7 days and let me know your results below 👇\n\nFree resource: aura.ai/${topicTag}`;

  return { title, titleVariants, desc, hashtags, tags, thumb, pinned };
}

function guessTopicFromScript() {
  if (!state.script) return '';
  return state.script.split(/[.!?\n]/)[0].split(' ').slice(0, 4).join(' ');
}

// =========================================================
// 8. STEP 4 — CHANNELS
// =========================================================
function initStep4() {
  // Initialize channel state
  CHANNELS.forEach(c => {
    if (!state.channels[c.id]) state.channels[c.id] = { connected: false, selected: false, account: null };
  });
  renderChannels();

  ['per-channel-caption', 'auto-translate', 'auto-thumbnail', 'auto-shorts'].forEach(id => {
    const el = document.getElementById(id);
    el.addEventListener('change', () => {
      const map = { 'per-channel-caption': 'caption', 'auto-translate': 'translate', 'auto-thumbnail': 'thumbnail', 'auto-shorts': 'shorts' };
      state.perChannel[map[id]] = el.checked;
    });
  });
}

function renderChannels() {
  const grid = document.getElementById('channels-grid');
  grid.innerHTML = CHANNELS.map(c => {
    const s = state.channels[c.id];
    return `
      <div class="channel-card ${s.connected ? 'connected' : ''} ${s.selected ? 'selected' : ''}" data-id="${c.id}">
        <div class="channel-head">
          <div class="channel-icon ${c.klass}"><i class="${c.icon}"></i></div>
          <div class="channel-name">
            <strong>${c.name}</strong>
            <small>${s.connected ? '@' + (s.account || c.id) : c.desc}</small>
          </div>
          <span class="channel-status">${s.connected ? 'Connected' : 'Not linked'}</span>
        </div>
        <div class="channel-actions">
          <button class="connect-btn" data-act="connect">
            <i class="fa-solid fa-link"></i> Connect
          </button>
          <button data-act="disconnect" ${s.connected ? '' : 'style="display:none;"'}>
            <i class="fa-solid fa-unlink"></i> Disconnect
          </button>
          <button data-act="settings" ${s.connected ? '' : 'style="display:none;"'}>
            <i class="fa-solid fa-gear"></i>
          </button>
        </div>
        <div class="channel-toggle" ${s.connected ? '' : 'style="display:none;"'}>
          <span>Publish here</span>
          <label class="switch">
            <input type="checkbox" data-act="toggle" ${s.selected ? 'checked' : ''}>
            <span class="switch-slider"></span>
          </label>
        </div>
      </div>
    `;
  }).join('');

  grid.querySelectorAll('.channel-card').forEach(card => {
    const id = card.dataset.id;
    card.querySelector('[data-act="connect"]').addEventListener('click', e => { e.stopPropagation(); connectChannel(id); });
    const dis = card.querySelector('[data-act="disconnect"]');
    if (dis) dis.addEventListener('click', e => { e.stopPropagation(); disconnectChannel(id); });
    const tog = card.querySelector('[data-act="toggle"]');
    if (tog) tog.addEventListener('change', e => {
      state.channels[id].selected = e.target.checked;
      card.classList.toggle('selected', e.target.checked);
      updateStats();
    });
  });
}

async function connectChannel(id) {
  // In real backend, this opens OAuth popup → redirects to /auth/{id}/callback
  if (AuraAPI.available) {
    const res = await AuraAPI.post('/auth/start', { provider: id });
    if (res && res.url) {
      const popup = window.open(res.url, '_blank', 'width=600,height=700');
      // Poll for completion
      const poll = setInterval(async () => {
        const status = await AuraAPI.get('/auth/status?provider=' + id);
        if (status && status.connected) {
          clearInterval(poll);
          state.channels[id] = { connected: true, selected: true, account: status.account };
          renderChannels();
          updateStats();
          if (popup) popup.close();
          toast('✅ ' + id + ' connected');
        }
      }, 1500);
      return;
    }
  }

  // Mock OAuth
  toast('🔐 Opening OAuth for ' + id + '… (mock)');
  await new Promise(r => setTimeout(r, 900));
  state.channels[id] = {
    connected: true,
    selected: true,
    account: 'your_' + id + '_handle'
  };
  renderChannels();
  updateStats();
  toast('✅ ' + CHANNELS.find(c => c.id === id).name + ' connected (mock)');
}

function disconnectChannel(id) {
  state.channels[id] = { connected: false, selected: false, account: null };
  renderChannels();
  updateStats();
}

// =========================================================
// 9. STEP 5 — SCHEDULE
// =========================================================
function initStep5() {
  document.querySelectorAll('.sched-card').forEach(c => {
    c.addEventListener('click', () => {
      document.querySelectorAll('.sched-card').forEach(x => x.classList.remove('active'));
      c.classList.add('active');
      state.scheduleMode = c.dataset.mode;
      document.getElementById('sched-detail-custom').style.display     = state.scheduleMode === 'custom' ? 'block' : 'none';
      document.getElementById('sched-detail-recurring').style.display  = state.scheduleMode === 'recurring' ? 'block' : 'none';
      updateSummary();
    });
  });
  document.getElementById('publish-btn').addEventListener('click', publish);
  ['sched-date', 'sched-time', 'rec-freq', 'rec-slots', 'rec-source'].forEach(id => {
    document.getElementById(id).addEventListener('change', updateSummary);
  });
  updateSummary();

  // Queue tabs
  document.querySelectorAll('.queue-tab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.queue-tab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
      renderQueue(t.dataset.q);
    });
  });
}

function updateSummary() {
  const selected = Object.entries(state.channels).filter(([_, v]) => v.selected).map(([k]) => CHANNELS.find(c => c.id === k).name);
  const channelsTxt = selected.length ? selected.join(', ') : 'None';
  let when = 'immediately after rendering';
  if (state.scheduleMode === 'best')      when = 'at the AI-predicted best time today';
  if (state.scheduleMode === 'custom')    when = 'on ' + (document.getElementById('sched-date').value || '—') + ' at ' + (document.getElementById('sched-time').value || '—');
  if (state.scheduleMode === 'recurring') when = 'recurring · ' + document.getElementById('rec-freq').value + 'x daily at ' + document.getElementById('rec-slots').value;

  document.getElementById('publish-summary').innerHTML = `
    <strong>📦 Summary</strong><br>
    Format: <strong>${state.format}</strong> · Voice: <strong>${VOICES.find(v => v.id === state.voice).name}</strong> · Style: <strong>${state.visualStyle}</strong><br>
    Publishing to: <strong>${channelsTxt}</strong><br>
    When: <strong>${when}</strong>
  `;
}

// =========================================================
// 10. PUBLISH PIPELINE
// =========================================================
async function publish() {
  if (!state.script.trim() && !state.topic.trim()) {
    toast('Add a topic or script first', 'error');
    goToStep(1);
    return;
  }
  const selected = CHANNELS.filter(c => state.channels[c.id]?.selected);
  if (selected.length === 0) {
    toast('Connect & select at least one channel', 'error');
    goToStep(4);
    return;
  }
  if (!state.seo.title) {
    toast('Generate SEO pack first', 'error');
    goToStep(3);
    return;
  }

  // Build pipeline
  const steps = [
    { key: 'script', label: 'AI script & voiceover',    detail: VOICES.find(v => v.id === state.voice).name + ' · ' + state.language },
    { key: 'video',  label: 'Render video scenes',      detail: state.visualStyle + ' · ' + (state.format === 'long' ? '16:9' : state.format === 'square' ? '1:1' : '9:16') },
    { key: 'subs',   label: 'Burn subtitles & music',   detail: state.subs + ' · ' + state.music },
    ...selected.map(c => ({ key: 'upload-' + c.id, label: 'Upload to ' + c.name, detail: '@' + state.channels[c.id].account, channel: c }))
  ];

  openPublishModal(steps);
  await runPipeline(steps);
}

function openPublishModal(steps) {
  const modal = document.getElementById('publish-modal');
  const list = document.getElementById('publish-pipeline');
  list.innerHTML = steps.map((s, i) => `
    <div class="pipeline-step" data-step="${i}">
      <div class="pipe-icon"><i class="fa-solid fa-circle"></i></div>
      <div class="pipe-info">
        <strong>${s.label}</strong>
        <small>${s.detail}</small>
      </div>
      <span class="pipe-link" style="display:none;"></span>
    </div>
  `).join('');
  document.getElementById('publish-modal-actions').style.display = 'none';
  document.getElementById('publish-modal-title').innerHTML = '<i class="fa-solid fa-rocket"></i> Publishing…';
  document.getElementById('publish-modal-sub').textContent = 'Generating video and uploading to selected channels';
  modal.classList.remove('hidden');
}

async function runPipeline(steps) {
  let allOk = true;
  for (let i = 0; i < steps.length; i++) {
    const el = document.querySelector(`.pipeline-step[data-step="${i}"]`);
    el.classList.add('active');
    el.querySelector('.pipe-icon i').className = 'fa-solid fa-spinner fa-spin';

    let ok = true;
    let url = null;

    // Real backend
    if (AuraAPI.available) {
      if (steps[i].key === 'script') {
        const r = await AuraAPI.post('/render/script', { script: state.script, voice: state.voice, language: state.language });
        ok = r && r.ok;
      } else if (steps[i].key === 'video') {
        const r = await AuraAPI.post('/render/video', { format: state.format, style: state.visualStyle, music: state.music });
        ok = r && r.ok;
      } else if (steps[i].key === 'subs') {
        const r = await AuraAPI.post('/render/finalize', { subs: state.subs });
        ok = r && r.ok;
      } else if (steps[i].key.startsWith('upload-')) {
        const provider = steps[i].channel.id;
        const r = await AuraAPI.post('/publish/' + provider, {
          title: state.seo.title,
          description: state.seo.desc,
          tags: state.seo.tags,
          hashtags: state.seo.hashtags,
          schedule: buildSchedule()
        });
        ok = r && r.ok;
        url = r && r.url;
      }
    } else {
      // Mock duration
      await new Promise(r => setTimeout(r, 800 + Math.random() * 700));
      ok = Math.random() > 0.04; // 4% mock failure rate
      if (steps[i].key.startsWith('upload-')) {
        const provider = steps[i].key.replace('upload-', '');
        url = mockPublishUrl(provider);
      }
    }

    el.classList.remove('active');
    if (ok) {
      el.classList.add('done');
      el.querySelector('.pipe-icon i').className = 'fa-solid fa-check';
      if (url) {
        const link = el.querySelector('.pipe-link');
        link.style.display = 'inline-block';
        link.textContent = 'View ↗';
        link.onclick = () => window.open(url, '_blank');
      }
    } else {
      el.classList.add('failed');
      el.querySelector('.pipe-icon i').className = 'fa-solid fa-xmark';
      allOk = false;
    }
  }

  // Done
  document.getElementById('publish-modal-title').innerHTML = allOk
    ? '<i class="fa-solid fa-check-circle" style="color:#10b981"></i> Published successfully!'
    : '<i class="fa-solid fa-circle-exclamation" style="color:#ef4444"></i> Some steps failed';
  document.getElementById('publish-modal-sub').textContent = allOk
    ? 'Your video is live on all selected channels.'
    : 'Check the failed steps. Retry from the queue below.';
  document.getElementById('publish-modal-actions').style.display = 'flex';

  // Add to queue
  const selected = CHANNELS.filter(c => state.channels[c.id]?.selected);
  state.queue.unshift({
    id: Date.now(),
    title: state.seo.title,
    when: new Date().toLocaleString(),
    channels: selected.map(c => c.id),
    status: allOk ? 'published' : 'failed',
    thumb: 'https://picsum.photos/seed/q' + Date.now() + '/160/90'
  });
  renderQueue('all');

  // Charge credits
  state.credits = Math.max(0, state.credits - 5 - selected.length);
  document.getElementById('credits').textContent = state.credits + ' Credits';
}

function mockPublishUrl(provider) {
  const slug = (state.seo.title || 'aura-video').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);
  const map = {
    youtube:        'https://youtube.com/watch?v=mock_' + slug,
    youtube_shorts: 'https://youtube.com/shorts/mock_' + slug,
    tiktok:         'https://tiktok.com/@you/video/mock_' + slug,
    instagram:      'https://instagram.com/reel/mock_' + slug,
    facebook:       'https://facebook.com/watch/?v=mock_' + slug,
    x:              'https://x.com/you/status/mock_' + slug,
    linkedin:       'https://linkedin.com/feed/update/mock_' + slug,
    pinterest:      'https://pinterest.com/pin/mock_' + slug
  };
  return map[provider] || '#';
}

function buildSchedule() {
  if (state.scheduleMode === 'now')      return { mode: 'now' };
  if (state.scheduleMode === 'best')     return { mode: 'best' };
  if (state.scheduleMode === 'custom')   return { mode: 'custom', date: document.getElementById('sched-date').value, time: document.getElementById('sched-time').value };
  if (state.scheduleMode === 'recurring')return { mode: 'recurring', freq: document.getElementById('rec-freq').value, slots: document.getElementById('rec-slots').value, source: document.getElementById('rec-source').value };
  return { mode: 'now' };
}

function initPublishModal() {
  document.getElementById('publish-modal-close').addEventListener('click', () => {
    document.getElementById('publish-modal').classList.add('hidden');
  });
  document.getElementById('publish-modal-new').addEventListener('click', () => {
    document.getElementById('publish-modal').classList.add('hidden');
    goToStep(1);
    document.getElementById('script').value = '';
    document.getElementById('topic').value = '';
    state.script = ''; state.topic = '';
  });
}

// =========================================================
// 11. QUEUE
// =========================================================
function renderQueue(filter) {
  const list = document.getElementById('queue-list');
  let items = state.queue;
  if (filter && filter !== 'all') items = items.filter(i => i.status === filter);

  if (items.length === 0) {
    list.innerHTML = `
      <div class="queue-empty">
        <i class="fa-solid fa-inbox"></i>
        <p>${filter === 'all' ? 'No videos yet — generate your first one above.' : 'Nothing here yet.'}</p>
      </div>`;
    return;
  }

  list.innerHTML = items.map(item => {
    const chs = item.channels.map(id => {
      const c = CHANNELS.find(x => x.id === id);
      return `<div class="queue-ch-icon ${c.klass}"><i class="${c.icon}"></i></div>`;
    }).join('');
    return `
      <div class="queue-item">
        <div class="queue-thumb">
          <img src="${item.thumb}" alt=""/>
          <i class="fa-solid fa-play"></i>
        </div>
        <div class="queue-info">
          <strong>${escapeHtml(item.title)}</strong>
          <small>${item.when}</small>
        </div>
        <div class="queue-channels">${chs}</div>
        <span class="queue-status qs-${item.status}">${item.status}</span>
      </div>
    `;
  }).join('');
}

// =========================================================
// 12. AUTOPILOT
// =========================================================
function initAutopilot() {
  const toggle = document.getElementById('autopilot-toggle');
  toggle.addEventListener('change', () => {
    if (toggle.checked) openAutopilot();
    else toast('Auto-pilot paused');
  });
  document.getElementById('autopilot-close').addEventListener('click', () => closeAutopilot(true));
  document.getElementById('autopilot-cancel').addEventListener('click', () => closeAutopilot(true));
  document.getElementById('autopilot-start').addEventListener('click', startAutopilot);

  const apCh = document.getElementById('ap-channels');
  apCh.innerHTML = CHANNELS.map(c => `
    <button class="ap-channel" data-id="${c.id}">
      <i class="${c.icon}"></i> ${c.name}
    </button>
  `).join('');
  apCh.querySelectorAll('.ap-channel').forEach(b => {
    b.addEventListener('click', () => b.classList.toggle('active'));
  });
}

function openAutopilot() {
  document.getElementById('autopilot-modal').classList.remove('hidden');
}
function closeAutopilot(uncheck) {
  document.getElementById('autopilot-modal').classList.add('hidden');
  if (uncheck) document.getElementById('autopilot-toggle').checked = false;
}

async function startAutopilot() {
  const niche  = document.getElementById('ap-niche').value.trim() || 'AI productivity tools';
  const count  = document.getElementById('ap-count').value;
  const chans  = Array.from(document.querySelectorAll('#ap-channels .ap-channel.active')).map(b => b.dataset.id);
  if (chans.length === 0) { toast('Pick at least one channel', 'error'); return; }

  document.getElementById('autopilot-modal').classList.add('hidden');
  toast('🤖 Auto-pilot ON · ' + count + '/day to ' + chans.length + ' channels', 'success');

  if (AuraAPI.available) {
    await AuraAPI.post('/autopilot/start', { niche, count, channels: chans });
    return;
  }

  // Mock: queue some pending recurring jobs
  for (let i = 0; i < parseInt(count); i++) {
    state.queue.unshift({
      id: Date.now() + i,
      title: niche + ' — auto video #' + (i+1),
      when: 'Scheduled today',
      channels: chans,
      status: 'scheduled',
      thumb: 'https://picsum.photos/seed/ap' + i + Date.now() + '/160/90'
    });
  }
  renderQueue('all');
}

// =========================================================
// 13. PREVIEW PANE
// =========================================================
function initPreviewTabs() {
  document.querySelectorAll('.ptab').forEach(t => {
    t.addEventListener('click', () => {
      document.querySelectorAll('.ptab').forEach(x => x.classList.remove('active'));
      t.classList.add('active');
    });
  });
}

function updatePreview() {
  const pv = document.getElementById('preview-video');
  pv.classList.remove('format-long', 'format-square');
  if (state.format === 'long') pv.classList.add('format-long');
  if (state.format === 'square') pv.classList.add('format-square');

  // Show a thumbnail in the preview if any
  const seedKey = (state.topic || state.seo.title || 'aura').replace(/\s+/g, '');
  if (state.topic || state.seo.title) {
    pv.innerHTML = `
      <img src="https://picsum.photos/seed/${escapeAttr(seedKey)}/400/600" alt="preview"/>
      <div class="preview-play-overlay"><i class="fa-solid fa-play"></i></div>
    `;
    document.getElementById('preview-thumb-img').src = `https://picsum.photos/seed/${escapeAttr(seedKey)}/400/225`;
  }

  document.getElementById('preview-title').textContent = state.seo.title || 'Your AI-generated title will appear here';
  document.getElementById('preview-thumb-text').textContent = state.seo.thumb || (state.topic ? state.topic.toUpperCase() : 'YOUR HOOK');

  // Tags
  const t = document.getElementById('preview-tags');
  const tags = state.seo.hashtags.slice(0, 6);
  t.innerHTML = tags.map(h => `<span>#${h}</span>`).join(' ');
}

function updateStats() {
  const selected = Object.values(state.channels).filter(c => c.selected).length;
  document.getElementById('stat-channels').textContent = selected;
  document.getElementById('stat-credits').textContent = 5 + selected;
  document.getElementById('stat-eta').textContent = '~' + (1 + Math.max(1, Math.ceil(selected / 2))) + ' min';
}

// =========================================================
// 14. CHIP HELPERS
// =========================================================
function renderChips(boxId, items) {
  const box = document.getElementById(boxId);
  box.innerHTML = items.map(t => `
    <span class="chip">${escapeHtml(t)}<span class="chip-x" data-tag="${escapeAttr(t)}"><i class="fa-solid fa-xmark"></i></span></span>
  `).join('') + `<button class="chip-add" data-add="${boxId}">+ add</button>`;
  bindChipBox(boxId);
}
function bindChipBox(boxId) {
  const box = document.getElementById(boxId);
  box.querySelectorAll('.chip-x').forEach(x => {
    x.addEventListener('click', () => {
      x.parentElement.remove();
      if (boxId === 'hashtags-box') { state.seo.hashtags = readChips(boxId); document.getElementById('hash-count').textContent = state.seo.hashtags.length; updatePreview(); }
      else { state.seo.tags = readChips(boxId); document.getElementById('tag-count').textContent = state.seo.tags.length; }
    });
  });
  const add = box.querySelector('.chip-add');
  if (add) add.addEventListener('click', () => {
    const v = prompt('Add ' + (boxId === 'hashtags-box' ? 'hashtag' : 'tag') + ':');
    if (!v) return;
    addChip(boxId, v.replace(/^#/, '').trim());
    if (boxId === 'hashtags-box') { state.seo.hashtags = readChips(boxId); document.getElementById('hash-count').textContent = state.seo.hashtags.length; updatePreview(); }
    else { state.seo.tags = readChips(boxId); document.getElementById('tag-count').textContent = state.seo.tags.length; }
  });
}
function addChip(boxId, value) {
  if (!value) return;
  const box = document.getElementById(boxId);
  const existing = readChips(boxId);
  if (existing.includes(value)) return;
  const chip = document.createElement('span');
  chip.className = 'chip';
  chip.innerHTML = `${escapeHtml(value)}<span class="chip-x" data-tag="${escapeAttr(value)}"><i class="fa-solid fa-xmark"></i></span>`;
  const addBtn = box.querySelector('.chip-add');
  if (addBtn) box.insertBefore(chip, addBtn); else box.appendChild(chip);
  bindChipBox(boxId);
}
function readChips(boxId) {
  return Array.from(document.getElementById(boxId).querySelectorAll('.chip'))
    .map(c => c.firstChild.textContent.trim());
}

// =========================================================
// 15. UTILITIES
// =========================================================
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function uniq(arr) { return Array.from(new Set(arr)); }
function titleCase(s) { return s.replace(/\w\S*/g, t => t.charAt(0).toUpperCase() + t.slice(1)); }
function escapeHtml(s) { return String(s || '').replace(/[&<>"']/g, m => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m])); }
function escapeAttr(s) { return escapeHtml(s); }

function shake(el) {
  el.style.animation = 'none';
  void el.offsetHeight;
  el.style.animation = 'shake 0.4s ease';
  setTimeout(() => el.style.animation = '', 500);
}

function toast(msg, type = 'success') {
  const existing = document.querySelector('.aura-toast');
  if (existing) existing.remove();
  const t = document.createElement('div');
  t.className = 'aura-toast';
  t.style.cssText = `
    position: fixed; bottom: 28px; right: 28px;
    padding: 14px 22px;
    background: ${type === 'success' ? 'linear-gradient(135deg, #7c6fe0, #4f8ef7)' : 'linear-gradient(135deg, #ef4444, #f97316)'};
    color: #fff; border-radius: 100px;
    font-weight: 600; font-size: 14px;
    font-family: var(--font);
    box-shadow: 0 8px 32px rgba(0,0,0,0.18);
    z-index: 9999;
    animation: slideInRight 0.3s ease;`;
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => {
    t.style.transition = 'all .3s';
    t.style.opacity = '0';
    t.style.transform = 'translateX(20px)';
    setTimeout(() => t.remove(), 300);
  }, 2400);
}
