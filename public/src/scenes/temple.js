// 廟宇場景引擎：角色移動與碰撞、屋頂淡出、參拜鏡頭、參拜動線、NPC、其他信眾同步
import * as THREE from 'three';
import { bend, patch } from '../gfx.js';
import { buildCharacter } from '../character.js';
import { LAMPS } from '../data.js';
import * as act from '../activities.js';

const NUM = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫'];
const PR = 0.42; // 角色碰撞半徑

export class TempleScene {
  constructor(game, def, temple) {
    this.game = game; this.def = def; this.temple = temple; this.room = 'temple:' + temple.id;
    const scene = (this.scene = new THREE.Scene());
    scene.background = new THREE.Color(0xcfeaf7); scene.fog = new THREE.Fog(0xcfeaf7, 70, 170);
    this.camera = new THREE.PerspectiveCamera(42, 1, 0.5, 400);
    scene.add(new THREE.HemisphereLight(0xfff6e6, 0x9a8a78, 1.55));
    const sun = (this.sun = new THREE.DirectionalLight(0xfff1dc, 2.1));
    sun.castShadow = true; sun.shadow.mapSize.set(game.mobile ? 1024 : 2048, game.mobile ? 1024 : 2048);
    Object.assign(sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 160 });
    sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.05;
    scene.add(sun, sun.target);
    this.altar = new THREE.PointLight(0xffd9a0, 0, 0, 1.6); scene.add(this.altar);
    scene.add(def.group);

    this.me = buildCharacter(game.profile.look); scene.add(this.me.group);
    this.pos = { x: def.spawn.x, z: def.spawn.z }; this.rot = def.spawn.r; this.moving = false; this.praying = false;
    this.mode = 'walk'; this.cur = null; this.done = new Set(); this.routeDone = false; this.t = 0; this.sendT = 0; this.lastSent = '';
    this.camPos = new THREE.Vector3(); this.camLook = new THREE.Vector3(); this.snapCam = true;
    this.remotes = new Map(); this.labels = []; this.offs = [];

