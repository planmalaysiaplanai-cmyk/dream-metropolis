import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const app = express();
const port = Number(process.env.PORT || 8080);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const supabaseUrl = String(process.env.SUPABASE_URL || '').replace(/\/$/, '');
const supabaseKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '');
const rankingsEndpoint = `${supabaseUrl}/rest/v1/dream_metropolis_rankings`;

app.disable('x-powered-by');
app.use(express.json({ limit: '8kb', strict: true }));

function cleanText(value, maxLength) {
  return typeof value === 'string'
    ? value.trim().replace(/[<>]/g, '').replace(/\s+/g, ' ').slice(0, maxLength)
    : '';
}

function toInt(value, min, max) {
  const number = Number(value);
  return Number.isInteger(number) && number >= min && number <= max ? number : null;
}

function parseRanking(body) {
  const id = cleanText(body?.id, 40);
  const player = cleanText(body?.player, 30);
  const city = cleanText(body?.city, 40);
  const level = toInt(body?.level, 1, 5);
  const score = toInt(body?.score, 0, 100);
  const seconds = toInt(body?.seconds, 1, 86400);
  if (!/^[a-f0-9]{32}$/i.test(id) || !player || !city || level === null || score === null || seconds === null || typeof body?.complete !== 'boolean') {
    return null;
  }
  return { id: id.toLowerCase(), player, city, level, score, seconds, complete: body.complete };
}

function compareRankings(a, b) {
  return Number(b.complete) - Number(a.complete)
    || b.level - a.level
    || b.score - a.score
    || a.seconds - b.seconds
    || a.id.localeCompare(b.id);
}

function isBetter(next, current) {
  return !current || compareRankings(next, current) < 0;
}

function requireSupabase(response) {
  if (supabaseUrl && supabaseKey) return true;
  response.status(503).json({ error: 'Leaderboard database is not configured yet.' });
  return false;
}

async function supabaseRequest(url, options = {}) {
  return fetch(url, {
    ...options,
    headers: {
      apikey: supabaseKey,
      Authorization: `Bearer ${supabaseKey}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
}

app.get('/api/health', async (_request, response) => {
  if (!supabaseUrl || !supabaseKey) return response.status(503).json({ ok: false, configured: false });
  try {
    const result = await supabaseRequest(`${rankingsEndpoint}?select=id&limit=1`);
    response.status(result.ok ? 200 : 503).json({ ok: result.ok, configured: true });
  } catch (error) {
    console.error('Supabase health check failed', error);
    response.status(503).json({ ok: false, configured: true });
  }
});

app.get('/api/rankings', async (_request, response, next) => {
  if (!requireSupabase(response)) return;
  try {
    const query = '?select=id,player,city,level,complete,score,seconds&order=complete.desc,level.desc,score.desc,seconds.asc&limit=100';
    const result = await supabaseRequest(`${rankingsEndpoint}${query}`);
    if (!result.ok) throw new Error(`Supabase rankings read failed: ${result.status} ${await result.text()}`);
    const rows = (await result.json()).sort(compareRankings);
    response.set('Cache-Control', 'no-store').json({ rows });
  } catch (error) {
    next(error);
  }
});

app.post('/api/rankings', async (request, response, next) => {
  if (!requireSupabase(response)) return;
  const ranking = parseRanking(request.body);
  if (!ranking) return response.status(400).json({ error: 'Invalid ranking data.' });

  try {
    const existingResult = await supabaseRequest(`${rankingsEndpoint}?select=id,player,city,level,complete,score,seconds&id=eq.${ranking.id}&limit=1`);
    if (!existingResult.ok) throw new Error(`Supabase ranking lookup failed: ${existingResult.status} ${await existingResult.text()}`);
    const existingRows = await existingResult.json();
    if (existingRows[0] && !isBetter(ranking, existingRows[0])) return response.status(204).end();

    const upsertResult = await supabaseRequest(`${rankingsEndpoint}?on_conflict=id`, {
      method: 'POST',
      headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
      body: JSON.stringify(ranking),
    });
    if (!upsertResult.ok) throw new Error(`Supabase ranking write failed: ${upsertResult.status} ${await upsertResult.text()}`);
    response.status(204).end();
  } catch (error) {
    next(error);
  }
});

app.use(express.static(path.join(__dirname, 'public'), { index: 'index.html', maxAge: '1h' }));
app.get('*', (_request, response) => response.sendFile(path.join(__dirname, 'public', 'index.html')));
app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: 'Unable to update the leaderboard right now.' });
});

// Vercel loads this file as a serverless handler; local development still
// starts the normal Express listener.
if (!process.env.VERCEL) {
  app.listen(port, () => console.log(`Dream Metropolis listening on ${port}`));
}

app.use((error, _request, response, _next) => {
  console.error(error);
  response.status(500).json({ error: 'Unable to update the leaderboard right now.' });
});

// Vercel loads this file as a serverless handler; local development still
// starts the normal Express listener.
if (!process.env.VERCEL) {
  app.listen(port, () => console.log(`Dream Metropolis listening on ${port}`));
}

export default app;
