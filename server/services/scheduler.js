/**
 * Scheduler — handles `Best time`, `Custom date/time`, `Recurring`, and `Auto-pilot` jobs.
 *
 * Uses node-cron for in-process scheduling. For multi-instance / production
 * reliability, swap to BullMQ + Redis or a managed queue.
 */
import cron from 'node-cron';
import { getTrending } from './trends.js';
import { writeScript, generateSeoPack } from './llm.js';
import { synthesizeVoice, renderVideo, finalizeVideo } from './video.js';

const jobs = new Map();          // id -> { task, kind, meta }
const oneShots = new Map();      // id -> { timeout, runsAt, payload }

// ---------- One-off scheduled publishes ----------
export async function schedulePublish({ provider, payload, schedule, session }) {
  const runsAt = computeRunTime(schedule);
  const id = 'pub_' + Date.now();
  const ms = Math.max(0, runsAt.getTime() - Date.now());
  const t = setTimeout(async () => {
    try {
      const { default: publish } = await loadPublishTarget(provider);
      await publish(session, payload);
      console.log('[sched]', id, 'published');
    } catch (e) {
      console.error('[sched]', id, 'failed:', e.message);
    } finally {
      oneShots.delete(id);
    }
  }, ms);
  oneShots.set(id, { timeout: t, runsAt, provider });
  return { id, runsAt };
}

function computeRunTime(schedule) {
  const now = new Date();
  if (schedule.mode === 'best') {
    // Heuristic: next 18:00 local. Replace with a real best-time predictor.
    const t = new Date(now);
    t.setHours(18, 0, 0, 0);
    if (t < now) t.setDate(t.getDate() + 1);
    return t;
  }
  if (schedule.mode === 'custom') {
    return new Date(`${schedule.date}T${schedule.time || '12:00'}`);
  }
  return now;
}

// ---------- AUTO-PILOT recurring jobs ----------
export async function startAutopilot({ niche, count, channels }) {
  // Build cron expression from `count` per day.
  // 1 → 09:00, 2 → 09:00 + 19:00, 3 → 09:00 + 13:00 + 19:00, etc.
  const slots = pickSlots(count);
  const cronExpr = `${slots.map(s => s.split(':')[1]).join(',')} ${slots.map(s => s.split(':')[0]).join(',')} * * *`;

  const id = 'ap_' + Date.now();
  const task = cron.schedule(cronExpr, async () => {
    try {
      // 1. Pick a topic from the niche, biased toward trending
      const trends = await getTrending('google');
      const topic = `${niche} — ${trends[Math.floor(Math.random() * Math.min(5, trends.length))].tag}`;

      // 2. Script
      const script = await writeScript({ topic, language: 'English (US)', format: 'shorts' });

      // 3. SEO pack
      const seo = await generateSeoPack({ topic, script, language: 'English (US)', format: 'shorts', trending: trends });

      // 4. Render
      await synthesizeVoice({ script, voice: 'aria', language: 'English (US)' });
      await renderVideo({ format: 'shorts', style: 'cinematic', music: 'upbeat' });
      const final = await finalizeVideo({ subs: 'auto-bouncy' });

      // 5. Upload to each channel (sessions resolved at publish time)
      console.log('[autopilot]', id, 'rendered', topic, '→', final.path, 'channels:', channels.join(', '));
      // TODO: import sessions store, call uploaders[channel](session, { ...seo, videoPath: final.path })
    } catch (e) {
      console.error('[autopilot]', id, 'failed:', e.message);
    }
  });

  jobs.set(id, { task, kind: 'autopilot', meta: { niche, count, channels, slots, cron: cronExpr } });
  return { id, cron: cronExpr };
}

export function stopAutopilot(id) {
  const j = jobs.get(id);
  if (j) { j.task.stop(); jobs.delete(id); }
}

export function listAutopilots() {
  return Array.from(jobs.entries()).map(([id, j]) => ({ id, ...j.meta }));
}

function pickSlots(count) {
  if (count <= 1) return ['09:00'];
  if (count === 2) return ['09:00', '19:00'];
  if (count === 3) return ['09:00', '13:00', '19:00'];
  if (count === 5) return ['08:00', '11:00', '14:00', '17:00', '20:00'];
  // default: spread evenly between 08:00 and 22:00
  const step = Math.floor(14 / count);
  return Array.from({ length: count }, (_, i) => String(8 + i * step).padStart(2, '0') + ':00');
}

// Lazy-loader to avoid circular import with publish.js
async function loadPublishTarget(provider) {
  const map = {
    youtube:        () => import('./youtube.js').then(m => ({ default: m.uploadVideo })),
    youtube_shorts: () => import('./youtube.js').then(m => ({ default: m.uploadShort })),
    tiktok:         () => import('./tiktok.js').then(m => ({ default: m.uploadVideo })),
    instagram:      () => import('./meta.js').then(m => ({ default: m.uploadReel })),
    facebook:       () => import('./meta.js').then(m => ({ default: m.uploadFacebookVideo })),
    x:              () => import('./x.js').then(m => ({ default: m.uploadVideo })),
    linkedin:       () => import('./linkedin.js').then(m => ({ default: m.uploadVideo })),
    pinterest:      () => import('./pinterest.js').then(m => ({ default: m.uploadPin }))
  };
  return map[provider]();
}
