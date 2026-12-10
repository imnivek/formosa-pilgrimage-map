// 寶島神明朝聖地圖 — 伺服器：靜態檔案 + 多人連線（WebSocket）+ 集氣／點燈狀態保存
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';
import { TEMPLES, LAMPS } from './public/src/data.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PUBLIC = path.join(__dirname, 'public');
const STATE_FILE = path.join(__dirname, 'data', 'state.json');
const PORT = Number(process.env.PORT) || 5173;

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.ico': 'image/x-icon', '.mp3': 'audio/mpeg',
};

// ───────── 狀態（集氣名單只存匿名裝置代碼，不存個資） ─────────
let state = { supporters: {}, lamps: {} };
try { state = { ...state, ...JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')) }; } catch { /* 首次啟動 */ }
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.mkdirSync(path.dirname(STATE_FILE), { recursive: true });
    fs.writeFile(STATE_FILE, JSON.stringify(state), () => {});
  }, 400);
}
const supportCount = (t) => (t.seed || 0) + (state.supporters[t.id]?.length || 0);
const isUnlocked = (t) => t.status === 'open' || supportCount(t) >= (t.need || Infinity);
function publicState(pid) {
  const support = {}, mine = [];
  for (const t of TEMPLES) {
    if (t.status === 'open') continue;
    support[t.id] = supportCount(t);
    if (state.supporters[t.id]?.includes(pid)) mine.push(t.id);
  }
  return { support, mine, lamps: state.lamps };
}

// ───────── HTTP ─────────
const GEMINI_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const server = http.createServer(async (req, res) => {
  let urlPath; try { urlPath = decodeURIComponent((req.url || '/').split('?')[0]); } catch { res.writeHead(400); return res.end(); }   // 壞掉的百分號編碼（例如 /%）
  if (urlPath === '/api/deity-chat') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    if (req.method !== 'POST') { res.writeHead(405); return res.end(); }
    if (!GEMINI_KEY) { res.writeHead(503, { 'Content-Type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify({ error: 'missing_api_key' })); }
    let body = '';
    for await (const ch of req) { body += ch; if (body.length > 65536) { res.writeHead(413); return res.end(); } }
    try {
      const { systemPrompt, contents } = JSON.parse(body || '{}');
      const gRes = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(GEMINI_MODEL)}:generateContent?key=${encodeURIComponent(GEMINI_KEY)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: String(systemPrompt || '').slice(0, 6000) }] },
          contents: Array.isArray(contents) ? contents.slice(-14) : [],
          generationConfig: { temperature: 0.88, maxOutputTokens: 480 },
        }),
      });
      const data = await gRes.json();
      const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
      if (!gRes.ok || !text) { res.writeHead(502, { 'Content-Type': 'application/json; charset=utf-8' }); return res.end(JSON.stringify({ error: 'upstream_failed' })); }
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ text }));
    } catch {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      return res.end(JSON.stringify({ error: 'server_error' }));
    }
  }
  if (urlPath === '/') urlPath = '/index.html';
  const file = path.normalize(path.join(PUBLIC, urlPath));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, buf) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('找不到頁面'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(buf);
  });
});

// ───────── WebSocket ─────────
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 4096 });
const clients = new Map(); // ws → player
let nextId = 1;
const clean = (s, n) => String(s ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n);
const num = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
const send = (ws, msg) => { if (ws.readyState === 1) ws.send(JSON.stringify(msg)); };
function broadcast(msg, room = null, except = null) {
  const raw = JSON.stringify(msg);
  for (const [ws, p] of clients) if (ws !== except && ws.readyState === 1 && (!room || p.room === room)) ws.send(raw);
}
const ACTS = ['bow', 'throw', 'wave', 'wash', 'offer', 'shake'];
const pub = (p) => ({ id: p.id, name: p.name, look: p.look, x: p.x, z: p.z, r: p.r, a: p.a });

