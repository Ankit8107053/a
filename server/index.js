/**
 * Aura Auto-Publish — API server entry point
 *
 * Starts an Express app that serves:
 *   - /api/*   → all the endpoints the frontend (js/automate.js) calls
 *   - /        → the static frontend (index.html, generate.html, automate.html)
 *
 * Each route is wired to a service stub. Replace the TODO sections in
 * services/*.js with real SDK calls and you are live.
 */
import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';

import scriptRoute    from './routes/script.js';
import seoRoute       from './routes/seo.js';
import trendingRoute  from './routes/trending.js';
import authRoute      from './routes/auth.js';
import renderRoute    from './routes/render.js';
import publishRoute   from './routes/publish.js';
import autopilotRoute from './routes/autopilot.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname  = path.dirname(__filename);

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Health check (frontend probes this to switch from mock → real)
app.get('/api/health', (_req, res) => res.json({ ok: true, name: 'aura-auto-publish', version: '0.1.0' }));

// Mount routes
app.use('/api/script',    scriptRoute);
app.use('/api/seo',       seoRoute);
app.use('/api/trending',  trendingRoute);
app.use('/api/auth',      authRoute);
app.use('/api/render',    renderRoute);
app.use('/api/publish',   publishRoute);
app.use('/api/autopilot', autopilotRoute);

// Static frontend (so you can run the whole app from one process in dev)
app.use(express.static(path.join(__dirname, '..')));

// Friendly error handler
app.use((err, _req, res, _next) => {
  console.error('[Aura] error:', err);
  res.status(500).json({ ok: false, error: err.message || 'Server error' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🚀 Aura Auto-Publish API\n   http://localhost:${PORT}\n   API:  http://localhost:${PORT}/api/health\n`);
});
