// 場景引擎（廟宇與個人禪修空間共用）：
// 角色移動與碰撞、地形高度與樓層、屋頂／樓板淡出、參拜鏡頭、場景內 3D 演出、參拜動線、NPC、其他信眾同步
//
// 場景定義（def）除了 group／boxes／circles／fades／stations／route／bounds／spawn 之外，可選：
//   heightAt(x, z, level)   地面高度（台基、月台、樓梯、地下層）
//   areas  { [level]: [[x0,x1,z0,z1], …] }   非 0 樓層的可走範圍（0 樓用 bounds 加碰撞框）
//   links  [{ box, to }]    走進範圍就切換樓層（樓梯上半段、下半段各一個）
//   cams   { [level]: { h, back } }   各樓層的跟隨鏡頭高度與後退距離
//   private（不與其他人同場）、sky、bend、wake（醒來的位置）、onEnter(scene)
//   board { x, z, ry }   布告欄的位置（引擎代為擺放，並在前方加一個站點）
// 站點可加 deities（這一站供奉哪些神明，參拜後收進圖鑑）、rite（走到或做完會收到哪張科儀小卡）。
// 碰撞框可加第 5 個元素指定樓層（省略 = 0 樓，'*' = 所有樓層）。
import * as THREE from 'three';
import { bend, patch, CLASSIC, box, mat, plaque } from '../gfx.js';
import { buildCharacter } from '../character.js';
import { LAMPS } from '../data.js';
import * as act from '../activities.js';
import { applyEnv, prop } from '../models.js';
import * as perform from '../perform.js';
import { openPractice } from '../practice.js';
import { hasSkill, needSkill } from '../skills.js';
import * as world from '../world.js';
import { MOODS, MOOD_ORDER, defaultMood, createSkyDome, createMotes, createSunbeam, createIncenseSmoke, spawnBlessingAura, spawnPrayerOrb, spawnFootstepPuff } from '../atmosphere.js';
import { deityBlessing } from '../blessings.js';
import { buildOffering3D, buildHandheldLantern, LONGSHAN_HERITAGE } from '../offerings.js';
import { findPath, drawTempleMap, openTempleMap } from '../minimap.js';
import { openDeityChat, hasDeityPersona } from '../deity_chat.js';

// 表情對應的身體動作（自己與其他信眾共用）
const EMOTE_ACT = { '👋': 'wave', '👏': 'clap', '🎉': 'cheer', '😊': 'nod', '感恩': 'nod' };
const NUM = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫'];
const PR = 0.42;      // 角色碰撞半徑
const SIT_Y = 0.13;   // 坐在蒲團上墊高
const inBox = (x, z, b, m = 0) => x > b[0] - m && x < b[1] + m && z > b[2] - m && z < b[3] + m;
// 動作代碼（同步給其他信眾）：十位數 = 樓層、個位數 = 0 站 1 走 2 合十 3 跪 4 坐
const encode = (lv, a) => ((lv + 10) % 10) * 10 + a;
const decode = (v) => { const t = Math.floor(v / 10) % 10; return [t > 5 ? t - 10 : t, v % 10]; };

