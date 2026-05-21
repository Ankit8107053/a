/**
 * LLM service — script writing + SEO pack generation
 *
 * Provider: OpenAI (default). Easy to swap to Anthropic, Gemini, Groq, etc.
 * If OPENAI_API_KEY is missing, falls back to a deterministic mock so the
 * frontend always gets a working response in dev.
 */
import OpenAI from 'openai';

const hasKey = !!process.env.OPENAI_API_KEY;
const openai = hasKey ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY }) : null;
const MODEL  = process.env.OPENAI_MODEL || 'gpt-4o-mini';

// ---------- SCRIPT ----------
export async function writeScript({ topic, language, format }) {
  if (!hasKey) return mockScript(topic, format);

  const lengthHint = format === 'long' ? '5–8 minutes (~900 words)'
                   : format === 'square' ? '60–90 seconds (~150 words)'
                   : '30–45 seconds (~90 words)';

  const sys = `You are a viral short-form scriptwriter. Output ONLY the script — no headings, no markdown, no scene labels. Hook in the first 3 seconds. Plain spoken sentences a TTS engine can read.`;
  const usr = `Topic: ${topic}\nLanguage: ${language}\nFormat: ${format} (${lengthHint})\nWrite the script now.`;

  const r = await openai.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'system', content: sys }, { role: 'user', content: usr }],
    temperature: 0.9
  });
  return r.choices[0].message.content.trim();
}

// ---------- SEO PACK ----------
export async function generateSeoPack({ topic, script, language, format, trending }) {
  if (!hasKey) return mockSeo(topic, trending);

  const trendList = (trending || []).slice(0, 12).map(t => `${t.tag} (${t.vol})`).join(', ');

  const sys = `You are a YouTube/TikTok/Instagram SEO expert. Return STRICT JSON only.`;
  const usr = `Generate a viral SEO pack for this video.

Topic: ${topic}
Language: ${language}
Format: ${format}
Live trending tags right now: ${trendList}

Script (first 400 chars): ${(script || '').slice(0, 400)}

Return JSON with EXACTLY these keys:
{
  "title": "<clickbait-y but honest, ≤95 chars>",
  "titleVariants": ["<5 alternatives>"],
  "desc": "<full description, 600–1500 chars, with 3 bullet hooks, timestamps, CTA, and 5 inline hashtags at the bottom>",
  "hashtags": ["<10–14 hashtags WITHOUT the # symbol, mixing 4–6 from the trending list above and 4–6 niche-specific>"],
  "tags": ["<12–15 YouTube SEO tags, lowercase, no # symbol>"],
  "thumb": "<3–4 word punchy thumbnail text, ALL CAPS>",
  "pinned": "<short pinned-comment CTA, 1–2 lines>"
}`;

  const r = await openai.chat.completions.create({
    model: MODEL,
    messages: [{ role: 'system', content: sys }, { role: 'user', content: usr }],
    temperature: 0.8,
    response_format: { type: 'json_object' }
  });
  return JSON.parse(r.choices[0].message.content);
}

// ---------- MOCK FALLBACKS (used when no API key) ----------
function mockScript(topic, format) {
  if (format === 'long') {
    return `Welcome back. Today: ${topic} — explained in full. By the end of this video you'll have a complete plan you can run with this week.\n\n[Section 1] The Foundation\n[Section 2] Top 3 Mistakes\n[Section 3] My Step-by-Step System\n[Section 4] Free Tools\n[Section 5] Action Plan\n\nIf this helps, like, subscribe, hit the bell.`;
  }
  return `Did you know most people are doing ${topic} completely wrong?\n\nHere are 3 hacks that change everything.\n\n1. Stop the basics — use this instead.\n2. One tool does it in two clicks.\n3. The secret pros never share — automate it.\n\nFollow for daily ${topic} tips!`;
}

function mockSeo(topic, trending) {
  const tag = topic.toLowerCase().replace(/[^a-z0-9]/g, '');
  const trend = (trending || []).slice(0, 6).map(t => t.tag.replace(/^#/, ''));
  return {
    title: `5 ${titleCase(topic)} Hacks That Will BLOW Your Mind in 2026`,
    titleVariants: [
      `I Tried ${titleCase(topic)} for 30 Days — Here's What Happened`,
      `The ${titleCase(topic)} Secret Nobody Is Telling You`,
      `Why Everyone Is Switching to ${titleCase(topic)} (You Should Too)`,
      `STOP Doing ${titleCase(topic)} Wrong — Do This Instead`
    ],
    desc: `🚀 5 ${titleCase(topic)} Hacks That Will BLOW Your Mind\n\n✅ The #1 mistake everyone makes\n✅ 3 free tools that automate the boring parts\n✅ A copy-paste 10-minute playbook\n\n🔔 Subscribe for daily ${topic} content.\n\n#shorts #viral #${tag}`,
    hashtags: [...trend, tag, tag + 'tips', tag + '2026', 'howto', 'viral', 'shorts'].slice(0, 12),
    tags: [topic, topic + ' tutorial', topic + ' tips', topic + ' 2026', 'how to ' + topic, 'best ' + topic, topic + ' guide', topic + ' hacks', 'ai tools', 'productivity', 'tech', 'shorts', 'viral'],
    thumb: 'YOU NEED THIS',
    pinned: `Pin 📌 — Try this for 7 days and tell me your results 👇`
  };
}

function titleCase(s) { return s.replace(/\w\S*/g, t => t[0].toUpperCase() + t.slice(1)); }
