require('dotenv').config();
const express = require('express');
const cors = require('cors');
const cron = require('node-cron');
const { fetchNews } = require('./news');

const app = express();
const PORT = process.env.PORT || 3000;

// ── CORS — allow agent-pulse.ai and local dev ──
app.use(cors({
  origin: [
    'https://agent-pulse.ai',
    'https://www.agent-pulse.ai',
    'https://delicate-mochi-4eb1a0.netlify.app',
    'http://localhost:3000',
    'http://127.0.0.1:5500'
  ],
  methods: ['GET'],
}));

app.use(express.json());

// ── COUNTER CONFIG ──
// Base population as of anchor date
// Update this quarterly when we recalibrate
const COUNTER = {
  base: 435000000,          // estimated population at anchor date
  anchorDate: '2026-03-01T00:00:00.000Z', // fixed anchor — all browsers calc from same point
  perSecond: 138,           // growth rate agents/second
  confidence: 'lower_bound_95pct',
  lastRecalibrated: '2026-03-20',
  nextRecalibration: '2026-06-01'
};

// ── NEWS CACHE ──
let newsCache = [];
let newsCacheTime = null;

// Fetch news on startup and every hour
async function refreshNews() {
  try {
    console.log('Refreshing news cache...');
    const stories = await fetchNews();
    if (stories && stories.length > 0) {
      newsCache = stories;
      newsCacheTime = new Date().toISOString();
      console.log(`News cache updated: ${stories.length} stories`);
    }
  } catch (err) {
    console.error('News refresh error:', err.message);
  }
}

// Refresh every hour
cron.schedule('0 * * * *', refreshNews);

// Initial fetch on startup
refreshNews();

// ── ROUTES ──

// Health check
app.get('/', (req, res) => {
  res.json({
    service: 'Agent-Pulse API',
    version: '1.0.0',
    status: 'live',
    endpoints: ['/api/count', '/api/news', '/api/stats']
  });
});

// Counter endpoint
app.get('/api/count', (req, res) => {
  const now = new Date();
  const anchor = new Date(COUNTER.anchorDate);
  const secondsElapsed = Math.floor((now - anchor) / 1000);
  const currentCount = COUNTER.base + (secondsElapsed * COUNTER.perSecond);

  res.json({
    population: Math.round(currentCount),
    base: COUNTER.base,
    per_second: COUNTER.perSecond,
    anchor_date: COUNTER.anchorDate,
    seconds_elapsed: secondsElapsed,
    confidence: COUNTER.confidence,
    last_recalibrated: COUNTER.lastRecalibrated,
    next_recalibration: COUNTER.nextRecalibration,
    timestamp: now.toISOString()
  });
});

// News endpoint
app.get('/api/news', (req, res) => {
  res.json({
    stories: newsCache.slice(0, 5),
    count: Math.min(newsCache.length, 5),
    cached_at: newsCacheTime,
    refreshes: 'hourly'
  });
});

// Stats endpoint (static for now, will connect to Dune later)
app.get('/api/stats', (req, res) => {
  res.json({
    economy: {
      tx_volume_30d_usd: 2400000000,
      unique_agent_wallets: 847000,
      agent_to_agent_pct: 38,
      tpm: 3200
    },
    growth: {
      yoy_pct: 372,
      per_second: 138,
      avg_lifespan_days: 43
    },
    security: {
      orgs_with_incidents_pct: 88,
      wild_pct: 99.9
    },
    note: 'Live Dune Analytics integration coming Q2 2026'
  });
});

// ── START ──
app.listen(PORT, () => {
  console.log(`Agent-Pulse API running on port ${PORT}`);
  console.log(`Counter anchor: ${COUNTER.anchorDate}`);
  console.log(`Base population: ${COUNTER.base.toLocaleString()}`);
});
