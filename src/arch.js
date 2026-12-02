// 閩南式廟宇建築模組：翹脊屋頂、燕尾脊、剪黏雙龍、龍柱、殿宇、燈籠、香爐、供桌、光明燈塔…
import * as THREE from 'three';
import { mat, glow, texMat, box, cyl, ball, cone, add, canvasTex, C } from './gfx.js';

// ───────── 貼圖 ─────────
let _tile, _slab, _frieze = new Map(), _door, _brick;
export function tileMat() {
  if (!_tile) {
    const tex = canvasTex(64, 128, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, '#b9501f'); gr.addColorStop(0.35, '#e9793a'); gr.addColorStop(0.6, '#e06c30'); gr.addColorStop(1, '#a8431a');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(90,30,10,.22)'; for (let y = 0; y < h; y += 16) g.fillRect(0, y, w, 2);
      g.fillStyle = '#2f8f6f'; g.fillRect(0, h - 10, w, 10); g.fillStyle = '#f2c443'; g.fillRect(0, h - 12, w, 2);
    });
    tex.wrapS = THREE.RepeatWrapping;
    _tile = texMat(tex, { side: THREE.DoubleSide });
  }
  return _tile;
}
export function slabMat(rx, rz, tone = 0) {
  const tex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = tone ? '#cfc6b4' : '#ded6c6'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(120,105,85,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 30, 30); }
    g.strokeStyle = 'rgba(110,98,80,.55)'; g.lineWidth = 3; g.strokeRect(0, 0, w, h); g.strokeRect(0, 0, w / 2, h / 2); g.strokeRect(w / 2, h / 2, w / 2, h / 2);
  }, { repeat: [rx, rz] });
  return texMat(tex);
}
export function friezeMat(rep) {
  rep = Math.max(1, Math.round(rep));
  if (!_frieze.has(rep)) {
    const tex = canvasTex(256, 64, (g, w, h) => {
      g.fillStyle = '#8f2620'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#f2c443'; g.fillRect(0, 0, w, 5); g.fillRect(0, h - 5, w, 5);
      const cols = ['#1f6fa8', '#2f8f6f', '#1f6fa8', '#d9a52e'];
      for (let i = 0; i < 4; i++) {
        g.fillStyle = cols[i]; g.fillRect(i * 64 + 6, 12, 52, 40);
        g.strokeStyle = '#f6d98a'; g.lineWidth = 2; g.strokeRect(i * 64 + 10, 16, 44, 32);
        g.fillStyle = '#f6d98a'; g.beginPath(); g.arc(i * 64 + 32, 32, 7, 0, 7); g.fill();
      }
    }, { repeat: [rep, 1] });
    _frieze.set(rep, texMat(tex));
  }
  return _frieze.get(rep);
}
export function doorMat() {
  if (!_door) _door = texMat(canvasTex(128, 256, (g, w, h) => {
    g.fillStyle = '#a62a22'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#f2c443'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
    g.fillStyle = '#f2c443';
    for (let y = 0; y < 7; y++) for (let x = 0; x < 4; x++) { g.beginPath(); g.arc(22 + x * 28, 30 + y * 33, 6, 0, 7); g.fill(); }
  }));
  return _door;
}
export function brickMat(rx = 4, ry = 2) {
  return texMat(canvasTex(128, 128, (g, w, h) => {
    g.fillStyle = '#b2533a'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(240,220,200,.5)'; g.lineWidth = 2;
    for (let y = 0; y < 8; y++) { g.strokeRect(-2, y * 16, w + 4, 16); for (let x = 0; x < 4; x++) g.strokeRect(x * 32 + (y % 2) * 16, y * 16, 32, 16); }
  }, { repeat: [rx, ry] }));
}

