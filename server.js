import 'dotenv/config';
import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const KEY = process.env.TWELVEDATA_API_KEY;          // lives only on the server
const DB = new URL('./data/db.json', import.meta.url);
const app = express();
app.set('trust proxy', 1);
app.use(helmet({ contentSecurityPolicy: { directives: {
  defaultSrc: ["'self'"], scriptSrc: ["'self'", "'unsafe-inline'"], styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
  fontSrc: ['https://fonts.gstatic.com'], imgSrc: ["'self'", 'data:'] } } }));
app.use(express.json({ limit: '10kb' }));
app.use('/api', rateLimit({ windowMs: 60_000, limit: 60 }));

// ---- tiny JSON "database" (swap for SQLite/Postgres when you outgrow it)
const load = () => { try { return JSON.parse(fs.readFileSync(DB)); } catch { return { users: {} }; } };
const save = d => fs.writeFileSync(DB, JSON.stringify(d, null, 2));

// ---- anonymous per-browser identity (replace with real auth before handling real money)
app.use((req, res, next) => {
  let uid = /(?:^|; )gu=([a-f0-9]{32})/.exec(req.headers.cookie || '')?.[1];
  if (!uid) { uid = crypto.randomBytes(16).toString('hex'); res.setHeader('Set-Cookie', `gu=${uid}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${req.secure ? '; Secure' : ''}`); }
  req.uid = uid; next();
});
const user = (db, uid) => (db.users[uid] ??= { allowance: 500, orders: [] });

// ---- market data: real if key present, deterministic simulation otherwise
const cache = new Map();
function simulate(sym) {
  let s = [...sym].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), p = 60 + (s % 240);
  const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const out = [], d = new Date();
  for (let i = 249; i >= 0; i--) { p *= 1 + (rnd() - 0.48) * 0.03; const t = new Date(d - i * 864e5); out.push({ t: t.toISOString().slice(0, 10), c: +p.toFixed(2) }); }
  return out;
}
async function series(sym) {
  const hit = cache.get(sym);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.v;
  let v;
  if (KEY) {
    try {
      const r = await fetch(`https://api.twelvedata.com/time_series?symbol=${sym}&interval=1day&outputsize=250&apikey=${KEY}`);
      const j = await r.json();
      if (j.status === 'error' || !j.values) throw new Error(j.message || 'no data');
      v = { symbol: sym, source: 'live', points: j.values.reverse().map(x => ({ t: x.datetime, c: +(+x.close).toFixed(2) })) };
    } catch (e) { if (hit) return hit.v; v = null; }
  }
  v ??= { symbol: sym, source: 'simulated', points: simulate(sym) };
  cache.set(sym, { at: Date.now(), v });
  return v;
}
const okSym = s => /^[A-Z.]{1,6}$/.test(s);

app.get('/api/series/:sym', async (req, res) => {
  const sym = req.params.sym.toUpperCase();
  if (!okSym(sym)) return res.status(400).json({ error: 'Bad symbol' });
  res.json(await series(sym));
});

// ---- paper-trading portfolio
app.get('/api/portfolio', async (req, res) => {
  const db = load(), u = user(db, req.uid), held = {};
  for (const o of u.orders) if (o.status === 'filled') held[o.symbol] = (held[o.symbol] || 0) + o.shares;
  const holdings = [];
  for (const [symbol, shares] of Object.entries(held)) {
    const pts = (await series(symbol)).points; holdings.push({ symbol, shares, price: pts.at(-1).c });
  }
  res.json({ allowance: u.allowance, orders: u.orders.slice(-20).reverse(), holdings });
});

app.post('/api/orders', async (req, res) => {
  const { symbol, shares, type, limit, group } = req.body || {};
  const sym = String(symbol || '').toUpperCase(), n = Number(shares);
  if (!okSym(sym) || !(n > 0) || n > 10000) return res.status(400).json({ error: 'Check symbol and share count.' });
  if (!['market', 'limit', 'gtc', 'stop'].includes(type)) return res.status(400).json({ error: 'Unknown order type.' });
  const lim = Number(limit);
  if (type !== 'market' && !(lim > 0)) return res.status(400).json({ error: 'Enter a price for this order type.' });
  const db = load(), u = user(db, req.uid), price = (await series(sym)).points.at(-1).c;
  const members = Math.min(Math.max(parseInt(group) || 1, 1), 20), cost = +(n * price / members).toFixed(2);
  const order = { id: crypto.randomUUID().slice(0, 8), symbol: sym, shares: n, type, limit: type === 'market' ? null : lim, members, at: new Date().toISOString(), status: 'pending', price: null };
  if (type === 'market') {
    if (cost > u.allowance) return res.status(400).json({ error: `Not enough allowance ($${u.allowance.toFixed(2)}).` });
    u.allowance = +(u.allowance - cost).toFixed(2); Object.assign(order, { status: 'filled', price });
  }
  u.orders.push(order); save(db); res.json(order);
});

app.post('/api/topup', (req, res) => {
  const amt = Number(req.body?.amount);
  if (!(amt > 0) || amt > 10000) return res.status(400).json({ error: 'Enter an amount up to $10,000.' });
  const db = load(), u = user(db, req.uid); u.allowance = +(u.allowance + amt).toFixed(2); save(db); res.json({ allowance: u.allowance });
});

app.use(express.static(fileURLToPath(new URL('./public', import.meta.url))));
app.listen(process.env.PORT || 3000, () => console.log(`GrowUp running · data: ${KEY ? 'LIVE' : 'simulated (no API key set)'}`));