    // 站點（含 NPC 交談點）
    this.stations = def.stations.map((s) => ({ ...s }));
    this.npcs = (def.npcs || []).map((n) => {
      const ch = buildCharacter(n.look); ch.group.position.set(n.x, 0, n.z); ch.group.rotation.y = n.rot || 0; scene.add(ch.group);
      this.stations.push({ id: 'npc:' + n.id, kind: 'npc', title: n.name, sub: '點一下可以交談', x: n.x + Math.sin(n.rot || 0) * 1.3, z: n.z + Math.cos(n.rot || 0) * 1.3, r: 1.7, npc: n, quiet: true });
      return { ...n, ch, line: 0 };
    });
    this.wanderers = (def.wanderers || []).map((w, i) => {
      const ch = buildCharacter(w.look); scene.add(ch.group);
      return { ...w, ch, i: (i * 3) % w.path.length, x: w.path[0][0], z: w.path[0][1], wait: 0, rot: 0 };
    });
    for (const s of this.stations) {
      const idx = def.route.indexOf(s.id); s.order = idx;
      const m = patch(new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false }));
      s.ring = new THREE.Mesh(new THREE.RingGeometry(s.r * 0.74, s.r * 0.88, 40), m);
      s.ring.rotation.x = -Math.PI / 2; s.ring.position.set(s.x, 0.07, s.z); s.ring.visible = !s.quiet; scene.add(s.ring);
    }
    // 下一站光柱
    const bm = patch(new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }));
    this.beacon = new THREE.Group();
    this.beacon.add(new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 7, 20, 1, true), bm));
    this.arrow = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.8, 4), patch(new THREE.MeshBasicMaterial({ color: 0xffb300 })));
    this.arrow.rotation.x = Math.PI; this.beacon.add(this.arrow); this.beacon.children[0].position.y = 3.5; scene.add(this.beacon);
  }

  setLook() { this.scene.remove(this.me.group); this.me = buildCharacter(this.game.profile.look); this.scene.add(this.me.group); }

  // ───────── 進出場景 ─────────
  enter() {
    const { game, def } = this, L = game.labels;
    bend.value = 0.0016; this.mode = 'walk'; this.praying = false; this.snapCam = true; this.cur = null;
    this.pos = { x: def.spawn.x, z: def.spawn.z }; this.rot = def.spawn.r;
    this.done = new Set(); this.routeDone = false;
    this.meLabel = L.add('name me', game.profile.name);
    for (const s of this.stations) {
      if (s.quiet && s.kind !== 'npc') continue;
      s.label = L.add('st' + (s.kind === 'npc' ? ' npc' : ''), (s.order >= 0 ? NUM[s.order] + ' ' : '') + s.title);
      s.label.pos.set(s.x, s.kind === 'npc' ? 1.9 : 0, s.kind === 'npc' ? s.npc.z : s.z + s.r + 0.2); s.label.maxDepth = 60;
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
      net.on('snap', (m) => { for (const [id, x, z, r, a] of m.p) { const o = this.remotes.get(id); if (o) { o.tx = x; o.tz = z; o.tr = r; o.a = a; } } }),
      net.on('emote', (m) => this.bubble(m.id, m.e)),
      net.on('lamp', (m) => { if (m.temple === this.temple.id) { this.refreshLamps(); if (m.lamp.name) game.ui.toast(`🪔 ${m.lamp.name} 的${LAMPS.find((l) => l.id === m.lamp.kind)?.name || '燈'}亮起來了`); } }),
      net.on('status', () => this.hud()),
    ];
    game.input.onAction = () => game.ui.primaryAction();
    game.ui.setMode('temple'); this.hud();
    if (def.note) setTimeout(() => game.ui.toast(def.note), 900);
    this.guide();
  }
  exit() {
    this.offs.forEach((f) => f()); this.offs = []; this.clearRemotes();
    this.game.labels.clear(); this.game.ui.showStation(null); this.game.ui.guide(''); this.game.input.onAction = null;
    bend.value = 0;
  }
  hud() { this.game.ui.hud({ place: this.temple.name, people: this.remotes.size + 1, online: this.game.net.online }); }

  // ───────── 其他信眾 ─────────
  addRemote(p) {
    if (this.remotes.has(p.id) || p.id === this.game.net.id) return;
    const ch = buildCharacter(p.look); ch.group.position.set(p.x, 0, p.z); this.scene.add(ch.group);
    const label = this.game.labels.add('name', p.name); label.maxDepth = 70;
    this.remotes.set(p.id, { ch, label, x: p.x, z: p.z, r: p.r || 0, tx: p.x, tz: p.z, tr: p.r || 0, a: p.a || 0, name: p.name });
  }
  removeRemote(id) { const o = this.remotes.get(id); if (!o) return; this.scene.remove(o.ch.group); this.game.labels.remove(o.label); this.game.labels.remove(o.bub); this.remotes.delete(id); }
  clearRemotes() { for (const id of [...this.remotes.keys()]) this.removeRemote(id); }
  bubble(id, text) {
    const o = id === this.game.net.id || id === 'me' ? this : this.remotes.get(id); if (!o) return;
    this.game.labels.remove(o.bub); o.bub = this.game.labels.add('bubble', text); o.bubT = 3.2;
  }
  emote(e) { if (this.game.net.online) this.game.net.send({ t: 'emote', e }); else this.bubble('me', e); }

  // ───────── 碰撞 ─────────
  blocked(x, z) {
    const b = this.def.bounds;
    if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return true;
    for (const [x0, x1, z0, z1] of this.def.boxes) if (x > x0 - PR && x < x1 + PR && z > z0 - PR && z < z1 + PR) return true;
    for (const [cx, cz, r] of this.def.circles) { const dx = x - cx, dz = z - cz, rr = r + PR; if (dx * dx + dz * dz < rr * rr) return true; }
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
    this.beacon.visible = !!next; if (next) this.beacon.position.set(next.x, 0, next.z);
  }
  complete(id) {
    if (this.done.has(id)) return;
    this.done.add(id); this.refreshRings();
    if (!this.routeDone && this.def.route.length && this.def.route.every((i) => this.done.has(i))) {
      this.routeDone = true;
      const p = this.game.profile, st = (p.stamps[this.temple.id] ||= { count: 0, last: 0 });
      st.count++; st.last = Date.now(); this.game.addMerit(100, false);
      setTimeout(() => act.openStamp(this.game, this.temple, st.count), 700);
    }
    this.guide();
  }
  guide() {
    const n = this.nextStation();
    if (!this.def.route.length) return this.game.ui.guide('');
    if (!n) return this.game.ui.guide(this.routeDone ? '✅ 參拜動線圓滿，可自由走走或從山門離開' : '');
    this.guideNext = n;
  }

  // ───────── 站點互動 ─────────
  actionsFor(s) {
    const g = this.game;
    switch (s.kind) {
      case 'deity': return [{ label: '🙏 合十參拜', primary: true, fn: () => this.startWorship(s) }];
      case 'wash': return [{ label: '💧 淨手淨心', primary: true, fn: () => { g.sound.splash(); this.me.bow(); g.ui.toast('雙手洗淨，心也靜下來了'); this.complete(s.id); g.addMerit(3); this.setStation(s, true); } }];
      case 'lamp': return [{ label: '🪔 點燈祈福', primary: true, fn: () => act.openLamp(g, this.temple, () => this.complete(s.id)) }, { label: '看看燈牆', fn: () => act.openLampWall(g, this.temple) }];
      case 'chant': return [{ label: '📿 念佛', primary: true, fn: () => this.sit(s, () => act.openChant(g, (n) => this.stand(n))) }, { label: '📖 誦心經', fn: () => this.sit(s, () => act.openSutra(g, () => this.stand())) }];
      case 'exit': return [{ label: '🗺️ 回到寶島地圖', primary: true, fn: () => g.toMap() }];
      case 'npc': return [{ label: '💬 交談', primary: true, fn: () => { const n = this.npcs.find((x) => x.id === s.npc.id); g.sound.tick(); act.openTalk(g, n.name, n.lines[n.line % n.lines.length], () => { n.line++; }); } }];
      case 'auto': return [];
    }
    return [];
  }
  setStation(s, force = false) {
    if (s === this.cur && !force) return;
    this.cur = s;
    if (!s) return this.game.ui.showStation(null);
    if (s.kind === 'auto') {
      if (!this.done.has(s.id)) { this.game.sound.tick(); this.game.ui.toast(`${s.title}｜${s.info}`); this.complete(s.id); }
      return this.game.ui.showStation(null);
    }
    this.game.ui.showStation(s, this.actionsFor(s), this.done.has(s.id));
  }
  sit(s, open) { this.pos.x = s.x; this.pos.z = s.z; this.rot = s.face ?? Math.PI; this.praying = true; this.mode = 'busy'; this.game.ui.showStation(null); open(); }
  stand() { this.praying = false; this.mode = 'walk'; this.setStation(this.cur, true); }

  startWorship(s) {
    const g = this.game;
    this.mode = 'worship'; this.wst = s; this.pos.x = s.x; this.pos.z = s.z; this.rot = s.face ?? Math.PI; this.praying = true;
    g.ui.showStation(null); g.ui.guide(''); g.labelsHidden = true; g.sound.qing();
    act.openWorship(g, s, {
      onBow: (n) => { this.me.bow(); if (n === 3) { g.sound.bell(); g.profile.stats.pray++; g.addMerit(10, false); this.complete(s.id); } else g.sound.muyu(); },
      onClose: () => { this.mode = 'walk'; this.praying = false; g.labelsHidden = false; this.setStation(this.cur, true); this.guide(); },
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
    // 移動
    let moving = false;
    if (this.mode === 'walk') {
      const v = game.input.get();
      if (v.x || v.y) {
        const sp = 5.4 * Math.min(1, Math.hypot(v.x, v.y)) * dt, len = Math.hypot(v.x, v.y);
        const dx = (v.x / len) * sp, dz = (v.y / len) * sp;
        if (!this.blocked(pos.x + dx, pos.z)) pos.x += dx;
        if (!this.blocked(pos.x, pos.z + dz)) pos.z += dz;
        const target = Math.atan2(v.x, v.y); let d = target - this.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); this.rot += d * Math.min(1, dt * 14);
        moving = true;
      }
      // 站點偵測
      let best = null, bd = 1e9;
      for (const s of this.stations) { const d = Math.hypot(pos.x - s.x, pos.z - s.z); if (d < s.r && d < bd) { best = s; bd = d; } }
      this.setStation(best);
    }
    this.moving = moving;
    const m = this.me; m.group.position.set(pos.x, 0, pos.z); m.group.rotation.y = this.rot; m.update(dt, moving, this.praying);
    this.meLabel.pos.set(pos.x, 1.85, pos.z);
    if (this.bub) { this.bub.pos.set(pos.x, 2.35, pos.z); if ((this.bubT -= dt) <= 0) { game.labels.remove(this.bub); this.bub = null; } }

    // 同步位置
    if ((this.sendT += dt) > 0.1) {
      this.sendT = 0; const a = this.praying ? 2 : moving ? 1 : 0, key = `${pos.x.toFixed(2)},${pos.z.toFixed(2)},${this.rot.toFixed(2)},${a}`;
      if (key !== this.lastSent) { this.lastSent = key; game.net.send({ t: 'pos', x: pos.x, z: pos.z, r: this.rot, a }); }
    }
    for (const o of this.remotes.values()) {
      const k = Math.min(1, dt * 9); o.x += (o.tx - o.x) * k; o.z += (o.tz - o.z) * k;
      let d = o.tr - o.r; d = Math.atan2(Math.sin(d), Math.cos(d)); o.r += d * k;
      o.ch.group.position.set(o.x, 0, o.z); o.ch.group.rotation.y = o.r; o.ch.update(dt, o.a === 1, o.a === 2);
      o.label.pos.set(o.x, 1.85, o.z);
      if (o.bub) { o.bub.pos.set(o.x, 2.35, o.z); if ((o.bubT -= dt) <= 0) { game.labels.remove(o.bub); o.bub = null; } }
    }
    // NPC
    for (const n of this.npcs) n.ch.update(dt, false, false);
    for (const w of this.wanderers) {
      const [tx, tz, pause] = w.path[w.i]; const dx = tx - w.x, dz = tz - w.z, d = Math.hypot(dx, dz);
      let walking = false;
      if (w.wait > 0) { w.wait -= dt; if (w.wait <= 0) w.i = (w.i + 1) % w.path.length; }
      else if (d < 0.15) { if (pause) { w.wait = pause; w.rot = Math.PI; } else w.i = (w.i + 1) % w.path.length; }
      else { const sp = Math.min(d, 2.6 * dt); w.x += (dx / d) * sp; w.z += (dz / d) * sp; const tr = Math.atan2(dx, dz); let dr = tr - w.rot; dr = Math.atan2(Math.sin(dr), Math.cos(dr)); w.rot += dr * Math.min(1, dt * 8); walking = true; }
      w.ch.group.position.set(w.x, 0, w.z); w.ch.group.rotation.y = w.rot; w.ch.update(dt, walking, w.wait > 0);
      w.label.pos.set(w.x, 1.85, w.z);
    }

    // 屋頂淡出
    const worship = this.mode === 'worship';
    const slope = this.portrait ? 19 / 16 : 14.5 / 13.5;
    for (const f of def.fades) {
      let inside = false;
      if (!worship) {
        if (f.box) { const [x0, x1, z0, z1] = f.box; inside = pos.x > x0 && pos.x < x1 && pos.z > z0 && pos.z < z1; }
        if (!inside && f.foot) { const [x0, x1, z0, z1] = f.foot; inside = pos.x > x0 && pos.x < x1 && pos.z < z1 && (pos.z >= z0 || slope * (z0 - pos.z) < f.top * 0.62); }
      }
      const target = inside ? 0.08 : 1; if (Math.abs(f.v - target) < 0.002) continue;
      f.v += (target - f.v) * Math.min(1, dt * 7); if (Math.abs(f.v - target) < 0.004) f.v = target;
      for (const mesh of f.meshes) { mesh.material.opacity = f.v; mesh.material.depthWrite = f.v > 0.9; mesh.castShadow = f.v > 0.5; }
    }
    // 站點光圈
    const pulse = 0.5 + 0.5 * Math.sin(this.t * 4);
    for (const s of this.stations) s.ring.material.opacity = (s.baseOp ?? 0.5) * (s.baseOp > 0.9 ? 0.6 + 0.4 * pulse : 1) * (worship ? 0 : 1);
    this.beacon.visible = !worship && !!this.nextStation();
    this.arrow.position.y = 3.2 + Math.sin(this.t * 3) * 0.3; this.arrow.rotation.y = this.t * 2;

    // 鏡頭
    const P = this.portrait, cam = this.camera;
    let tp, tl, fov, bendT;
    if (worship) { const c = this.wst.cam; tp = _a.set(...c.p); tl = _b.set(...c.t); fov = P ? 66 : 48; bendT = 0; if (P) tp.z += 2.2; }
    else { tp = _a.set(pos.x, P ? 19 : 14.5, pos.z + (P ? 16 : 13.5)); tl = _b.set(pos.x, 1.0, pos.z - 1.2); fov = P ? 50 : 42; bendT = 0.0016; }
    const k = this.snapCam ? 1 : Math.min(1, dt * (worship ? 2.6 : 5)); this.snapCam = false;
    this.camPos.lerp(tp, k); this.camLook.lerp(tl, k);
    cam.position.copy(this.camPos); cam.lookAt(this.camLook);
    if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 3); cam.updateProjectionMatrix(); }
    bend.value += (bendT - bend.value) * Math.min(1, dt * 3);
    this.sun.position.set(pos.x + 28, 52, pos.z + 30); this.sun.target.position.set(pos.x, 0, pos.z);
    // 神龕燈
    if (worship) { const c = this.wst.cam; this.altar.position.set(c.t[0], c.t[1] + 1.2, c.t[2] + 4.2); }
    this.altar.intensity += ((worship ? 34 : 0) - this.altar.intensity) * Math.min(1, dt * 3);

    // 導引
    const n = this.nextStation();
    if (n && !worship && this.mode === 'walk') {
      const dx = n.x - pos.x, dz = n.z - pos.z, d = Math.hypot(dx, dz), deg = (Math.atan2(dx, -dz) * 180) / Math.PI;
      game.ui.guide(`下一站 ${NUM[n.order]} ${n.title}`, d > n.r ? `${Math.round(d)} 公尺` : '到了', deg);
    }
  }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3();
