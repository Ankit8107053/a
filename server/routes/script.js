import { Router } from 'express';
import { writeScript } from '../services/llm.js';

const router = Router();

/**
 * POST /api/script
 * Body: { topic, language, format }
 * Returns: { script }
 */
router.post('/', async (req, res, next) => {
  try {
    const { topic, language = 'English (US)', format = 'shorts' } = req.body || {};
    if (!topic) return res.status(400).json({ ok: false, error: 'topic required' });
    const script = await writeScript({ topic, language, format });
    res.json({ ok: true, script });
  } catch (e) { next(e); }
});

export default router;
