// 進廟開場：畫面上下壓暗、鏡頭從廟埕緩緩升起推向殿宇，再切到主神特寫，同時打出廟名、主祀與近期的日子。
// 宮廟資料有 video（影片網址，慣例放 public/video/<宮廟代號>.mp4）時，把影片半透明疊在場景上播放；
// 影片讀不到就自動退回運鏡版。每間廟每次開啟遊戲只自動播一次，之後可以從布告欄重看。
import * as THREE from 'three';
import { h } from './ui.js';
import * as world from './world.js';

const seen = new Set();
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export function playIntro(g, sc, force = false) {
  const t = sc.temple, def = sc.def;
  if (!t || !def || def.private || sc.mode !== 'walk' || (!force && seen.has(t.id))) return false;
  seen.add(t.id);
  const el = document.getElementById('intro');
  // 主神所在的那一站：供奉主祀神明且有神像的；找不到就用第一個有神像的
  const withStatue = sc.stations.filter((s) => s.kind === 'deity' && s.statue && s.look);
  const main = withStatue.find((s) => world.stationDeities(t, s)[0] === t.deityKind) || withStatue[0] || null;
  const d = world.deityOf(t.deityKind);
  const lines = [t.blurb, d ? `主祀${d.name}——${d.role}。${d.intro}` : `主祀${t.deity}。`, world.templeSoon(g, t)].filter(Boolean);

  // ── 畫面 ──
  const line = h('p', { class: 'line' }), skip = h('button', { class: 'skip' }, '略過 ▸');
  let video = null;
  if (t.video) {
    video = h('video', { src: t.video, playsInline: true, preload: 'auto' }); video.muted = !g.sound.on;
    video.addEventListener('error', () => { video?.remove(); video = null; });   // 讀不到影片：退回運鏡版
    video.addEventListener('ended', () => end());
    video.play().catch(() => { if (!video) return; video.muted = true; video.play().catch(() => {}); });
  }
  el.replaceChildren(...[video, h('div', { class: 'bar-t' }, h('h1', {}, t.name), h('p', { class: 'sub' }, `${t.city}｜主祀 ${t.deity}`)), h('div', { class: 'bar-b' }, line, skip)].filter(Boolean));
  el.classList.remove('hidden'); document.body.classList.add('intro-on');
  const say = (text) => { line.style.opacity = 0; setTimeout(() => { line.textContent = text; line.style.opacity = 1; }, 320); };
  line.textContent = lines[0] || '';

  // ── 運鏡 ──
  sc.mode = 'intro'; g.input.enabled = false; g.ui.showStation(null); g.ui.guide('');
  const sp = def.spawn, aim = main ? V(main.look[0], 0, main.look[2]) : V(sp.x + Math.sin(sp.r) * 20, 0, sp.z + Math.cos(sp.r) * 20);
  const dir = V(aim.x - sp.x, 0, aim.z - sp.z).normalize(), y0 = sc.H(sp.x, sp.z, sp.level || 0);
  // 第一鏡：從廟門外低處出發，穿過牌樓往前推、慢慢升高，看向前方的殿宇
  const a0 = V(sp.x, y0 + 2.0, sp.z).addScaledVector(dir, -9), a1 = V(sp.x, y0 + 5.2, sp.z).addScaledVector(dir, -1);
  const at0 = V(sp.x, y0 + 4.6, sp.z).addScaledVector(dir, 8), at1 = V(sp.x, y0 + 4.0, sp.z).addScaledVector(dir, 22);
  const A = { p: a0.clone(), pp: a0.clone(), t: at0.clone(), tp: at0.clone(), fov: 44, range: 80 };
  const ease = (k) => k * k * (3 - 2 * k);
  let shot = 0, T = 0, done = false, B = null;
  const D1 = 5.2, D2 = 5.2;
  sc.focus = A; sc.snapCam = true;
  const tick = (dt) => {
    if (done) return true;
    T += dt;
    if (shot === 0) {
      const k = ease(Math.min(1, T / D1)); A.p.lerpVectors(a0, a1, k); A.pp.copy(A.p); A.t.lerpVectors(at0, at1, k); A.tp.copy(A.t);
      if (T >= D1) {
        B = main && sc.statueShot(main, { x: main.x, z: main.z });
        if (!B) { if (!video) end(); return !video; }
        // 第二鏡：切到主神正前方，慢慢推近；神龕的燈一起亮起來
        shot = 1; T = 0; B.p0 = B.p.clone(); B.pp0 = B.pp.clone(); B.fov = 38;
        sc.showcase = main; sc.focus = B; sc.snapCam = true; main.statue.userData.deity?.bless?.(); g.sound.qing?.(); say(lines[1] || '');
      }
    } else {
      const k = Math.min(1, T / D2) * 0.16; B.p.lerpVectors(B.p0, B.t, k); B.pp.lerpVectors(B.pp0, B.tp, k);
      if (shot === 1 && T > D2 * 0.55 && lines[2]) { shot = 2; say(lines[2]); }
      if (T >= D2 + (lines[2] ? 1.6 : 0) && !video) { end(); return true; }
    }
    return false;
  };
  sc.tick(tick);

  function end() {
    if (done) return; done = true;
    video?.pause(); el.classList.add('hidden'); el.replaceChildren(); document.body.classList.remove('intro-on');
    removeEventListener('keydown', key); sc.introEnd = null;
    sc.focus = null; sc.showcase = null; g.input.enabled = true;
    if (sc.mode === 'intro') { sc.mode = 'walk'; sc.guide(); }
    if (sc.pendingNote) { g.ui.toast(sc.pendingNote); sc.pendingNote = null; }
  }
  const key = (e) => { if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') { e.preventDefault(); end(); } };
  addEventListener('keydown', key); skip.onclick = () => { g.sound.tick(); end(); };
  sc.introEnd = end;
  return true;
}