// ───────── 屋頂 ─────────
// 四坡翹角屋頂：w,d = 屋身寬深；over = 出簷；ridge = 正脊長；rz = 頂部深（重簷下層用）；lift = 翹角高度
export function hipRoof({ w, d, h, ridge = w * 0.55, rz = 0.02, over = 1.3, lift = 0.9, curve = 1.75, material = tileMat() }) {
  const R = 8, S = 12, ex = w / 2 + over, ez = d / 2 + over, rx = ridge / 2;
  const pos = [], uv = [], idx = [];
  for (let k = 0; k < 4; k++) for (let i = 0; i <= R; i++) {
    const t = i / R, hx = ex + (rx - ex) * t, hz = ez + (rz / 2 - ez) * t;
    for (let j = 0; j <= S; j++) {
      const s = (j / S) * 2 - 1; let x, z;
      if (k === 0) { x = s * hx; z = hz; } else if (k === 1) { x = hx; z = -s * hz; } else if (k === 2) { x = -s * hx; z = -hz; } else { x = -hx; z = s * hz; }
      pos.push(x, h * Math.pow(t, curve) + lift * Math.pow(1 - t, 3) * Math.pow(Math.abs(s), 3), z);
      uv.push((s * 0.5 + 0.5) * (k % 2 ? d : w) * 0.8, t * 0.98 + 0.01);
    }
  }
  for (let k = 0; k < 4; k++) for (let i = 0; i < R; i++) for (let j = 0; j < S; j++) {
    const a = k * (R + 1) * (S + 1) + i * (S + 1) + j, b = a + 1, c = a + S + 1, e = c + 1;
    idx.push(a, b, c, b, e, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  return new THREE.Mesh(g, material);
}

// 燕尾脊（兩端上翹分岔的正脊）
export function swallowRidge(len, { th = 0.42, up = 1.1, depth = 0.34, material = mat(0xc9532c) } = {}) {
  const N = 20, L = len / 2, shape = new THREE.Shape(), lower = [], upper = [];
  for (let i = 0; i <= N; i++) {
    const u = (i / N) * 2 - 1, y = up * Math.pow(Math.abs(u), 2.6);
    lower.push([u * L, y]); upper.push([u * L, y + th * (1 - 0.6 * u * u)]);
  }
  shape.moveTo(...lower[0]); lower.slice(1).forEach((p) => shape.lineTo(...p)); upper.reverse().forEach((p) => shape.lineTo(...p));
  const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }); g.translate(0, 0, -depth / 2);
  const grp = new THREE.Group();
  grp.add(new THREE.Mesh(g, material));
  grp.add(box(len * 0.55, 0.16, depth + 0.06, mat(0x2f8f8f), 0, th * 0.45, 0), box(len * 0.5, 0.05, depth + 0.08, C.gold(), 0, th * 0.45, 0));
  return grp;
}

// 剪黏雙龍拜塔（屋脊裝飾）
export function ridgeDragons(span = 3) {
  const grp = new THREE.Group(), body = mat(0x2fa36b, { emissive: 0x0a2a18 }), gold = C.gold();
  for (const s of [-1, 1]) {
    const pts = [[span, 0.1], [span * 0.78, 0.55], [span * 0.56, 0.15], [span * 0.36, 0.6], [span * 0.2, 0.95]].map(([x, y]) => new THREE.Vector3(x * s, y, 0));
    grp.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.12, 6), body));
    add(grp, ball(0.2, body, span * 0.17 * s, 1.0, 0, 1.4, 0.9, 0.9, 8), cone(0.05, 0.25, gold, span * 0.2 * s, 1.2, 0.06, 5), cone(0.05, 0.25, gold, span * 0.2 * s, 1.2, -0.06, 5),
      ball(0.13, mat(0xd9463a), span * 1.0 * s, 0.2, 0, 1, 1.6, 0.6, 6));
  }
  add(grp, cyl(0.2, 0.26, 0.3, gold, 0, 0.15, 0, 8), cyl(0.15, 0.2, 0.3, mat(0xd9463a), 0, 0.45, 0, 8), cyl(0.1, 0.15, 0.3, gold, 0, 0.75, 0, 8), cone(0.12, 0.4, gold, 0, 1.1, 0, 8));
  return grp;
}

// 六角攢尖頂（鐘鼓樓的轎頂式屋頂）
export function hexRoof(r, h, lift = 0.5, material = tileMat()) {
  const pts = [];
  for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push(new THREE.Vector2(0.02 + r * t, h * Math.pow(1 - t, 1.9) + lift * Math.pow(t, 6))); }
  const g = new THREE.LatheGeometry(pts, 6);
  return new THREE.Mesh(g, material);
}

// ───────── 柱 ─────────
export function column(h, r = 0.22, m = C.red()) {
  const g = new THREE.Group();
  add(g, cyl(r, r, h, m, 0, h / 2, 0, 12), cyl(r * 1.5, r * 1.7, 0.28, C.stone(), 0, 0.14, 0, 12), box(r * 2.6, 0.16, r * 2.6, C.goldDark(), 0, h - 0.08, 0));
  return g;
}
export function dragonColumn(h, r = 0.3, bronze = false) {
  const g = new THREE.Group(), base = bronze ? mat(0x6b5a3a, { emissive: 0x1a1408 }) : C.stone(), drag = bronze ? mat(0x8a7444, { emissive: 0x2a2008 }) : C.stoneDark();
  add(g, cyl(r, r, h, base, 0, h / 2, 0, 12), cyl(r * 1.6, r * 1.8, 0.35, C.stone(), 0, 0.17, 0, 8), box(r * 2.8, 0.18, r * 2.8, C.goldDark(), 0, h - 0.09, 0));
  const pts = [];
  for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * Math.PI * 5; pts.push(new THREE.Vector3(Math.cos(a) * (r + 0.07), 0.5 + t * (h - 1.1), Math.sin(a) * (r + 0.07))); }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 0.085, 6), drag));
  add(g, ball(0.17, drag, 0, h - 0.75, r + 0.16, 0.9, 0.9, 1.5, 8));
  return g;
}

