const Parser = require('rss-parser');
const parser = new Parser({
  timeout: 10000,
  headers: { 'User-Agent': 'Agent-Pulse/1.0 (agent-pulse.ai)' }
});

// ── RSS SOURCES ──
const SOURCES = [
  {
    name: 'TechCrunch AI',
    url: 'https://techcrunch.com/category/artificial-intelligence/feed/',
    label: 'TECHCRUNCH'
  },
  {
    name: 'VentureBeat AI',
    url: 'https://venturebeat.com/category/ai/feed/',
    label: 'VENTUREBEAT'
  },
  {
    name: 'The Verge AI',
    url: 'https://www.theverge.com/rss/ai-artificial-intelligence/index.xml',
    label: 'THE VERGE'
  },
  {
    name: 'Wired AI',
    url: 'https://www.wired.com/feed/tag/artificial-intelligence/latest/rss',
    label: 'WIRED'
  },
  {
    name: 'Google News AI Agents',
    url: 'https://news.google.com/rss/search?q=AI+agents+autonomous&hl=en-US&gl=US&ceid=US:en',
    label: 'GOOGLE NEWS'
  },
  {
    name: 'Google News Agent Economy',
    url: 'https://news.google.com/rss/search?q=AI+agent+economy+blockchain&hl=en-US&gl=US&ceid=US:en',
    label: 'GOOGLE NEWS'
  }
];

// ── KEYWORDS — must match to be included ──
const KEYWORDS = [
  'ai agent', 'ai agents', 'autonomous agent', 'autonomous agents',
  'agentic', 'agent economy', 'agent identity', 'agent framework',
  'langchain', 'autogen', 'crewai', 'openai agent', 'claude agent',
  'mcp', 'model context protocol', 'x402', 'mpp', 'machine payment',
  'agent wallet', 'agent commerce', 'multi-agent', 'swarm',
  'copilot studio', 'agentforce', 'agent deploy', 'agent security',
  'llm agent', 'tool use', 'function calling'
];

// ── EXCLUSIONS — filter out noise ──
const EXCLUSIONS = [
  'real estate agent', 'estate agent', 'travel agent', 'insurance agent',
  'literary agent', 'fbi agent', 'cia agent', 'secret agent',
  'sports agent', 'talent agent'
];

function isRelevant(text) {
  const lower = text.toLowerCase();

  // Check exclusions first
  for (const excl of EXCLUSIONS) {
    if (lower.includes(excl)) return false;
  }

  // Must match at least one keyword
  for (const kw of KEYWORDS) {
    if (lower.includes(kw)) return true;
  }

  return false;
}

function cleanTitle(title) {
  if (!title) return '';
  // Remove source names appended by Google News
  return title.replace(/\s*[-–|]\s*\w[\w\s]+$/, '').trim();
}

function timeAgo(dateStr) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${diffDays}d ago`;
}

// ── MAIN FETCH ──
async function fetchNews() {
  const allStories = [];

  for (const source of SOURCES) {
    try {
      const feed = await parser.parseURL(source.url);

      for (const item of feed.items.slice(0, 15)) {
        const title = item.title || '';
        const summary = item.contentSnippet || item.content || '';
        const combined = `${title} ${summary}`;

        if (isRelevant(combined)) {
          allStories.push({
            title: cleanTitle(title),
            source: source.label,
            url: item.link || '',
            published: item.pubDate || item.isoDate || new Date().toISOString(),
            timeAgo: timeAgo(item.pubDate || item.isoDate || new Date()),
            summary: summary.slice(0, 120) + (summary.length > 120 ? '...' : '')
          });
        }
      }
    } catch (err) {
      console.warn(`Failed to fetch ${source.name}:`, err.message);
      // Continue with other sources
    }
  }

  // Sort by date, newest first
  allStories.sort((a, b) => new Date(b.published) - new Date(a.published));

  // Deduplicate by similar titles
  const seen = new Set();
  const deduped = allStories.filter(story => {
    const key = story.title.toLowerCase().slice(0, 40);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  console.log(`Fetched ${deduped.length} relevant stories from ${SOURCES.length} sources`);
  return deduped;
}

module.exports = { fetchNews };
