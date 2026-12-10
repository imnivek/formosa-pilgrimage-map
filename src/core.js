// 核心小工具：存檔、輸入（鍵盤＋虛擬搖桿）、音效、DOM 標籤、多人連線
import * as THREE from 'three';
import { toScreen } from './gfx.js';
import { TEMPLES, DEFAULT_LOOK } from './data.js';

// ───────── 存檔（只存在本機瀏覽器；pid 為匿名裝置代碼） ─────────
const KEY = 'formosa-pilgrim-v1';
export function loadProfile() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem(KEY)); } catch { /* 無存檔 */ }
  const base = { pid: 'p' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36), name: '', lang: 'zh-TW', look: { ...DEFAULT_LOOK }, merit: 0, at: 'longshan',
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
    // 鏡頭手勢（在畫面空白處）：單指／滑鼠拖曳＝環繞，雙指捏合／滾輪＝遠近，連點兩下＝回正
    this.view = { dx: 0, dy: 0, zoom: 0, reset: false };
    const cv = document.getElementById('game'), pts = new Map(); let pinch = 0, lastTap = 0, moved = 0;
    if (cv) {
      cv.addEventListener('pointerdown', (e) => {
        pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; try { cv.setPointerCapture(e.pointerId); } catch { /* 忽略 */ }
        if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); }
      });
      cv.addEventListener('pointermove', (e) => {
        const p = pts.get(e.pointerId); if (!p) return;
        const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
        if (pts.size === 1) { this.view.dx += dx; this.view.dy += dy; }
        else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch > 0 && d > 0) this.view.zoom += Math.log(pinch / d); pinch = d; }
      });
      const up = (e) => {
        if (!pts.delete(e.pointerId)) return;
        if (e.type === 'pointerup' && moved < 8 && pts.size === 0) { const now = performance.now(); if (now - lastTap < 320) { this.view.reset = true; lastTap = 0; } else lastTap = now; }
      };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
    }
    this.guardPageZoom(cv);
  }
  // 遊戲鏡頭遠近：正值＝拉遠、負值＝拉近（對數刻度）。地圖場景用 zoomHook 接手，回傳 true 表示已處理
  zoomBy(d) { if (!d) return; if (this.zoomHook?.(d)) return; this.view.zoom += d; }
  // 不讓瀏覽器把整頁（含左上、右上的按鈕）一起放大縮小：
  // 觸控板雙指捏合（瀏覽器送出 Ctrl＋滾輪）、Ctrl／⌘＋滾輪、Safari 的捏合手勢、Ctrl／⌘＋「＋」「－」
  // 一律改成縮放遊戲鏡頭，介面維持原尺寸。⌘／Ctrl＋0 不攔，萬一頁面已經被放大，還能用它恢復 100%。
  guardPageZoom(cv) {
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    // 會自己捲動的面板：一般滾輪留給它們捲動
    const SCROLLER = '#modal, #worship, #card, #emotes, #creator, #title, #intro, #trip';
    const overGame = (t) => t === cv || !(t instanceof Element) || !t.closest(SCROLLER);
    const blocked = () => document.getElementById('modal')?.classList.contains('hidden') === false || !!document.querySelector('body.intro-on');
    addEventListener('wheel', (e) => {
      const px = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1);
      if (e.ctrlKey || e.metaKey) {                     // 捏合／Ctrl＋滾輪：無論游標在哪都不准整頁縮放
        e.preventDefault();
        if (!blocked()) this.zoomBy(clamp(px * 0.01, -0.5, 0.5));
        return;
      }
      if (!overGame(e.target)) return;                  // 在彈窗、面板上：照常捲動
      e.preventDefault();
      if (!blocked()) this.zoomBy(clamp(px * 0.0012, -0.25, 0.25));   // 滑鼠一格約 0.12，觸控板雙指滑動會比較細緻
    }, { passive: false, capture: true });
    // Safari（Mac 觸控板、iPhone／iPad）的捏合手勢：擋掉整頁縮放。
    // 手機的捏合已經由畫布上的雙指觸控處理，只有沒有觸控螢幕的 Mac 才在這裡換算成鏡頭遠近。
    let gs = 1;
    const desktop = !(navigator.maxTouchPoints > 0);
    document.addEventListener('gesturestart', (e) => { e.preventDefault(); gs = e.scale || 1; }, { passive: false });
    document.addEventListener('gesturechange', (e) => { e.preventDefault(); const sc = e.scale || 1; if (desktop && !blocked() && gs > 0 && sc > 0) this.zoomBy(Math.log(gs / sc)); gs = sc; }, { passive: false });
    document.addEventListener('gestureend', (e) => e.preventDefault(), { passive: false });
    // 鍵盤：Ctrl／⌘＋「＋」「－」改成鏡頭遠近
    addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const k = e.key, inn = k === '+' || k === '=' || e.code === 'NumpadAdd', out = k === '-' || k === '_' || e.code === 'NumpadSubtract';
      if (!inn && !out) return;
      e.preventDefault();
      if (!blocked()) this.zoomBy(inn ? -0.18 : 0.18);
    }, { capture: true });
  }
  // 取走這一幀累積的鏡頭手勢（Z／C 鍵旋轉、X 鍵回正）
  takeView(dt = 0) {
    const v = this.view, k = this.keys, out = { dx: v.dx, dy: v.dy, zoom: v.zoom, reset: v.reset || k.has('KeyX') };
    if (k.has('KeyZ')) out.dx += 420 * dt; if (k.has('KeyC')) out.dx -= 420 * dt;
    v.dx = v.dy = v.zoom = 0; v.reset = false; return out;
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
  haptic(ms = 12) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch {} }
  tick() { this.tone(880, 0.06, { vol: 0.08 }); }
  step(soft = false) { this.noise(soft ? 0.045 : 0.038, { vol: soft ? 0.04 : 0.055, freq: (soft ? 520 : 1050) + Math.random() * 260 }); }
  muyu() { this.tone(560, 0.13, { type: 'triangle', vol: 0.35, slide: 0.72 }); this.noise(0.05, { vol: 0.2, freq: 900 }); this.haptic(10); }
  qing() { this.tone(1046, 2.4, { vol: 0.16 }); this.tone(1568, 1.6, { vol: 0.07 }); this.tone(2093, 1.0, { vol: 0.04 }); }
  bell() { this.tone(196, 3.2, { vol: 0.22 }); this.tone(392, 2.4, { vol: 0.1 }); this.tone(587, 1.6, { vol: 0.06 }); this.haptic(28); }
  bless() { [261.6, 392, 523.3, 659.3, 784, 1046.5].forEach((f, i) => this.tone(f, 2.2 - i * 0.16, { vol: 0.085, delay: i * 0.09 })); this.haptic([18, 40, 24]); }
  whisper() { [784, 987.8, 1174.7, 1568].forEach((f, i) => this.tone(f, 0.9, { vol: 0.065, delay: i * 0.07 })); }
  clack() { this.noise(0.07, { vol: 0.5, freq: 1400 }); this.noise(0.08, { vol: 0.45, freq: 1100, delay: 0.13 }); this.tone(300, 0.06, { type: 'square', vol: 0.05, delay: 0.13 }); this.haptic(14); }
  splash() { this.noise(0.5, { vol: 0.25, freq: 3200 }); }
  chime() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.6, { vol: 0.13, delay: i * 0.11 })); }
  whoosh() { this.noise(0.6, { vol: 0.18, freq: 600 }); }
  // ───────── 情境音樂與環境音 ─────────
  // 檔案在 public/audio（以 ElevenLabs 生成）。音樂用 <audio> 串流、經 GainNode 控制音量（iOS 不能直接改 audio.volume）；
  // 環境音解碼成 buffer 無縫循環。setMusic 只記下「想聽什麼」，由 mixTick 慢慢交叉淡入淡出。
  startMusic() {
    if (this.mus) return; const c = this.ensure(); if (!c) return;
    this.mus = {}; this.ambs = {}; this.want ||= { key: null, amb: null };
    for (const k of Object.keys(MUSIC)) {
      const el = new Audio(`audio/${k}.mp3`); el.loop = true; el.preload = 'none';
      const m = { el, g: null, v: 0 };
      try { m.g = c.createGain(); m.g.gain.value = 0; c.createMediaElementSource(el).connect(m.g).connect(c.destination); } catch { m.g = null; el.volume = 0; }
      // 在這一次點擊裡先把每一首「解鎖」（行動裝置規定要在使用者手勢內 play 過，之後才能由程式切歌）
      el.play().then(() => { if (this.want.key !== k) el.pause(); }).catch(() => {});
      this.mus[k] = m;
    }
    setInterval(() => this.mixTick(), 80);
    document.addEventListener('visibilitychange', () => this.mixTick());
  }
  setMusic(key, amb = null) { this.want = { key, amb }; if (amb && this.mus && !this.ambs[amb]) this.loadAmb(amb); }
  loadAmb(k) {
    const c = this.ctx, a = this.ambs[k] = { g: c.createGain(), v: 0, src: null }; a.g.gain.value = 0; a.g.connect(c.destination);
    fetch(`audio/${k}.mp3`).then((r) => r.arrayBuffer()).then((b) => c.decodeAudioData(b)).then((buf) => { a.src = c.createBufferSource(); a.src.buffer = buf; a.src.loop = true; a.src.connect(a.g); a.src.start(); }).catch(() => {});
  }
  mixTick() {
    if (!this.mus) return; const live = this.on && !document.hidden, step = (o, target) => { const r = 0.06 * Math.max(0.4, target, o.v); o.v += Math.max(-r, Math.min(r, target - o.v)); return o.v; };
    for (const [k, m] of Object.entries(this.mus)) {
      const target = live && this.want.key === k ? MUSIC[k] : 0, v = step(m, target);
      if (m.g) m.g.gain.value = v; else m.el.volume = Math.min(1, v);
      if (target > 0 && m.el.paused) m.el.play().catch(() => {});
      else if (target === 0 && v < 0.004 && !m.el.paused) m.el.pause();
    }
    if (this.want.amb && !this.ambs[this.want.amb]) this.loadAmb(this.want.amb);
    for (const [k, a] of Object.entries(this.ambs)) a.g.gain.value = step(a, live && this.want.amb === k ? AMB[k] : 0);
  }
}
// 各曲的混音音量（依實測響度換算，讓四首聽起來一樣大聲、且低於木魚與引磬）
const MUSIC = { home: 0.33, temple: 0.5, map: 0.6, practice: 0.45 };
const AMB = { amb_home: 4.0, amb_temple: 5.0 };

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
