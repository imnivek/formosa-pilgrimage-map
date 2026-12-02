// 核心小工具：存檔、輸入（鍵盤＋虛擬搖桿）、音效、DOM 標籤、多人連線
import * as THREE from 'three';
import { toScreen } from './gfx.js';
import { TEMPLES, DEFAULT_LOOK } from './data.js';

// ───────── 存檔（只存在本機瀏覽器；pid 為匿名裝置代碼） ─────────
const KEY = 'formosa-pilgrim-v1';
export function loadProfile() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(KEY)); } catch { /* 無存檔 */ }
  const base = { pid: 'p' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36), name: '', look: { ...DEFAULT_LOOK }, merit: 0, at: 'longshan',
    stats: { pray: 0, chant: 0, sutra: 0, lamps: 0, km: 0, bwei: 0, trips: 0 }, stamps: {}, lots: [], lamps: [], supported: [], thread: false, sound: true };
  return p ? { ...base, ...p, stats: { ...base.stats, ...(p.stats || {}) } } : base;
}
export function saveProfile(p) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* 私密模式 */ } }

// ───────── 輸入 ─────────
export class Input {
  constructor(joy) {
    this.keys = new Set(); this.joy = { x: 0, y: 0 }; this.enabled = true; this.onAction = null;
    addEventListener('keydown', (e) => {
      if (/INPUT|TEXTAREA/.test(e.target.tagName)) return;
      this.keys.add(e.code);
      if ((e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyE') && !e.repeat) { e.preventDefault(); this.onAction?.(); }
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    const knob = joy.querySelector('.knob'); let id = null;
    const set = (e) => {
      const r = joy.getBoundingClientRect(), R = r.width / 2;
      let dx = e.clientX - (r.left + R), dy = e.clientY - (r.top + R);
      const len = Math.hypot(dx, dy), max = R * 0.62;
      if (len > max) { dx *= max / len; dy *= max / len; }
      knob.style.transform = `translate(${dx}px,${dy}px)`;
      this.joy.x = dx / max; this.joy.y = dy / max;
    };
    const end = (e) => { if (e.pointerId !== id) return; id = null; this.joy.x = this.joy.y = 0; knob.style.transform = ''; };
    joy.addEventListener('pointerdown', (e) => { id = e.pointerId; joy.setPointerCapture(id); set(e); e.preventDefault(); });
    joy.addEventListener('pointermove', (e) => { if (e.pointerId === id) set(e); });
    joy.addEventListener('pointerup', end); joy.addEventListener('pointercancel', end);
  }
  get() {
    if (!this.enabled) return { x: 0, y: 0 };
    const k = this.keys;
    let x = (k.has('KeyD') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyA') || k.has('ArrowLeft') ? 1 : 0);
    let y = (k.has('KeyS') || k.has('ArrowDown') ? 1 : 0) - (k.has('KeyW') || k.has('ArrowUp') ? 1 : 0);
    x += this.joy.x; y += this.joy.y;
    const len = Math.hypot(x, y);
    if (len > 1) { x /= len; y /= len; }
    return len < 0.12 ? { x: 0, y: 0 } : { x, y };
  }
}

// ───────── 音效（全部以 WebAudio 即時合成，不需音檔） ─────────
export class Sound {
  constructor() { this.on = true; this.ctx = null; this.amb = null; }
  ensure() {
    if (!this.ctx) { try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    return this.ctx;
  }
  tone(freq, dur, { type = 'sine', vol = 0.2, slide = 0, delay = 0 } = {}) {
    if (!this.on) return; const c = this.ensure(); if (!c) return;
    const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, { vol = 0.2, freq = 1800, delay = 0 } = {}) {
    if (!this.on) return; const c = this.ensure(); if (!c) return;
    const n = Math.floor(c.sampleRate * dur), buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = buf; f.type = 'bandpass'; f.frequency.value = freq; g.gain.value = vol;
    s.connect(f).connect(g).connect(c.destination); s.start(c.currentTime + delay);
  }
  tick() { this.tone(880, 0.06, { vol: 0.08 }); }
  muyu() { this.tone(560, 0.13, { type: 'triangle', vol: 0.35, slide: 0.72 }); this.noise(0.05, { vol: 0.2, freq: 900 }); }
  qing() { this.tone(1046, 2.4, { vol: 0.16 }); this.tone(1568, 1.6, { vol: 0.07 }); this.tone(2093, 1.0, { vol: 0.04 }); }
  bell() { this.tone(196, 3.2, { vol: 0.22 }); this.tone(392, 2.4, { vol: 0.1 }); this.tone(587, 1.6, { vol: 0.06 }); }
  clack() { this.noise(0.07, { vol: 0.5, freq: 1400 }); this.noise(0.08, { vol: 0.45, freq: 1100, delay: 0.13 }); this.tone(300, 0.06, { type: 'square', vol: 0.05, delay: 0.13 }); }
  splash() { this.noise(0.5, { vol: 0.25, freq: 3200 }); }
  chime() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.6, { vol: 0.13, delay: i * 0.11 })); }
  whoosh() { this.noise(0.6, { vol: 0.18, freq: 600 }); }
  // 背景：稀疏的五聲音階撥弦
  startAmbient() {
    if (this.amb) return;
    const scale = [392, 440, 523, 587, 659, 784, 880];
    this.amb = setInterval(() => {
      if (!this.on || document.hidden || Math.random() < 0.35) return;
      const f = scale[(Math.random() * scale.length) | 0] / (Math.random() < 0.4 ? 2 : 1);
      this.tone(f, 1.8, { type: 'triangle', vol: 0.035 }); if (Math.random() < 0.3) this.tone(f * 1.5, 1.4, { type: 'triangle', vol: 0.02, delay: 0.4 });
    }, 900);
  }
}

// ───────── 跟著 3D 位置移動的 DOM 標籤 ─────────
export class Labels {
  constructor(root) { this.root = root; this.items = new Set(); this.tmp = { x: 0, y: 0, visible: false, depth: 0 }; }
  add(cls, text = '') {
    const el = document.createElement('div'); el.className = 'lbl ' + cls; el.textContent = text; this.root.appendChild(el);
    const item = { el, pos: new THREE.Vector3(), show: true, maxDepth: 1e9 }; this.items.add(item); return item;
  }
  remove(item) { if (!item) return; item.el.remove(); this.items.delete(item); }
  clear() { for (const i of this.items) i.el.remove(); this.items.clear(); }
  update(camera, w, h) {
    const t = this.tmp;
    for (const i of this.items) {
      if (!i.show) { i.el.style.display = 'none'; continue; }
      toScreen(i.pos, camera, w, h, t);
      if (!t.visible || t.depth > i.maxDepth) { i.el.style.display = 'none'; continue; }
      i.el.style.display = ''; i.el.style.transform = `translate(${t.x.toFixed(1)}px,${t.y.toFixed(1)}px) translate(-50%,-100%)`;
    }
  }
}

// ───────── 多人連線（連不上伺服器時自動改為單機模式） ─────────
export class Net {
  constructor(profile) {
    this.profile = profile; this.handlers = {}; this.online = false; this.id = 0; this.count = 1; this.room = null; this.roomPos = { x: 0, z: 0 };
    this.state = { support: {}, mine: [...profile.supported], lamps: {} };
    for (const t of TEMPLES) if (t.status !== 'open') this.state.support[t.id] = (t.seed || 0) + (profile.supported.includes(t.id) ? 1 : 0);
    for (const l of profile.lamps) (this.state.lamps[l.temple] ||= []).push(l);
  }
  on(type, fn) { (this.handlers[type] ||= new Set()).add(fn); return () => this.handlers[type].delete(fn); }
  emit(type, m) { this.handlers[type]?.forEach((fn) => fn(m)); }
  connect() {
    // 預設連同一台主機的 /ws；靜態網站（如 GitHub Pages）可在 index.html 設定 window.FORMOSA_WS_URL 指向另外架設的連線伺服器
    const url = window.FORMOSA_WS_URL || `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws`;
    let ws;
    try { ws = new WebSocket(url); } catch { return; }
    this.ws = ws;
    ws.onopen = () => { this.online = true; this.ever = true; this.fails = 0; this.hello(); if (this.room) this.send({ t: 'room', room: this.room, ...this.roomPos }); this.emit('status'); };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch { return; }
      if (m.t === 'welcome') { this.id = m.id; this.state = m.state; this.count = m.online; this.emit('state'); }
      else if (m.t === 'online') { this.count = m.n; this.emit('status'); }
      else if (m.t === 'support') { this.state.support[m.temple] = m.count; this.emit('support', m); this.emit('state'); }
      else if (m.t === 'lamp') { (this.state.lamps[m.temple] ||= []).push(m.lamp); this.emit('lamp', m); }
      else this.emit(m.t, m);
    };
    ws.onclose = () => {
      const was = this.online; this.online = false; if (was) this.emit('status');
      this.fails = (this.fails || 0) + 1;
      if (!this.ever && this.fails >= 3) return; // 從未連上（純靜態網站）：停止重試，維持單機模式
      setTimeout(() => this.connect(), Math.min(30000, 4000 * this.fails));
    };
    ws.onerror = () => {};
  }
  hello() { this.send({ t: 'hello', pid: this.profile.pid, name: this.profile.name, look: this.profile.look }); }
  send(m) { if (this.ws?.readyState === 1) this.ws.send(JSON.stringify(m)); }
  join(room, x = 0, z = 0) { this.room = room; this.roomPos = { x, z }; this.send({ t: 'room', room, x, z }); }
  supportCount(t) { return this.state.support[t.id] ?? (t.seed || 0); }
  isUnlocked(t) { return t.status === 'open' || this.supportCount(t) >= t.need; }
  hasSupported(t) { return this.state.mine.includes(t.id); }
  support(t) {
    if (this.hasSupported(t)) return false;
    this.state.mine.push(t.id);
    if (this.online) this.send({ t: 'support', temple: t.id });
    else { this.state.support[t.id] = this.supportCount(t) + 1; const m = { temple: t.id, count: this.state.support[t.id], unlocked: this.isUnlocked(t), by: this.profile.name }; setTimeout(() => { this.emit('support', m); this.emit('state'); }, 0); }
    return true;
  }
  lamps(templeId) { return this.state.lamps[templeId] || []; }
  lamp(templeId, name, kind) {
    if (this.online) this.send({ t: 'lamp', temple: templeId, name, kind });
    else { const lamp = { name, kind, ts: Date.now() }; (this.state.lamps[templeId] ||= []).push(lamp); setTimeout(() => this.emit('lamp', { temple: templeId, lamp }), 0); }
  }
}
