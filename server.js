import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Firestore, FieldValue } from '@google-cloud/firestore';

const app = express();
const port = Number(process.env.PORT || 8080);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = new Firestore();
const collection = db.collection('dreamMetropolisRankings');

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
  const level = toInt(body?.level, 1, 6);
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

app.get('/api/health', async (_request, response) => {
  try {
    await db.listCollections();
    response.json({ ok: true });
  } catch (error) {
    console.error('Firestore health check failed', error);
    response.status(503).json({ ok: false });
  }
});

app.get('/api/rankings', async (_request, response, next) => {
  try {
    // Keep the read bounded; the final ordering is deliberately identical to the game UI.
    const snapshot = await collection.orderBy('updatedAt', 'desc').limit(500).get();
    const rows = snapshot.docs
      .map((document) => ({ id: document.id, ...document.data() }))
      .sort(compareRankings)
      .slice(0, 100)
      .map(({ id, player, city, level, complete, score, seconds }) => ({ id, player, city, level, complete, score, seconds }));
    response.set('Cache-Control', 'no-store').json({ rows });
  } catch (error) {
    next(error);
  }
});

app.post('/api/rankings', async (request, response, next) => {
  const ranking = parseRanking(request.body);
  if (!ranking) return response.status(400).json({ error: 'Invalid ranking data.' });

  try {
    const reference = collection.doc(ranking.id);
    await db.runTransaction(async (transaction) => {
      const existing = await transaction.get(reference);
      const current = existing.exists ? { id: existing.id, ...existing.data() } : null;
      if (isBetter(ranking, current)) {
        transaction.set(reference, { ...ranking, updatedAt: FieldValue.serverTimestamp() });
      }
    });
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

app.listen(port, () => console.log(`Dream Metropolis listening on ${port}`));