// ───────── 殿宇 ─────────
// 回傳 { lower, upper }：lower = 台基／柱／牆；upper = 樑枋／屋頂／屋脊（可淡出）
export function hall(o) {
  const { x = 0, z = 0, w, d, base = 0.5, colH = 4, nx = 4, nz = 2, colR = 0.22, over = 1.4, roofH = 2.6, lift = 0.9,
    walls = {}, wallMat = mat(0xa63a2c), dragonFront = 0, bronze = false, double = null, deco = 'dragons', ridgeUp = 1.1, plat = 1.2, colMat, rot = 0 } = o;
  const lower = new THREE.Group(), upper = new THREE.Group();
  lower.position.set(x, 0, z); upper.position.set(x, 0, z);
  lower.rotation.y = upper.rotation.y = rot;
  if (base > 0) add(lower, box(w + plat, base, d + plat, C.stone(), 0, base / 2, 0), box(w + plat + 0.2, 0.12, d + plat + 0.2, C.stoneDark(), 0, base - 0.06, 0));
  // 柱
  const cols = [];
  for (let i = 0; i < nx; i++) { const cx = -w / 2 + (w * i) / (nx - 1); cols.push([cx, d / 2, true], [cx, -d / 2, false]); }
  for (let j = 1; j < nz - 1; j++) { const cz = -d / 2 + (d * j) / (nz - 1); cols.push([-w / 2, cz, false], [w / 2, cz, false]); }
  const mid = (nx - 1) / 2;
  for (const [cx, cz, front] of cols) {
    if (walls.back && cz === -d / 2) continue;
    const i = Math.round(((cx + w / 2) / w) * (nx - 1));
    const isDragon = front && dragonFront && Math.abs(i - mid) < dragonFront / 2 + 0.01 && Math.abs(i - mid) > 0.01;
    const c = isDragon ? dragonColumn(colH, colR * 1.3, bronze) : column(colH, colR, colMat);
    c.position.set(cx, base, cz); lower.add(c);
  }
  if (walls.back) add(lower, box(w, colH, 0.3, wallMat, 0, base + colH / 2, -d / 2), box(w, 1.0, 0.36, C.stone(), 0, base + 0.5, -d / 2));
  for (const s of [-1, 1]) if (walls[s < 0 ? 'left' : 'right']) add(lower, box(0.3, colH, d, wallMat, (w / 2) * s, base + colH / 2, 0), box(0.36, 1.0, d, C.stone(), (w / 2) * s, base + 0.5, 0));
  // 樑枋
  const by = base + colH + 0.3;
  add(upper, box(w + 0.5, 0.6, 0.4, friezeMat(w / 2.4), 0, by, d / 2), box(w + 0.5, 0.6, 0.4, friezeMat(w / 2.4), 0, by, -d / 2));
  const sideF = friezeMat(d / 2.4);
  for (const s of [-1, 1]) { const b = box(d + 0.5, 0.6, 0.4, sideF, (w / 2) * s, by, 0); b.rotation.y = Math.PI / 2; upper.add(b); }
  let top = base + colH + 0.6, rw = w, rd = d, ridgeLen;
  if (double) {
    const w2 = w * double.k, d2 = d * double.k;
    const skirt = hipRoof({ w, d, h: double.h1 ?? 1.5, ridge: w2, rz: d2, over, lift }); skirt.position.y = top; upper.add(skirt);
    top += (double.h1 ?? 1.5);
    add(upper, box(w2, double.drum ?? 1.3, d2, mat(0x9c2a22), 0, top + (double.drum ?? 1.3) / 2 - 0.15, 0), box(w2 + 0.3, 0.3, d2 + 0.3, friezeMat(w2 / 2.4), 0, top + (double.drum ?? 1.3) - 0.2, 0));
    top += (double.drum ?? 1.3) - 0.05; rw = w2; rd = d2;
  }
  ridgeLen = rw * 0.62;
  const roof = hipRoof({ w: rw, d: rd, h: roofH, ridge: ridgeLen, over: double ? over * 0.85 : over, lift }); roof.position.y = top; upper.add(roof);
  const rg = swallowRidge(ridgeLen + 2.2, { up: ridgeUp }); rg.position.y = top + roofH - 0.12; upper.add(rg);
  if (deco === 'dragons') { const dr = ridgeDragons(Math.min(3.2, ridgeLen * 0.4)); dr.position.y = top + roofH + 0.3; upper.add(dr); }
  else if (deco === 'pearl') add(upper, ball(0.28, C.gold(), 0, top + roofH + 0.55, 0), cyl(0.12, 0.2, 0.3, mat(0xd9463a), 0, top + roofH + 0.35, 0, 8));
  const cs = Math.cos(rot), sn = Math.sin(rot);
  const worldCols = cols.filter(([, cz]) => !(walls.back && cz === -d / 2)).map(([cx, cz]) => [x + cx * cs + cz * sn, z - cx * sn + cz * cs]);
  return { lower, upper, top: top + roofH, base, x, z, w, d, worldCols };
}

