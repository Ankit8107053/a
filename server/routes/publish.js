import { Router } from 'express';
import { sessions } from './auth.js';
import * as youtube  from '../services/youtube.js';
import * as meta     from '../services/meta.js';
import * as tiktok   from '../services/tiktok.js';
import * as x        from '../services/x.js';
import * as linkedin from '../services/linkedin.js';
import * as pinterest from '../services/pinterest.js';
import { schedulePublish } from '../services/scheduler.js';

const router = Router();

const uploaders = {
  youtube:        youtube.uploadVideo,
  youtube_shorts: youtube.uploadShort,
  tiktok:         tiktok.uploadVideo,
  instagram:      meta.uploadReel,
  facebook:       meta.uploadFacebookVideo,
  x:              x.uploadVideo,
  linkedin:       linkedin.uploadVideo,
  pinterest:      pinterest.uploadPin
};

/**
 * POST /api/publish/:provider
 * Body: { title, description, tags, hashtags, schedule, videoPath?, thumbPath? }
 * Returns: { ok, url } — link to the live post (or scheduled record)
 */
router.post('/:provider', async (req, res, next) => {
  try {
    const { provider } = req.params;
    const upload = uploaders[provider];
    if (!upload) return res.status(400).json({ ok: false, error: 'no uploader for ' + provider });

    const session = sessions.get(provider) || sessions.get(provider.replace('_shorts', ''));
    if (!session) return res.status(401).json({ ok: false, error: 'not connected. Call /api/auth/start first.' });

    const { schedule, ...payload } = req.body || {};

    // Scheduled publishing → hand to scheduler
    if (schedule && schedule.mode && schedule.mode !== 'now') {
      const job = await schedulePublish({ provider, payload, schedule, session });
      return res.json({ ok: true, scheduled: true, job_id: job.id, runs_at: job.runsAt });
    }

    // Immediate publish
    const result = await upload(session, payload);
    res.json({ ok: true, ...result });
  } catch (e) { next(e); }
});

export default router;
