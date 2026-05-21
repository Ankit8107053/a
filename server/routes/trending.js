import { Router } from 'express';
import { getTrending } from '../services/trends.js';

const router = Router();

/**
 * GET /api/trending?platform=youtube|tiktok|instagram|x|google
 * Returns: { items: [{ tag, vol }] }
 */
router.get('/', async (req, res, next) => {
  try {
    const platform = (req.query.platform || 'youtube').toString();
    const items = await getTrending(platform);
    res.json({ ok: true, items });
  } catch (e) { next(e); }
});

export default router;