// ───────── 擺設 ─────────
export function lantern(size = 0.4, color = 0xd9302a) {
  const g = new THREE.Group(), body = mat(color, { emissive: color === 0xd9302a ? 0x6a0a06 : 0x6a5200 });
  add(g, ball(size, body, 0, 0, 0, 1, 0.9, 1, 12), cyl(size * 0.45, size * 0.45, size * 0.2, C.gold(), 0, size * 0.85, 0, 10), cyl(size * 0.45, size * 0.45, size * 0.2, C.gold(), 0, -size * 0.85, 0, 10),
    cyl(0.02, 0.02, size * 1.2, mat(0xf2c443), 0, -size * 1.5, 0, 5), cyl(0.012, 0.012, size * 0.8, C.black(), 0, size * 1.3, 0, 4));
  return g;
}
export function lanternRow(parent, x0, x1, y, z, n, size = 0.4, color) {
  for (let i = 0; i < n; i++) { const l = lantern(size, color); l.position.set(x0 + ((x1 - x0) * i) / Math.max(1, n - 1), y, z); parent.add(l); }
}
export function burner(scale = 1) {
  const g = new THREE.Group(), br = mat(0x6b5a3a, { emissive: 0x1a1408 }), gold = C.gold();
  for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2 + 0.5; add(g, cyl(0.12, 0.16, 0.6, br, Math.cos(a) * 0.5, 0.3, Math.sin(a) * 0.5, 8)); }
  add(g, ball(0.8, br, 0, 0.95, 0, 1, 0.72, 1, 16), cyl(0.82, 0.74, 0.16, gold, 0, 1.35, 0, 16), cyl(0.7, 0.7, 0.04, mat(0xd8d2c4), 0, 1.42, 0, 16));
  for (const s of [-1, 1]) add(g, box(0.1, 0.5, 0.3, br, 0.86 * s, 1.5, 0));
  for (const [px, pz] of [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5], [0.5, 0.5]]) add(g, cyl(0.04, 0.04, 0.9, br, px, 1.85, pz, 6));
  const roof = hexRoof(0.95, 0.5, 0.18, mat(0x8a7444, { emissive: 0x2a2008, side: THREE.DoubleSide })); roof.position.y = 2.3; g.add(roof);
  add(g, ball(0.1, gold, 0, 2.86, 0));
  g.scale.setScalar(scale);
  return g;
}
export function offeringTable(w = 3, label) {
  const g = new THREE.Group();
  add(g, box(w, 0.9, 1.1, mat(0xb5302a), 0, 0.45, 0), box(w + 0.1, 0.08, 1.2, C.gold(), 0, 0.92, 0), box(w, 0.12, 0.02, C.gold(), 0, 0.2, 0.56));
  for (const s of [-1, 1]) {
    // 花瓶
    add(g, cyl(0.1, 0.14, 0.4, mat(0x2a6fa8), (w / 2 - 0.35) * s, 1.16, 0, 8));
    for (let i = 0; i < 5; i++) add(g, ball(0.11, mat([0xf7a8c0, 0xffd166, 0xff6b6b, 0xfaf6ee, 0xf7a8c0][i]), (w / 2 - 0.35) * s + Math.cos(i * 1.3) * 0.13, 1.5 + (i % 2) * 0.1, Math.sin(i * 1.3) * 0.13, 1, 1, 1, 6));
    // 水果
    add(g, cyl(0.26, 0.2, 0.08, mat(0xfaf6ee), (w / 2 - 0.95) * s, 1.0, 0.1, 10));
    for (let i = 0; i < 4; i++) add(g, ball(0.11, mat(i === 3 ? 0xffb347 : 0xff8c3a), (w / 2 - 0.95) * s + (i < 3 ? Math.cos(i * 2.1) * 0.12 : 0), i < 3 ? 1.13 : 1.3, 0.1 + (i < 3 ? Math.sin(i * 2.1) * 0.12 : 0), 1, 1, 1, 8));
    // 燭
    add(g, cyl(0.05, 0.06, 0.4, mat(0xc8322b), 0.3 * s, 1.16, -0.25, 6), ball(0.05, glow(0xffd98a), 0.3 * s, 1.42, -0.25, 0.8, 1.5, 0.8, 6));
  }
  return g;
}
export function tree(h = 4, green = 0x4fa35a) {
  const g = new THREE.Group(), leaf = mat(green), leaf2 = mat(0x6cc070);
  add(g, cyl(0.16, 0.24, h * 0.5, C.wood(), 0, h * 0.25, 0, 8), ball(h * 0.3, leaf, 0, h * 0.62, 0, 1, 0.85, 1, 10), ball(h * 0.22, leaf2, h * 0.16, h * 0.82, 0.1, 1, 0.85, 1, 10), ball(h * 0.2, leaf, -h * 0.17, h * 0.78, -0.1, 1, 0.85, 1, 10));
  return g;
}
export function pot(color = 0xf7a8c0) {
  const g = new THREE.Group();
  add(g, cyl(0.3, 0.22, 0.4, mat(0xb2533a), 0, 0.2, 0, 10), ball(0.36, mat(0x4fa35a), 0, 0.62, 0, 1, 0.8, 1, 8));
  for (let i = 0; i < 5; i++) add(g, ball(0.09, mat(color), Math.cos(i * 1.26) * 0.24, 0.78 + (i % 2) * 0.08, Math.sin(i * 1.26) * 0.24, 1, 1, 1, 6));
  return g;
}
export function bell() {
  const g = new THREE.Group(), br = mat(0x8a7444, { emissive: 0x2a2008 });
  add(g, cyl(0.42, 0.6, 0.9, br, 0, 0, 0, 12), ball(0.42, br, 0, 0.45, 0, 1, 0.7, 1), cyl(0.62, 0.62, 0.08, C.goldDark(), 0, -0.45, 0, 12), box(1.6, 0.14, 0.14, C.wood(), 0, 0.85, 0));
  return g;
}
export function drum() {
  const g = new THREE.Group();
  const d = cyl(0.6, 0.6, 0.7, mat(0xb5302a), 0, 0, 0, 14); d.rotation.x = Math.PI / 2; g.add(d);
  for (const s of [-1, 1]) { const f = cyl(0.56, 0.56, 0.03, mat(0xf3e6c8), 0, 0, 0.36 * s, 14); f.rotation.x = Math.PI / 2; g.add(f); }
  add(g, box(0.1, 0.9, 0.9, C.wood(), -0.7, -0.5, 0), box(0.1, 0.9, 0.9, C.wood(), 0.7, -0.5, 0));
  return g;
}