export class TempleScene {
  constructor(game, def, temple) {
    this.game = game; this.def = def; this.temple = temple; this.room = def.private ? '' : 'temple:' + temple.id;
    const scene = (this.scene = new THREE.Scene()), sky = def.sky ?? 0xcfeaf7;
    scene.background = new THREE.Color(sky); scene.fog = new THREE.FogExp2(sky, def.private ? 0.0052 : 0.0044);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 400);
    applyEnv(scene);
    this.skyDome = createSkyDome(); scene.add(this.skyDome.mesh);
    this.hemi = new THREE.HemisphereLight(0xfff6e6, 0x9a8a78, 1.55); scene.add(this.hemi);
    const sun = (this.sun = new THREE.DirectionalLight(0xfff1dc, 2.1));
    sun.castShadow = true; sun.shadow.mapSize.set(game.mobile ? 1024 : 2048, game.mobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
    scene.add(sun, sun.target);
    this.altar = new THREE.PointLight(0xffd9a0, 0, 0, 1.6); scene.add(this.altar);
    // 神像主光：參拜時從斜前上方打下來並帶陰影，神像才有立體感；另一盞從背後勾出輪廓
    const key = (this.key = new THREE.SpotLight(0xfff1de, 0, 30, 0.48, 0.7, 1.1)); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.camera.near = 1; key.shadow.camera.far = 30; key.shadow.autoUpdate = false;
    const rimL = (this.rimL = new THREE.SpotLight(0xffc98a, 0, 16, 0.75, 0.8, 1.1));
    scene.add(key, key.target, rimL, rimL.target);
    scene.add(def.group);

    // 世界級光影氛圍層：浮動金光微塵、丁達爾聖光柱、裊裊香煙、燈籠／神龕暖點光
    this.motes = createMotes({ count: game.mobile ? 68 : 120, radius: def.private ? 14 : 28, height: def.private ? 6.5 : 11 });
    scene.add(this.motes.points);
    this.sunbeams = (def.sunbeams || []).map((cfg) => { const b = createSunbeam(cfg); scene.add(b.mesh); return b; });
    this.smokes = (def.smokes || []).map((cfg) => { const s = createIncenseSmoke(cfg.x, cfg.y, cfg.z, cfg); scene.add(s.points); return s; });
    this.warmLights = (def.lights || []).map((cfg, i) => {
      const l = new THREE.PointLight(cfg.color ?? 0xffb85c, cfg.intensity ?? 2.4, cfg.dist ?? 15, 1.5);
      l.position.set(cfg.x, cfg.y, cfg.z); scene.add(l);
      return { light: l, base: cfg.intensity ?? 2.4, always: !!cfg.always, phase: i * 1.9 };
    });
    this.moodId = game.profile.mood || defaultMood();
    this.sunOff = new THREE.Vector3(28, 52, 30);
    this.vel = { x: 0, z: 0 }; this.stepT = 0; this.lean = 0;

    this.level = def.spawn.level || 0;
    this.H = (x, z, lv = this.level) => (def.heightAt ? def.heightAt(x, z, lv) : 0);
    this.me = buildCharacter(game.profile.look); this.me.xray(); scene.add(this.me.group);
    this.pos = { x: def.spawn.x, z: def.spawn.z }; this.y = this.H(this.pos.x, this.pos.z); this.rot = def.spawn.r; this.moving = false; this.praying = false;
    this.mode = 'walk'; this.cur = null; this.done = new Set(); this.routeDone = false; this.t = 0; this.sendT = 0; this.lastSent = '';
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3(); this.snapCam = true;
    this.orbA = { yaw: 0, pitch: 0, zoom: 1 }; this.orbB = { yaw: 0, pitch: 0, zoom: 1 }; this.orbT = 0;   // 使用者自己轉的視角：A＝走動時、B＝參拜／修行時
    this.remotes = new Map(); this.labels = []; this.offs = [];
    this.timers = []; this.tickers = new Set(); this.carried = []; this.litter = []; this.focus = null;

    // 站點（含 NPC 交談點）
    this.stations = def.stations.map((s) => ({ ...s, level: s.level || 0 }));
    if (def.board) {   // 布告欄：近期的日子、殿內供奉、廟方公告
      const b = def.board, ry = b.ry || 0, side = Math.abs(Math.sin(ry)) > 0.7, o = boardProp(); o.position.set(b.x, this.H(b.x, b.z, 0), b.z); o.rotation.y = ry; scene.add(o);
      if (!b.placed) { b.placed = true; def.boxes.push(side ? [b.x - 0.3, b.x + 0.3, b.z - 1.3, b.z + 1.3] : [b.x - 1.3, b.x + 1.3, b.z - 0.3, b.z + 0.3]); }
      this.stations.push({ id: 'board', kind: 'board', title: '布告欄', sub: '近期的日子・殿內供奉・廟方公告', x: b.x + Math.sin(ry) * 1.6, z: b.z + Math.cos(ry) * 1.6, r: 1.4, face: ry + Math.PI, level: 0,
        info: '這間廟近期有哪些神明聖誕、殿內供奉哪幾位神明，都貼在這裡。成為信眾後，日子快到時會收到提醒。' });
    }
    this.npcs = (def.npcs || []).map((n) => {
      const ch = buildCharacter(n.look), lv = n.level || 0; ch.group.position.set(n.x, this.H(n.x, n.z, lv), n.z); ch.group.rotation.y = n.rot || 0; scene.add(ch.group);
      this.stations.push({ id: 'npc:' + n.id, kind: 'npc', title: n.name, sub: '點一下可以交談', x: n.x + Math.sin(n.rot || 0) * 1.3, z: n.z + Math.cos(n.rot || 0) * 1.3, r: 1.7, npc: n, quiet: true, level: lv });
      return { ...n, ch, line: 0 };
    });
    this.wanderers = (def.wanderers || []).map((w, i) => {
      const ch = buildCharacter(w.look); scene.add(ch.group);
      return { ...w, ch, i: (i * 3) % w.path.length, x: w.path[0][0], z: w.path[0][1], wait: 0, rot: 0 };
    });
    const place = (name, x, z, ry, scale, lv) => { const o = prop(name, scale); o.position.set(x, this.H(x, z, lv), z); o.rotation.y = ry; scene.add(o); return o; };
    for (const s of this.stations) {
      const idx = def.route.indexOf(s.id); s.order = idx; s.y = this.H(s.x, s.z, s.level);
      const m = patch(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }));
      s.ring = new THREE.Mesh(new THREE.RingGeometry(s.r * 0.74, s.r * 0.88, 40), m);
      s.ring.rotation.x = -Math.PI / 2; s.ring.position.set(s.x, s.y + 0.07, s.z); s.ring.visible = !s.quiet; scene.add(s.ring);
      // 引擎代為擺放的 3D 道具：神前拜墊；誦經位的蒲團、木魚、磬
      const f = s.face ?? Math.PI;
      if (s.kind === 'deity' && s.cushion !== false) place('cushion', ...this.local(s, 0, 0.3), f, 1.1, s.level);
      if (s.kind === 'chant') { place('zafu', s.x, s.z, f, 1, s.level); place('muyu', ...this.local(s, -0.3, 0.66), f, 0.85, s.level); place('qing', ...this.local(s, 0.42, 0.6), f, 1, s.level); }
    }
    // 下一站光柱
    const bm = patch(new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    this.beacon = new THREE.Group();
    this.beacon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 7, 20, 1, true), bm));
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 4), patch(new THREE.MeshBasicMaterial({ color: 0xffb300 })));
    this.arrow.rotation.x = Math.PI; this.beacon.add(this.arrow); this.beacon.children[0].position.y = 3.5; scene.add(this.beacon);
  }

  // 站點座標系（lx：角色左手邊為正；lz：前方為正）→ 世界座標
  local(s, lx, lz) { const r = s.face ?? Math.PI, c = Math.cos(r), n = Math.sin(r); return [s.x + lx * c + lz * n, s.z - lx * n + lz * c]; }
  setLook() { this.scene.remove(this.me.group); this.me = buildCharacter(this.game.profile.look); this.me.xray(); this.scene.add(this.me.group); }
  // 計時與逐幀工作（跟著場景更新走，離開場景時一併清掉）
  after(sec, fn) { this.timers.push({ t: sec, fn }); }
  tick(fn) { this.tickers.add(fn); }

  // ───────── 進出場景 ─────────
  enter() {
    const { game, def } = this, L = game.labels;
    this.mode = 'walk'; this.praying = false; this.snapCam = true; this.cur = null; this.focus = null;
    this.resetView(this.orbA); this.resetView(this.orbB); game.input.takeView();
    this.pos = { x: def.spawn.x, z: def.spawn.z }; this.rot = def.spawn.r; this.level = def.spawn.level || 0; this.y = this.H(this.pos.x, this.pos.z);
    this.done = new Set(); this.routeDone = false;
    this.meLabel = L.add('name me', game.profile.name);
    for (const s of this.stations) {
      if (s.quiet && s.kind !== 'npc') continue;
      s.label = L.add('st' + (s.kind === 'npc' ? ' npc' : ''), (s.order >= 0 ? NUM[s.order] + ' ' : '') + s.title);
      s.label.pos.set(s.x, s.y + (s.kind === 'npc' ? 1.9 : 0), s.kind === 'npc' ? s.npc.z : s.z + s.r + 0.2); s.label.maxDepth = 60;
      if (s.kind === 'npc') s.label.pos.x = s.npc.x;
    }
    for (const w of this.wanderers) { w.label = L.add('name npcname', w.name); w.label.maxDepth = 50; }
    this.refreshRings(); this.refreshLamps();
    const net = game.net;
    net.join(this.room, this.pos.x, this.pos.z);
    this.offs = [
      net.on('roster', (m) => { if (m.room === this.room) { this.clearRemotes(); m.players.forEach((p) => this.addRemote(p)); this.hud(); } }),
      net.on('join', (m) => { this.addRemote(m.p); this.hud(); game.ui.toast(`${m.p.name} 來到了 ${this.temple.name}`); }),
      net.on('leave', (m) => { this.removeRemote(m.id); this.hud(); }),
      net.on('snap', (m) => { for (const [id, x, z, r, a] of m.p) { const o = this.remotes.get(id); if (o) { o.tx = x; o.tz = z; o.tr = r; [o.lv, o.a] = decode(a); } } }),
      net.on('emote', (m) => { this.bubble(m.id, m.e); const a = EMOTE_ACT[m.e], ch = this.remotes.get(m.id)?.ch; if (a && ch?.has(a)) ch.play(a); }),
      net.on('act', (m) => { const o = this.remotes.get(m.id); if (o) m.n === 'bow' ? o.ch.bow() : o.ch.play(m.n); }),
      net.on('lamp', (m) => { if (m.temple === this.temple.id) { this.refreshLamps(); if (m.lamp.name) game.ui.toast(`🪔 ${m.lamp.name} 的${LAMPS.find((l) => l.id === m.lamp.kind)?.name || '燈'}亮起來了`); } }),
      net.on('status', () => this.hud()),
    ];
    game.input.onAction = () => game.ui.primaryAction();
    game.ui.setMode('temple'); this.hud();
    if (def.wake && this.wakeNext) {   // 從禪修空間醒來
      const w = def.wake; this.pos = { x: w.x, z: w.z }; this.rot = w.r; this.y = this.H(w.x, w.z); this.mode = 'busy';
      this.me.wake(() => { if (this.mode === 'busy') this.mode = 'walk'; });
    }
    this.wakeNext = false;
    if (def.note) this.after(1, () => { if (this.mode === 'intro') this.pendingNote = def.note; else game.ui.toast(def.note); });   // 開場介紹播放中就等播完再說
    if (!def.private && !this.stations.some((s) => s.rite === 'enter')) this.after(14, () => world.rite(game, 'enter'));
    def.onEnter?.(this);
    this.setMood(game.profile.mood || this.moodId, true);
    this.sceneMusic();
    if (!game.profile.hintView) { game.profile.hintView = true; game.save(); this.after(5, () => game.ui.toast('👆 拖曳畫面可以轉動視角，雙指或滾輪拉近拉遠，連點兩下回正')); }
    this.guide();
  }
  setMood(id, instant = false) {
    const m = MOODS[id] || MOODS.morning;
    this.moodId = m.id; this.game.profile.mood = m.id; this.game.save();
    this.game.ui.refreshMood?.(m);
    this.game.fx?.setMood({ bloomStr: m.bloomStr, bloomThresh: m.bloomThresh, vignette: m.id === 'night' ? 0.34 : 0.22, warmth: m.id === 'sunset' ? 0.09 : m.id === 'morning' ? 0.05 : m.id === 'night' ? -0.02 : 0.02, exposure: m.exposure });
    if (instant) this.applyMood(1);
  }
  cycleMood() {
    const next = MOOD_ORDER[(MOOD_ORDER.indexOf(this.moodId) + 1) % MOOD_ORDER.length];
    this.setMood(next, false);
    const m = MOODS[next];
    this.game.ui.toast(`${m.icon} 光影氛圍：${m.label}`);
  }
  applyMood(k) {
    const m = MOODS[this.moodId] || MOODS.morning, u = this.skyDome.uniforms;
    u.uZenith.value.lerp(_c1.set(m.zenith), k);
    u.uHorizon.value.lerp(_c2.set(m.horizon), k);
    u.uGround.value.lerp(_c3.set(m.ground), k);
    u.uSunColor.value.lerp(_c4.set(m.sunColor), k);
    u.uNight.value += ((m.id === 'night' ? 1 : 0) - u.uNight.value) * k;
    this.sunOff.lerp(_v1.set(...m.sunPos), k);
    u.uSunDir.value.copy(this.sunOff).normalize();
    this.scene.background.lerp(_c5.set(m.fog), k);
    this.scene.fog.color.copy(this.scene.background);
    this.sun.color.lerp(_c4.set(m.sunColor), k);
    this.sun.intensity += (m.sunInt - this.sun.intensity) * k;
    this.hemi.color.lerp(_c1.set(m.hemiSky), k);
    this.hemi.groundColor.lerp(_c2.set(m.hemiGnd), k);
    this.hemi.intensity += (m.hemiInt - this.hemi.intensity) * k;
    this.scene.environmentIntensity += (m.envInt - this.scene.environmentIntensity) * k;
    this.motes.uniforms.uColor.value.lerp(_c3.set(m.moteColor), k);
    this.motes.uniforms.uOpacity.value += ((m.id === 'night' ? 0.92 : 0.72) - this.motes.uniforms.uOpacity.value) * k;
    for (const b of this.sunbeams) b.uniforms.uOpacity.value += (b.baseOp * (m.rayOp / 0.22) - b.uniforms.uOpacity.value) * k;
  }
  exit() {
    this.introEnd?.(); this.cancelAutoWalk?.(true); this.seek = null; document.body.classList.remove('walking');
    if (this.handLantern) { this.handLantern.parent?.remove(this.handLantern); this.handLantern = null; this.game.ui.refreshLantern?.(false); }
    this.offs.forEach((f) => f()); this.offs = []; this.clearRemotes();
    this.timers = []; this.tickers.clear(); perform.clear(this); this.me.release();
    this.game.labels.clear(); this.game.ui.showStation(null); this.game.ui.guide(''); this.game.input.onAction = null; this.game.labelsHidden = false;
    bend.value = 0;
  }
  openMap() {
    if (this.mode !== 'walk') return;
    openTempleMap(this);
  }
  buildTrail3D(path, dest) {
    this.clearTrail3D();
    const g = new THREE.Group();
    const dotGeo = new THREE.SphereGeometry(0.11, 10, 10);
    const dotMat = patch(new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.78 }));
    let prev = { x: this.pos.x, z: this.pos.z };
    for (const pt of path) {
      const d = Math.hypot(pt.x - prev.x, pt.z - prev.z);
      const n = Math.max(1, Math.floor(d / 2.4));
      for (let i = 1; i <= n; i++) {
        const t = i / n, x = prev.x + (pt.x - prev.x) * t, z = prev.z + (pt.z - prev.z) * t;
        const m = new THREE.Mesh(dotGeo, dotMat);
        m.position.set(x, this.H(x, z) + 0.24, z);
        m.userData.phase = i * 0.6;
        g.add(m);
      }
      prev = pt;
    }
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.72, 32), patch(new THREE.MeshBasicMaterial({ color: 0xffc533, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })));
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(dest.x, this.H(dest.x, dest.z) + 0.09, dest.z);
    g.add(ring); g.userData.ring = ring;
    this.scene.add(g); this.trail3D = g;
  }
  clearTrail3D() {
    if (!this.trail3D) return;
    this.scene.remove(this.trail3D);
    this.trail3D = null;
  }
  cancelAutoWalk(quiet = false) {
    if (!this.autoWalk) return;
    this.autoWalk = null;
    this.clearTrail3D();
    this.game.ui.refreshAutoWalk?.(null);
    if (!quiet) this.game.ui.toast('已切換回手動移動');
  }
  autoWalkTo(s) {
    if (!s || this.mode !== 'walk') return false;
    const targetLv = s.level || 0;
    if (targetLv !== this.level) {
      const link = (this.def.links || []).find((l) => l.to === targetLv);
      if (link) {
        const lx = (link.box[0] + link.box[1]) * 0.5, lz = (link.box[2] + link.box[3]) * 0.5;
        const path = findPath(this, this.pos.x, this.pos.z, lx, lz, this.level) || [{ x: lx, z: lz }];
        this.autoWalk = { target: s, finalTarget: s, path, idx: 0, title: s.title, stuckT: 0, lastX: this.pos.x, lastZ: this.pos.z };
        this.seek = s; this.buildTrail3D(path, { x: lx, z: lz });
        this.game.ui.toast(`🧭 自動前往「${s.title}」`);
        return true;
      }
      this.level = targetLv; this.pos.x = s.x; this.pos.z = s.z; this.y = this.H(s.x, s.z); this.rot = s.face ?? Math.PI;
      this.setStation(s, true); this.game.ui.toast(`✨ 已抵達「${s.title}」`);
      return true;
    }
    const path = findPath(this, this.pos.x, this.pos.z, s.x, s.z, this.level);
    if (!path) {
      this.pos.x = s.x; this.pos.z = s.z; this.y = this.H(s.x, s.z); this.rot = s.face ?? Math.PI;
      this.setStation(s, true); this.game.ui.toast(`✨ 已抵達「${s.title}」`);
      return true;
    }
    this.autoWalk = { target: s, path, idx: 0, title: s.title, stuckT: 0, lastX: this.pos.x, lastZ: this.pos.z };
    this.seek = s; this.buildTrail3D(path, s);
    this.game.ui.toast(`🧭 自動前往「${s.title}」（移動方向鍵可隨時接管）`);
    return true;
  }
  autoWalkToPoint(x, z) {
    if (this.mode !== 'walk') return false;
    const path = findPath(this, this.pos.x, this.pos.z, x, z, this.level);
    if (!path) { this.game.ui.toast('找不到通往該處的路線'); return false; }
    this.autoWalk = { target: null, dest: { x, z }, path, idx: 0, title: '指定地點', stuckT: 0, lastX: this.pos.x, lastZ: this.pos.z };
    this.buildTrail3D(path, { x, z });
    return true;
  }
  toggleLantern() {
    if (this.handLantern) {
      this.handLantern.parent?.remove(this.handLantern); this.handLantern = null;
      this.game.ui.refreshLantern?.(false); this.game.ui.toast('🏮 已收起手提祈福燈籠');
    } else {
      this.handLantern = buildHandheldLantern();
      this.me.hold('R', this.handLantern, 0.04, -0.04, 0.06);
      this.game.ui.refreshLantern?.(true); this.game.sound.chime();
      this.game.ui.toast('🏮 提上祈福燈籠！切換「暮霞」或「夜參」更有氛圍');
    }
  }
  hud() { this.game.ui.hud({ place: this.temple.name, people: this.remotes.size + 1, online: this.game.net.online, solo: !!this.def.private }); }

  // ───────── 其他信眾 ─────────
  addRemote(p) {
    if (this.remotes.has(p.id) || p.id === this.game.net.id) return;
    const ch = buildCharacter(p.look), [lv, a] = decode(p.a || 0); ch.group.position.set(p.x, this.H(p.x, p.z, lv), p.z); this.scene.add(ch.group);
    const label = this.game.labels.add('name', p.name); label.maxDepth = 70;
    this.remotes.set(p.id, { ch, label, x: p.x, z: p.z, r: p.r || 0, tx: p.x, tz: p.z, tr: p.r || 0, a, lv, name: p.name });
  }
  removeRemote(id) { const o = this.remotes.get(id); if (!o) return; this.scene.remove(o.ch.group); this.game.labels.remove(o.label); this.game.labels.remove(o.bub); this.remotes.delete(id); }
  clearRemotes() { for (const id of [...this.remotes.keys()]) this.removeRemote(id); }
  bubble(id, text) {
    const o = id === this.game.net.id || id === 'me' ? this : this.remotes.get(id); if (!o) return;
    this.game.labels.remove(o.bub); o.bub = this.game.labels.add('bubble', text); o.bubT = 3.2;
  }
  emote(e) {
    if (this.mode === 'walk') { const a = EMOTE_ACT[e]; if (a && this.me.has(a)) { this.me.play(a); this.loose = true; } else if (e === '🙏') { this.me.bow(); this.game.net.send({ t: 'act', n: 'bow' }); } this.idleT = 0; }
    if (this.game.net.online && !this.def.private) this.game.net.send({ t: 'emote', e }); else this.bubble('me', e);
  }

  // ───────── 碰撞（含樓層） ─────────
  blocked(x, z, lv = this.level) {
    const d = this.def, b = d.bounds;
    if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return true;
    if (lv !== 0) { const m = -PR * 0.6; if (!(d.areas?.[lv] || []).some((a) => inBox(x, z, a, m))) return true; }
    for (const bx of d.boxes) { const L = bx[4] ?? 0; if ((L === '*' || L === lv) && inBox(x, z, bx, PR)) return true; }
    for (const [cx, cz, r, L = 0] of d.circles) { if (L !== '*' && L !== lv) continue; const dx = x - cx, dz = z - cz, rr = r + PR; if (dx * dx + dz * dz < rr * rr) return true; }
    return false;
  }

  // ───────── 動線 ─────────
  nextStation() { const id = this.def.route.find((i) => !this.done.has(i)); return id ? this.stations.find((s) => s.id === id) : null; }
  refreshRings() {
    const next = this.nextStation();
    for (const s of this.stations) {
      const isDone = this.done.has(s.id), isNext = s === next;
      s.ring.material.color.set(isDone ? 0x7ed99a : isNext ? 0xffc533 : s.order >= 0 ? 0xffffff : 0x9fd8ff);
      s.baseOp = isNext ? 0.95 : isDone ? 0.45 : 0.5;
      if (s.label) s.label.el.classList.toggle('done', isDone), s.label.el.classList.toggle('next', isNext);
    }
    this.beacon.visible = !!next; if (next) this.beacon.position.set(next.x, next.y, next.z);
  }
  complete(id) {
    if (this.done.has(id)) return;
    this.done.add(id); this.refreshRings();
    if (!this.routeDone && this.def.route.length && this.def.route.every((i) => this.done.has(i))) {
      this.routeDone = true; if (this.mode === 'walk' && this.me.has('cheer')) this.me.play('cheer');
      const p = this.game.profile, st = (p.stamps[this.temple.id] ||= { count: 0, last: 0 });
      st.count++; st.last = Date.now(); this.game.addMerit(100, false);
      setTimeout(() => act.openStamp(this.game, this.temple, st.count), 700);
    }
    this.guide();
  }
  guide() {
    if (this.guideTarget()) return;   // 有目標時由每幀更新畫箭頭與距離
    this.game.ui.guide(this.routeDone ? '✅ 參拜動線圓滿，可自由走走或從山門離開' : '');
  }
  // 導引箭頭指向哪裡：自己指定要找的神明 ＞ 參拜動線的下一站 ＞ 初心任務的目標
  guideTarget() {
    if (this.seek) return { s: this.seek, text: `前往 ${this.seek.title}` };
    const n = this.nextStation(); if (n) return { s: n, text: `下一站 ${NUM[n.order]} ${n.title}` };
    const q = this.game.quest?.target(this.temple.id), qs = q && this.stations.find((x) => x.id === q.st);
    return qs ? { s: qs, text: `🌱 往 ${qs.title}` } : null;
  }
  // 從圖鑑或尋神按「帶我去」：直接啟動自動尋路帶信眾走過去
  seekTo(id) { const s = this.stations.find((x) => x.id === id); if (!s) return false; this.seek = s; this.guide(); this.autoWalkTo(s); return true; }

  // ───────── 站點互動 ─────────
  actionsFor(s) {
    const g = this.game, more = s.more ? s.more(this) : [];
    switch (s.kind) {
      case 'deity': {
        const ds = world.stationDeities(this.temple, s), chatKind = ds.find(hasDeityPersona);
        return [{ label: '🙏 合十參拜', primary: true, fn: () => this.startWorship(s) }, ...(chatKind ? [{ label: '💬 與神對談', fn: () => openDeityChat(g, chatKind) }] : []), ...(ds.length ? [{ label: '📖 認識祂', fn: () => world.openShrine(g, this.temple, s) }] : []), ...more];
      }
      case 'lot': return [{ label: '🎋 搖籤求靈籤', primary: true, fn: () => this.drawLotAtTube(s) }, { label: '🌙 擲筊請示', fn: () => this.tossBweiAtTube(s) }, ...more];
      case 'board': return [{ label: '📌 看布告欄', primary: true, fn: () => world.openBoard(g, this.temple) }, { label: '🎬 進場介紹', fn: () => g.intro(this, true) }];
      case 'wash': return [{ label: '💧 淨手淨心', primary: true, fn: () => this.busy(s, async () => { await perform.wash(this); g.ui.toast('雙手洗淨，心也靜下來了'); this.complete(s.id); g.addMerit(3); world.rite(g, 'wash'); }) }];
      case 'lamp': return [{ label: '🪔 點燈祈福', primary: true, fn: () => act.openLamp(g, this.temple, () => { this.complete(s.id); world.rite(g, 'lamp'); this.busy(s, () => perform.offer(this, 'lotus_lamp')); }) }, { label: '看看燈牆', fn: () => act.openLampWall(g, this.temple) }];
      case 'chant': return [{ label: '📿 念佛', primary: true, fn: () => this.startPractice(s, 'count') }, { label: '📖 誦心經', fn: () => this.startPractice(s, 'sutra') }, { label: '🧘 靜坐', fn: () => this.startPractice(s, 'sit') }];
      case 'exit': return [{ label: s.btn || '🗺️ 回到寶島地圖', primary: true, fn: () => { if (!this.def.private) world.rite(g, 'exit'); g.toMap(); } }];   // 按鈕文字用 btn；s.label 是引擎掛上去的浮動標籤物件
      case 'heritage': return [{ label: `${s.icon || '🔍'} 賞析古蹟細節`, primary: true, fn: () => this.inspectHeritage(s) }];
      case 'npc': return [{ label: '💬 交談', primary: true, fn: () => { const n = this.npcs.find((x) => x.id === s.npc.id); g.sound.tick(); if (n.ch.has('nod')) n.ch.play('nod'); act.openTalk(g, n.name, n.lines[n.line % n.lines.length], () => { n.line++; if (n.rite) world.rite(g, n.rite); }); } }];
      case 'auto': return [];
    }
    return more;
  }
  setStation(s, force = false) {
    if (s === this.cur && !force) return;
    this.cur = s;
    if (!s) return this.game.ui.showStation(null);
    if (s.kind === 'auto') {
      if (!this.done.has(s.id)) { this.game.sound.tick(); this.game.ui.toast(`${s.title}｜${s.info}`); this.complete(s.id); if (s.rite) this.after(3.2, () => world.rite(this.game, s.rite)); if (s.rite === 'incense' && this.me.has('incense')) this.me.play('incense'); }
      return this.game.ui.showStation(null);
    }
    this.game.ui.showStation(s, this.actionsFor(s), this.done.has(s.id));
  }
  // 站定、面向站點方向，演完一段動作再恢復行走
  async busy(s, fn) {
    if (this.mode !== 'walk') return;
    this.mode = 'busy'; this.pos.x = s.x; this.pos.z = s.z; this.rot = s.face ?? Math.PI; this.game.ui.showStation(null);
    try { await fn(); } finally { this.mode = 'walk'; this.setStation(this.cur, true); }
  }

  // 情境音樂：若使用者未手動鎖定白噪音／自選音景，依場景自動切換古琴、廟宇絲竹或修行持續音
  sceneMusic(practice = false) {
    const scMode = this.game.soundscape?.mode || 'auto';
    if (scMode !== 'auto') return;
    const home = !!this.def.private;
    this.game.sound.setMusic(practice ? 'practice' : home ? 'home' : 'temple', home ? 'amb_home' : 'amb_temple');
  }
  // ───────── 自動取景 ─────────
  // 參拜／修行的機位不寫死：依序試幾個位置，從鏡頭往「人」和「神像」各打幾條視線，
  // 挑第一個完全沒被柱子、牆、供桌擋住的；都有遮擋就選擋最少的。回傳 { side, back, up }
  // 視線檢查：回傳 hit(機位, [[目標點, 目標附近不計的距離], …]) → 被建築擋住的目標數
  sight() {
    this.scene.updateMatrixWorld(true);
    const mine = new Set(); this.me.group.traverse((o) => mine.add(o));
    const occ = []; this.scene.traverseVisible((o) => { if (o.isMesh && !o.isSkinnedMesh && !mine.has(o) && o.material && !Array.isArray(o.material) && o.material.opacity > 0.5 && o.geometry?.attributes?.position) occ.push(o); });
    return (cam, targets) => {
      let n = 0;
      for (const [t, margin] of targets) { const d = _rd.copy(t).sub(cam), len = d.length(); if (len <= margin) continue; _ray.set(cam, d.divideScalar(len)); _ray.far = len - margin; if (_ray.intersectObjects(occ, false).length) n++; }
      return n;
    };
  }
  // 三拜完成：鏡頭帶到神像正前方，看祂賜福（背景柔焦）
  blessShot(s) {
    if (this.focus || this.mode !== 'worship') return;
    const f = this.statueShot(s); if (!f) return;
    this.focus = f; this.after(3.0, () => { if (this.focus === f) this.focus = null; });
  }
  // 神像正前方的特寫機位（from＝從哪個方向看過去，預設是自己站的位置）。找不到沒被擋住的機位就回傳 null
  statueShot(s, from = this.pos) {
    if (!s.statue) return null;
    const box = _box.setFromObject(s.statue); if (box.isEmpty()) return null;
    const V = (x, yy, z) => new THREE.Vector3(x, yy, z), c = box.getCenter(V()), h = box.max.y - box.min.y;
    const d = V(from.x - c.x, 0, from.z - c.z).normalize(), sd = V(d.z, 0, -d.x), t = c.clone(); t.y -= h * 0.14;   // 看低一點，神像才會落在畫面上半部，不被底部面板蓋住
    const hit = this.sight(), D = h * 2.05, targets = [[c, h * 0.5], [V(c.x, c.y + h * 0.3, c.z), h * 0.5], [V(c.x, c.y - h * 0.25, c.z), h * 0.5]];
    const at = (side, k, up) => t.clone().addScaledVector(d, D * k).addScaledVector(sd, D * side).add(V(0, h * up, 0));
    let p = null; for (const [side, k, up] of [[0.24, 1, 0.16], [-0.24, 1, 0.16], [0, 1, 0.18], [0.2, 0.8, 0.14], [-0.2, 0.8, 0.14], [0, 0.8, 0.14], [0, 0.65, 0.1]]) { const c2 = at(side, k, up); if (!hit(c2, targets)) { p = c2; break; } }
    if (!p) return null;
    let pp = null; for (const [k, up] of [[1.25, 0.2], [1.05, 0.16], [0.85, 0.12]]) { const c2 = at(0, k, up); if (!hit(c2, targets)) { pp = c2; break; } }
    return { p, pp: pp || p, t, tp: V(t.x, t.y - h * 0.22, t.z), fov: 34, range: h * 0.55, h };   // 直式畫面的面板比較高，再看低一點
  }
  pickView(kind, s) {
    const P = this.portrait, y = this.H(s.x, s.z, s.level), rot = s.face ?? Math.PI, fx = Math.sin(rot), fz = Math.cos(rot), rx = fz, rz = -fx;
    const V = (x, yy, z) => new THREE.Vector3(x, yy, z);
    const hit = this.sight();
    let cands, camOf, targets;
    if (kind === 'worship') {
      const back0 = (s.back ?? 4.8) + (P ? 1.3 : 0), up0 = (s.up ?? 2.8) + (P ? 0.4 : 0);
      // 偏好順序：原本的越肩位置 → 換邊／置中 → 靠近一點 → 壓低（從匾額、燈籠底下看）→ 再往旁邊 → 拉高
      const mk = (side, back, up = 0) => ({ side, back, up });
      cands = [mk(0.9, 1), mk(-0.9, 1), mk(0, 1), mk(0.9, 0.8), mk(-0.9, 0.8), mk(0, 0.8),
        mk(0.9, 1, -0.8), mk(-0.9, 1, -0.8), mk(0.9, 0.8, -0.8), mk(-0.9, 0.8, -0.8),
        mk(1.8, 1), mk(-1.8, 1), mk(1.8, 0.8), mk(-1.8, 0.8), mk(0.9, 0.62), mk(-0.9, 0.62), mk(0, 0.62),
        mk(0.9, 1, -1.5), mk(-0.9, 1, -1.5), mk(0, 0.62, -1.5), mk(2.7, 1), mk(-2.7, 1), mk(0.9, 1, 1.3), mk(-0.9, 1, 1.3), mk(0, 0.8, 1.3)];
      camOf = (c) => V(s.x - fx * back0 * c.back + rx * c.side, y + up0 + c.up, s.z - fz * back0 * c.back + rz * c.side);
      targets = [[V(s.x, y + 1.3, s.z), 0.45], [V(s.x + rx * 0.4, y + 0.75, s.z + rz * 0.4), 0.45], [V(s.x - rx * 0.4, y + 0.75, s.z - rz * 0.4), 0.45]];
      if (s.look) { const [lx, ly, lz] = s.look; targets.push([V(lx, ly, lz), 1.3], [V(lx, ly + 0.8, lz), 1.3], [V(lx + rx * 0.7, ly - 0.6, lz + rz * 0.7), 1.3], [V(lx - rx * 0.7, ly - 0.6, lz - rz * 0.7), 1.3]); }   // 胸口、臉、左右下襬
    } else {
      const d0 = P ? 4.4 : 3.5, h0 = P ? 2.5 : 2.0;
      cands = []; for (const back of [1, 0.8]) for (const side of [1.5, -1.5, 0.5, -0.5, 2.6, -2.6]) cands.push({ side, back, up: 0 });
      camOf = (c) => V(s.x + fx * d0 * c.back + rx * c.side, y + h0 + c.up, s.z + fz * d0 * c.back + rz * c.side);
      targets = [[V(s.x, y + 1.0, s.z), 0.4], [V(s.x + rx * 0.35, y + 0.55, s.z + rz * 0.35), 0.4], [V(s.x - rx * 0.35, y + 0.55, s.z - rz * 0.35), 0.4]];
    }
    let best = cands[0], bs = 1e9;
    for (const c of cands) {
      const cam = camOf(c), score = hit(cam, targets) + (this.blocked(cam.x, cam.z, s.level) ? 1.5 : 0);   // 機位本身卡在牆或柱子裡也要避開
      if (score < bs) { bs = score; best = c; if (!score) break; }
    }
    best.score = bs; return best;
  }
  // 參拜／修行時，(x,z) 是否擋在鏡頭與自己之間（路過的香客、其他信眾走進鏡頭前就先隱藏）
  inShot(x, z) {
    if (this.mode !== 'worship' && this.mode !== 'practice') return false;
    const c = this.camPos, p = this.pos, dx = p.x - c.x, dz = p.z - c.z, l2 = dx * dx + dz * dz || 1;
    const t = Math.max(0, Math.min(0.82, ((x - c.x) * dx + (z - c.z) * dz) / l2));   // 只看鏡頭到自己前方這一段，不含自己身旁
    return Math.hypot(x - (c.x + dx * t), z - (c.z + dz * t)) < 1.25;
  }
  resetView(o = (this.mode === 'worship' || this.mode === 'practice') ? this.orbB : this.orbA) { o.yaw = o.pitch = 0; o.zoom = 1; this.orbT = 0.5; }
  // 參拜：鏡頭移到信眾身後，看得到自己的合十、鞠躬、跪拜與擲筊
  startWorship(s) {
    if (!hasSkill(this.game, 'pray')) return needSkill(this.game, 'pray', () => this.startWorship(s));   // 第一次拜拜前先上一堂課
    const g = this.game, m = this.me, say = (n) => g.net.send({ t: 'act', n });
    this.resetView(this.orbB);
    this.mode = 'worship'; this.wst = s; this.pos.x = s.x; this.pos.z = s.z; this.rot = s.face ?? Math.PI; this.praying = true;
    this.wview = this.pickView('worship', s);
    g.ui.showStation(null); g.ui.guide(''); g.labelsHidden = true; g.sound.qing();
    const deityKey = world.stationDeities(this.temple, s)[0] || s.id;
    const shrineCenter = () => {
      if (s.statue) { const bx = _box.setFromObject(s.statue); if (!bx.isEmpty()) return bx.getCenter(new THREE.Vector3()); }
      return s.look ? new THREE.Vector3(...s.look) : new THREE.Vector3(s.x + Math.sin(s.face ?? Math.PI) * 5, this.y + 2.6, s.z + Math.cos(s.face ?? Math.PI) * 5);
    };
    act.openWorship(g, s, {
      bow: (n, wish = '', customText = '') => new Promise((res) => {
        if (s.rite === 'incense' && m.stance === 'stand' && m.has('incense')) m.play('incense', { then: res }); else m.bow(res);   // 拜天公：雙手舉到額前再拜
        say('bow');
        if (n === 3) {
          g.sound.bell(); this.after(0.45, () => g.sound.bless());
          g.profile.stats.pray++; g.addMerit(10, false); this.complete(s.id); if (this.seek === s) this.seek = null;
          this.after(0.55, () => {
            s.statue?.userData.deity?.bless(); this.blessShot(s);
            g.fx?.pulseBlessing?.();
            spawnBlessingAura(this, shrineCenter(), s.statue ? 1.55 : 1.8);
          });
          // 這一殿供奉的神明收進圖鑑；第一次站著拜、跪著拜各有一張科儀小卡
          const kneel = m.stance === 'kneel';
          this.after(1.4, () => { world.meet(g, world.stationDeities(this.temple, s)); g.quest.on('pray'); });
          this.after(5.6, () => world.rite(g, kneel ? 'kneel' : 'bow')); if (s.rite) this.after(9.4, () => world.rite(g, s.rite));
        } else g.sound.muyu();
      }),
      whisper: (wish = '', customText = '') => {
        g.sound.whisper();
        this.me.group.updateMatrixWorld(true);
        const from = this.me.handPos('L', new THREE.Vector3()).add(this.me.handPos('R', new THREE.Vector3())).multiplyScalar(0.5);
        from.y += 0.25;
        const to = shrineCenter();
        spawnPrayerOrb(this, from, to);
        this.after(1.3, () => {
          s.statue?.userData.deity?.bless();
          g.fx?.pulseBlessing?.();
          spawnBlessingAura(this, to, 1.25);
          g.sound.bless();
        });
        return deityBlessing(deityKey, s.title, wish, customText);
      },
      blessingFor: (wish = '', customText = '') => deityBlessing(deityKey, s.title, wish, customText),
      offer: async (item) => {
        const mesh = buildOffering3D(item.id);
        await perform.placeOffering(this, mesh, s);
        const liked = item.likes.includes(deityKey) || item.likes.includes(s.id);
        g.addMerit(liked ? 15 : 8, false);
        if (liked) {
          s.statue?.userData.deity?.bless(); g.fx?.pulseBlessing?.();
          spawnBlessingAura(this, shrineCenter(), 1.35); g.sound.bless();
        }
        return { liked, speaker: s.title, text: liked ? item.delight : `已將${item.name}虔誠擺上供桌，願這份心意為你帶來平安順遂。` };
      },
      deityKey,
      kneel: (on) => new Promise((res) => m.kneel(on, res)),
      bwei: () => { say('throw'); this.after(4.5, () => world.rite(g, 'bwei')); return perform.throwBwei(this); },
      lot: () => { this.after(6, () => world.rite(g, 'lot')); return perform.shakeLot(this); },
      close: () => {
        perform.clear(this);
        const done = () => { this.mode = 'walk'; this.praying = false; g.labelsHidden = false; this.setStation(this.cur, true); this.guide(); };
        if (m.stance === 'kneel') m.kneel(false, done); else done();
      },
    });
  }

  // 走到實體 3D 籤筒前直接求籤（搖籤＋擲筊請示＋展開宣紙靈籤卷軸）
  drawLotAtTube(s) {
    const g = this.game;
    if (!hasSkill(g, 'lot')) return needSkill(g, 'lot', () => this.drawLotAtTube(s));   // 求籤要先會擲筊，兩堂課會依序出現
    this.busy(s, async () => {
      g.ui.toast('🎋 雙手捧起籤筒，心中默念想請示的事……');
      const no = await perform.shakeLot(this);
      g.ui.toast(`抽出第 ${no} 籤！擲筊請示神明是否賜予此籤……`);
      await new Promise((r) => setTimeout(r, 850));
      const k = await perform.throwBwei(this);
      this.after(4.2, () => world.rite(g, 'lot'));
      if (k === 'sheng') {
        g.ui.toast(`✨ 聖筊！就是第 ${no} 籤`);
        await new Promise((r) => setTimeout(r, 650));
        act.showLot(g, this.temple, no);
      } else {
        g.ui.toast(`${act.BWEI[k].name}｜這支不是你的籤，可再搖一次喔`);
      }
    });
  }
  tossBweiAtTube(s) {
    const g = this.game;
    if (!hasSkill(g, 'bwei')) return needSkill(g, 'bwei', () => this.tossBweiAtTube(s));
    this.busy(s, async () => {
      g.ui.toast('🌙 雙手合十，擲筊請示神明……');
      const k = await perform.throwBwei(this);
      this.after(3.5, () => world.rite(g, 'bwei'));
      g.ui.toast(`${act.BWEI[k].name}｜${act.BWEI[k].desc}`);
    });
  }
  // 從指定特寫鏡頭即時拍攝高畫質 3D 實景寫真（獨立 RenderTarget 離屏渲染，確保跨瀏覽器絕不黑屏）
  captureHeritagePhoto(s) {
    if (!s.cam) return '';
    const r = this.game.renderer, W = 800, H = 450;
    const prevRT = r.getRenderTarget(), prevAuto = r.autoClear;
    const meVis = this.me.group.visible, bVis = this.beacon.visible, tVis = this.trail3D?.visible;
    const oldBend = bend.value, oldSkyPos = this.skyDome.mesh.position.clone();
    // 暫時把淡出的屋頂／藻井／鐘樓恢復 100% 不透明，拍起來才完整莊嚴
    const savedFades = [];
    for (const f of this.def.fades || []) {
      for (const mesh of f.meshes) {
        const mt = mesh.material;
        savedFades.push([mt, mt.opacity, mt.depthWrite, mt.envMapIntensity, mt.roughness]);
        mt.opacity = 1; mt.depthWrite = true;
        if (mt.userData.env !== undefined) mt.envMapIntensity = mt.userData.env;
        if (mt.userData.rough !== undefined) mt.roughness = mt.userData.rough;
      }
    }
    let rt = null;
    try {
      const snapCam = new THREE.PerspectiveCamera(s.cam.fov || 38, W / H, 0.25, 280);
      snapCam.position.set(...s.cam.p); snapCam.lookAt(...s.cam.t);
      snapCam.updateMatrixWorld(true);
      this.skyDome.mesh.position.copy(snapCam.position);
      this.me.group.visible = false; this.beacon.visible = false;
      if (this.trail3D) this.trail3D.visible = false;
      bend.value = 0;

      rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.UnsignedByteType, depthBuffer: true });
      r.setRenderTarget(rt);
      r.autoClear = true;
      r.clear(true, true, true);
      r.render(this.scene, snapCam);

      const px = new Uint8Array(W * H * 4);
      r.readRenderTargetPixels(rt, 0, 0, W, H, px);

      // 線性色彩轉 sRGB 並垂直翻轉輸出成高畫質 JPEG
      const lut = (this._srgbLut ||= Uint8Array.from({ length: 256 }, (_, i) => Math.min(255, Math.round(Math.pow((i / 255) * 1.08, 1 / 2.2) * 255))));
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const ctx = c.getContext('2d'), imgData = ctx.createImageData(W, H), dst = imgData.data;
      for (let y = 0; y < H; y++) {
        const srcRow = (H - 1 - y) * W * 4, dstRow = y * W * 4;
        for (let x = 0; x < W * 4; x += 4) {
          dst[dstRow + x] = lut[px[srcRow + x]];
          dst[dstRow + x + 1] = lut[px[srcRow + x + 1]];
          dst[dstRow + x + 2] = lut[px[srcRow + x + 2]];
          dst[dstRow + x + 3] = 255;
        }
      }
      ctx.putImageData(imgData, 0, 0);
      return c.toDataURL('image/jpeg', 0.92);
    } catch { return ''; }
    finally {
      r.setRenderTarget(prevRT); r.autoClear = prevAuto;
      rt?.dispose();
      bend.value = oldBend; this.skyDome.mesh.position.copy(oldSkyPos);
      this.me.group.visible = meVis; this.beacon.visible = bVis;
      if (this.trail3D) this.trail3D.visible = tVis;
      for (const [mt, op, dw, env, rough] of savedFades) {
        mt.opacity = op; mt.depthWrite = dw;
        if (env !== undefined) mt.envMapIntensity = env;
        if (rough !== undefined) mt.roughness = rough;
      }
    }
  }
  // 古蹟細節特寫賞析：鏡頭推近建築國寶、柔焦背景並打開實景典藏賞析卡
  inspectHeritage(s) {
    const g = this.game, p = g.profile; p.heritage ||= {};
    const first = !p.heritage[s.id];
    if (first) { p.heritage[s.id] = Date.now(); g.addMerit(10, false); g.save(); }
    g.sound.qing();
    const photoUrl = this.captureHeritagePhoto(s);
    if (s.cam) this.focus = { p: new THREE.Vector3(...s.cam.p), pp: new THREE.Vector3(...s.cam.p), t: new THREE.Vector3(...s.cam.t), tp: new THREE.Vector3(...s.cam.t), fov: s.cam.fov || 38, range: 4.5 };
    g.labelsHidden = true;
    const got = Object.keys(p.heritage).length, total = LONGSHAN_HERITAGE.length;
    act.openHeritage(g, s, { got, total, photoUrl, onClose: () => { this.focus = null; g.labelsHidden = false; } });
  }

  // 修行：在蒲團上盤坐，敲木魚念佛、誦經、靜坐（功課由 practice.js 自動記錄）
  startPractice(s, tab) {
    const g = this.game, m = this.me;
    this.resetView(this.orbB);
    this.mode = 'practice'; this.pst = s; this.pos.x = s.x; this.pos.z = s.z; this.rot = s.face ?? Math.PI; this.praying = false;
    this.pview = this.pickView('practice', s);
    g.ui.showStation(null); g.ui.guide(''); g.labelsHidden = true; this.sceneMusic(true);
    // 右手握槌；念珠掛在左手上自然垂下（不綁死在手腕上，手怎麼動都不會被甩開）。靜坐時槌與念珠放在蒲團旁
    const mallet = m.hold('R', prop('mallet', 0.95), 0, -0.06, 0.02); mallet.rotation.x = Math.PI;
    const beads = m.dangle('L', prop('beads', 0.62), { y: 0.02, z: 0.07, len: 0.2 });
    const rest = prop('beads', 0.62); rest.position.set(...((p) => [p[0], this.H(p[0], p[1], s.level) + 0.1, p[1]])(this.local(s, 0.5, 0.2))); rest.rotation.y = (s.face ?? Math.PI) + 0.6; rest.visible = false; this.scene.add(rest);
    let still = tab === 'sit';
    const pose = () => { m.setUpper(still ? null : 'chant'); mallet.visible = !still; beads.group.visible = !still; rest.visible = still; };
    mallet.visible = beads.group.visible = false;
    m.sit(true, () => { if (this.mode === 'practice' && this.pst === s) pose(); });
    openPractice(g, {
      tab,
      knock: () => { if (m.stance === 'sit') m.play('knock', { speed: 1.7, fade: 0.05 }); },
      still: (on) => { this.praying = false; still = on; if (m.stance === 'sit') pose(); },
      count: (n) => { g.quest.on('chant', n); if (n === 9) world.rite(g, 'chant'); }, sutra: () => world.rite(g, 'sutra'), sat: () => world.rite(g, 'sit'),
      close: () => {
        mallet.parent?.remove(mallet); beads.remove(); this.scene.remove(rest); this.sceneMusic(); g.labelsHidden = false;
        this.mode = 'busy'; m.sit(false, () => { if (this.mode === 'busy') { this.mode = 'walk'; this.setStation(this.cur, true); this.guide(); } });
      },
    });
  }

  refreshLamps() {
    const towers = this.def.lampTowers || []; if (!towers.length) return;
    const lamps = this.game.net.lamps(this.temple.id), total = towers.reduce((n, t) => n + t.count, 0), dim = new THREE.Color(0x4a3222), c = new THREE.Color();
    const lit = new Map(); lamps.slice(-total).forEach((l, i) => lit.set((i * 37 + 11) % total, l));
    let k = 0;
    for (const t of towers) {
      for (let i = 0; i < t.count; i++, k++) { const l = lit.get(k); t.cells.setColorAt(i, l ? c.set(LAMPS.find((x) => x.id === l.kind)?.color || '#ffcf4a') : dim); }
      t.cells.instanceColor.needsUpdate = true;
    }
  }

  // ───────── 每幀更新 ─────────
  resize(w, h) {
    this.portrait = h > w; this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  update(dt) {
    const { game, def, pos } = this; this.t += dt;
    def.animate?.(this.t);
    if (this.timers.length) { const due = []; this.timers = this.timers.filter((t) => ((t.t -= dt) > 0 ? true : (due.push(t), false))); for (const t of due) t.fn(); }
    for (const fn of this.tickers) if (fn(dt)) this.tickers.delete(fn);

    // 視角手勢：拖曳環繞、捏合／滾輪遠近、連點兩下回正
    const vi = game.input.takeView(dt), orb = (this.mode === 'worship' || this.mode === 'practice') ? this.orbB : this.orbA;
    if (vi.reset) this.resetView(orb);
    else if (vi.dx || vi.dy || vi.zoom) {
      orb.yaw -= vi.dx * 0.0055; orb.pitch = clamp(orb.pitch + vi.dy * 0.004, -1.3, 1.3); orb.zoom = clamp(orb.zoom * Math.exp(vi.zoom), 0.4, 1.9); this.orbT = 0.4;
    }
    this.orbT = Math.max(0, this.orbT - dt);

    // 移動（平滑加減速慣性、自動尋路接管、細微過彎傾角、柔和腳步聲與微塵）
    let moving = false;
    if (this.mode === 'walk') {
      const v0 = game.input.get(), manualMag = Math.min(1, Math.hypot(v0.x, v0.y));
      if (manualMag > 0.12 && this.autoWalk) this.cancelAutoWalk(true);
      let tvx = 0, tvz = 0;
      if (manualMag > 0.01) {
        const cy = Math.cos(this.orbA.yaw), sy = Math.sin(this.orbA.yaw), v = { x: v0.x * cy + v0.y * sy, y: -v0.x * sy + v0.y * cy };
        tvx = (v.x / Math.hypot(v.x, v.y)) * 5.6 * manualMag;
        tvz = (v.y / Math.hypot(v.x, v.y)) * 5.6 * manualMag;
      } else if (this.autoWalk) {
        const aw = this.autoWalk, wp = aw.path[aw.idx];
        if (!wp) {
          this.cancelAutoWalk(true);
        } else {
          const dx = wp.x - pos.x, dz = wp.z - pos.z, d = Math.hypot(dx, dz);
          const lastWp = aw.idx >= aw.path.length - 1;
          const reach = lastWp ? (aw.target ? Math.max(0.75, aw.target.r * 0.65) : 0.65) : 0.75;
          if (d <= reach) {
            if (!lastWp) {
              aw.idx++;
            } else {
              const arrived = aw.target;
              this.cancelAutoWalk(true);
              if (arrived) {
                if (arrived.face !== undefined) this.rot = arrived.face;
                if (this.seek === arrived) this.seek = null;
                game.sound.tick();
                game.ui.toast(`✨ 已抵達「${arrived.title}」`);
              }
            }
          } else {
            tvx = (dx / d) * 6.2; tvz = (dz / d) * 6.2;
            // 計算總剩餘距離更新底部狀態條
            let rem = d;
            for (let i = aw.idx + 1; i < aw.path.length; i++) rem += Math.hypot(aw.path[i].x - aw.path[i - 1].x, aw.path[i].z - aw.path[i - 1].z);
            game.ui.refreshAutoWalk?.({ title: aw.title, dist: rem });
            // 防卡點保險：若 1.2 秒沒前進，自動重算一次或平順抵達
            const prog = Math.hypot(pos.x - aw.lastX, pos.z - aw.lastZ);
            if (prog > 0.25) { aw.lastX = pos.x; aw.lastZ = pos.z; aw.stuckT = 0; }
            else if ((aw.stuckT += dt) > 1.2) {
              const tgt = aw.target || aw.dest;
              if (tgt) { pos.x = tgt.x; pos.z = tgt.z; this.y = this.H(pos.x, pos.z); if (aw.target?.face !== undefined) this.rot = aw.target.face; }
              this.cancelAutoWalk(true);
              if (aw.target) game.ui.toast(`✨ 已抵達「${aw.target.title}」`);
            }
          }
        }
      }
      const accel = (tvx || tvz) ? Math.min(1, dt * 13) : Math.min(1, dt * 16);
      this.vel.x += (tvx - this.vel.x) * accel; this.vel.z += (tvz - this.vel.z) * accel;
      const spd = Math.hypot(this.vel.x, this.vel.z);
      if (spd > 0.12) {
        const dx = this.vel.x * dt, dz = this.vel.z * dt;
        if (!this.blocked(pos.x + dx, pos.z)) pos.x += dx; else this.vel.x *= 0.2;
        if (!this.blocked(pos.x, pos.z + dz)) pos.z += dz; else this.vel.z *= 0.2;
        const target = Math.atan2(this.vel.x, this.vel.z); let d = target - this.rot; d = Math.atan2(Math.sin(d), Math.cos(d));
        this.rot += d * Math.min(1, dt * 14);
        this.lean += (clamp(-d * 0.22, -0.14, 0.14) - this.lean) * Math.min(1, dt * 10);
        moving = true;
        if ((this.stepT += dt * (spd / 5.4)) > 0.34) {
          this.stepT = 0; game.sound.step(!!def.private);
          if (!game.mobile || Math.random() < 0.6) spawnFootstepPuff(this, pos.x, this.y, pos.z);
        }
        for (const l of def.links || []) if (l.to !== this.level && inBox(pos.x, pos.z, l.box)) {
          this.level = l.to;
          if (this.autoWalk?.finalTarget && (this.autoWalk.finalTarget.level || 0) === this.level) { const ft = this.autoWalk.finalTarget; this.autoWalkTo(ft); }
          break;
        }
      } else { this.vel.x = this.vel.z = 0; this.lean += (0 - this.lean) * Math.min(1, dt * 10); }
      // 站點偵測（只看同一樓層）
      let best = null, bd = 1e9;
      for (const s of this.stations) { if (s.level !== this.level) continue; const d = Math.hypot(pos.x - s.x, pos.z - s.z); if (d < s.r && d < bd) { best = s; bd = d; } }
      this.setStation(best);
    } else { this.vel.x = this.vel.z = 0; this.lean *= 0.85; }
    // 3D 自動尋路金光導引珠脈動與小地圖節流重繪
    if (this.trail3D) {
      for (const c of this.trail3D.children) {
        if (c === this.trail3D.userData.ring) { const sc = 1 + 0.14 * Math.sin(this.t * 5); c.scale.set(sc, sc, 1); }
        else if (c.userData.phase !== undefined) { c.position.y = this.H(c.position.x, c.position.z) + 0.24 + 0.08 * Math.sin(this.t * 4 + c.userData.phase); }
      }
    }
    if (this.mode === 'walk' && game.ui.el.minimap && ((this._mmT = (this._mmT || 0) + dt) > 0.08)) {
      this._mmT = 0; drawTempleMap(game.ui.el.minimap, this, { full: false });
    }
    this.moving = moving;
    // 探索模式：持續行走時讓 HUD 微微淡出，留出最大視野欣賞建築與光影
    this.walkUiT = moving ? Math.min(1, (this.walkUiT || 0) + dt) : 0;
    document.body.classList.toggle('walking', this.mode === 'walk' && this.walkUiT > 0.45);
    if (this.handLantern) {
      const hang = this.handLantern.userData.hang, spd = Math.hypot(this.vel.x, this.vel.z);
      hang.rotation.x = Math.sin(this.t * (moving ? 6.5 : 2.1)) * (moving ? 0.18 : 0.04) + (moving ? 0.14 : 0);
      hang.rotation.z = Math.cos(this.t * (moving ? 5.2 : 1.7)) * (moving ? 0.12 : 0.03) - this.lean * 0.6;
      this.handLantern.userData.light.intensity = (3.8 + 0.45 * Math.sin(this.t * 4.2)) * (spd > 0.2 ? 1.05 : 1);
    }
    // 站著發呆久了會換個小動作（左右張望、伸伸手），不會一直是同一個呼吸循環
    if (this.mode === 'walk' && !moving && !this.praying) { if ((this.idleT = (this.idleT || 0) + dt) > (this.idleN ||= 8)) { this.idleT = 0; this.idleN = 9 + Math.random() * 8; if (this.me.has('idle2')) { this.me.play('idle2', { fade: 0.3 }); this.loose = true; } } } else this.idleT = 0;
    if (moving && this.loose) { this.loose = false; this.me.release(); }   // 一動起來就收掉發呆或打招呼的動作，改播走路
    const m = this.me, gy = this.H(pos.x, pos.z); this.y += (gy - this.y) * Math.min(1, dt * 16);
    const y = this.y, sitting = m.stance === 'sit';
    this.sitY = (this.sitY || 0) + ((sitting ? SIT_Y : 0) - (this.sitY || 0)) * Math.min(1, dt * 7);
    m.group.position.set(pos.x, y + this.sitY, pos.z); m.group.rotation.set(0, this.rot, this.lean); m.update(dt, moving, this.praying);
    this.meLabel.pos.set(pos.x, y + 1.85, pos.z);
    if (this.bub) { this.bub.pos.set(pos.x, y + 2.35, pos.z); if ((this.bubT -= dt) <= 0) { game.labels.remove(this.bub); this.bub = null; } }
    // 雙手捧著的東西（籤筒、蓮花燈）跟著兩手中點走
    if (this.carried.length) {
      m.group.updateMatrixWorld(true); m.handPos('L', _a); m.handPos('R', _b); _a.add(_b).multiplyScalar(0.5);
      const fx = Math.sin(this.rot), fz = Math.cos(this.rot);
      for (const c of this.carried) { c.obj.position.set(_a.x + fx * c.fwd, _a.y + c.y, _a.z + fz * c.fwd); c.obj.rotation.set(c.tilt || 0, this.rot, 0, 'YXZ'); }
    }

    // 同步位置
    if ((this.sendT += dt) > 0.1 && !def.private) {
      this.sendT = 0; const a = encode(this.level, m.stance === 'kneel' ? 3 : sitting ? 4 : this.praying ? 2 : moving ? 1 : 0), key = `${pos.x.toFixed(2)},${pos.z.toFixed(2)},${this.rot.toFixed(2)},${a}`;
      if (key !== this.lastSent) { this.lastSent = key; game.net.send({ t: 'pos', x: pos.x, z: pos.z, r: this.rot, a }); }
    }
    for (const o of this.remotes.values()) {
      const k = Math.min(1, dt * 9); o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k;
      let d = o.tr - o.r; d = Math.atan2(Math.sin(d), Math.cos(d)); o.r += d * k;
      const oy = this.H(o.x, o.z, o.lv || 0); o.ch.setStance(o.a === 3 ? 'kneel' : o.a === 4 ? 'sit' : 'stand');
      o.ch.group.position.set(o.x, oy + (o.a === 4 ? SIT_Y : 0), o.z); o.ch.group.rotation.y = o.r; o.ch.update(dt, o.a === 1, o.a === 2); o.ch.group.visible = !this.inShot(o.x, o.z);
      o.label.pos.set(o.x, oy + 1.85, o.z);
      if (o.bub) { o.bub.pos.set(o.x, oy + 2.35, o.z); if ((o.bubT -= dt) <= 0) { game.labels.remove(o.bub); o.bub = null; } }
    }
    // NPC
    for (const n of this.npcs) { n.ch.update(dt, false, false); if ((n.idleT = (n.idleT ?? Math.random() * 8) + dt) > 13) { n.idleT = Math.random() * 4; if (n.ch.has('idle2')) n.ch.play('idle2', { fade: 0.3 }); } }
    for (const w of this.wanderers) {
      const [tx, tz, pause] = w.path[w.i]; const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz);
      let walking = false;
      if (w.wait > 0) { w.wait -= dt; if (w.wait <= 0) w.i = (w.i + 1) % w.path.length; }
      else if (d < 0.15) { if (pause) { w.wait = pause; w.rot = w.face ?? Math.PI; } else w.i = (w.i + 1) % w.path.length; }
      else { const sp = Math.min(d, 2.6 * dt); w.x += (dx / d) * sp; w.z += (dz / d) * sp; const tr = Math.atan2(dx, dz); let dr = tr - w.rot; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); w.rot += dr * Math.min(1, dt * 8); walking = true; }
      const wy = this.H(w.x, w.z, 0);
      w.ch.group.position.set(w.x, wy, w.z); w.ch.group.rotation.y = w.rot; w.ch.update(dt, walking, w.wait > 0);
      w.ch.group.visible = !this.inShot(w.x, w.z);
      w.label.pos.set(w.x, wy + 1.85, w.z);
    }

    // 屋頂／樓板淡出
    const worship = this.mode === 'worship', practice = this.mode === 'practice';
    const cpos = this.camPos, head = _h.set(pos.x, this.y + 1.2, pos.z);
    for (const f of def.fades) {
      let inside = false;
      if (f.level !== undefined) inside = this.level === f.level;
      else if (this.level === 0) {
        // 鏡頭自己就在這棟的屋簷下（例如參拜時）：保留天花板。否則只要人在殿內、或鏡頭到人的視線穿過這棟，就把屋頂淡出
        const under = f.foot && f.top && inBox(cpos.x, cpos.z, f.foot, 0.6) && cpos.y < f.top * 0.5;
        if (!under) {
          if (f.box && !worship && !practice) inside = inBox(pos.x, pos.z, f.box);
          if (!inside && f.foot && f.top && this.mode !== 'intro') inside = segBox(cpos, head, f.foot, f.top * 0.8);   // 開場運鏡要看到完整的屋頂
        }
      }
      const target = inside ? (CLASSIC ? 0.08 : 0.035) : 1;   // 新畫風的屋瓦較亮，淡出時要更透明才不會像蒙一層霧 if (Math.abs(f.v - target) < 0.002) continue;
      f.v += (target - f.v) * Math.min(1, dt * 7); if (Math.abs(f.v - target) < 0.004) f.v = target;
      for (const mesh of f.meshes) {
        const mt = mesh.material; mt.opacity = f.v; mt.depthWrite = f.v > 0.9; mesh.castShadow = f.v > 0.5;
        // 光澤材質的反光不會跟著透明度變淡，淡出時要一起收掉，不然整個畫面會蒙上一層白霧
        if (mt.envMapIntensity !== undefined) { mt.userData.env ??= mt.envMapIntensity; mt.userData.rough ??= mt.roughness; mt.envMapIntensity = mt.userData.env * f.v * f.v; mt.roughness = f.v > 0.9 ? mt.userData.rough : 1; }
      }
    }
    // 站點光圈
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 4), hideRings = worship || practice || this.mode === 'intro';
    for (const s of this.stations) s.ring.material.opacity = (s.baseOp ?? 0.5) * (s.baseOp > 0.9 ? 0.6 + 0.4 * pulse : 1) * (hideRings ? 0 : 1);
    const gt = this.mode === 'intro' ? null : this.guideTarget();
    this.beacon.visible = !hideRings && !!gt; if (gt) this.beacon.position.set(gt.s.x, gt.s.y, gt.s.z);
    this.arrow.position.y = 3.2 + Math.sin(this.t * 3) * 0.3; this.arrow.rotation.y = this.t * 2;

    // 鏡頭
    const P = this.portrait, cam = this.camera, fx = Math.sin(this.rot), fz = Math.cos(this.rot);
    let tp, tl, fov, bendT = 0, speed = 2.6, pivot = _f.set(pos.x, y + 1.0, pos.z);
    if (this.focus) { const f = this.focus; tp = _a.copy(P && f.pp ? f.pp : f.p); tl = _b.copy(P && f.tp ? f.tp : f.t); fov = f.fov || 42; if (P) { fov += 14; if (!f.pp) tp.y += 0.7; } speed = 3.4; }
    else if (worship) {
      // 取景：信眾（背影）在畫面中下方、神像在上方，兩者的仰俯角取中間再往下壓一點，避開底部面板
      const s = this.wst, wv = this.wview || { side: 0.9, back: 1, up: 0 }, back = ((s.back ?? 4.8) + (P ? 1.3 : 0)) * wv.back, up = (s.up ?? 2.8) + (P ? 0.4 : 0) + wv.up;
      tp = _a.set(pos.x - fx * back + fz * wv.side, y + up, pos.z - fz * back - fx * wv.side);
      const pc = _c.set(pos.x, y + (m.stance === 'kneel' ? 0.6 : 0.95), pos.z), lk = s.look ? _d.set(...s.look) : _d.set(pos.x + fx * 6, y + 2.4, pos.z + fz * 6);
      const ang = (v) => Math.atan2(v.y - tp.y, Math.hypot(v.x - tp.x, v.z - tp.z)), pitch = (ang(pc) + ang(lk)) / 2 - (P ? 0.16 : 0.1);
      const hx = lk.x - tp.x, hz = lk.z - tp.z, hl = Math.hypot(hx, hz) || 1, cp = Math.cos(pitch) * 10;
      tl = _b.set(tp.x + (hx / hl) * cp, tp.y + Math.sin(pitch) * 10, tp.z + (hz / hl) * cp); fov = P ? 62 : 46;
      pivot.copy(pc).lerp(lk, 0.3);
    } else if (practice) {   // 從斜前方看著盤坐的自己
      const pv = this.pview || { side: 1.5, back: 1, up: 0 }, d = (P ? 4.4 : 3.5) * pv.back;
      tp = _a.set(pos.x + fx * d + fz * pv.side, y + (P ? 2.5 : 2.0) + pv.up, pos.z + fz * d - fx * pv.side); tl = _b.set(pos.x + fx * 0.3, y + (P ? 0.1 : 0.3), pos.z + fz * 0.3); fov = P ? 58 : 44;
    } else {
      const c = def.cams?.[this.level] || {}, h = (c.h ?? 14.5) * (P ? 1.31 : 1), b = (c.back ?? 13.5) * (P ? 1.185 : 1);
      const leadX = this.vel.x * 0.28, leadZ = this.vel.z * 0.28;
      const breath = Math.sin(this.t * 1.15) * 0.06;
      tp = _a.set(pos.x + leadX * 0.65, y + h + breath, pos.z + b + leadZ * 0.65);
      tl = _b.set(pos.x + leadX, y + 1.0, pos.z - 1.2 + leadZ); fov = P ? 50 : 42; bendT = def.bend ?? 0.0016; speed = 5.4;
    }
    // 套用使用者自己轉的視角：整組鏡頭繞著人（參拜時是人與神像之間）旋轉、俯仰、拉近拉遠
    if (!this.focus && (orb.yaw || orb.pitch || orb.zoom !== 1)) {
      const off = _e.copy(tp).sub(pivot), lo = _g.copy(tl).sub(pivot);
      const el0 = Math.atan2(off.y, Math.hypot(off.x, off.z)), dp = clamp(el0 + orb.pitch, 0.05, 1.5) - el0;
      _ax.set(off.z, 0, -off.x).normalize(); _q.setFromAxisAngle(_ax, -dp); _q2.setFromAxisAngle(UP, orb.yaw).multiply(_q);
      off.applyQuaternion(_q2).multiplyScalar(orb.zoom); lo.applyQuaternion(_q2);
      tp.copy(pivot).add(off); tl.copy(pivot).add(lo); tp.y = Math.max(tp.y, y + 0.5);
    }
    if (this.orbT > 0) speed = Math.max(speed, 12);
    const k = this.snapCam ? 1 : Math.min(1, dt * speed); this.snapCam = false;
    this.camPos.lerp(tp, k); this.camLook.lerp(tl, k);
    cam.position.copy(this.camPos); cam.lookAt(this.camLook);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
    bend.value += (bendT - bend.value) * Math.min(1, dt * 3);
    // 四時天空光影、金光微塵、香煙與燈火搖曳更新
    this.applyMood(Math.min(1, dt * 2.2));
    this.skyDome.mesh.position.copy(cam.position); this.skyDome.uniforms.uTime.value = this.t;
    this.motes.update(this.t, pos.x, y, pos.z);
    for (const b of this.sunbeams) b.uniforms.uTime.value = this.t;
    for (const sm of this.smokes) sm.update(this.t);
    const mood = MOODS[this.moodId] || MOODS.morning;
    for (const wl of this.warmLights) {
      const flick = 0.90 + 0.10 * Math.sin(this.t * 3.1 + wl.phase) * Math.cos(this.t * 5.3 + wl.phase * 1.7);
      const scale = wl.always ? Math.max(0.75, mood.lanternInt * 0.45) : mood.lanternInt;
      wl.light.intensity = wl.base * scale * flick;
    }
    this.sun.position.set(pos.x + this.sunOff.x, y + this.sunOff.y, pos.z + this.sunOff.z); this.sun.target.position.set(pos.x, y, pos.z);
    // 參拜、修行時鏡頭很近，把陽光的陰影範圍縮到身邊，影子邊緣才不會一格一格的
    const half = worship || practice ? 16 : 40;
    if (this.sunHalf !== half) { this.sunHalf = half; const sc = this.sun.shadow.camera; sc.left = sc.bottom = -half; sc.right = sc.top = half; sc.updateProjectionMatrix(); }
    // 神龕燈
    const ls = worship ? this.wst : this.showcase, lf = ls?.face ?? Math.PI, lx = Math.sin(lf), lz = Math.cos(lf);
    if (ls?.look) { const l = ls.look; this.altar.position.set(l[0] - lx * 3.2, l[1] + 1.0, l[2] - lz * 3.2); }
    const lit = !!ls?.statue && !!ls.look, kl = Math.min(1, dt * 3);
    this.altar.intensity += ((lit ? 4 : 0) - this.altar.intensity) * kl;
    if (lit) {
      const l = ls.look, rx = lz, rz = -lx, sgn = (worship ? this.wview?.side ?? 0.9 : 0.9) >= 0 ? -1 : 1;   // 主光打在鏡頭的另一側，臉上才有明暗
      this.key.position.set(l[0] - lx * 5.2 + rx * 3.0 * sgn, l[1] + 2.3, l[2] - lz * 5.2 + rz * 3.0 * sgn); this.key.target.position.set(l[0], l[1] - 0.5, l[2]);
      this.rimL.position.set(l[0] + lx * 1.0 - rx * 1.6 * sgn, l[1] + 3.0, l[2] + lz * 1.0 - rz * 1.6 * sgn); this.rimL.target.position.set(l[0], l[1], l[2]);
    }
    this.key.intensity += ((lit ? 11 : 0) - this.key.intensity) * kl; this.rimL.intensity += ((lit ? 8 : 0) - this.rimL.intensity) * kl;
    this.key.shadow.autoUpdate = this.key.intensity > 0.5; if (this.key.shadow.autoUpdate) this.key.shadow.needsUpdate = true;
    // 景深：特寫鏡頭只留主體清楚；參拜、修行時信眾到神像之間都清楚，更遠的背景柔焦
    const L = (this.lens ||= { focus: 8, range: 3, amount: 0 });
    if (this.focus) { L.focus = cam.position.distanceTo(this.focus.t); L.range = this.focus.range ?? 0.7; L.amount = 1; }
    else if (worship && this.wst.look) { const dn = cam.position.distanceTo(_e.set(pos.x, y + 1, pos.z)), df = cam.position.distanceTo(_g.set(...this.wst.look)); L.focus = (dn + df) / 2; L.range = Math.abs(df - dn) / 2 + 1.6; L.amount = 0.85; }
    else if (practice) { L.focus = cam.position.distanceTo(_e.set(pos.x, y + 1, pos.z)) + 0.8; L.range = 2.8; L.amount = 0.7; }
    else L.amount = 0;
    this.me.xrayOn?.(!practice);

    // 導引
    if (this.mode === 'walk') {
      if (gt) {
        const n = gt.s, dx = n.x - pos.x, dz = n.z - pos.z, d = Math.hypot(dx, dz), cy = Math.cos(this.orbA.yaw), sy = Math.sin(this.orbA.yaw), deg = (Math.atan2(dx * cy - dz * sy, -(dx * sy + dz * cy)) * 180) / Math.PI;
        game.ui.guide(gt.text, d > n.r ? `${Math.round(d)} 公尺` : '到了', n.level !== this.level ? null : deg); this.guided = true;
        if (this.seek === n && d < n.r * 0.8) { this.seek = null; }
      } else if (this.guided) { this.guided = false; this.guide(); }
    }
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(), _d = new THREE.Vector3();
const _e = new THREE.Vector3(), _f = new THREE.Vector3(), _g = new THREE.Vector3(), _h = new THREE.Vector3(), _ax = new THREE.Vector3(), _v1 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
const _c1 = new THREE.Color(), _c2 = new THREE.Color(), _c3 = new THREE.Color(), _c4 = new THREE.Color(), _c5 = new THREE.Color();
const _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _ray = new THREE.Raycaster(), _rd = new THREE.Vector3(), _box = new THREE.Box3();
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
// 布告欄：兩根木柱、小屋簷、貼著幾張公告的木板（正面朝 +z）
function boardProp() {
  const g = new THREE.Group(), wood = mat(0x7a4a2c), roof = mat(0x9c2a22), paper = [0xfff6e0, 0xffe2a8, 0xfbd0c4, 0xfff6e0];
  for (const sx of [-1, 1]) g.add(box(0.16, 2.3, 0.16, wood, 1.12 * sx, 1.15, 0));
  g.add(box(2.1, 1.25, 0.08, mat(0xd9b98a), 0, 1.3, 0), box(2.24, 0.1, 0.12, wood, 0, 0.64, 0), box(2.24, 0.1, 0.12, wood, 0, 1.96, 0));
  g.add(box(2.8, 0.1, 0.62, roof, 0, 2.36, 0), box(2.5, 0.1, 0.34, roof, 0, 2.46, 0));
  paper.forEach((c, i) => { const p = box(0.4, 0.52 - (i % 2) * 0.1, 0.02, mat(c), -0.72 + i * 0.48, 1.22 + (i % 2) * 0.06, 0.05); p.rotation.z = (i - 1.5) * 0.03; g.add(p); });
  const pl = plaque('布告欄', { w: 1.1, h: 0.34, bg: '#7a1f1a' }); pl.position.set(0, 2.14, 0.12); g.add(pl);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
// 線段 a→b 是否穿過一棟建築的體積（foot＝[x0,x1,z0,z1]，高度 0～top）
function segBox(a, b, ft, top) {
  let t0 = 0, t1 = 1;
  const ax = [[a.x, b.x - a.x, ft[0], ft[1]], [a.y, b.y - a.y, 0, top], [a.z, b.z - a.z, ft[2], ft[3]]];
  for (const [p, d, lo, hi] of ax) {
    if (Math.abs(d) < 1e-6) { if (p < lo || p > hi) return false; continue; }
    let u = (lo - p) / d, w = (hi - p) / d; if (u > w) { const t = u; u = w; w = t; }
    if (u > t0) t0 = u; if (w < t1) t1 = w; if (t0 > t1) return false;
  }
  return true;
}
