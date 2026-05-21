import { Router } from 'express';
import { generateSeoPack } from '../services/llm.js';
import { getTrending } from '../services/trends.js';

const router = Router();

/**
 * POST /api/seo
 * Body: { topic, script, language, platform, format }
 * Returns: { title, titleVariants, desc, hashtags, tags, thumb, pinned }
 */
router.post('/', async (req, res, next) => {
  try {
    const { topic, script = '', language = 'English (US)', platform = 'youtube', format = 'shorts' } = req.body || {};
    if (!topic) return res.status(400).json({ ok: false, error: 'topic required' });

    // Pull live trending for the platform so the LLM can ground tags in real data
    const trending = await getTrending(platform);

    const pack = await generateSeoPack({ topic, script, language, format, trending });
    res.json({ ok: true, ...pack });
  } catch (e) { next(e); }
});

export default router;
