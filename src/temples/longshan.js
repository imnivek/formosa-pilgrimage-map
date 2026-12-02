// 艋舺龍山寺：依三進四合院（回字形）格局建造
// 座向：廟門朝 +z（南），入廟後往 -z（北）走；+x 為龍邊（信眾右手邊）、-x 為虎邊。
import * as THREE from 'three';
import { mat, glow, texMat, texGlow, box, cyl, ball, cone, add, plaque, mergeStatic, makeFadeable, canvasTex, C } from '../gfx.js';
import { hall, hipRoof, swallowRidge, hexRoof, lantern, lanternRow, burner, offeringTable, tree, pot, bell, drum, lampTower, slabMat, friezeMat, doorMat, brickMat, column } from '../arch.js';
import { buildDeity, buildMini } from '../deity.js';

export function buildLongshan() {
  const root = new THREE.Group(), S = new THREE.Group(); root.add(S);
  const boxes = [], circles = [], fades = [], lampTowers = [];
  const B = (x0, x1, z0, z1) => boxes.push([x0, x1, z0, z1]);
  const Ci = (x, z, r) => circles.push([x, z, r]);
  const put = (obj, x, y, z, ry = 0) => { obj.position.set(x, y, z); obj.rotation.y = ry; S.add(obj); return obj; };
  // fadeBox：玩家走進此範圍時屋頂淡出（可看見殿內）；foot/top：建築佔地與高度，擋住鏡頭視線時也會淡出
  const fadeGroup = (grp, fadeBox, foot, top) => { root.add(grp); const meshes = makeFadeable(mergeStatic(grp)); fades.push({ box: fadeBox, foot, top, meshes, v: 1 }); };
  const addHall = (opts, fadeBox, colR = 0) => {
    const h = hall(opts), ov = opts.over ?? 1.4, hw = (opts.rot ? opts.d : opts.w) / 2 + ov, hd = (opts.rot ? opts.w : opts.d) / 2 + ov;
    S.add(h.lower); fadeGroup(h.upper, fadeBox, [opts.x - hw, opts.x + hw, opts.z - hd, opts.z + hd], h.top);
    if (colR) for (const [cx, cz] of h.worldCols) Ci(cx, cz, colR);
    return h;
  };

  // ───────── 地面 ─────────
  S.add(box(300, 0.2, 300, mat(0xc4bdac), 0, -0.13, 0));
  S.add(box(50, 0.1, 24, slabMat(10, 5), 0, -0.04, 36));
  S.add(box(46, 0.1, 57.6, slabMat(9, 11, 1), 0, -0.03, -4.8));
  S.add(box(140, 0.1, 9, mat(0x8f8c88), 0, -0.06, 54.5));
  for (let i = -6; i <= 6; i++) S.add(box(3, 0.1, 0.25, mat(0xf4f0e6), i * 9, -0.05, 54.5));

  // ───────── 周邊街景 ─────────
  const pastel = [0xe9d9c0, 0xd9c7b0, 0xc9d6d9, 0xe6c9b8, 0xd6d2c4, 0xcbb9a6];
  const block = (x, z, w, d, h, i) => { S.add(box(w, h, d, mat(pastel[i % 6]), x, h / 2, z)); S.add(box(w + 0.6, 0.5, d + 0.6, mat(0x9a8f84), x, h + 0.25, z)); };
  [[-48, 30, 22, 26, 10], [-50, -6, 24, 30, 14], [-46, -40, 20, 20, 9], [48, 34, 22, 24, 12], [50, 0, 24, 28, 9], [46, -36, 20, 24, 15],
    [-18, -52, 26, 18, 12], [14, -54, 28, 18, 16], [-40, 72, 28, 16, 14], [-6, 74, 24, 16, 10], [26, 72, 30, 16, 16], [62, 70, 20, 16, 11], [-70, 70, 20, 16, 12]]
    .forEach(([x, z, w, d, h], i) => block(x, z, w, d, h, i));
  for (const [x, z] of [[-30, 40], [-30, 20], [-30, -10], [30, 42], [30, 10], [30, -20], [-34, 60], [34, 60], [0, -42]]) put(tree(5.5), x, 0, z);

  // ───────── 牌樓（山門） ─────────
  {
    const up = new THREE.Group();
    [[-7.2, 5], [-2.8, 6.6], [2.8, 6.6], [7.2, 5]].forEach(([x, h]) => { S.add(cyl(0.36, 0.4, h, C.stone(), x, h / 2, 46, 10)); S.add(box(1.1, 0.7, 1.1, C.stoneDark(), x, 0.35, 46)); Ci(x, 46, 0.6); });
    add(up, box(6.4, 0.6, 0.5, friezeMat(3), 0, 6.3, 46));
    const r0 = hipRoof({ w: 5.8, d: 0.8, h: 1.2, ridge: 4.2, over: 0.9, lift: 0.8 }); r0.position.set(0, 6.6, 46); up.add(r0);
    const g0 = swallowRidge(6.2, { up: 0.9 }); g0.position.set(0, 7.7, 46); up.add(g0);
    for (const s of [-1, 1]) {
      add(up, box(4.8, 0.5, 0.5, friezeMat(2), 5 * s, 4.7, 46));
      const r1 = hipRoof({ w: 4.4, d: 0.8, h: 1.0, ridge: 3, over: 0.8, lift: 0.7 }); r1.position.set(5 * s, 4.95, 46); up.add(r1);
      const g1 = swallowRidge(4.6, { up: 0.7, th: 0.34 }); g1.position.set(5 * s, 5.85, 46); up.add(g1);
    }
    fadeGroup(up, [-9, 9, 44.5, 48], [-8.6, 8.6, 45, 47], 8);
    put(plaque('龍山寺', { w: 3.2, h: 1.1 }), 0, 5.35, 46.3);
    put(plaque('龍山寺', { w: 3.2, h: 1.1 }), 0, 5.35, 45.7, Math.PI);
    for (const s of [-1, 1]) {
      S.add(box(16.5, 1.5, 0.4, brickMat(8, 1), 16.25 * s, 0.75, 47.2)); S.add(box(16.7, 0.2, 0.6, C.stone(), 16.25 * s, 1.6, 47.2));
      S.add(box(0.4, 1.5, 23, brickMat(10, 1), 24.5 * s, 0.75, 35.6)); S.add(box(0.6, 0.2, 23.2, C.stone(), 24.5 * s, 1.6, 35.6));
    }
    B(8, 25, 46.8, 47.6); B(-25, -8, 46.8, 47.6); B(24.2, 25, 24, 47.6); B(-25, -24.2, 24, 47.6);
  }

  // ───────── 廟埕：淨心瀑布（龍邊）與水池（虎邊） ─────────
  const waterTex = canvasTex(64, 128, (g, w, h) => {
    g.fillStyle = '#6fc3e8'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${0.25 + Math.random() * 0.5})`; g.fillRect(Math.random() * w, Math.random() * h, 3, 10 + Math.random() * 24); }
  }, { repeat: [2, 1] });
  {
    const x = 18, z = 36;
    S.add(cyl(3.3, 3.5, 0.4, C.stone(), x, 0.2, z, 20)); S.add(cyl(2.9, 2.9, 0.06, mat(0x5fb8e0, { emissive: 0x0a2a3a }), x, 0.42, z, 20));
    const rock = C.stoneDark(), rock2 = mat(0x7d776c);
    [[2.4, 1.0, 0, 1.6], [2.0, 2.3, 0.9, 1.3], [2.6, 2.4, -1.0, 1.2], [1.6, 0.8, 1.6, 1.0], [1.7, 0.7, -1.7, 1.0], [2.3, 3.4, 0, 1.0], [3.0, 1.2, 1.2, 1.1], [3.0, 1.1, -1.3, 1.1]]
      .forEach(([dx, y, dz, r], i) => S.add(ball(r, i % 2 ? rock : rock2, x + dx, y, z + dz, 1, 0.85, 1, 7)));
    const fall = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.3), texGlow(waterTex, { transparent: true, opacity: 0.9 }));
    fall.position.set(x + 1.2, 2.0, z); fall.rotation.set(0, -Math.PI / 2, 0); fall.rotateX(-0.28); fall.userData.keep = true; S.add(fall);
    put(tree(4.5), x + 3.6, 0, z + 2.6); put(tree(3.8, 0x3f8f5f), x + 3.8, 0, z - 2.8);
    Ci(x, z, 3.7);
    put(plaque('淨心瀑布', { w: 2.2, h: 0.6, bg: '#5a4634', fg: '#f6e7c0', frame: '#3a2c20' }), x - 3.5, 1.0, z + 2.4, -Math.PI / 2 + 0.5);
  }
  {
    const x = -18, z = 36;
    S.add(cyl(3.3, 3.5, 0.4, C.stone(), x, 0.2, z, 20)); S.add(cyl(2.9, 2.9, 0.06, mat(0x5fb8e0, { emissive: 0x0a2a3a }), x, 0.42, z, 20));
    for (let i = 0; i < 5; i++) S.add(ball(0.16, mat(i % 2 ? 0xff7a3a : 0xfaf6ee), x + Math.cos(i * 1.4) * 1.6, 0.46, z + Math.sin(i * 1.4) * 1.5, 2, 0.4, 0.9, 6));
    S.add(cyl(0.35, 0.5, 0.9, C.stoneDark(), x, 0.8, z, 8)); S.add(ball(0.4, glow(0xdff4ff, { transparent: true, opacity: 0.7 }), x, 1.5, z, 1, 1.5, 1, 8));
    for (let i = 0; i < 3; i++) S.add(ball(0.5, mat(0x58b56b), x + Math.cos(i * 2.1 + 1) * 2.1, 0.46, z + Math.sin(i * 2.1 + 1) * 2.1, 1, 0.1, 1, 8));
    put(tree(4.8), x - 3.8, 0, z + 2.4); put(tree(4, 0x3f8f5f), x - 3.6, 0, z - 3);
    Ci(x, z, 3.7);
  }
  for (const s of [-1, 1]) {
    // 石獅
    const g = new THREE.Group(), st = C.stone();
    add(g, box(1.1, 0.7, 1.5, C.stoneDark(), 0, 0.35, 0), ball(0.5, st, 0, 1.15, -0.1, 1, 1, 1.2, 10), ball(0.42, st, 0, 1.75, 0.3, 1, 1, 1, 10), ball(0.14, st, -0.25, 2.1, 0.2), ball(0.14, st, 0.25, 2.1, 0.2),
      cyl(0.12, 0.14, 0.7, st, -0.25, 1.0, 0.45, 6), cyl(0.12, 0.14, 0.7, st, 0.25, 1.0, 0.45, 6), ball(0.2, mat(0xd9463a), 0.28 * s, 0.85, 0.75));
    put(g, 5.6 * s, 0, 25.4); Ci(5.6 * s, 25.4, 0.9);
    // 燈籠串
    for (const lx of [9.5, 3.4]) { S.add(cyl(0.07, 0.09, 5.6, C.redDark(), lx * s, 2.8, 44.2, 6)); S.add(cyl(0.07, 0.09, 5.6, C.redDark(), lx * s, 2.8, 27.4, 6)); }
    for (let i = 0; i < 8; i++) for (const lx of [9.5, 3.4]) { const l = lantern(0.36, i % 2 ? 0xf2c443 : 0xd9302a); l.position.set(lx * s, 5.0 - Math.sin((i / 7) * Math.PI) * 0.5, 28.4 + i * 2.15); S.add(l); }
    put(pot(), 11.2 * s, 0, 24.6); put(pot(0xffd166), 19.8 * s, 0, 24.6); put(tree(4.2), 22.3 * s, 0, 44.5); put(tree(3.6, 0x3f8f5f), 22.3 * s, 0, 27);
  }

  // ───────── 前殿：三川殿＋龍門廳＋虎門廳 ─────────
  addHall({ x: 0, z: 20, w: 15, d: 6, base: 0.5, colH: 4.6, nx: 6, nz: 2, dragonFront: 2, bronze: true, roofH: 2.9, lift: 1.1, over: 1.5, ridgeUp: 1.3 }, null);
  B(-8.3, 8.3, 16.6, 23.4);
  for (let i = -2; i <= 2; i++) {
    if (Math.abs(i) < 2) { S.add(box(2.7, 3.5, 0.2, doorMat(), i * 3, 0.5 + 1.75, 20)); S.add(box(2.7, 1.1, 0.24, mat(0xe9dcc0), i * 3, 0.5 + 4.05, 20)); }
    else { S.add(box(2.7, 4.6, 0.3, C.stone(), i * 3, 0.5 + 2.3, 20)); const win = cyl(0.8, 0.8, 0.36, mat(0x2f6f5a), i * 3, 3.0, 20, 8); win.rotation.x = Math.PI / 2; S.add(win); }
  }
  put(plaque('龍山寺', { w: 3.0, h: 0.95 }), 0, 4.55, 23.3);
  lanternRow(S, -6, 6, 4.1, 23.75, 5, 0.42);
  for (const s of [-1, 1]) {
    addHall({ x: 15.5 * s, z: 20, w: 7, d: 6, base: 0, colH: 4.0, nx: 2, nz: 2, roofH: 2.2, lift: 0.8, over: 1.2, deco: 'pearl', ridgeUp: 0.9 }, s > 0 ? [11.4, 19.6, 15.4, 24.6] : [-19.6, -11.4, 15.4, 24.6], 0.4);
    S.add(box(3.7, 4.0, 0.4, brickMat(2, 2), 10.15 * s, 2.0, 20)); S.add(box(3.5, 4.0, 0.4, brickMat(2, 2), 20.75 * s, 2.0, 20));
    B(...(s > 0 ? [8.3, 12.2, 19.6, 20.4] : [-12.2, -8.3, 19.6, 20.4])); B(...(s > 0 ? [18.8, 23, 19.6, 20.4] : [-23, -18.8, 19.6, 20.4]));
    for (const d of [-1, 1]) { const leaf = box(1.5, 3.4, 0.12, doorMat(), 15.5 * s + 3.0 * d, 1.7, 19.4); leaf.rotation.y = 1.25 * d; S.add(leaf); }
    put(plaque(s > 0 ? '龍門' : '虎門', { w: 1.9, h: 0.75 }), 15.5 * s, 3.55, 23.28);
    lanternRow(S, 15.5 * s - 1.8, 15.5 * s + 1.8, 3.0, 23.6, 2, 0.36);
    // 圍牆
    S.add(box(0.5, 4, 57, brickMat(14, 2), 22.75 * s, 2, -4.5)); S.add(box(0.8, 0.3, 57.2, mat(0xc9532c), 22.75 * s, 4.15, -4.5));
    B(...(s > 0 ? [22.5, 23.2, -33.6, 24] : [-23.2, -22.5, -33.6, 24]));
  }

  // ───────── 正殿（圓通寶殿）：重簷歇山，立於中庭中央 ─────────
  {
    const by = 0.9;
    addHall({ x: 0, z: -3, w: 14, d: 10, base: by, colH: 5.2, nx: 4, nz: 4, colR: 0.28, dragonFront: 2, roofH: 3.3, lift: 1.2, over: 1.6, ridgeUp: 1.4,
      double: { k: 0.66, h1: 1.6, drum: 1.4 }, walls: { back: true, left: true, right: true }, plat: 5 }, null);
    B(-9.7, 9.7, -10.7, 4.7); B(-3.4, 3.4, 4.7, 6.1);
    for (let i = 0; i < 3; i++) S.add(box(6.4, 0.3 * (3 - i), 0.5, C.stone(), 0, 0.15 * (3 - i), 4.75 + 0.5 * i));
    // 欄杆
    const rail = (x0, z0, x1, z1) => {
      const len = Math.hypot(x1 - x0, z1 - z0), r = box(len, 0.14, 0.18, C.stone(), (x0 + x1) / 2, by + 0.75, (z0 + z1) / 2); r.rotation.y = Math.atan2(-(z1 - z0), x1 - x0); S.add(r);
      const n = Math.round(len / 1.9);
      for (let i = 0; i <= n; i++) { const t = i / n; S.add(box(0.24, 0.9, 0.24, C.stone(), x0 + (x1 - x0) * t, by + 0.45, z0 + (z1 - z0) * t)); S.add(ball(0.16, C.stoneDark(), x0 + (x1 - x0) * t, by + 1.0, z0 + (z1 - z0) * t, 1, 1, 1, 6)); }
    };
    rail(-9.3, 4.3, -3.5, 4.3); rail(3.5, 4.3, 9.3, 4.3); rail(-9.3, 4.3, -9.3, -10.3); rail(9.3, 4.3, 9.3, -10.3); rail(-9.3, -10.3, 9.3, -10.3);
    // 神龕與神像
    S.add(box(11.4, 1.3, 2.6, mat(0x9c2a22, { emissive: 0x1a0806 }), 0, by + 0.65, -6.5)); S.add(box(11.6, 0.12, 2.8, C.gold(), 0, by + 1.34, -6.5)); S.add(box(11.4, 0.3, 0.06, C.gold(), 0, by + 0.5, -5.18));
    put(buildDeity('guanyin', 1.15), 0, by + 1.4, -6.6);
    put(buildDeity('wenshu', 0.82), -3.7, by + 1.4, -6.5);
    put(buildDeity('puxian', 0.82), 3.7, by + 1.4, -6.5);
    put(buildDeity('weituo', 0.72), -5.5, by, -2.6, 0.25);
    put(buildDeity('qielan', 0.72), 5.5, by, -2.6, -0.25);
    for (const s of [-1, 1]) {
      S.add(box(0.9, 1.0, 8.8, mat(0x7a2a22), 6.35 * s, by + 0.5, -3.3)); S.add(box(1.0, 0.08, 8.9, C.gold(), 6.35 * s, by + 1.03, -3.3));
      for (let i = 0; i < 9; i++) put(buildMini([0xe2b23c, 0xd9a52e, 0xeebd4a][i % 3], 0.8), 6.35 * s, by + 1.06, -7.3 + i, -s * Math.PI / 2);
      put(lantern(0.45), 4.7 * s, by + 4.5, 2.7);
    }
    put(offeringTable(4), 0, by, -3.4);
    put(offeringTable(5), 0, 0, 7.0); B(-2.7, 2.7, 6.35, 7.65);
    put(plaque('圓通寶殿', { w: 3.6, h: 0.95 }), 0, by + 4.75, 2.32);
    put(plaque('觀世音菩薩', { w: 2.6, h: 0.5, bg: '#7a1f1a', lit: true }), 0, by + 1.0, -5.14);
    put(plaque('文殊菩薩', { w: 1.8, h: 0.42, bg: '#7a1f1a' }), -3.7, by + 1.0, -5.14);
    put(plaque('普賢菩薩', { w: 1.8, h: 0.42, bg: '#7a1f1a' }), 3.7, by + 1.0, -5.14);
    // 觀音爐
    put(burner(1.1), 0, 0, 9.2); Ci(0, 9.2, 1.15);
    for (const s of [-1, 1]) { put(pot(0xf7a8c0), 4.6 * s, 0, 6.6); put(pot(0xffd166), 8.6 * s, 0, 6.0); }
  }

  // ───────── 護龍（迴廊）與鐘樓、鼓樓 ─────────
  for (const s of [-1, 1]) {
    const rot = -s * Math.PI / 2, fx = s > 0 ? [17.2, 22.6] : [-22.6, -17.2];
    addHall({ x: 20 * s, z: 8.2, w: 17.6, d: 5, base: 0, colH: 3.6, nx: 5, nz: 2, roofH: 1.7, over: 0.9, lift: 0.5, deco: 'none', ridgeUp: 0.6, rot }, [...fx, -0.7, 17.3], 0.35);
    addHall({ x: 20 * s, z: -14.4, w: 17.6, d: 5, base: 0, colH: 3.6, nx: 5, nz: 2, roofH: 1.7, over: 0.9, lift: 0.5, deco: 'none', ridgeUp: 0.6, rot }, [...fx, -23.4, -5.5], 0.35);
    // 樓
    const up = new THREE.Group(), tx = 20 * s, tz = -3;
    for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) { const c = column(6.2, 0.26); c.position.set(tx + dx, 0, tz + dz); S.add(c); Ci(tx + dx, tz + dz, 0.4); }
    for (const [dx, dz, ry] of [[0, 2.2, 0], [0, -2.2, 0], [2.2, 0, Math.PI / 2], [-2.2, 0, Math.PI / 2]]) { const f = box(4.9, 0.6, 0.4, friezeMat(2), tx + dx, 6.5, tz + dz); f.rotation.y = ry; up.add(f); }
    const r1 = hexRoof(4.3, 2.3, 0.75); r1.position.set(tx, 6.8, tz); r1.rotation.y = Math.PI / 6; up.add(r1);
    add(up, cyl(1.75, 1.75, 1.3, mat(0x9c2a22), tx, 8.2, tz, 6), cyl(1.9, 1.9, 0.2, C.gold(), tx, 8.85, tz, 6));
    const r2 = hexRoof(3.0, 2.1, 0.55); r2.position.set(tx, 8.95, tz); r2.rotation.y = Math.PI / 6; up.add(r2);
    add(up, cyl(0.12, 0.2, 0.4, mat(0xd9463a), tx, 11.2, tz, 8), ball(0.3, C.gold(), tx, 11.55, tz));
    fadeGroup(up, [...fx, -5.6, -0.6], [tx - 3.6, tx + 3.6, tz - 3.6, tz + 3.6], 11.5);
    put(s > 0 ? bell() : drum(), tx, s > 0 ? 4.3 : 3.0, tz); if (s < 0) Ci(tx, tz, 1.0);
    put(plaque(s > 0 ? '鐘樓' : '鼓樓', { w: 1.5, h: 0.6 }), tx - 2.45 * s, 5.5, tz, -s * Math.PI / 2);
    for (let i = 0; i < 4; i++) put(pot(i % 2 ? 0xf7a8c0 : 0xfaf6ee), 16.6 * s, 0, 13 - i * 9.2);
  }
  // 光明燈塔（龍邊護龍）
  for (const z of [11.6, 4.8]) { const t = lampTower(); t.group.position.set(20.9, 0, z); S.add(t.group); lampTowers.push(t); Ci(20.9, z, 1.2); }
  put(plaque('光明燈', { w: 1.6, h: 0.6, bg: '#7a1f1a' }), 22.4, 2.9, 8.2, -Math.PI / 2);
  // 服務處與籤詩櫃（虎邊護龍）
  {
    const drawers = texMat(canvasTex(128, 256, (g, w, h) => {
      g.fillStyle = '#6b4226'; g.fillRect(0, 0, w, h); g.strokeStyle = '#3a2414'; g.lineWidth = 2;
      for (let y = 0; y < 10; y++) for (let x = 0; x < 5; x++) { g.strokeRect(x * 25.6 + 2, y * 25.6 + 2, 21.6, 21.6); g.fillStyle = '#f2c443'; g.fillRect(x * 25.6 + 11, y * 25.6 + 11, 4, 4); }
    }));
    S.add(box(0.6, 2.8, 5.2, drawers, -22.1, 1.4, 9)); S.add(box(1.1, 1.05, 5.2, C.wood(), -20.9, 0.52, 9)); S.add(box(1.3, 0.1, 5.4, mat(0x9c6a42), -20.9, 1.1, 9));
    S.add(cyl(0.22, 0.26, 0.5, mat(0xb5302a), -20.9, 1.4, 7.6, 8));
    for (let i = 0; i < 9; i++) S.add(cyl(0.012, 0.012, 0.5, mat(0xe9d9a0), -20.9 + Math.cos(i) * 0.1, 1.75, 7.6 + Math.sin(i * 2) * 0.1, 4));
    B(-22.6, -20.2, 6.3, 11.7);
    put(plaque('服務處', { w: 1.6, h: 0.6, bg: '#7a1f1a' }), -22.4, 3.1, 9, Math.PI / 2);
  }
  // 誦經區（中庭虎邊）
  {
    S.add(box(1.8, 0.5, 0.8, mat(0xb5302a), -13, 0.25, 10.1)); S.add(box(1.9, 0.06, 0.9, C.gold(), -13, 0.53, 10.1));
    S.add(ball(0.26, mat(0x9c4a2a, { emissive: 0x1a0806 }), -13.4, 0.78, 10.1, 1.1, 0.85, 1)); S.add(cyl(0.2, 0.2, 0.1, mat(0xd9463a), -13.4, 0.6, 10.1, 10));
    S.add(cyl(0.26, 0.18, 0.26, mat(0x8a7444, { emissive: 0x2a2008 }), -12.5, 0.7, 10.1, 12)); S.add(cyl(0.02, 0.02, 0.5, C.wood(), -12.1, 0.62, 10.2, 5));
    for (let i = -1; i <= 1; i++) { S.add(cyl(0.46, 0.46, 0.14, mat(0xc8322b), -13 + i * 1.25, 0.07, 11.7, 14)); S.add(cyl(0.3, 0.3, 0.15, C.gold(), -13 + i * 1.25, 0.075, 11.7, 14)); }
    B(-13.95, -12.05, 9.65, 10.55);
  }

  // ───────── 後殿：媽祖殿（中）、文昌殿／華佗廳（龍邊）、關帝殿／月老廳（虎邊） ─────────
  const bays = [
    { cx: 0, w: 13, colH: 4.6, roofH: 2.8, nx: 4, deco: 'dragons', dragon: 2, main: 'mazu', scale: 1.02, name: '天上聖母', side: [['zhusheng', -4.3, '註生娘娘'], ['tudigong', 4.3, '福德正神']] },
    { cx: 11, w: 9, colH: 4.2, roofH: 2.3, nx: 2, deco: 'pearl', main: 'wenchang', scale: 0.92, name: '文昌帝君', side: [['kuixing', 3.0, '大魁星君']] },
    { cx: -11, w: 9, colH: 4.2, roofH: 2.3, nx: 2, deco: 'pearl', main: 'guangong', scale: 0.92, name: '關聖帝君', side: [['dizang', -3.0, '地藏王菩薩']] },
    { cx: 19, w: 7, colH: 3.8, roofH: 1.9, nx: 2, deco: 'none', main: 'huatuo', scale: 0.82, name: '華佗仙師', side: [] },
    { cx: -19, w: 7, colH: 3.8, roofH: 1.9, nx: 2, deco: 'none', main: 'yuelao', scale: 0.82, name: '月老神君', side: [] },
  ];
  for (const b of bays) {
    addHall({ x: b.cx, z: -28, w: b.w, d: 8, base: 0.5, colH: b.colH, nx: b.nx, nz: 2, roofH: b.roofH, over: 1.4, lift: 0.9, deco: b.deco, dragonFront: b.dragon || 0, walls: { back: true }, ridgeUp: b.deco === 'none' ? 0.7 : 1.1 },
      [b.cx - b.w / 2 - 0.2, b.cx + b.w / 2 + 0.2, -24, -14.5]);
    const aw = b.w - 2.4;
    S.add(box(aw, 1.3, 2.4, mat(0x9c2a22, { emissive: 0x1a0806 }), b.cx, 1.15, -30.3)); S.add(box(aw + 0.2, 0.12, 2.6, C.gold(), b.cx, 1.84, -30.3)); S.add(box(aw, 0.3, 0.06, C.gold(), b.cx, 1.0, -29.08));
    put(buildDeity(b.main, b.scale), b.cx, 1.9, -30.5);
    put(plaque(b.name, { w: Math.min(2.6, aw * 0.6), h: 0.5, bg: '#7a1f1a' }), b.cx, 1.5, -29.04);
    for (const [k, dx, nm] of b.side) { put(buildDeity(k, 0.5), b.cx + dx, 1.9, -30.2); put(plaque(nm, { w: 1.5, h: 0.36, bg: '#7a1f1a' }), b.cx + dx, 1.5, -29.04); }
    put(offeringTable(Math.min(3.2, b.w - 4.2)), b.cx, 0.5, -26.4);
    put(plaque(b.name, { w: Math.min(3.2, b.w * 0.42), h: 0.85 }), b.cx, 0.5 + b.colH - 0.5, -23.72);
    lanternRow(S, b.cx - b.w / 2 + 1.3, b.cx + b.w / 2 - 1.3, b.colH - 0.3, -23.5, 2, 0.4);
  }
  for (const x of [-15.5, -6.5, 6.5, 15.5]) S.add(box(0.3, 4.3, 7, mat(0xa63a2c), x, 2.65, -28.5));
  S.add(box(46, 4.6, 0.5, brickMat(12, 2), 0, 2.3, -32.25));
  B(-23.2, 23.2, -34, -23.35);
  for (let i = -3; i <= 3; i++) if (i) put(pot(i % 2 ? 0xffd166 : 0xf7a8c0), i * 3.1, 0, -12.6);

  // 合併靜態物件
  mergeStatic(S);

  // ───────── 站點 ─────────
  const rear = (id, deity, title, sub, x, info, extras = []) => ({ id, kind: 'deity', deity, title, sub, x, z: -21.4, r: 2.1, face: Math.PI, cam: { p: [x, 2.8, -19.4], t: [x, 3.5, -30.4] }, info, extras });
  const stations = [
    { id: 'wash', kind: 'wash', title: '淨心瀑布', sub: '入廟前・淨手淨心', x: 13.6, z: 36, r: 2.1, face: Math.PI / 2,
      info: '入廟參拜前，先在此洗手、沉澱心情，以清淨的身心向神明致意。' },
    { id: 'longmen', kind: 'auto', title: '龍門', sub: '入口・右進', x: 15.5, z: 20, r: 2.4, info: '入廟由龍門（面向廟門的右手邊）進入，取「入龍喉、出虎口」趨吉避凶之意。' },
    { id: 'guanyin', kind: 'deity', deity: 'guanyin', title: '觀世音菩薩', sub: '正殿・主祀', x: 0, z: 11.6, r: 2.3, face: Math.PI, cam: { p: [0, 3.5, 8.1], t: [0, 4.7, -6.6] },
      info: '龍山寺主祀觀世音菩薩，分靈自福建晉江安海龍山寺。兩側為文殊菩薩、普賢菩薩，殿內並奉祀韋馱、伽藍二位護法與十八羅漢。', extras: ['bwei', 'lot'] },
    rear('mazu', 'mazu', '天上聖母', '後殿正中・媽祖', 0, '天上聖母（媽祖）護佑航海與行旅平安。同殿並奉祀註生娘娘、池頭夫人、水仙尊王、城隍爺、福德正神等神明。', ['bwei']),
    rear('wenchang', 'wenchang', '文昌帝君', '後殿龍邊・文昌殿', 11, '文昌帝君主掌文運功名，考生與求學者多來祈求學業進步、金榜題名。同祀大魁星君、紫陽夫子。', ['bwei']),
    rear('huatuo', 'huatuo', '華佗仙師', '後殿龍邊・華佗廳', 19, '華佗為東漢名醫，被尊為醫神。信眾在此祈求身體健康、病痛早癒。', ['bwei']),
    rear('guangong', 'guangong', '關聖帝君', '後殿虎邊・關帝殿', -11, '關聖帝君是忠義的象徵，也被商界奉為守護神。同殿奉祀三官大帝、地藏王菩薩。', ['bwei']),
    rear('yuelao', 'yuelao', '月老神君', '後殿虎邊・月老廳', -19, '月下老人手持姻緣簿與紅線，掌管世間姻緣。誠心稟告後擲筊請示，得聖筊可求一條紅線。', ['bwei', 'thread']),
    { id: 'humen', kind: 'auto', title: '虎門', sub: '出口・左出', x: -15.5, z: 20, r: 2.4, info: '參拜圓滿後由虎門（左手邊）出廟。' },
    { id: 'lamp', kind: 'lamp', title: '光明燈', sub: '龍邊護龍・點燈祈福', x: 18.6, z: 8.2, r: 2.0, face: -Math.PI / 2, info: '點一盞燈，為自己或家人祈求元辰光彩、平安順遂。燈會亮在燈塔上，所有來訪的信眾都看得到。' },
    { id: 'chant', kind: 'chant', title: '誦經區', sub: '中庭・念佛誦經', x: -13, z: 12.2, r: 1.9, face: Math.PI, info: '在木魚聲中念佛、誦讀《心經》，讓心安定下來。' },
    { id: 'exit', kind: 'exit', title: '山門', sub: '離開廟宇・回到地圖', x: 0, z: 48.6, r: 1.8, info: '走出山門，回到寶島神明地圖。' },
  ];
  const npcs = [
    { id: 'volunteer', name: '志工阿姨', look: { skin: 1, hair: 1, hairColor: 0, top: 1, hat: 0 }, x: 10.6, z: 28.4, rot: -0.5,
      lines: ['歡迎來到艋舺龍山寺！參拜動線是「右進左出」：從右手邊的龍門進，左手邊的虎門出。', '龍山寺已經全面不燒香囉，雙手合十、誠心默禱就可以。', '先到淨心瀑布淨手，再到正殿拜觀世音菩薩，接著到後殿拜媽祖、文昌帝君、華佗仙師、關聖帝君、月老神君。', '地上金色的光圈就是下一站，跟著走不會迷路！'] },
    { id: 'keeper', name: '廟公伯', look: { skin: 2, hair: 3, hairColor: 3, top: 7, hat: 0 }, x: -19.4, z: 9, rot: Math.PI / 2,
      lines: ['龍山寺創建於清乾隆三年，由泉州三邑移民迎請安海龍山寺觀世音菩薩分靈來臺。', '廟是三進四合院的格局：前殿、正殿、後殿，加上左右護龍，從空中看像一個「回」字。', '三川殿前那對銅鑄蟠龍柱很少見，進出時記得多看兩眼。', '想求籤，到正殿前擲筊請示；想點光明燈，到對面龍邊護龍的燈塔。'] },
  ];
  const wanderers = [
    { name: '進香客', look: { skin: 0, hair: 2, hairColor: 1, top: 2, hat: 2 }, path: [[4, 32], [15.5, 25], [15.5, 14], [3.2, 12, 4], [13, 2], [13, -14], [3, -21.2, 4], [-13, -14], [-13, 2], [-15.5, 14], [-15.5, 25], [-5, 33]] },
    { name: '阿嬤', look: { skin: 1, hair: 1, hairColor: 3, top: 5, hat: 0 }, path: [[-8, 40], [6, 28], [15.5, 24], [15.5, 13], [-3, 12.4, 6], [-12.4, 13.4, 5], [-15.5, 15], [-15.5, 26], [-10, 34]] },
    { name: '小旅人', look: { skin: 2, hair: 4, hairColor: 0, top: 3, hat: 1 }, path: [[13, -8], [11.6, -21, 5], [19, -20.8, 3], [13, -16], [-11, -21, 5], [-19, -20.8, 4], [-13, -12], [-13, 4], [13, 6]] },
  ];

  return {
    id: 'longshan', name: '艋舺龍山寺', group: root, boxes, circles, fades, stations, npcs, wanderers, lampTowers,
    route: ['wash', 'longmen', 'guanyin', 'mazu', 'wenchang', 'huatuo', 'guangong', 'yuelao', 'humen'],
    bounds: [-24.4, 24.4, -33, 50.2], spawn: { x: 0, z: 43, r: Math.PI },
    note: '龍山寺已全面禁香，請以雙手合十參拜。',
    animate(t) { waterTex.offset.y = (t * 0.6) % 1; },
  };
}
