import { Router } from 'express';
import * as youtube  from '../services/youtube.js';
import * as meta     from '../services/meta.js';
import * as tiktok   from '../services/tiktok.js';
import * as x        from '../services/x.js';
import * as linkedin from '../services/linkedin.js';
import * as pinterest from '../services/pinterest.js';

const router = Router();

// In-memory connection store. Replace with a DB (Postgres / Redis) in prod.
const sessions = new Map(); // provider -> { accessToken, refreshToken, account }

const providers = {
  youtube,
  youtube_shorts: youtube, // shares YouTube auth
  instagram: meta,
  facebook: meta,
  meta,
  tiktok,
  x,
  linkedin,
  pinterest
};

/**
 * POST /api/auth/start  { provider }
 * Returns: { url } — frontend opens this in a popup; provider's callback hits us.
 */
router.post('/start', async (req, res, next) => {
  try {
    const { provider } = req.body || {};
    const svc = providers[provider];
    if (!svc) return res.status(400).json({ ok: false, error: 'unknown provider ' + provider });
    const url = await svc.getAuthUrl();
    res.json({ ok: true, url });
  } catch (e) { next(e); }
});

/**
 * GET /api/auth/status?provider=...
 * Returns: { connected, account }
 */
router.get('/status', (req, res) => {
  const provider = (req.query.provider || '').toString();
  const sess = sessions.get(provider);
  res.json({ ok: true, connected: !!sess, account: sess?.account || null });
});

/**
 * GET /api/auth/:provider/callback
 * OAuth redirect target. Each provider's service exchanges code → tokens.
 */
router.get('/:provider/callback', async (req, res, next) => {
  try {
    const { provider } = req.params;
    const svc = providers[provider];
    if (!svc) return res.status(400).send('unknown provider');
    const tokens = await svc.exchangeCode(req.query);
    sessions.set(provider, tokens);
    res.send(`<!doctype html><body style="font-family:system-ui;text-align:center;padding:60px;">
      <h2>✅ Connected ${provider}</h2>
      <p>You can close this window.</p>
      <script>setTimeout(()=>window.close(),800);</script>
    </body>`);
  } catch (e) { next(e); }
});

export { sessions };
export default router;
