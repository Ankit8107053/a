import { Router } from 'express';
import { synthesizeVoice, renderVideo, finalizeVideo } from '../services/video.js';

const router = Router();

/**
 * POST /api/render/script   — generate voiceover audio from script
 * POST /api/render/video    — generate video scenes from script + style
 * POST /api/render/finalize — burn subs, music, watermark → final MP4
 */
router.post('/script', async (req, res, next) => {
  try {
    const { script, voice = 'aria', language = 'English (US)' } = req.body || {};
    if (!script) return res.status(400).json({ ok: false, error: 'script required' });
    const audio = await synthesizeVoice({ script, voice, language });
    res.json({ ok: true, audio });
  } catch (e) { next(e); }
});

router.post('/video', async (req, res, next) => {
  try {
    const { format = 'shorts', style = 'cinematic', music = 'upbeat' } = req.body || {};
    const video = await renderVideo({ format, style, music });
    res.json({ ok: true, video });
  } catch (e) { next(e); }
});

router.post('/finalize', async (req, res, next) => {
  try {
    const final = await finalizeVideo(req.body || {});
    res.json({ ok: true, ...final });
  } catch (e) { next(e); }
});

export default router;
