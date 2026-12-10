// 寶島神明地圖：3D 臺灣島、宮廟節點、集氣解鎖、遊戲化交通（步行／公車／火車／高鐵／飛機）
import * as THREE from 'three';
import { mat, glow, box, cyl, ball, cone, add, bend } from '../gfx.js';
import { buildCharacter } from '../character.js';
import { TEMPLES, COAST, ISLETS, PEAKS, RING, HSR_FROM, TRANSPORTS, project, distanceKm, templeById } from '../data.js';
import * as act from '../activities.js';
import { applyEnv, kit, recolor } from '../models.js';
import { createOcean, createMotes } from '../atmosphere.js';
import { t } from '../i18n.js';
import { REGIONS, O2O_DATA, templeName, templeCity, templeDeity, templeBlurb, googleMapsUrl } from '../temples_o2o.js';

const KM = 11.1; // 1 場景單位 ≈ 11.1 公里
// 臺北 5 廟與鹿港 2 廟距離極近，圖示適度錯開讓手機手指都能精準點選
const OFFSET = {
  longshan: [-1.45, 0.55], xiahai: [-0.95, -0.75], baoan: [-0.15, -1.85],
  xingtian: [0.85, -1.1], songshan: [1.55, 0.25],
  lukang: [-0.85, -0.35], lukang_longshan: [0.65, 0.45],
};
const EL = (58 * Math.PI) / 180;
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
function inPoly(x, z, poly) {
  let c = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) c = !c;
  }
  return c;
}