// 光明燈塔：回傳 { group, cells(InstancedMesh), count }，cells 的顏色可逐格點亮
export function lampTower(rings = 9, per = 14) {
  const group = new THREE.Group(), gold = C.gold();
  add(group, cyl(0.95, 1.05, 0.4, C.red(), 0, 0.2, 0, 14), cyl(0.5, 0.62, rings * 0.36 + 0.3, mat(0x9c2a22), 0, 0.4 + (rings * 0.36) / 2, 0, 14));
  const top = hexRoof(1.0, 0.7, 0.2, mat(0xf2c443, { emissive: 0x6a4700, side: THREE.DoubleSide })); top.position.y = 0.55 + rings * 0.36; group.add(top);
  add(group, ball(0.14, gold, 0, 1.4 + rings * 0.36, 0));
  const count = rings * per;
  const cells = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.26, 0.12), glow(0xffffff), count);
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1), dim = new THREE.Color(0x5a3a22);
  for (let r = 0; r < rings; r++) for (let i = 0; i < per; i++) {
    const a = ((i + (r % 2) * 0.5) / per) * Math.PI * 2, rad = 0.66 - r * 0.012;
    p.set(Math.cos(a) * rad, 0.62 + r * 0.36, Math.sin(a) * rad); q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), -a + Math.PI / 2);
    cells.setMatrixAt(r * per + i, m.compose(p, q, s)); cells.setColorAt(r * per + i, dim);
  }
  cells.userData.keep = true; group.add(cells);
  return { group, cells, count };
}
