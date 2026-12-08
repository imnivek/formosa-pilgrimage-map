// 艋舺龍山寺：依 docs/龍山寺平面查核.md 的配置建造（坐北朝南、回字形三進四合院）
// 座標：正殿中心為原點，+x 東（龍邊）、+z 南，1 單位 ≈ 1 公尺。
// 樓層：古蹟本體為單層；level 0 = 地面（含正殿高台基與月台）、level -1 = 西側地下層。
// 標「※假設」者為查不到實測或確切位置、由我自行安排的部分。
import * as THREE from 'three';
import { mat, glow, texMat, texGlow, box, cyl, ball, add, plaque, mergeStatic, makeFadeable, canvasTex, C } from '../gfx.js';
import { hall, hipRoof, swallowRidge, hexRoof, lantern, lanternRow, burner, offeringTable, tree, pot, bell, drum, lampTower, slabMat, friezeMat, doorMat, brickMat, column, stoneLion, cabinet, balustrade } from '../arch.js';
import { buildDeity, buildMini } from '../deity.js';
import { prop } from '../models.js';
import { LONGSHAN_HERITAGE } from '../offerings.js';

const HZ = -10.15;   // 華佗廳／月老廳的中心（護龍北段、兩柱之間）
const STAIR = [-31.0, -28.2, 22.8, 29.2], B1 = [-33.8, -25.4, 3.5, 22.8], B1Y = -3.2;
const inR = (x, z, [x0, x1, z0, z1], m = 0) => x > x0 - m && x < x1 + m && z > z0 - m && z < z1 + m;
const cl = (v) => Math.max(0, Math.min(1, v));

// 地面高度：地下層樓梯、正殿台基與月台（高 1.0）、前殿台基（0.4）、後殿台基（0.5）
function heightAt(x, z, lv = 0) {
  if (inR(x, z, STAIR, 0.3)) return B1Y * cl((STAIR[3] - z) / (STAIR[3] - STAIR[2]));
  if (lv === -1) return B1Y;
  const ax = Math.abs(x);
  if (ax <= 10.6 && Math.abs(z) <= 9.1) return 1;
  if (ax <= 5.6 && z > 0 && z <= 15.05) return 1;
  if (ax > 1.4 && ax <= 5.1 && z > 15 && z < 16.8) return cl((16.8 - z) / 1.8);
  if (ax <= 20.3) {
    if (z > 24.6 && z < 37.8) return 0.4 * cl(Math.min((37.8 - z) / 0.8, (z - 24.6) / 0.8));
    if (z < -15.3) return 0.5 * cl((-15.3 - z) / 0.8);
  }
  return 0;
}