export class MapScene {
  constructor(game) {
    this.game = game; this.room = 'map';
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0xa9e2f7); scene.fog = new THREE.Fog(0xa9e2f7, 90, 220);
    this.camera = new THREE.PerspectiveCamera(40, 1, 1, 500);
    applyEnv(scene);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x8fb8c8, 1.7));
    const sun = new THREE.DirectionalLight(0xfff3dd, 1.9); sun.position.set(18, 40, 14); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -24, right: 24, top: 26, bottom: -26, near: 1, far: 100 }); sun.shadow.bias = -0.0008;
    scene.add(sun);
    this.target = new THREE.Vector3(-0.4, 0, 1.6); this.dist = 50; this.fit = 50; this.t = 0; this.markers = new Map(); this.remotes = new Map(); this.offs = []; this.trip = null; this.sel = null;
    this.buildIsland(); this.buildMarkers();
    this.avatar = buildCharacter(game.profile.look); this.avatar.group.scale.setScalar(0.85); this.avatar.group.visible = false; scene.add(this.avatar.group);
    this.ray = new THREE.Raycaster();
    this.bindPointer(); this.refreshAll();
  }
  setLook() {
    this.scene.remove(this.avatar.group); this.avatar = buildCharacter(this.game.profile.look);
    this.avatar.group.scale.setScalar(0.85); this.avatar.group.visible = false; this.scene.add(this.avatar.group);
  }

  // ───────── 島嶼 ─────────
  buildIsland() {
    const scene = this.scene, poly = (this.poly = COAST.map(([lo, la]) => { const p = project(lo, la); return [p.x, p.z]; }));
    const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length, cz = poly.reduce((s, p) => s + p[1], 0) / poly.length;
    const shapeOf = (k) => { const s = new THREE.Shape(); poly.forEach(([x, z], i) => { const px = cx + (x - cx) * k, pz = cz + (z - cz) * k; i ? s.lineTo(px, -pz) : s.moveTo(px, -pz); }); return s; };
    const land = (k, depth, y, color, bevel) => {
      const g = new THREE.ExtrudeGeometry(shapeOf(k), { depth, bevelEnabled: !!bevel, bevelSize: 0.14, bevelThickness: 0.14, bevelSegments: 3, curveSegments: 4 });
      g.rotateX(-Math.PI / 2); const m = new THREE.Mesh(g, mat(color)); m.position.y = y; m.receiveShadow = true; scene.add(m); return m;
    };
    this.ocean = createOcean(); scene.add(this.ocean.mesh);
    this.motes = createMotes({ count: 60, radius: 24, height: 7, color: 0xfff3c4, size: 0.28 }); scene.add(this.motes.points);
    land(1.1, 0.02, -0.28, 0x7fd4ee); land(1.045, 0.18, -0.26, 0xf6e6b4); land(1, 0.5, -0.04, 0x9cdc7c, true);
    this.landY = 0.6;
    for (const [lo, la, r] of ISLETS) {
      const p = project(lo, la), R = r * 10;
      scene.add(cyl(R * 1.25, R * 1.3, 0.1, mat(0xf6e6b4), p.x, -0.2, p.z, 14)); const top = cyl(R, R * 1.08, 0.4, mat(0x9cdc7c), p.x, 0.1, p.z, 14); top.receiveShadow = true; scene.add(top);
      // 新畫風：島邊多一座椰子樹小島當點綴（不取代島身，島上的宮廟圖示才站得穩）
      const isl = R > 0.3 && kit('islet', { w: R * 1.5, keep: true }); if (isl) { isl.position.set(p.x + R * 1.5, -0.3, p.z + R * 0.9); isl.rotation.y = lo * 5; scene.add(isl); }
    }
    // 山脈
    const mGreen = mat(0x5fae62, { flatShading: true }), mDark = mat(0x4a9656, { flatShading: true }), snow = mat(0xf7fbff, { flatShading: true });
    for (const [lo, la, h] of PEAKS) {
      const p = project(lo, la), mk = kit(h >= 1.8 ? 'snow_mountain' : 'mountain', { h: h * 1.45, keep: true });
      if (mk) { mk.position.set(p.x, this.landY - 0.03, p.z); mk.rotation.y = lo * 7; const wide = (h * 1.7) / Math.max(mk.userData.dim[0], mk.userData.dim[2]); mk.scale.x *= wide; mk.scale.z *= wide; scene.add(mk); continue; }
      const c = cone(h * 0.8, h * 1.3, h > 1.4 ? mDark : mGreen, p.x, this.landY + h * 0.62, p.z, 6); c.rotation.y = lo * 7; c.castShadow = true; scene.add(c);
      if (h >= 1.8) { const s = cone(h * 0.26, h * 0.42, snow, p.x, this.landY + h * 1.07, p.z, 6); s.rotation.y = lo * 7; scene.add(s); }
    }
    // 樹
    const rand = rng(7), m4 = new THREE.Matrix4();
    const grove = ['tree_cluster', 'pine'].map((nm) => { let mesh = null; kit(nm, {})?.traverse((o) => { if (o.isMesh) mesh = o; }); return mesh; });
    if (grove[0]) {   // 新畫風：圓球樹叢與松樹（同一個模型用實例化畫很多棵）
      const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), pos = new THREE.Vector3(), sc = new THREE.Vector3();
      const sets = grove.filter(Boolean).map((mesh, i) => new THREE.InstancedMesh(mesh.geometry, mesh.material, i ? 36 : 96));
      const count = sets.map(() => 0);
      while (count.some((c, i) => c < sets[i].count)) {
        const x = -8 + rand() * 20, z = -18 + rand() * 36; if (!inPoly(x, z, poly) || !inPoly(x + 0.4, z, poly) || !inPoly(x - 0.4, z, poly)) continue;
        const k = count[0] < sets[0].count ? 0 : 1, s = (k ? 0.75 : 0.6) * (0.75 + rand() * 0.6);
        m4.compose(pos.set(x, this.landY - 0.02, z), q.setFromAxisAngle(up, rand() * 6.28), sc.set(s, s, s)); sets[k].setMatrixAt(count[k]++, m4);
      }
      for (const t of sets) { t.castShadow = true; t.userData.keep = true; scene.add(t); }
    } else {
      const tg = new THREE.ConeGeometry(0.16, 0.42, 5), trees = new THREE.InstancedMesh(tg, mat(0x4f9f5a), 260);
      let n = 0;
      while (n < 260) { const x = -8 + rand() * 20, z = -18 + rand() * 36; if (!inPoly(x, z, poly) || !inPoly(x + 0.3, z, poly) || !inPoly(x - 0.3, z, poly)) continue; const s = 0.7 + rand() * 0.8; m4.makeScale(s, s, s).setPosition(x, this.landY + 0.2 * s, z); trees.setMatrixAt(n++, m4); }
      trees.castShadow = true; scene.add(trees);
    }
    // 鐵路環＋高鐵
    const ring = (this.ring = RING.map(([lo, la]) => { const p = project(lo, la); return new THREE.Vector3(p.x, this.landY + 0.03, p.z); }));
    const rail = mat(0x6d6a66), hsr = mat(0xf08a2a);
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length], len = a.distanceTo(b), mid = a.clone().add(b).multiplyScalar(0.5), ry = Math.atan2(-(b.z - a.z), b.x - a.x);
      const r = box(len, 0.03, 0.09, rail, mid.x, mid.y, mid.z); r.rotation.y = ry; scene.add(r);
      if (i >= HSR_FROM) { const h = box(len, 0.035, 0.07, hsr, mid.x, mid.y + 0.02, mid.z); h.rotation.y = ry; h.translateZ(0.16); scene.add(h); }
      scene.add(cyl(0.11, 0.11, 0.05, mat(0xfaf6ee), a.x, a.y, a.z, 8));
    });
    // 幾個大站放一座小車站（臺北、花蓮、臺東、高雄、臺中）
    for (const i of [0, 8, 12, 17, 24]) { const st = kit('station', { w: 0.8, keep: true }); if (!st) break; const a = ring[i], out = new THREE.Vector3(a.x - cx, 0, a.z - cz).normalize(); st.position.set(a.x + out.x * 0.6, this.landY - 0.02, a.z + out.z * 0.6); st.rotation.y = Math.atan2(-out.x, -out.z); scene.add(st); }
    // 雲
    this.clouds = [];
    const cm = glow(0xffffff, { transparent: true, opacity: 0.85 });
    for (let i = 0; i < 7; i++) {
      const g = kit('cloud', { w: 2.1 + (i % 3) * 0.5, keep: true }) || new THREE.Group();
      if (!g.children.length) add(g, ball(1.2, cm, 0, 0, 0, 1.6, 0.6, 1), ball(0.9, cm, 1.2, 0.1, 0.2, 1.4, 0.6, 1), ball(0.8, cm, -1.1, 0, -0.1, 1.4, 0.55, 1));
      else { g.traverse((o) => { if (o.isMesh) o.castShadow = false; }); g.children[0].rotation.x = -0.95; }   // 往後躺，俯視時看得到正面的金色雲紋
      g.position.set(-26 + rand() * 52, 5 + rand() * 3, -22 + rand() * 44); g.userData.v = 0.25 + rand() * 0.35; scene.add(g); this.clouds.push(g);
    }
  }

  // ───────── 宮廟節點 ─────────
  pos(t) { const p = project(t.lon, t.lat), o = OFFSET[t.id] || [0, 0]; return new THREE.Vector3(p.x + o[0], this.landY, p.z + o[1]); }
  buildMarkers() {
    for (const t of TEMPLES) {
      const p = this.pos(t), g = new THREE.Group(); g.position.copy(p);
      if (t.island) g.position.y = 0.3;
      const hit = new THREE.Mesh(new THREE.SphereGeometry(1.45, 8, 6), new THREE.MeshBasicMaterial({ visible: false })); hit.position.y = 0.6; hit.userData.temple = t; g.add(hit);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.8, 28), new THREE.MeshBasicMaterial({ color: 0xffc533, transparent: true, opacity: 0.9, depthWrite: false })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
      this.scene.add(g);
      this.markers.set(t.id, { t, g, hit, ring, model: null, open: null, p: g.position.clone() });
    }
  }
  refreshMarker(id) {
    const m = this.markers.get(id), net = this.game.net, open = net.isUnlocked(m.t);
    if (m.open !== open) {
      if (m.model) m.g.remove(m.model);
      const tk = kit('map_temple', { h: 0.98, keep: true });
      if (tk) {   // 新畫風的小廟；還沒解鎖的改成灰階
        if (!open) tk.traverse((o) => { if (o.isMesh) o.material = recolor(o.material, 'locked', (r, g, b) => { const l = r * 0.4 + g * 0.45 + b * 0.15; return [l * 0.5 + 62, l * 0.5 + 62, l * 0.5 + 64]; }); });
        m.model = tk; tk.scale.multiplyScalar(1.45); m.g.add(tk); m.open = open;
      }
      const g = tk ? new THREE.Group() : (m.model = new THREE.Group()), c = (a, b) => mat(open ? a : b);
      if (!tk) add(g, box(0.9, 0.14, 0.7, c(0xc9c2b4, 0xb9b6b0), 0, 0.07, 0), box(0.66, 0.36, 0.48, c(0xc8322b, 0x9d9a96), 0, 0.32, 0), box(0.2, 0.26, 0.02, c(0x5a2a1a, 0x7d7a76), 0, 0.27, 0.25));
      const roof = cone(0.66, 0.34, c(0xe8742f, 0x8a8782), 0, 0.67, 0, 4); roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.85); g.add(roof);
      if (!tk) { add(g, ball(0.08, c(0xf2c443, 0xa9a6a0), 0, 0.88, 0));
      g.traverse((o) => { if (o.isMesh) o.castShadow = true; }); g.scale.setScalar(1.25); m.g.add(g); m.open = open; }
    }
    m.ring.material.color.set(open ? 0xffc533 : 0xffffff); m.ring.material.opacity = open ? 0.95 : 0.5;
    const reg = this.region || 'all';
    const o = O2O_DATA[m.t.id];
    const vis = reg === 'all' || (o && o.region === reg);
    m.g.visible = vis;
    if (m.label) {
      m.label.show = vis;
      const nm = templeName(m.t);
      m.label.el.className = 'lbl temple ' + (open ? 'open' : 'locked') + (this.sel === m.t ? ' sel' : '');
      m.label.el.textContent = open ? `⛩️ ${nm}` : `📍 ${nm}`;
    }
  }
  refreshAll() { for (const id of this.markers.keys()) this.refreshMarker(id); if (this.sel) this.select(this.sel, true); }

  renderRegionBar() {
    const bar = document.getElementById('map-regions'); if (!bar) return;
    bar.replaceChildren();
    const cur = this.region || 'all';
    for (const r of REGIONS) {
      const b = document.createElement('button');
      b.className = 'reg-pill' + (cur === r.id ? ' on' : '');
      b.textContent = t(r.key);
      b.onclick = () => { this.game.sound.tick(); this.filterRegion(r.id); };
      bar.append(b);
    }
    const listBtn = document.createElement('button');
    listBtn.className = 'reg-pill list-btn';
    listBtn.textContent = t('map_list_btn');
    listBtn.onclick = () => { this.game.sound.tick(); this.game.openTempleList(); };
    bar.append(listBtn);
  }
  filterRegion(regId) {
    this.region = regId;
    this.renderRegionBar();
    const r = REGIONS.find((x) => x.id === regId) || REGIONS[0];
    this.target.set(regId === 'all' && this.portrait ? -1.9 : r.center[0], 0, r.center[1]);
    this.dist = r.dist ? Math.min(this.fit, r.dist) : this.fit;
    this.refreshAll();
    const first = TEMPLES.find((tp) => regId === 'all' || O2O_DATA[tp.id]?.region === regId);
    if (first && regId !== 'all') this.select(first);
  }

  // ───────── 進出場景 ─────────
  enter() {
    const { game } = this, L = game.labels;
    bend.value = 0; this.region = 'all'; this.dist = this.fit; this.target.set(this.portrait ? -1.9 : -0.4, 0, 1.6); this.camFollow = null; game.sound.setMusic('map');
    for (const m of this.markers.values()) { m.label = L.add('temple'); m.label.pos.copy(m.p).add(new THREE.Vector3(0, 1.75, 0)); m.label.el.onclick = () => { if (this.trip || game.scene !== this) return; game.sound.tick(); this.select(m.t); }; }   // 名牌本身也能點，手指不用對準小廟
    this.hereLabel = L.add('name me', game.profile.name || '我');
    this.placeAvatar(); this.renderRegionBar(); this.refreshAll();
    const net = game.net;
    net.join(this.room, this.avatar.group.position.x, this.avatar.group.position.z);
    this.offs = [
      net.on('state', () => this.refreshAll()),
      net.on('support', (m) => { const tp = templeById(m.temple); if (!tp) return; this.refreshMarker(tp.id); if (m.unlocked && !this.unlockedSeen?.has(tp.id)) { (this.unlockedSeen ||= new Set()).add(tp.id); act.openUnlocked(game, tp); } }),
      net.on('roster', (m) => { if (m.room !== this.room) return; this.clearRemotes(); m.players.forEach((p) => this.addRemote(p)); }),
      net.on('join', (m) => this.addRemote(m.p)), net.on('leave', (m) => this.removeRemote(m.id)),
      net.on('snap', (m) => { for (const [id, x, z] of m.p) { const o = this.remotes.get(id); if (o) { o.ch.group.position.set(x, this.landY, z); o.label.pos.set(x, this.landY + 1.5, z); } } }),
      net.on('status', () => this.hud()),
    ];
    this.unlockedSeen = new Set(TEMPLES.filter((tp) => net.isUnlocked(tp)).map((tp) => tp.id));
    game.input.onAction = () => game.ui.primaryAction();
    game.ui.setMode('map'); this.hud(); game.ui.guide(t('map_guide'));
    this.select(templeById(game.profile.at) || TEMPLES[0]);
  }
  exit() { this.offs.forEach((f) => f()); this.offs = []; this.clearRemotes(); this.game.labels.clear(); this.game.ui.card(null); this.game.ui.guide(''); this.game.input.onAction = null; for (const m of this.markers.values()) m.label = null; }
  hud() { this.game.ui.hud({ place: t('map_place'), people: this.game.net.count, online: this.game.net.online, global: true }); }
  placeAvatar() {
    const m = this.markers.get(this.game.profile.at) || this.markers.get('longshan'), g = this.avatar.group;
    g.visible = true; g.position.set(m.p.x + 0.95, m.p.y, m.p.z + 0.35); g.rotation.y = 0;
    this.hereLabel.pos.set(g.position.x, g.position.y + 1.55, g.position.z);
    this.game.net.send({ t: 'pos', x: g.position.x + (Math.random() - 0.5) * 0.8, z: g.position.z + 0.5 + Math.random() * 0.5, r: 0, a: 0 });
  }
  addRemote(p) {
    if (this.remotes.has(p.id) || p.id === this.game.net.id) return;
    const ch = buildCharacter(p.look); ch.group.scale.setScalar(0.7); ch.group.position.set(p.x, this.landY, p.z); this.scene.add(ch.group);
    const label = this.game.labels.add('name', p.name); label.pos.set(p.x, this.landY + 1.5, p.z);
    this.remotes.set(p.id, { ch, label });
  }
  removeRemote(id) { const o = this.remotes.get(id); if (!o) return; this.scene.remove(o.ch.group); this.game.labels.remove(o.label); this.remotes.delete(id); }
  clearRemotes() { for (const id of [...this.remotes.keys()]) this.removeRemote(id); }

  // ───────── 選取宮廟 ─────────
  select(tp, keep = false) {
    const prev = this.sel; this.sel = tp;
    if (prev && prev !== tp) this.refreshMarker(prev.id);
    if (!keep) this.refreshMarker(tp.id);
    if (this.trip) return;
    const { game } = this, net = game.net, here = game.profile.at === tp.id, open = net.isUnlocked(tp), from = templeById(game.profile.at), km = distanceKm(from, tp);
    const actions = [];
    if (open) actions.push(here ? { label: t('btn_enter_3d'), primary: true, fn: () => game.enterTemple(tp.id) } : { label: t('btn_travel', { km: Math.round(km) }), primary: true, fn: () => act.openTravel(game, from, tp, this.options(from, tp), (mode) => this.startTrip(tp, mode)) });
    else {
      actions.push(net.hasSupported(tp) ? { label: t('btn_supported'), disabled: true } : { label: t('btn_support'), primary: true, fn: () => { if (net.support(tp)) { game.profile.supported.push(tp.id); game.addMerit(5); game.sound.chime(); } } });
    }
    actions.push({ label: t('btn_o2o'), fn: () => game.openTempleGuide(tp, 'transit') });
    actions.push({ label: t('btn_gmaps'), fn: () => window.open(googleMapsUrl(tp), '_blank', 'noopener,noreferrer') });
    game.ui.card({
      title: templeName(tp), sub: `${templeCity(tp)}｜${templeDeity(tp)}`, body: templeBlurb(tp),
      badge: open ? t('badge_open') : t('badge_lock'), badgeCls: open ? 'ok' : 'lock', here,
      progress: open ? null : { now: net.supportCount(tp), need: tp.need }, actions,
    });
  }

  // ───────── 交通 ─────────
  nearestRing(t) { const p = project(t.lon, t.lat); let bi = 0, bd = 1e9; this.ring.forEach((r, i) => { const d = Math.hypot(r.x - p.x, r.z - p.z); if (d < bd) { bd = d; bi = i; } }); return bi; }
  options(a, b) {
    const km = distanceKm(a, b), out = [];
    const mk = (mode) => { const path = this.path(a, b, mode), T = TRANSPORTS[mode]; return { mode, ...T, km: path.km, min: Math.round((path.km / T.kmh) * 60 + T.wait) }; };
    if (a.island || b.island) return [mk('plane')];
    if (km <= 8) out.push(mk('walk'));
    if (km <= 90) out.push(mk('bus'));
    if (km > 6) out.push(mk('train'));
    if (a.hsr && b.hsr && km > 30) out.push(mk('hsr'));
    if (km > 130) out.push(mk('plane'));
    return out;
  }
  path(a, b, mode) {
    const A = this.markers.get(a.id).p.clone(), B = this.markers.get(b.id).p.clone(), y = this.landY + 0.06; A.y = B.y = y;
    let pts;
    if (mode === 'plane') { pts = []; for (let i = 0; i <= 28; i++) { const t = i / 28, p = A.clone().lerp(B, t); p.y = y + Math.sin(t * Math.PI) * 3.6 + 0.3; pts.push(p); } }
    else {
      const ia = this.nearestRing(a), ib = this.nearestRing(b), n = this.ring.length;
      if (ia === ib || distanceKm(a, b) < 12) pts = [A, B];
      else {
        const arc = (dir) => { const o = []; for (let i = ia; ; i = (i + dir + n) % n) { o.push(i); if (i === ib) break; } return o; };
        const len = (o) => o.reduce((s, i, k) => (k ? s + this.ring[i].distanceTo(this.ring[o[k - 1]]) : 0), 0);
        const f = arc(1), r = arc(-1), west = (o) => o.every((i) => i >= HSR_FROM || i === 0);
        const pick = mode === 'hsr' ? (west(f) ? f : r) : len(f) <= len(r) ? f : r;
        pts = [A, ...pick.map((i) => this.ring[i].clone().setY(y)), B];
      }
    }
    const lens = [0]; for (let i = 1; i < pts.length; i++) lens.push(lens[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
    // 里程：直線路段用兩地的實際距離（地圖上靠太近的宮廟有刻意拉開，照畫面長度算會多出好幾倍），繞島路段至少不短於實際距離
    const real = distanceKm(a, b), drawn = lens[lens.length - 1] * KM;
    return { pts, lens, km: Math.max(0.3, mode === 'plane' ? real : pts.length === 2 ? real * 1.2 : Math.max(real * 1.15, drawn)) };
  }
  vehicle(mode) {
    const g = new THREE.Group(), w = mat(0xfaf8f2), dark = mat(0x2f3540), wheel = (x, z) => { const c = cyl(0.09, 0.09, 0.06, dark, x, 0.09, z, 8); c.rotation.z = Math.PI / 2; return c; };
    const vk = mode !== 'walk' && kit(mode, { size: { bus: 1.25, train: 2.5, hsr: 2.6, plane: 2.3 }[mode], keep: true });
    if (vk) { if (mode === 'plane') vk.position.y = -vk.userData.dim[1] / 2; g.add(vk); }
    else if (mode === 'walk') { const ch = buildCharacter(this.game.profile.look); ch.group.scale.setScalar(0.85); g.add(ch.group); g.userData.ch = ch; }
    else if (mode === 'bus') { add(g, box(0.46, 0.4, 1.1, mat(0x3fa66b), 0, 0.36, 0), box(0.47, 0.16, 0.98, dark, 0, 0.44, 0), box(0.46, 0.06, 1.1, w, 0, 0.59, 0)); for (const x of [-0.22, 0.22]) for (const z of [-0.35, 0.35]) g.add(wheel(x, z)); }
    else if (mode === 'train') { for (let i = 0; i < 3; i++) add(g, box(0.4, 0.38, 0.86, mat(i ? 0x2d5fa8 : 0xf08a2a), 0, 0.33, 0.9 - i * 0.92), box(0.41, 0.13, 0.72, dark, 0, 0.42, 0.9 - i * 0.92), box(0.42, 0.05, 0.86, w, 0, 0.22, 0.9 - i * 0.92)); }
    else if (mode === 'hsr') { add(g, box(0.4, 0.34, 2.3, w, 0, 0.31, -0.2), ball(0.2, w, 0, 0.29, 1.0, 1, 0.82, 2.4), box(0.41, 0.07, 2.3, mat(0xf08a2a), 0, 0.27, -0.2), box(0.41, 0.09, 2.0, dark, 0, 0.4, -0.2)); }
    else { add(g, ball(0.2, w, 0, 0, 0, 1, 1, 4.6), box(1.9, 0.04, 0.42, w, 0, 0, 0.05), box(0.7, 0.04, 0.24, w, 0, 0.05, -0.78), box(0.04, 0.34, 0.3, mat(0xd94a3d), 0, 0.2, -0.78), box(0.42, 0.05, 0.5, mat(0x4c9fd8), 0, 0.03, 0.6)); }
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    g.scale.setScalar(mode === 'walk' ? 1 : mode === 'plane' ? 1.1 : 0.8);
    return g;
  }
  startTrip(to, mode) {
    const { game } = this, from = templeById(game.profile.at), path = this.path(from, to, mode), T = TRANSPORTS[mode];
    const dur = mode === 'walk' ? Math.min(7, 3.5 + path.km * 0.5) : Math.min(10, Math.max(4.5, 4 + path.km / 45));
    const v = this.vehicle(mode); this.scene.add(v);
    this.trip = { ...path, t: 0, dur, v, mode, to, from, T };
    this.avatar.group.visible = false; this.hereLabel.show = false; game.ui.card(null); game.ui.guide('');
    game.ui.trip({ icon: T.icon, title: `${T.name}　${from.name} → ${to.name}`, km: path.km, min: Math.round((path.km / T.kmh) * 60 + T.wait), onSkip: () => { if (this.trip) this.trip.t = this.trip.dur; } });
    game.sound.whoosh(); this.savedDist = this.dist;
  }
  endTrip() {
    const { game } = this, tr = this.trip; this.scene.remove(tr.v); this.trip = null;
    const p = game.profile; p.at = tr.to.id; p.stats.km += tr.km; p.stats.trips++; game.addMerit(Math.max(1, Math.round(tr.km / 10)), false); game.save();
    game.ui.trip(null); game.sound.chime(); this.hereLabel.show = true; this.placeAvatar();
    game.ui.toast(`抵達 ${tr.to.city}・${tr.to.name}（${tr.T.name} ${tr.km < 10 ? tr.km.toFixed(1) : Math.round(tr.km)} 公里）`);
    this.select(tr.to); game.ui.guide('點選地圖上的宮廟，前往參拜或集氣解鎖');
  }

  // ───────── 指標操作：點選、拖曳平移、縮放 ─────────
  bindPointer() {
    const el = this.game.canvas, pts = new Map(); let moved = 0, pinch = 0;
    const active = () => this.game.scene === this && !this.trip;
    el.addEventListener('pointerdown', (e) => { if (!active()) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
    el.addEventListener('pointermove', (e) => {
      const p = pts.get(e.pointerId); if (!p || !active()) return;
      const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 1) { const s = (2 * this.dist * Math.tan((this.camera.fov * Math.PI) / 360)) / el.clientHeight; this.target.x = THREE.MathUtils.clamp(this.target.x - dx * s, -14, 12); this.target.z = THREE.MathUtils.clamp(this.target.z - (dy * s) / Math.sin(EL), -18, 19); }
      else if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) this.dist = THREE.MathUtils.clamp((this.dist * pinch) / d, 12, this.fit * 1.15); pinch = d; }
    });
    const up = (e) => {
      if (!pts.delete(e.pointerId) || !active() || moved > 10) return;
      const r = el.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), this.camera);
      const hit = this.ray.intersectObjects([...this.markers.values()].map((m) => m.hit))[0];
      if (hit) { this.game.sound.tick(); this.select(hit.object.userData.temple); }
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', (e) => pts.delete(e.pointerId));
    // 滾輪、觸控板捏合、Ctrl／⌘＋「＋」「－」都由 Input 統一接收（並擋掉整頁縮放），在地圖上改成調整高度
    this.game.input.zoomHook = (d) => { if (!active()) return false; this.dist = THREE.MathUtils.clamp(this.dist * Math.exp(d * 0.85), 12, this.fit * 1.15); return true; };
  }

  resize(w, h) {
    const cam = this.camera; cam.aspect = w / h; cam.updateProjectionMatrix();
    const tan = Math.tan((cam.fov * Math.PI) / 360), portrait = h > w;
    // 直式螢幕下方有資訊卡，島嶼只用上方約六成的高度
    const fit = portrait ? Math.max((40 * Math.sin(EL)) / (2 * tan) / 0.56, 25.5 / (2 * tan * cam.aspect)) : Math.max((40 * Math.sin(EL)) / (2 * tan), 27 / (2 * tan * cam.aspect)) * 1.22;
    if (!(this.dist > 0) || Math.abs(this.dist - this.fit) < 0.5 || this.dist > fit * 1.15) this.dist = fit; this.fit = fit; this.portrait = portrait;
    if (!(this.curDist > 0)) this.curDist = 0;
    if (this.game.scene === this && this.game.entered) for (const id of this.markers.keys()) this.refreshMarker(id);
  }
  update(dt) {
    this.t += dt; const { game } = this;
    this.ocean?.update(this.t); this.motes?.update(this.t, this.target.x, 0.5, this.target.z);
    for (const c of this.clouds) { c.position.x += c.userData.v * dt; if (c.position.x > 30) c.position.x = -30; }
    for (const m of this.markers.values()) { const s = 1 + (this.sel === m.t ? 0.18 : 0.06) * Math.sin(this.t * 3 + m.p.x); m.ring.scale.setScalar(s * (this.sel === m.t ? 1.25 : 1)); if (m.model) m.model.position.y = m.open ? Math.abs(Math.sin(this.t * 2 + m.p.z)) * 0.08 : 0; }
    this.avatar.update(dt, false, false);
    for (const o of this.remotes.values()) o.ch.update(dt, false, false);
    let tgt = this.target, dist = this.dist;
    if (this.trip) {
      const tr = this.trip; tr.t += dt; const k = Math.min(1, tr.t / tr.dur), e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2, L = tr.lens, s = e * L[L.length - 1];
      let i = 1; while (i < L.length - 1 && L[i] < s) i++;
      const a = tr.pts[i - 1], b = tr.pts[i], f = L[i] - L[i - 1] > 1e-6 ? (s - L[i - 1]) / (L[i] - L[i - 1]) : 0;
      tr.v.position.lerpVectors(a, b, f);
      const ry = Math.atan2(b.x - a.x, b.z - a.z); let d = ry - tr.v.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); tr.v.rotation.y += d * Math.min(1, dt * 8);
      if (tr.mode === 'plane') tr.v.rotation.x = -Math.cos(k * Math.PI) * 0.35; else tr.v.position.y += tr.mode === 'walk' ? 0 : Math.abs(Math.sin(this.t * 18)) * 0.015;
      tr.v.userData.ch?.update(dt, true, false);
      this.follow = (this.follow || this.target.clone()).lerp(tr.v.position, Math.min(1, dt * 4)); tgt = this.follow; dist = tr.mode === 'walk' ? 8 : tr.mode === 'plane' ? 22 : 12;
      game.ui.tripProgress(k);
      if (k >= 1) { this.endTrip(); this.follow = null; }
    } else this.follow = null;
    this.curDist = this.curDist ? this.curDist + (dist - this.curDist) * Math.min(1, dt * 3) : dist;
    this.curT = (this.curT || tgt.clone()).lerp(tgt, Math.min(1, dt * 5));
    const shift = this.portrait && !this.trip ? this.curDist * 0.05 : 0; // 直式螢幕上方有任務列、下方有資訊卡，島嶼放在中間偏上
    this.camera.position.set(this.curT.x, this.curDist * Math.sin(EL), this.curT.z + shift + this.curDist * Math.cos(EL));
    this.camera.lookAt(this.curT.x, 0, this.curT.z + shift);
  }
}