wss.on('connection', (ws) => {
  const p = { id: nextId++, pid: '', name: '信眾', look: {}, room: null, x: 0, z: 0, r: 0, a: 0, budget: 80 };
  clients.set(ws, p);
  ws.on('message', (raw) => {
    if (--p.budget < 0) return; // 簡易流量限制
    let m; try { m = JSON.parse(raw); } catch { return; }
    if (!m || typeof m !== 'object') return;   // null、數字、字串等不是訊息物件，直接丟掉（否則下一行讀 m.t 會讓整個伺服器當掉）
    switch (m.t) {
      case 'hello': {
        p.pid = clean(m.pid, 40); p.name = clean(m.name, 12) || '信眾';
        const l = m.look || {};
        p.look = { skin: num(l.skin, 0, 9) | 0, hair: num(l.hair, 0, 9) | 0, hairColor: num(l.hairColor, 0, 9) | 0, top: num(l.top, 0, 9) | 0, hat: num(l.hat, 0, 9) | 0, outfit: num(l.outfit, 0, 9) | 0 };
        send(ws, { t: 'welcome', id: p.id, state: publicState(p.pid), online: clients.size });
        broadcast({ t: 'online', n: clients.size });
        if (p.room) broadcast({ t: 'join', p: pub(p) }, p.room, ws);
        break;
      }
      case 'room': {
        if (p.room) broadcast({ t: 'leave', id: p.id }, p.room, ws);
        p.room = clean(m.room, 40) || null; p.x = num(m.x, -500, 500); p.z = num(m.z, -500, 500); p.a = 0;
        if (p.room) {
          send(ws, { t: 'roster', room: p.room, players: [...clients.values()].filter((o) => o !== p && o.room === p.room).map(pub) });
          broadcast({ t: 'join', p: pub(p) }, p.room, ws);
        }
        break;
      }
      case 'pos': p.x = num(m.x, -500, 500); p.z = num(m.z, -500, 500); p.r = num(m.r, -10, 10); p.a = num(m.a, 0, 99) | 0; p.dirty = true; break;   // a：十位數 = 樓層、個位數 = 動作
      case 'act': if (p.room && ACTS.includes(m.n)) broadcast({ t: 'act', id: p.id, n: m.n }, p.room, ws); break;
      case 'emote': if (p.room) broadcast({ t: 'emote', id: p.id, e: clean(m.e, 12) }, p.room); break;
      case 'support': {
        const t = TEMPLES.find((x) => x.id === m.temple);
        if (!t || t.status === 'open' || !p.pid) break;
        const list = (state.supporters[t.id] ||= []);
        if (!list.includes(p.pid)) { list.push(p.pid); save(); }
        broadcast({ t: 'support', temple: t.id, count: supportCount(t), unlocked: isUnlocked(t), by: p.name });
        break;
      }
      case 'lamp': {
        const t = TEMPLES.find((x) => x.id === m.temple), kind = LAMPS.find((x) => x.id === m.kind);
        const name = clean(m.name, 10);
        if (!t || !kind || !name) break;
        const list = (state.lamps[t.id] ||= []);
        const lamp = { name, kind: kind.id, ts: Date.now() };
        list.push(lamp); if (list.length > 240) list.shift();
        save(); broadcast({ t: 'lamp', temple: t.id, lamp });
        break;
      }
    }
  });
  ws.on('close', () => {
    clients.delete(ws);
    if (p.room) broadcast({ t: 'leave', id: p.id }, p.room);
    broadcast({ t: 'online', n: clients.size });
  });
  ws.on('error', () => {});
});

// 每 100ms 廣播同場信眾位置
setInterval(() => {
  const rooms = new Map();
  for (const p of clients.values()) {
    p.budget = Math.min(80, p.budget + 8);
    if (!p.room || !p.dirty) continue;
    p.dirty = false;
    if (!rooms.has(p.room)) rooms.set(p.room, []);
    rooms.get(p.room).push([p.id, +p.x.toFixed(2), +p.z.toFixed(2), +p.r.toFixed(2), p.a]);
  }
  for (const [room, list] of rooms) broadcast({ t: 'snap', p: list }, room);
}, 100);

server.listen(PORT, () => console.log(`寶島神明朝聖地圖 已啟動： http://localhost:${PORT}`));