export function buildLongshan() {
  const root = new THREE.Group(), S = new THREE.Group(); root.add(S);
  const boxes = [], circles = [], fades = [], lampTowers = [], D = {};
  const B = (x0, x1, z0, z1, lv) => boxes.push(lv === undefined ? [x0, x1, z0, z1] : [x0, x1, z0, z1, lv]);
  const Bm = (x0, x1, z0, z1) => { B(x0, x1, z0, z1); B(-x1, -x0, z0, z1); };   // 左右對稱
  const Ci = (x, z, r) => circles.push([x, z, r]);
  const put = (obj, x, y, z, ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; S.add(obj); return obj; };
  const fadeGroup = (grp, fadeBox, foot, top, extra = {}) => {
    root.add(grp); const kept = []; grp.traverse((o) => { if (o.isMesh && o.userData.keep) kept.push(o); });
    const meshes = makeFadeable([...mergeStatic(grp), ...kept]); fades.push({ box: fadeBox, foot, top, meshes, v: 1, ...extra });
  };
  const at = (obj, x, y, z, ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; return obj; };
  // 殿前的匾額與燈籠：掛進該殿的淡出群組，走到簷下時跟著屋頂一起變透明，不會擋住角色
  const sign = (x, z, ...objs) => { const f = fades.find((e) => e.box && e.foot && inR(x, z, e.box)), g = new THREE.Group(); objs.forEach((o) => g.add(o)); fadeGroup(g, f.box, f.foot, f.top); };
  const lrow = (x0, x1, y, z, n, size) => { const g = new THREE.Group(); lanternRow(g, x0, x1, y, z, n, size); return g; };
  const addHall = (opts, fadeBox, colR = 0) => {
    const h = hall(opts), ov = opts.over ?? 1.4, hw = (opts.rot ? opts.d : opts.w) / 2 + ov, hd = (opts.rot ? opts.w : opts.d) / 2 + ov;
    S.add(h.lower); fadeGroup(h.upper, fadeBox, [opts.x - hw, opts.x + hw, opts.z - hd, opts.z + hd], h.top);
    if (colR) for (const [cx, cz] of h.worldCols) Ci(cx, cz, colR);
    return h;
  };
  const deity = (id, kind, scale, x, y, z, ry = 0) => (D[id] = put(buildDeity(kind, scale), x, y, z, ry));
  const tag = (text, x, y, z, ry = 0, w = 1.5) => put(plaque(text, { w, h: 0.38, bg: '#7a1f1a' }), x, y, z, ry);
  const altar = (x, z, w, d, y0, h = 1.3) => { S.add(box(w, h, d, mat(0x9c2a22, { emissive: 0x1a0806 }), x, y0 + h / 2, z)); S.add(box(w + 0.2, 0.12, d + 0.2, C.gold(), x, y0 + h + 0.04, z)); };

  // ───────── 地面（西側留出地下層的開口） ─────────
  const gm = mat(0xc4bdac), HX0 = -34, HX1 = -25.2, HZ0 = 3.3, HZ1 = 29.3;
  S.add(box(116, 0.2, 300, gm, -92, -0.13, 0)); S.add(box(175.2, 0.2, 300, gm, 62.4, -0.13, 0));
  S.add(box(HX1 - HX0, 0.2, 153.3, gm, (HX0 + HX1) / 2, -0.13, HZ0 - 76.65)); S.add(box(HX1 - HX0, 0.2, 120.7, gm, (HX0 + HX1) / 2, -0.13, HZ1 + 60.35));
  S.add(box(40.5, 0.1, 66.5, slabMat(8, 13, 1), 0, -0.03, 4.15));            // 建築群鋪面
  S.add(box(45, 0.1, 17.4, slabMat(9, 4), 2, -0.04, 46.1));                  // 廟埕
  S.add(box(140, 0.1, 8, mat(0x8f8c88), 0, -0.06, 61.5));                    // 廣州街
  for (let i = -6; i <= 6; i++) S.add(box(3, 0.1, 0.25, mat(0xf4f0e6), i * 9, -0.05, 61.5));

  // ───────── 周邊街景（示意） ─────────
  const pastel = [0xe9d9c0, 0xd9c7b0, 0xc9d6d9, 0xe6c9b8, 0xd6d2c4, 0xcbb9a6];
  const block = (x, z, w, d, h, i) => { S.add(box(w, h, d, mat(pastel[i % 6]), x, h / 2, z)); S.add(box(w + 0.6, 0.5, d + 0.6, mat(0x9a8f84), x, h + 0.25, z)); };
  [[-56, 30, 22, 26, 10], [-58, -6, 24, 30, 14], [-52, -42, 20, 20, 9], [48, 40, 22, 24, 12], [36, 4, 14, 26, 11], [50, -36, 20, 24, 15],
    [-18, -48, 26, 18, 12], [14, -50, 28, 18, 16], [-40, 78, 28, 16, 14], [-6, 80, 24, 16, 10], [26, 78, 30, 16, 16], [62, 76, 20, 16, 11], [-70, 76, 20, 16, 12]]
    .forEach(([x, z, w, d, h], i) => block(x, z, w, d, h, i));
  for (const [x, z] of [[-42, 40], [-42, 16], [28, 30], [28, 12], [28, -14], [-40, 66], [34, 66], [0, -38], [-24, -6]]) put(tree(5.5), x, 0, z);

  // ───────── 山門（四柱三間牌樓，臨廣州街） ─────────
  {
    const z = 54.6, up = new THREE.Group();
    [[-6.3, 5], [-2.6, 6.6], [2.6, 6.6], [6.3, 5]].forEach(([x, h]) => { S.add(cyl(0.36, 0.4, h, C.stone(), x, h / 2, z, 10)); S.add(box(1.1, 0.7, 1.1, C.stoneDark(), x, 0.35, z)); Ci(x, z, 0.6); });
    add(up, box(6.0, 0.6, 0.5, friezeMat(3), 0, 6.3, z));
    const r0 = hipRoof({ w: 5.4, d: 0.8, h: 1.2, ridge: 4, over: 0.9, lift: 0.8 }); r0.position.set(0, 6.6, z); up.add(r0);
    const g0 = swallowRidge(5.8, { up: 0.9 }); g0.position.set(0, 7.7, z); up.add(g0);
    for (const s of [-1, 1]) {
      add(up, box(4.0, 0.5, 0.5, friezeMat(2), 4.45 * s, 4.7, z));
      const r1 = hipRoof({ w: 3.7, d: 0.8, h: 1.0, ridge: 2.6, over: 0.8, lift: 0.7 }); r1.position.set(4.45 * s, 4.95, z); up.add(r1);
      const g1 = swallowRidge(4.0, { up: 0.7, th: 0.34 }); g1.position.set(4.45 * s, 5.85, z); up.add(g1);
    }
    up.add(at(plaque('龍山寺', { w: 3.0, h: 1.1 }), 0, 5.35, z + 0.3), at(plaque('龍山寺', { w: 3.0, h: 1.1 }), 0, 5.35, z - 0.3, Math.PI));
    fadeGroup(up, [-8, 8, z - 1.6, z + 1.8], [-7.6, 7.6, z - 1, z + 1], 8);
    // 廟埕圍牆（東、西、南）
    S.add(box(17.6, 1.5, 0.4, brickMat(8, 1), 15.5, 0.75, z)); S.add(box(17.8, 0.2, 0.6, C.stone(), 15.5, 1.6, z));
    S.add(box(31.6, 1.5, 0.4, brickMat(14, 1), -22.5, 0.75, z)); S.add(box(31.8, 0.2, 0.6, C.stone(), -22.5, 1.6, z));
    S.add(box(0.4, 1.5, 17.6, brickMat(8, 1), 24.3, 0.75, 45.8)); S.add(box(0.4, 1.5, 56.8, brickMat(24, 1), -38.3, 0.75, 26.2));
    S.add(box(17.6, 1.5, 0.4, brickMat(8, 1), -29.5, 0.75, -2.2)); S.add(box(3.6, 1.5, 0.4, brickMat(2, 1), 22.5, 0.75, 37.0));
    B(6.7, 24.6, z - 0.4, z + 0.4); B(-38.6, -6.7, z - 0.4, z + 0.4); B(24.0, 24.6, 36.6, z); B(-38.6, -38.0, -2.4, z); B(-38.6, -20.7, -2.5, -1.9); B(20.7, 24.6, 36.7, 37.3);
  }

  // ───────── 廟埕：淨心瀑布（東）與水池（西） ─────────
  const waterTex = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#6fc3e8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 10 + Math.random() * 24); }
  }, { repeat: [2, 1] });
  const water = mat(0x5fb8e0, { emissive: 0x0a2a3a });
  {
    // 淨心瀑布：南北向長池（約 4.9 × 13.6），假山在東側
    const x = 21.4, z = 46.4;
    S.add(box(5.3, 0.45, 14, C.stone(), x, 0.22, z)); S.add(box(4.5, 0.06, 13.2, water, x, 0.47, z));
    const rock = C.stoneDark(), rock2 = mat(0x7d776c);
    for (let i = 0; i < 9; i++) S.add(ball(1.0 + (i % 3) * 0.35, i % 2 ? rock : rock2, x + 1.2 + (i % 2) * 0.7, 0.9 + (i % 4) * 0.7, z - 5.2 + i * 1.3, 1, 0.9, 1, 7));
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.2), texGlow(waterTex, { transparent: true, opacity: 0.9 }));
    fall.position.set(x + 0.55, 1.9, z); fall.rotation.set(0, -Math.PI / 2, 0); fall.rotateX(-0.25); fall.userData.keep = true; S.add(fall);
    put(tree(4.2), x + 1.6, 0, z + 7.6); put(tree(3.6, 0x3f8f5f), x + 1.6, 0, z - 7.6);
    B(x - 2.65, x + 2.9, z - 7, z + 7);
    put(plaque('淨心瀑布', { w: 2.2, h: 0.6, bg: '#5a4634', fg: '#f6e7c0', frame: '#3a2c20' }), x - 2.72, 1.0, z - 4.2, -Math.PI / 2);
  }
  {
    // 西側水池（約 14.2 × 13.3）
    const x = -31.2, z = 46.5;
    S.add(box(13.6, 0.45, 12.6, C.stone(), x, 0.22, z)); S.add(box(12.8, 0.06, 11.8, water, x, 0.47, z));
    for (let i = 0; i < 7; i++) S.add(ball(0.18, mat(i % 2 ? 0xff7a3a : 0xfaf6ee), x + Math.cos(i * 1.4) * 3.6, 0.5, z + Math.sin(i * 1.7) * 3.4, 2, 0.4, 0.9, 6));
    for (let i = 0; i < 6; i++) S.add(ball(0.55, mat(0x58b56b), x + Math.cos(i * 2.1 + 1) * 4.4, 0.5, z + Math.sin(i * 2.1 + 1) * 4.2, 1, 0.1, 1, 8));
    S.add(box(1.6, 0.9, 1.6, C.stoneDark(), x, 0.9, z)); S.add(ball(0.5, glow(0xdff4ff, { transparent: true, opacity: 0.7 }), x, 1.9, z, 1, 1.6, 1, 8));
    put(tree(4.8), x - 5.4, 0, z + 5.6); put(tree(4, 0x3f8f5f), x + 5.6, 0, z + 5.8);
    B(x - 6.8, x + 6.8, z - 6.3, z + 6.3);
  }
  for (const s of [-1, 1]) {
    // 石獅與燈籠串
    const st = C.stone(), g = stoneLion(2.3) || new THREE.Group();
    if (!g.children.length) add(g, box(1.1, 0.7, 1.5, C.stoneDark(), 0, 0.35, 0), ball(0.5, st, 0, 1.15, -0.1, 1, 1, 1.2, 10), ball(0.42, st, 0, 1.75, 0.3, 1, 1, 1, 10), ball(0.14, st, -0.25, 2.1, 0.2), ball(0.14, st, 0.25, 2.1, 0.2),
      cyl(0.12, 0.14, 0.7, st, -0.25, 1.0, 0.45, 6), cyl(0.12, 0.14, 0.7, st, 0.25, 1.0, 0.45, 6), ball(0.2, mat(0xd9463a), 0.28 * s, 0.85, 0.75));
    put(g, 5.2 * s, 0, 39.4); Ci(5.2 * s, 39.4, 0.9);
    for (const lx of [9.5, 3.4]) { S.add(cyl(0.07, 0.09, 5.6, C.redDark(), lx * s, 2.8, 53, 6)); S.add(cyl(0.07, 0.09, 5.6, C.redDark(), lx * s, 2.8, 40.6, 6)); }
    for (let i = 0; i < 7; i++) for (const lx of [9.5, 3.4]) { const l = lantern(0.36, i % 2 ? 0xf2c443 : 0xd9302a); l.position.set(lx * s, 5.0 - Math.sin((i / 6) * Math.PI) * 0.5, 41.4 + i * 1.8); S.add(l); }
    put(pot(), 10.6 * s, 0, 38.6); put(pot(0xffd166), 18.4 * s, 0, 38.6);
  }

  // ───────── 前殿：三川殿（中）＋龍門廳（東，入口）＋虎門廳（西，出口） ─────────
  {
    const z = 31.2, by = 0.4, wz = 34.4;   // wz：門扇那一排的位置（門後是通往中庭的開放式對看廳）
    S.add(box(40.5, 0.2, 13.2, C.stone(), 0, 0.1, z)); S.add(box(40.5, 0.2, 12.4, C.stone(), 0, 0.3, z));   // 兩階台基
    addHall({ x: 0, z, w: 15.6, d: 10.4, base: 0, colH: 4.8 + by, nx: 6, nz: 3, colR: 0.26, dragonFront: 2, bronze: true, roofH: 3.0, lift: 1.1, over: 1.5, ridgeUp: 1.3,
      double: { k: 0.7, h1: 1.2, drum: 1.0 } }, [-8.4, 8.4, 24.8, 37.4], 0.36);
    for (let i = -2; i <= 2; i++) {   // 五開間：中間三門平時不開，兩側是石雕窗
      if (Math.abs(i) < 2) { S.add(box(2.9, 3.6, 0.2, doorMat(), i * 3.12, by + 1.8, wz)); S.add(box(2.9, 1.2, 0.24, mat(0xe9dcc0), i * 3.12, by + 4.2, wz)); }
      else { S.add(box(2.9, 4.8, 0.3, C.stone(), i * 3.12, by + 2.4, wz)); const win = cyl(0.85, 0.85, 0.36, mat(0x2f6f5a), i * 3.12, by + 2.6, wz, 8); win.rotation.x = Math.PI / 2; S.add(win); }
    }
    B(-8.4, 8.4, wz - 0.3, wz + 0.3);
    sign(0, z, at(plaque('龍山寺', { w: 3.0, h: 0.95 }), 0, by + 4.4, 36.5), lrow(-6.2, 6.2, by + 4.0, 36.9, 5, 0.42));
    // 八角藻井（示意）
    const zao = new THREE.Group();
    for (let i = 0; i < 4; i++) { const r = cyl(2.6 - i * 0.55, 2.6 - i * 0.55, 0.28, i % 2 ? C.goldDark() : mat(0x9c2a22), 0, by + 4.9 + i * 0.3, 30, 8); zao.add(r); }
    sign(0, z, zao);   // 跟著三川殿屋頂一起淡出
    // 籤筒（觀音靈籤在三川殿）
    S.add(box(1.5, 0.95, 0.9, C.wood(), -5.2, by + 0.48, 26.6)); S.add(box(1.6, 0.08, 1.0, C.gold(), -5.2, by + 0.98, 26.6));
    const big = prop('lot_tube', 2.4); big.position.set(-5.2, by + 1.02, 26.6); S.add(big); B(-6.0, -4.4, 26.1, 27.1);
    tag('觀音靈籤', -5.2, by + 0.55, 27.07, 0, 1.3);
    for (const s of [-1, 1]) {
      const cx = 14.3 * s;
      addHall({ x: cx, z, w: 10.4, d: 10.4, base: 0, colH: 4.2 + by, nx: 4, nz: 3, roofH: 2.3, lift: 0.8, over: 1.2, deco: 'pearl', ridgeUp: 0.9 },
        s > 0 ? [8.4, 20.3, 24.8, 37.4] : [-20.3, -8.4, 24.8, 37.4], 0.34);
      // 門扇這排：只留中間一個門洞
      S.add(box(4.2, 4.6, 0.36, brickMat(2, 2), (10.55) * s, by + 2.3, wz)); S.add(box(4.0, 4.6, 0.36, brickMat(2, 2), 18.25 * s, by + 2.3, wz));
      S.add(box(3.7, 1.0, 0.36, mat(0xe9dcc0), cx + 0.1 * s, by + 4.1, wz));
      B(...(s > 0 ? [8.4, 12.65, wz - 0.3, wz + 0.3] : [-12.65, -8.4, wz - 0.3, wz + 0.3])); B(...(s > 0 ? [16.25, 20.3, wz - 0.3, wz + 0.3] : [-20.3, -16.25, wz - 0.3, wz + 0.3]));
      for (const d of [-1, 1]) { const leaf = box(1.6, 3.5, 0.12, doorMat(), cx + 0.1 * s + 1.75 * d, by + 1.75, wz - 0.7); leaf.rotation.y = 1.3 * d; S.add(leaf); }
      sign(cx, z, at(plaque(s > 0 ? '龍門' : '虎門', { w: 1.9, h: 0.75 }), cx + 0.1 * s, by + 4.1, wz + 0.22), lrow(cx - 1.6, cx + 1.9, by + 3.3, 36.6, 2, 0.36));
    }
  }

  // ───────── 中庭與觀音爐 ─────────
  put(burner(1.15), 0, 0, 20.2); Ci(0, 20.2, 1.2);
  for (const s of [-1, 1]) { put(pot(0xf7a8c0), 7.2 * s, 0, 17.6); put(pot(0xffd166), 11.6 * s, 0, 23.4); }

  // ───────── 正殿（圓通寶殿）：歇山重簷、5 開間、四面迴廊 22 根石柱、高台基與月台 ─────────
  {
    const by = 1.0, stone = C.stone();
    const h = addHall({ x: 0, z: 0, w: 18, d: 15, base: by, colH: 5.5, nx: 6, nz: 7, colR: 0.3, colMat: stone, dragonFront: 2, roofH: 3.4, lift: 1.25, over: 1.7, ridgeUp: 1.4,
      double: { k: 0.68, h1: 1.7, drum: 1.5 }, plat: 3 }, [-10.6, 10.6, -9.2, 9.4], 0.38);
    void h;
    // 月台（凸出約 6）與御路、兩側踏階
    S.add(box(11, by, 6, stone, 0, by / 2, 12)); S.add(box(11.2, 0.12, 6.2, C.stoneDark(), 0, by - 0.06, 12));
    const yulu = box(2.8, 0.14, 2.1, mat(0xa9a294), 0, 0.52, 15.9); yulu.rotation.x = 0.5; S.add(yulu); S.add(box(2.8, 0.5, 1.8, stone, 0, 0.25, 15.9));
    for (const s of [-1, 1]) for (let i = 0; i < 5; i++) S.add(box(3.6, 0.2, 0.36, stone, 3.25 * s, 0.9 - i * 0.2, 15.18 + i * 0.36));
    // 台基邊緣：欄杆與碰撞（只在兩側踏階開口）
    const rail = (x0, z0, x1, z1) => {
      if (balustrade(S, x0, z0, x1, z1, by)) return;
      const len = Math.hypot(x1 - x0, z1 - z0), r = box(len, 0.14, 0.18, stone, (x0 + x1) / 2, by + 0.75, (z0 + z1) / 2); r.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); S.add(r);
      const n = Math.max(1, Math.round(len / 1.9));
      for (let i = 0; i <= n; i++) { const t = i / n; S.add(box(0.24, 0.9, 0.24, stone, x0 + (x1 - x0) * t, by + 0.45, z0 + (z1 - z0) * t)); S.add(ball(0.16, C.stoneDark(), x0 + (x1 - x0) * t, by + 1.0, z0 + (z1 - z0) * t, 1, 1, 1, 6)); }
    };
    rail(-10.3, 8.8, -5.6, 8.8); rail(5.6, 8.8, 10.3, 8.8); rail(-10.3, 8.8, -10.3, -8.8); rail(10.3, 8.8, 10.3, -8.8); rail(-10.3, -8.8, 10.3, -8.8);
    rail(-5.35, 9, -5.35, 14.85); rail(5.35, 9, 5.35, 14.85); rail(-1.5, 14.85, 1.5, 14.85);
    Bm(10.5, 10.7, -9.2, 9.2); B(-10.7, 10.7, -9.2, -9.0); Bm(5.5, 10.7, 9.0, 9.2); Bm(5.5, 5.7, 9, 15.2); Bm(5.1, 5.7, 15.0, 16.8); B(-1.4, 1.4, 14.9, 16.9);
    // 殿身（正面不設門扇）
    const wall = mat(0xa63a2c);
    S.add(box(13.2, 5.5, 0.3, wall, 0, by + 2.75, -6.6)); B(-6.75, 6.75, -6.8, -6.4);
    for (const s of [-1, 1]) { S.add(box(0.3, 5.5, 10.2, wall, 6.6 * s, by + 2.75, -1.5)); S.add(box(0.36, 1.0, 10.2, stone, 6.6 * s, by + 0.5, -1.5)); }
    Bm(6.4, 6.8, -6.6, 3.6);
    // 神龕：觀世音菩薩居中；文殊、普賢左右（※假設：文殊在東、普賢在西，僅有單一非官方來源）
    altar(0, -4.8, 12.6, 2.8, by, 1.5); S.add(box(12.6, 0.3, 0.06, C.gold(), 0, by + 0.6, -3.38));
    deity('guanyin', 'guanyin', 1.5, 0, by + 1.6, -4.9);
    deity('wenshu', 'wenshu', 0.95, 4.1, by + 1.6, -4.8); deity('puxian', 'puxian', 0.95, -4.1, by + 1.6, -4.8);
    put(plaque('觀世音菩薩', { w: 2.6, h: 0.5, bg: '#7a1f1a', lit: true }), 0, by + 1.1, -3.34);
    tag('文殊菩薩', 4.1, by + 1.1, -3.34, 0, 1.7); tag('普賢菩薩', -4.1, by + 1.1, -3.34, 0, 1.7);
    B(-6.6, 6.6, -6.6, -3.2);
    // 韋馱、伽藍二護法（※假設位置：殿內前方兩側）
    deity('weituo', 'weituo', 0.85, -4.6, by, 1.9, 0.3); deity('qielan', 'qielan', 0.85, 4.6, by, 1.9, -0.3); Ci(-4.6, 1.9, 0.6); Ci(4.6, 1.9, 0.6);
    // 左右壁十八羅漢
    for (const s of [-1, 1]) {
      S.add(box(0.9, 1.0, 5.6, mat(0x7a2a22), 5.85 * s, by + 0.5, -0.2)); S.add(box(1.0, 0.08, 5.7, C.gold(), 5.85 * s, by + 1.03, -0.2));
      for (let i = 0; i < 9; i++) put(buildMini(0, 0.8), 5.85 * s, by + 1.06, -2.7 + i * 0.62, -s * Math.PI / 2);
    }
    Bm(5.3, 6.5, -3.2, 2.7);
    put(offeringTable(4.2), 0, by, -1.2); B(-2.3, 2.3, -1.9, -0.5);
    // 正殿供桌右側擺設醒目朱金大籤筒，信眾可直接走上前搖籤求靈籤
    S.add(box(1.05, 0.88, 0.88, mat(0x9c2a22), 3.0, by + 0.44, -1.2)); S.add(box(1.16, 0.08, 0.98, C.gold(), 3.0, by + 0.91, -1.2));
    const mainLot = prop('lot_tube', 2.45); mainLot.position.set(3.0, by + 0.96, -1.2); S.add(mainLot); B(2.4, 3.6, -1.7, -0.7);
    tag('正殿求籤', 3.0, by + 0.5, -0.73, 0, 1.1);
    sign(0, 0, at(plaque('圓通寶殿', { w: 3.6, h: 0.95 }), 0, by + 5.0, 7.2), at(lantern(0.45), 3.6, by + 4.6, 7.4), at(lantern(0.45), -3.6, by + 4.6, 7.4));
  }

  // ───────── 東、西護龍（外緣 x≈±20.2；鐘樓在東、鼓樓在西，建在護龍屋頂上） ─────────
  for (const s of [-1, 1]) {
    const cx = 17.9 * s, rot = -s * Math.PI / 2, fx = s > 0 ? [15.4, 20.4] : [-20.4, -15.4];
    addHall({ x: cx, z: 3.5, w: 39, d: 4.6, base: 0, colH: 3.6, nx: 11, nz: 2, roofH: 1.7, over: 0.9, lift: 0.5, deco: 'none', ridgeUp: 0.6, rot }, [...fx, -16.2, 23.2], 0.32);
    // 鐘鼓樓（扁六角、轎頂式重簷；平時不開放）
    const up = new THREE.Group(), tz = 14, y0 = 5.6;
    add(up, cyl(2.5, 2.7, 1.5, mat(0x9c2a22), cx, y0 + 0.75, tz, 6), cyl(2.9, 2.9, 0.2, C.gold(), cx, y0 + 1.55, tz, 6));
    const r1 = hexRoof(4.0, 2.0, 0.7); r1.position.set(cx, y0 + 1.65, tz); r1.rotation.y = Math.PI / 6; r1.scale.z = 0.8; up.add(r1);
    add(up, cyl(1.6, 1.6, 1.1, mat(0x9c2a22), cx, y0 + 3.5, tz, 6), cyl(1.75, 1.75, 0.18, C.gold(), cx, y0 + 4.1, tz, 6));
    const r2 = hexRoof(2.8, 2.0, 0.55); r2.position.set(cx, y0 + 4.15, tz); r2.rotation.y = Math.PI / 6; r2.scale.z = 0.8; up.add(r2);
    add(up, cyl(0.12, 0.2, 0.4, mat(0xd9463a), cx, y0 + 6.3, tz, 8), ball(0.3, C.gold(), cx, y0 + 6.65, tz));
    const inst = s > 0 ? bell() : drum(); inst.position.set(cx, y0 + 0.9, tz); inst.scale.setScalar(0.9); up.add(inst);
    up.add(at(plaque(s > 0 ? '鐘樓' : '鼓樓', { w: 1.5, h: 0.6 }), cx - 2.4 * s, 3.1, tz, -s * Math.PI / 2));
    fadeGroup(up, [...fx, 10.5, 17.5], [cx - 3.4, cx + 3.4, tz - 3.4, tz + 3.4], 12.5);
    for (let i = 0; i < 4; i++) put(pot(i % 2 ? 0xf7a8c0 : 0xfaf6ee), 15.0 * s, 0, 20 - i * 8.4);
    // 圍牆（建築群外緣）
    S.add(box(0.5, 4.2, 66.5, brickMat(16, 2), 20.45 * s, 2.1, 4.15)); S.add(box(0.8, 0.3, 66.7, mat(0xc9532c), 20.45 * s, 4.35, 4.15));
    B(...(s > 0 ? [20.2, 20.8, -29.6, 37.3] : [-20.8, -20.2, -29.6, 37.3]));
    // 廂房隔間：華佗廳（東）／月老廳（西），神像靠外牆、面向中庭
    for (const z of [-8, -16]) { S.add(box(4.6, 3.6, 0.3, mat(0xa63a2c), cx, 1.8, z)); B(...(s > 0 ? [15.6, 20.3, z - 0.25, z + 0.25] : [-20.3, -15.6, z - 0.25, z + 0.25])); }
    altar(19.3 * s, HZ, 1.5, 3.4, 0, 1.2); B(...(s > 0 ? [18.4, 20.3, HZ - 1.9, HZ + 1.9] : [-20.3, -18.4, HZ - 1.9, HZ + 1.9]));
    deity(s > 0 ? 'huatuo' : 'yuelao', s > 0 ? 'huatuo' : 'yuelao', 1.0, 19.3 * s, 1.3, HZ, -s * Math.PI / 2);
    tag(s > 0 ? '華佗仙師' : '月老神君', 18.5 * s, 0.7, HZ, -s * Math.PI / 2, 1.7);
    sign(cx, HZ, at(plaque(s > 0 ? '華佗廳' : '月老廳', { w: 1.7, h: 0.5 }), 15.45 * s, 3.38, HZ, -s * Math.PI / 2), at(lantern(0.34), 16.4 * s, 3.0, HZ - 1.4), at(lantern(0.34), 16.4 * s, 3.0, HZ + 1.4));
  }
  // 光明燈（東護龍，※假設位置）
  for (const z of [8.4, 3.6]) { const t = lampTower(); t.group.position.set(18.9, 0, z); S.add(t.group); lampTowers.push(t); Ci(18.9, z, 1.2); }
  put(plaque('光明燈', { w: 1.6, h: 0.6, bg: '#7a1f1a' }), 20.1, 2.9, 6, -Math.PI / 2);
  // 服務處（東護龍南段，※假設位置）
  S.add(box(1.1, 1.05, 4.6, C.wood(), 18.4, 0.52, 19.2)); S.add(box(1.3, 0.1, 4.8, mat(0x9c6a42), 18.4, 1.1, 19.2)); B(17.8, 20.3, 16.8, 21.6);
  put(plaque('服務處', { w: 1.6, h: 0.6, bg: '#7a1f1a' }), 20.1, 3.0, 19.2, -Math.PI / 2);
  // 解籤處與籤詩櫃（西護龍南段，※假設位置）
  {
    const drawers = texMat(canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#6b4226'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2414'; g.lineWidth = 2;
      for (let y = 0; y < 10; y++) for (let x = 0; x < 5; x++) { g.strokeRect(x * 25.6 + 2, y * 25.6 + 2, 21.6, 21.6); g.fillStyle = '#f2c443'; g.fillRect(x * 25.6 + 11, y * 25.6 + 11, 4, 4); }
    }));
    const cab = [-1, 1].map((k) => cabinet(2.4, 2.8, 0.75));
    if (cab[0]) cab.forEach((c, i) => put(c, -19.72, 0, 19.2 + (i ? 1.2 : -1.2), Math.PI / 2)); else S.add(box(0.6, 2.8, 4.8, drawers, -19.7, 1.4, 19.2));
    S.add(box(1.1, 1.05, 4.6, C.wood(), -18.3, 0.52, 19.2)); S.add(box(1.3, 0.1, 4.8, mat(0x9c6a42), -18.3, 1.1, 19.2));
    B(-20.3, -17.7, 16.8, 21.6);
    put(plaque('解籤處', { w: 1.6, h: 0.6, bg: '#7a1f1a' }), -20.1, 3.1, 19.2, Math.PI / 2);
  }
  // 誦經區（西護龍中段，※假設位置）：經桌與多的蒲團；木魚、磬與主蒲團由場景引擎擺放
  S.add(box(2.6, 0.5, 0.8, mat(0xb5302a), -17.9, 0.25, 4.6)); S.add(box(2.7, 0.06, 0.9, C.gold(), -17.9, 0.53, 4.6)); S.add(box(0.5, 0.04, 0.34, mat(0xfaf6ee), -17.9, 0.58, 4.6)); B(-19.3, -16.5, 4.1, 5.1);
  put(plaque('誦經區', { w: 1.6, h: 0.6, bg: '#7a1f1a' }), -20.1, 3.0, 7, Math.PI / 2);
  for (const x of [-19.3, -16.5]) { const zf = prop('zafu'); zf.position.set(x, 0, 7.4); S.add(zf); }

  // ───────── 後殿：聖母殿（中，5 開間）＋文昌殿（東）＋關帝殿（西），開間比 5:3:3 ─────────
  {
    const z = -22.6, by = 0.5, ay = by + 1.3, az = -27.2;
    S.add(box(40.5, 0.25, 13.8, C.stone(), 0, 0.125, z + 0.4)); S.add(box(40.5, 0.25, 13, C.stone(), 0, 0.375, z));
    addHall({ x: 0, z, w: 17.2, d: 11.8, base: 0, colH: 5.0 + by, nx: 6, nz: 2, colR: 0.26, dragonFront: 2, roofH: 3.0, over: 1.4, lift: 1.0, ridgeUp: 1.2, walls: { back: true },
      double: { k: 0.72, h1: 1.2, drum: 1.0 } }, [-9.2, 9.2, -29.2, -15.6], 0.34);
    for (const s of [-1, 1]) {
      addHall({ x: 14.72 * s, z, w: 9.85, d: 11.8, base: 0, colH: 4.4 + by, nx: 4, nz: 2, roofH: 2.4, over: 1.3, lift: 0.9, deco: 'pearl', ridgeUp: 1.0, walls: { back: true } },
        s > 0 ? [9.2, 20.3, -29.2, -15.6] : [-20.3, -9.2, -29.2, -15.6], 0.32);
      S.add(box(0.3, 4.6, 8.4, mat(0xa63a2c), 9.2 * s, by + 2.3, -24.6)); B(...(s > 0 ? [9.0, 9.4, -29, -20.4] : [-9.4, -9.0, -29, -20.4]));
    }
    S.add(box(41.4, 5, 0.5, brickMat(12, 2), 0, 2.5, -29.5)); B(-20.8, 20.8, -30.2, -23.4);
    // 聖母殿：天上聖母居中；兩側配祀（※假設左右：依非官方來源，東側水仙尊王、城隍爺、福德正神；西側註生娘娘、池頭夫人）
    altar(0, az, 16.4, 2.6, by); S.add(box(16.4, 0.3, 0.06, C.gold(), 0, by + 0.5, az + 1.32));
    deity('mazu', 'mazu', 1.1, 0, ay, az - 0.1);
    put(plaque('天上聖母', { w: 2.4, h: 0.5, bg: '#7a1f1a', lit: true }), 0, by + 0.95, az + 1.36);
    for (const [k, x, nm] of [['shuixian', 3.3, '水仙尊王'], ['chenghuang', 5.3, '城隍爺'], ['tudigong', 7.2, '福德正神'], ['zhusheng', -3.6, '註生娘娘'], ['chitou', -6.2, '池頭夫人']]) {
      deity(k, k, 0.6, x, ay, az + 0.1); tag(nm, x, by + 0.95, az + 1.36, 0, 1.5);
    }
    put(offeringTable(4), 0, by, -24.1);
    // 後殿聖母殿供桌右側也擺設實體大籤筒，方便後殿信眾就近求籤
    S.add(box(1.0, 0.86, 0.84, mat(0x9c2a22), 3.1, by + 0.43, -24.1)); S.add(box(1.1, 0.08, 0.94, C.gold(), 3.1, by + 0.89, -24.1));
    const rearLot = prop('lot_tube', 2.35); rearLot.position.set(3.1, by + 0.94, -24.1); S.add(rearLot); B(2.5, 3.7, -24.6, -23.6);
    tag('聖母靈籤', 3.1, by + 0.48, -23.65, 0, 1.1);
    sign(0, z, at(plaque('聖母殿', { w: 2.8, h: 0.85 }), 0, by + 4.5, -16.6), lrow(-6.4, 6.4, by + 4.2, -16.4, 5, 0.4));
    // 文昌殿（東）：文昌帝君；大魁星君、紫陽夫子（※假設左右）
    altar(14.72, az, 9.2, 2.6, by); deity('wenchang', 'wenchang', 0.95, 14.72, ay, az - 0.1);
    deity('kuixing', 'kuixing', 0.58, 17.9, ay, az + 0.1); deity('ziyang', 'ziyang', 0.58, 11.6, ay, az + 0.1);
    tag('文昌帝君', 14.72, by + 0.95, az + 1.36, 0, 1.8); tag('大魁星君', 17.9, by + 0.95, az + 1.36, 0, 1.4); tag('紫陽夫子', 11.6, by + 0.95, az + 1.36, 0, 1.4);
    put(offeringTable(3), 14.72, by, -24.1); sign(14.72, z, at(plaque('文昌殿', { w: 2.2, h: 0.75 }), 14.72, by + 3.9, -16.6), lrow(12.2, 17.2, by + 3.6, -16.4, 2, 0.38));
    // 關帝殿（西）：關聖帝君；三官大帝、地藏王菩薩（※假設左右）
    altar(-14.72, az, 9.2, 2.6, by); deity('guangong', 'guangong', 0.95, -14.72, ay, az - 0.1);
    deity('sanguan', 'sanguan', 0.58, -11.6, ay, az + 0.1); deity('dizang', 'dizang', 0.58, -17.9, ay, az + 0.1);
    tag('關聖帝君', -14.72, by + 0.95, az + 1.36, 0, 1.8); tag('三官大帝', -11.6, by + 0.95, az + 1.36, 0, 1.4); tag('地藏王菩薩', -17.9, by + 0.95, az + 1.36, 0, 1.5);
    put(offeringTable(3), -14.72, by, -24.1); sign(-14.72, z, at(plaque('關帝殿', { w: 2.2, h: 0.75 }), -14.72, by + 3.9, -16.6), lrow(-17.2, -12.2, by + 3.6, -16.4, 2, 0.38));
    for (let i = -2; i <= 2; i++) if (i) put(pot(i % 2 ? 0xffd166 : 0xf7a8c0), i * 3.4, 0, -12.2);
  }

  // ───────── 西側地下層（B1，洗手間；地面蓋板在走下去時淡出） ─────────
  {
    const cx = (B1[0] + B1[1]) / 2, cz = (B1[2] + B1[3]) / 2, w = B1[1] - B1[0], d = B1[3] - B1[2], tile = mat(0xe8e4da), wallM = mat(0xd9d2c2);
    S.add(box(w + 0.4, 0.2, d + 0.4, tile, cx, B1Y - 0.1, cz));
    S.add(box(w + 0.4, 3.2, 0.2, wallM, cx, B1Y + 1.6, B1[2] - 0.1)); S.add(box(0.2, 3.2, d, wallM, B1[0] - 0.1, B1Y + 1.6, cz)); S.add(box(0.2, 3.2, d, wallM, B1[1] + 0.1, B1Y + 1.6, cz));
    // 隔間（西牆）與洗手台（東牆）
    for (let i = 0; i < 6; i++) { S.add(box(0.12, 2.2, 1.9, mat(0x7fa6b8), B1[0] + 1.7, B1Y + 1.1, 5.4 + i * 2.6)); S.add(box(1.6, 2.2, 0.1, mat(0x9cc2d2), B1[0] + 0.85, B1Y + 1.1, 4.5 + i * 2.6)); }
    B(B1[0], B1[0] + 1.9, B1[2], B1[3] - 3.2, -1);
    S.add(box(0.8, 0.9, 12, mat(0xf4f1ea), B1[1] - 0.5, B1Y + 0.45, 11)); S.add(box(0.9, 0.08, 12.1, mat(0xbfc7cc), B1[1] - 0.5, B1Y + 0.92, 11));
    for (let i = 0; i < 5; i++) { S.add(cyl(0.22, 0.16, 0.1, mat(0xffffff), B1[1] - 0.5, B1Y + 0.94, 6.4 + i * 2.3, 10)); S.add(box(0.06, 0.9, 1.3, mat(0xbfe3f0, { emissive: 0x16323a }), B1[1] - 0.06, B1Y + 1.9, 6.4 + i * 2.3)); }
    B(B1[1] - 1.0, B1[1], 4.9, 17.1, -1);
    S.add(box(2.4, 0.45, 0.7, C.wood(), cx + 0.6, B1Y + 0.23, 19.6)); B(cx - 0.7, cx + 1.9, 19.2, 20, -1);
    put(plaque('洗手間', { w: 1.8, h: 0.6, bg: '#27506a', fg: '#ffffff', frame: '#8fb6c8' }), cx, B1Y + 2.5, B1[2] + 0.05);
    // 樓梯：由南向北往下
    for (let i = 0; i < 16; i++) S.add(box(2.8, 0.22, 0.42, C.stone(), -29.6, -0.11 - (i + 0.5) * 0.2, 29.2 - (i + 0.5) * 0.4));
    for (const sx of [-32.65, -26.55]) S.add(box(2.7, 3.4, 6.5, wallM, sx, -1.73, 26.05));           // 樓梯兩側實牆（補滿地面開口）
    for (const sx of [-31.15, -28.05]) { S.add(box(0.14, 1.0, 6.4, C.stone(), sx, 0.5, 26)); S.add(box(0.2, 0.1, 6.5, C.stoneDark(), sx, 1.05, 26)); }
    S.add(box(3.3, 1.0, 0.14, C.stone(), -29.6, 0.5, 22.72));
    B(-31.3, -31.0, 22.8, 29.2, '*'); B(-28.2, -27.9, 22.8, 29.2, '*'); B(-31.3, -27.9, 22.5, 22.8, 0);
    put(plaque('地下洗手間', { w: 2.2, h: 0.6, bg: '#27506a', fg: '#ffffff', frame: '#8fb6c8' }), -29.6, 1.5, 22.6);
    // 地面蓋板：平常是地面（可在上面走），走到地下層時淡出，才看得到下面
    const lid = new THREE.Group(); lid.add(box(HX1 - HX0, 0.3, 22.8 - HZ0, gm, (HX0 + HX1) / 2, -0.18, (HZ0 + 22.8) / 2));
    fadeGroup(lid, null, null, 0, { level: -1 });
  }

  mergeStatic(S);

  // ───────── 站點 ─────────
  const N = Math.PI, E = Math.PI / 2;
  const rear = (id, title, sub, x, info, extras = ['lot', 'bwei']) => ({ id, kind: 'deity', title, sub, x, z: -20.4, r: 1.9, face: N, look: [x, 3.4, -27.2], statue: D[id], info, extras });
  const stations = [
    { id: 'wash', kind: 'wash', title: '淨心瀑布', sub: '廟埕東側・淨手淨心', x: 17.9, z: 46.4, r: 2.0, face: E,
      info: '入廟參拜前，先在此洗手、沉澱心情，以清淨的身心向神明致意。' },
    { id: 'longmen', kind: 'auto', title: '龍門', sub: '入口（東）', x: 14.4, z: 34.4, r: 2.0, rite: 'enter', info: '入廟由東側的龍門進入，西側的虎門出，取「入龍喉、出虎口」趨吉避凶之意。中間三門平時不開。' },
    { id: 'sanbao', kind: 'deity', title: '前殿・禮三寶佛', sub: '三川殿對看廳・面向正殿', x: 0, z: 27.4, r: 2.0, face: N, look: [0, 4.2, 4],
      info: '官方參拜順序：進龍門後，先在前殿合十禮敬三寶佛，再往正殿。（三寶佛在前殿內的確切位置我查不到，這裡先面向正殿行禮，不另外擺像。）' },
    { id: 'lot', kind: 'lot', title: '🎋 觀音靈籤筒', sub: '三川殿・走近即可搖籤', x: -5.2, z: 28.4, r: 1.7, face: N,
      info: '觀音靈籤的大籤筒設在三川殿西側。走到籤筒前即可直接雙手捧筒搖籤，再擲筊請示菩薩是否賜予這支靈籤。' },
    { id: 'lot_main', kind: 'lot', title: '🎋 正殿求籤筒', sub: '圓通寶殿內・供桌右側', x: 3.0, z: 0.6, r: 1.55, face: N,
      info: '正殿觀世音菩薩供桌旁的朱金大籤筒，可直接在神前取籤、擲筊請示，或於參拜面板內按「求籤」。' },
    { id: 'lot_rear', kind: 'lot', title: '🎋 聖母靈籤筒', sub: '後殿聖母殿內・供桌右側', x: 3.1, z: -22.2, r: 1.55, face: N,
      info: '後殿聖母殿內的求籤處，參拜媽祖、文昌、關公或月老後皆可在此就近取籤請示。' },
    { id: 'guanyin', kind: 'deity', title: '觀世音菩薩', sub: '正殿・圓通寶殿（可求籤）', x: 0, z: 3.0, r: 1.8, face: N, look: [0, 4.3, -4.9], statue: D.guanyin, back: 3.9, up: 2.6,
      info: '龍山寺主祀觀世音菩薩。兩側配祀文殊菩薩、普賢菩薩，殿內從祀韋馱、伽藍二護法，左右壁為十八羅漢。', extras: ['lot', 'bwei'] },
    { id: 'tiangong', kind: 'deity', title: '玉皇上帝（天公）', sub: '正殿月台・轉身朝外', x: 0, z: 12.7, r: 1.7, face: 0, look: [0, 4.4, 26], rite: 'incense',
      info: '拜完觀世音菩薩後，轉身朝外向天公（玉皇上帝）行禮。中庭現在只留一座觀音爐，且已全面不點香，雙手合十即可。' },
    rear('mazu', '天上聖母', '後殿中・聖母殿', 0, '聖母殿主祀天上聖母（媽祖）。同殿奉祀水仙尊王、城隍爺、註生娘娘、池頭夫人、福德正神與龍爺。'),
    rear('wenchang', '文昌帝君', '後殿東・文昌殿', 13.6, '「左文右武」以神明的視線為準，所以文昌殿在東側。主祀文昌帝君，同祀大魁星君、紫陽夫子、馬爺。'),
    { id: 'huatuo', kind: 'deity', title: '華佗仙師', sub: '東廂・華佗廳', x: 13.6, z: HZ, r: 1.6, face: E, look: [19.3, 2.6, HZ], statue: D.huatuo, back: 3.2, up: 1.9,
      info: '華佗為東漢名醫，被尊為醫神。信眾在此祈求身體健康、病痛早癒。', extras: ['lot', 'bwei'] },
    rear('guangong', '關聖帝君', '後殿西・關帝殿', -13.6, '關帝殿在西側，主祀關聖帝君，同殿奉祀三官大帝、地藏王菩薩。'),
    { id: 'yuelao', kind: 'deity', title: '月老神君', sub: '西廂・月老廳', x: -13.6, z: HZ, r: 1.6, face: -E, look: [-19.3, 2.6, HZ], statue: D.yuelao, back: 3.2, up: 1.9,
      info: '月下老人手持姻緣簿與紅線，掌管世間姻緣。誠心稟告後擲筊請示，得聖筊可求一條紅線。', extras: ['lot', 'bwei', 'thread'] },
    { id: 'humen', kind: 'auto', title: '虎門', sub: '出口（西）', x: -14.4, z: 34.4, r: 2.0, rite: 'exit', info: '參拜圓滿後由西側的虎門出廟。' },
    { id: 'lamp', kind: 'lamp', title: '光明燈', sub: '東護龍・點燈祈福', x: 16.6, z: 6, r: 1.7, face: E, info: '點一盞燈，為自己或家人祈求元辰光彩、平安順遂。燈會亮在燈塔上，所有來訪的信眾都看得到。' },
    { id: 'chant', kind: 'chant', title: '誦經區', sub: '西護龍・念佛誦經', x: -17.9, z: 7.1, r: 1.4, face: N, info: '在蒲團上坐下，敲木魚念佛、誦讀《心經》。功課會自動記進你的功課簿。' },
    { id: 'bell', kind: 'auto', title: '鐘樓', sub: '東護龍屋頂', x: 15.0, z: 14, r: 1.4, info: '鐘樓在東、鼓樓在西，都建在護龍的屋頂上，是扁六角形的轎頂式重簷。平時不開放，只在除夕敲一〇八響平安鐘時開門，所以這裡不能上樓。', mute: true },
    { id: 'b1', kind: 'auto', title: '地下層', sub: '西側地下洗手間', x: -29.6, z: 18, r: 2.2, level: -1, info: '西側地下洗手間，民國 80 年啟用，是寺內唯一查證到信眾可以進出的地下樓層。', mute: true },
    { id: 'exit', kind: 'exit', title: '山門', sub: '離開廟宇・回到地圖', x: 0, z: 56.6, r: 1.6, info: '走出山門，回到寶島神明地圖。' },
    ...LONGSHAN_HERITAGE.map((h) => ({ ...h, kind: 'heritage', info: h.story })),
  ];
  const npcs = [
    { id: 'volunteer', rite: 'offering', name: '志工阿姨', look: { skin: 1, hair: 1, hairColor: 0, top: 1, hat: 0, outfit: 1 }, x: 9.6, z: 41.4, rot: -0.5,
      lines: ['歡迎來到艋舺龍山寺！從東邊的龍門進、西邊的虎門出，中間三個門平常不開。', '龍山寺從民國 109 年 3 月起就全面不點香囉，雙手合十、誠心默禱就可以。', '順序是：前殿禮三寶佛、正殿拜觀世音菩薩、轉身拜天公，再到後殿聖母殿、文昌殿、關帝殿，東西廂還有華佗廳和月老廳。', '地上金色的光圈就是下一站，跟著走不會迷路！'] },
    { id: 'keeper', name: '廟公伯', look: { skin: 2, hair: 3, hairColor: 3, top: 7, hat: 0, outfit: 4 }, x: -17.2, z: 19.2, rot: Math.PI / 2,
      lines: ['龍山寺是坐北朝南的三進四合院：前殿、正殿、後殿，加上左右護龍，從空中看像一個「回」字。', '整座古蹟都是一層樓，正殿最高，大約十三公尺。鐘樓、鼓樓蓋在護龍屋頂上，平常不開放。', '正殿四面迴廊有二十二根石柱，站在高高的台基上，前面凸出來的平台叫月台。', '抽到籤之後，來我這裡的籤詩櫃拿籤詩；想點光明燈，到對面東邊的護龍。'] },
  ];
  const wanderers = [
    { name: '進香客', look: { skin: 0, hair: 2, hairColor: 1, top: 2, hat: 2, outfit: 1 }, path: [[4, 46], [14.4, 39], [14.4, 30], [3, 27.4, 4], [3.2, 22.5], [3.2, 16.6], [3.2, 12], [1.9, 4.6, 5], [3.2, 12], [3.2, 17.5], [13, 20], [13, -10], [3, -20.4, 4], [-13, -12], [-13, 20], [-14.4, 28], [-14.4, 39], [-5, 46]] },
    { name: '阿嬤', look: { skin: 1, hair: 1, hairColor: 3, top: 5, hat: 0, outfit: 2 }, path: [[-8, 50], [6, 42], [14.4, 38.5], [14.4, 29], [-2.4, 27.4, 6], [-12, 22], [-15.2, 8.6], [-16.5, 8.4, 5], [-13, 20], [-14.4, 28], [-14.4, 39], [-10, 46]] },
    { name: '小旅人', look: { skin: 2, hair: 4, hairColor: 0, top: 3, hat: 1, outfit: 3 }, path: [[13, -6], [13.2, -19.8, 5], [3, -18], [-13.2, -19.8, 5], [-13.4, -12.6, 4], [-13, 4], [-12, 23], [12, 23], [13, 6]] },
  ];

  return {
    id: 'longshan', name: '艋舺龍山寺', group: root, boxes, circles, fades, stations, npcs, wanderers, lampTowers, heightAt,
    areas: { '-1': [[B1[0], B1[1], B1[2], B1[3] + 0.1], [STAIR[0], STAIR[1], 22.0, 26.4]] },
    links: [{ box: [STAIR[0], STAIR[1], STAIR[2], 26], to: -1 }, { box: [STAIR[0], STAIR[1], 26, STAIR[3]], to: 0 }],
    cams: { '-1': { h: 13.5, back: 6.5 } },
    route: ['wash', 'longmen', 'sanbao', 'guanyin', 'tiangong', 'mazu', 'wenchang', 'huatuo', 'guangong', 'yuelao', 'humen'],
    bounds: [-37.6, 23.6, -31, 58.6], spawn: { x: 0, z: 49.5, r: Math.PI }, board: { x: -7.5, z: 44.6, ry: 0.35 },
    note: '龍山寺已全面不點香，請以雙手合十參拜。',
    sunbeams: [
      { x: 0, y: 1.0, z: -2.2, topR: 1.8, botR: 4.5, height: 14.5, tiltX: 0.24, tiltZ: -0.18, color: 0xffe4a8, opacity: 0.22 },
      { x: 0, y: 0.1, z: 20.2, topR: 1.5, botR: 3.8, height: 14, tiltX: 0.22, tiltZ: -0.16, color: 0xffe9b8, opacity: 0.18 },
      { x: 0, y: 0.5, z: -23.5, topR: 1.6, botR: 3.9, height: 12.5, tiltX: 0.22, tiltZ: -0.14, color: 0xffe2a6, opacity: 0.18 },
    ],
    smokes: [
      { x: 0, y: 2.75, z: 20.2, count: 32, height: 6.2, spread: 0.72, color: 0xf7f0e6 },
    ],
    lights: [
      { x: 0, y: 4.6, z: -2.5, color: 0xffcf78, intensity: 3.2, dist: 20, always: true },
      { x: 0, y: 4.2, z: 7.4, color: 0xffb34d, intensity: 2.6, dist: 18 },
      { x: 0, y: 4.2, z: 36.2, color: 0xffae4a, intensity: 2.8, dist: 18 },
      { x: 0, y: 5.0, z: 54.6, color: 0xffb654, intensity: 2.5, dist: 18 },
      { x: 0, y: 4.0, z: -22.5, color: 0xffca72, intensity: 2.8, dist: 18, always: true },
      { x: 14.7, y: 3.8, z: -22.5, color: 0xffc66e, intensity: 2.2, dist: 15, always: true },
      { x: -14.7, y: 3.8, z: -22.5, color: 0xffc66e, intensity: 2.2, dist: 15, always: true },
      { x: 17.5, y: 2.8, z: 6.0, color: 0xffcc58, intensity: 3.0, dist: 14, always: true },
      { x: 16.4, y: 3.0, z: HZ, color: 0xffb858, intensity: 1.8, dist: 12 },
      { x: -16.4, y: 3.0, z: HZ, color: 0xffb858, intensity: 1.8, dist: 12 },
    ],
    animate(t) { waterTex.offset.y = (t * 0.6) % 1; },
  };
}
