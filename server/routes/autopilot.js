import { Router } from 'express';
import { startAutopilot, stopAutopilot, listAutopilots } from '../services/scheduler.js';

const router = Router();

/**
 * POST /api/autopilot/start
 * Body: { niche, count, channels: [string] }
 *
 * Spins up a recurring cron job that, on each tick:
 *   1. Picks a sub-topic from the niche (using trending feeds + LLM).
 *   2. Generates a script.
 *   3. Generates a video.
 *   4. Generates an SEO pack.
 *   5. Uploads to every channel in `channels` that the user has connected.
 */
router.post('/start', async (req, res, next) => {
  try {
    const { niche, count = 3, channels = [] } = req.body || {};
    if (!niche)              return res.status(400).json({ ok: false, error: 'niche required' });
    if (!channels.length)    return res.status(400).json({ ok: false, error: 'channels required' });
    const job = await startAutopilot({ niche, count: Number(count), channels });
    res.json({ ok: true, job_id: job.id, schedule: job.cron });
  } catch (e) { next(e); }
});

router.post('/stop', (req, res) => {
  const { id } = req.body || {};
  stopAutopilot(id);
  res.json({ ok: true });
});

router.get('/list', (_req, res) => {
  res.json({ ok: true, jobs: listAutopilots() });
});

export default router;
