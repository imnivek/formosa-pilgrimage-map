// 神像（遊戲化造型建模）：依神明的傳統形象特徵（冠帽、服色、面色、鬍鬚、持物、座台）以參數組裝
import * as THREE from 'three';
import { mat, box, cyl, ball, cone, add } from './gfx.js';

const GOLD = () => mat(0xf2c443, { emissive: 0x6a4700 });
const emis = (c, e) => mat(c, { emissive: e });
const UP = new THREE.Vector3(0, 1, 0);
function limb(a, b, r, m) {
  const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A);
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.85, r, d.length(), 10), m);
  mesh.position.copy(A).addScaledVector(d, 0.5);
  mesh.quaternion.setFromUnitVectors(UP, d.clone().normalize());
  return mesh;
}

// 各神明的造型設定
export const DEITY = {
  guanyin: { seat: 'lotus', robe: 0xfffaf0, trim: 0xf2c443, face: 0xfbe9cf, head: 'veil', halo: true, held: 'vase', urna: true },
  wenshu: { seat: 'lotus', robe: 0xeebd4a, trim: 0xb5302a, face: 0xf6dfae, head: 'crown5', halo: true, held: 'sword', urna: true },
  puxian: { seat: 'lotus', robe: 0xeebd4a, trim: 0x2f7d6f, face: 0xf6dfae, head: 'crown5', halo: true, held: 'lotus', urna: true },
  dizang: { seat: 'lotus', robe: 0xc98a2b, trim: 0xb5302a, face: 0xf6dfae, head: 'crown5', halo: true, held: 'staff', urna: true },
  mazu: { seat: 'throne', robe: 0xc8322b, trim: 0xf2c443, face: 0xf7d3b4, head: 'mian', held: 'tablet' },
  zhusheng: { seat: 'throne', robe: 0xe0607e, trim: 0xf2c443, face: 0xf7d9c0, head: 'phoenix', held: 'book' },
  wangmu: { seat: 'throne', robe: 0xe9b63a, trim: 0xb5302a, face: 0xf7d9c0, head: 'phoenix', held: 'peach' },
  guangong: { seat: 'throne', robe: 0x2f7d4f, trim: 0xf2c443, face: 0xb9352c, head: 'emperor', beard: 'black', held: 'book' },
  wenchang: { seat: 'throne', robe: 0xb5302a, trim: 0xf2c443, face: 0xf5d5b5, head: 'official', beard: 'short', held: 'ruyi' },
  kuixing: { seat: 'throne', robe: 0x3d6fa8, trim: 0xf2c443, face: 0xd9a27e, head: 'official', held: 'brush' },
  yuelao: { seat: 'throne', robe: 0xe7a93a, trim: 0xc8322b, face: 0xf8cdb0, head: 'elder', beard: 'white', held: 'staffbook' },
  huatuo: { seat: 'throne', robe: 0x3d6fa8, trim: 0xfaf6ee, face: 0xf5d5b5, head: 'scholar', beard: 'black', held: 'gourd' },
  tudigong: { seat: 'throne', robe: 0xe9a13a, trim: 0xb5302a, face: 0xf8d5b8, head: 'yuanwai', beard: 'white', held: 'ingot' },
  chenghuang: { seat: 'throne', robe: 0x2f4f8f, trim: 0xf2c443, face: 0xe9c3a0, head: 'official', beard: 'black', held: 'tablet' },
  shuixian: { seat: 'throne', robe: 0x2a7fae, trim: 0xf2c443, face: 0xf0cfae, head: 'emperor', beard: 'black', held: 'tablet' },
  sanguan: { seat: 'throne', robe: 0xd9a52e, trim: 0xb5302a, face: 0xf5d5b5, head: 'emperor', beard: 'black', held: 'tablet' },
  wangye: { seat: 'throne', robe: 0x7b3fa0, trim: 0xf2c443, face: 0xd9a27e, head: 'emperor', beard: 'black', held: 'tablet' },
  nezha: { seat: 'lotus', robe: 0xd9463a, trim: 0xf2c443, face: 0xf8d9c0, head: 'buns', held: 'ring' },
  weituo: { standing: true, robe: 0xe2b23c, trim: 0xb5302a, face: 0xf5d5b5, head: 'helmet', held: 'vajra' },
  qielan: { standing: true, robe: 0x2f7d4f, trim: 0xf2c443, face: 0xb9352c, head: 'helmet', beard: 'black', held: 'blade' },
};

// 回傳以座台底部為原點、約 3.4 高的神像
export function buildDeity(kind, scale = 1) {
  const p = DEITY[kind] || DEITY.wangye;
  const g = new THREE.Group(), f = new THREE.Group(); // f = 身體（座台之上）
  const robe = emis(p.robe, 0x1a1208), trim = p.trim === 0xf2c443 ? GOLD() : emis(p.trim, 0x1a1208);
  const face = emis(p.face, 0x2a1a10), dark = mat(0x2a2422), gold = GOLD();
  let base = 0;

  // ── 座台 ──
  if (p.seat === 'lotus') {
    add(g, cyl(1.25, 1.4, 0.22, gold, 0, 0.11, 0, 20), cyl(1.05, 1.2, 0.2, emis(0xd9567a, 0x2a0a12), 0, 0.32, 0, 20));
    const petal = emis(0xf7a8c0, 0x3a1020), petal2 = emis(0xfbd0dc, 0x3a1020);
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 14; i++) {
      const a = (i + ring * 0.5) / 14 * Math.PI * 2, r = 1.12 - ring * 0.1;
      const m = ball(0.3, ring ? petal2 : petal, Math.cos(a) * r, 0.52 + ring * 0.16, Math.sin(a) * r, 0.75, 1.1, 0.4, 10);
      m.rotation.y = -a + Math.PI / 2; m.rotation.x = 0; m.rotateX(0.5); g.add(m);
    }
    add(g, cyl(1.0, 1.05, 0.2, gold, 0, 0.72, 0, 20));
    base = 0.74;
  } else if (p.seat === 'throne') {
    const red = emis(0x9c2a22, 0x1a0806);
    add(g, box(2.3, 0.5, 1.7, red, 0, 0.25, 0), box(2.4, 0.08, 1.8, gold, 0, 0.52, 0), box(2.3, 2.5, 0.18, red, 0, 1.75, -0.8),
      box(2.44, 0.14, 0.24, gold, 0, 3.0, -0.8), ball(0.2, gold, -1.2, 3.05, -0.8), ball(0.2, gold, 1.2, 3.05, -0.8),
      box(0.16, 0.7, 1.4, red, -1.1, 0.9, -0.05), box(0.16, 0.7, 1.4, red, 1.1, 0.9, -0.05), ball(0.16, gold, -1.1, 1.3, 0.65), ball(0.16, gold, 1.1, 1.3, 0.65));
    base = 0.5;
  } else {
    add(g, cyl(0.9, 1.0, 0.25, emis(0x8f897e, 0x111111), 0, 0.125, 0, 16)); base = 0.25;
  }
  f.position.y = base; g.add(f);

  // ── 身體 ──
  const S = p.standing ? 0.9 : 0; // 站姿時身體整體抬高
  if (p.standing) {
    add(f, cyl(0.5, 0.72, 1.3, robe, 0, 0.65, 0, 14), cyl(0.74, 0.76, 0.1, trim, 0, 0.06, 0, 14),
      ball(0.2, dark, -0.25, 0.02, 0.3, 1, 0.5, 1.5), ball(0.2, dark, 0.25, 0.02, 0.3, 1, 0.5, 1.5), cyl(0.56, 0.56, 0.16, trim, 0, 1.25, 0, 14));
  } else {
    add(f, ball(0.95, robe, 0, 0.38, 0.1, 1.3, 0.48, 1.05, 16), cyl(0.9, 1.15, 0.1, trim, 0, 0.06, 0.08, 16));
  }
  add(f, cyl(0.5, 0.76, 1.2, robe, 0, 1.05 + S, 0, 14), ball(0.6, robe, 0, 1.62 + S, 0, 1.28, 0.55, 0.9, 14),
    cyl(0.3, 0.44, 0.16, trim, 0, 1.78 + S, 0, 12), cyl(0.17, 0.2, 0.25, face, 0, 1.92 + S, 0, 10));
  const panel = box(0.34, 1.0, 0.06, trim, 0, 1.12 + S, 0.63); panel.rotation.x = -0.2; f.add(panel);
  add(f, cyl(0.66, 0.7, 0.12, trim, 0, 0.82 + S, 0, 14));
  // 手臂
  const hands = {};
  for (const s of [-1, 1]) {
    const sh = [0.72 * s, 1.62 + S, 0], el = [0.86 * s, 1.0 + S, 0.22], ha = [0.34 * s, 0.98 + S, 0.74];
    add(f, limb(sh, el, 0.24, robe), limb(el, ha, 0.22, robe), ball(0.14, face, ...ha));
    hands[s] = ha;
  }

  // ── 頭 ──
  const hy = 2.36 + S, h = new THREE.Group(); h.position.set(0, hy, 0); f.add(h);
  add(h, ball(0.46, face, 0, 0, 0, 1, 1.06, 0.98, 18));
  for (const s of [-1, 1]) {
    add(h, box(0.15, 0.035, 0.03, dark, 0.17 * s, 0.03, 0.43), box(0.18, 0.03, 0.03, dark, 0.17 * s, 0.14, 0.42), ball(0.09, face, 0.45 * s, -0.02, 0, 0.45, 1.4, 0.9, 8));
  }
  add(h, box(0.1, 0.03, 0.03, mat(0xa83228), 0, -0.2, 0.44), ball(0.04, face, 0, -0.07, 0.46, 1, 1.4, 1, 8));
  if (p.urna) add(h, ball(0.03, gold, 0, 0.2, 0.45));
  // 鬍鬚
  if (p.beard) {
    const bm = p.beard === 'white' ? mat(0xf4f1ea) : dark, len = p.beard === 'short' ? 0.45 : 0.95;
    for (const x of [-0.2, 0, 0.2]) { const c = cone(0.09, len, bm, x, -0.3 - len / 2, 0.36, 8); c.rotation.x = Math.PI; h.add(c); }
    add(h, box(0.34, 0.035, 0.03, bm, 0, -0.14, 0.45));
    if (p.beard === 'white') for (const s of [-1, 1]) add(h, box(0.2, 0.05, 0.04, bm, 0.18 * s, 0.15, 0.43));
  }
  // 冠帽
  switch (p.head) {
    case 'veil': {
      const white = emis(0xfffaf0, 0x1a1810);
      add(h, ball(0.53, white, 0, 0.1, -0.12, 1, 1.05, 1), ball(0.2, white, 0, 0.6, -0.05), cyl(0.2, 0.26, 0.2, gold, 0, 0.5, 0.2, 10), ball(0.07, gold, 0, 0.66, 0.24));
      add(f, cyl(0.5, 0.98, 1.5, white, 0, 1.55, -0.2, 14));
      break;
    }
    case 'crown5': {
      add(h, ball(0.47, dark, 0, 0.06, -0.06), cyl(0.44, 0.47, 0.2, gold, 0, 0.36, 0, 12), ball(0.16, dark, 0, 0.62, -0.02));
      for (let i = -2; i <= 2; i++) { const a = i * 0.42; add(h, cone(0.11, 0.42, gold, Math.sin(a) * 0.42, 0.62, Math.cos(a) * 0.42, 6)); }
      break;
    }
    case 'mian': {
      add(h, ball(0.48, dark, 0, 0.04, -0.07), cyl(0.38, 0.45, 0.32, gold, 0, 0.5, 0, 12));
      const board = box(0.86, 0.06, 1.15, gold, 0, 0.72, 0.02); board.rotation.x = 0.1; h.add(board);
      for (let i = -3; i <= 3; i++) for (let j = 0; j < 4; j++) add(h, ball(0.035, j % 2 ? gold : mat(0xd9463a), i * 0.12, 0.6 - j * 0.085, 0.6, 1, 1, 1, 6));
      for (const s of [-1, 1]) add(h, ball(0.07, mat(0xd9463a), 0.42 * s, 0.3, 0.15), box(0.03, 0.5, 0.03, gold, 0.46 * s, 0.02, 0.15));
      break;
    }
    case 'phoenix': {
      add(h, ball(0.48, dark, 0, 0.04, -0.07), cyl(0.4, 0.46, 0.26, gold, 0, 0.44, 0, 12), ball(0.14, mat(0xd9463a), 0, 0.66, 0.1));
      for (let i = -2; i <= 2; i++) add(h, ball(0.08, i % 2 ? mat(0x3fa0c0) : gold, i * 0.17, 0.6 - Math.abs(i) * 0.05, 0.32));
      for (const s of [-1, 1]) add(h, box(0.03, 0.42, 0.03, gold, 0.47 * s, 0.05, 0.12), ball(0.06, mat(0xd9463a), 0.47 * s, -0.18, 0.12));
      break;
    }
    case 'emperor': {
      add(h, ball(0.48, dark, 0, 0.04, -0.07), cyl(0.42, 0.46, 0.3, gold, 0, 0.44, 0, 12), box(0.5, 0.4, 0.08, gold, 0, 0.72, -0.22));
      for (let i = -1; i <= 1; i++) add(h, cone(0.1, 0.34, gold, i * 0.24, 0.74, 0.26, 6));
      for (const s of [-1, 1]) add(h, ball(0.1, mat(0xd9463a), 0.4 * s, 0.7, 0.12), cyl(0.02, 0.02, 0.2, gold, 0.4 * s, 0.6, 0.12, 6));
      break;
    }
    case 'official': {
      add(h, ball(0.49, dark, 0, 0.12, -0.04, 1, 0.85, 1), box(0.56, 0.36, 0.3, dark, 0, 0.56, -0.22), box(0.14, 0.14, 0.04, gold, 0, 0.36, 0.44));
      for (const s of [-1, 1]) add(h, box(0.6, 0.12, 0.04, dark, 0.62 * s, 0.4, -0.3));
      break;
    }
    case 'scholar': {
      const blue = mat(0x26486f);
      add(h, ball(0.49, blue, 0, 0.12, -0.04, 1, 0.85, 1), box(0.4, 0.3, 0.3, blue, 0, 0.56, -0.12), box(0.5, 0.06, 0.04, mat(0xfaf6ee), 0, 0.3, 0.42));
      break;
    }
    case 'yuanwai': {
      add(h, ball(0.5, mat(0x3a2a22), 0, 0.14, -0.03, 1, 0.8, 1), box(0.5, 0.32, 0.34, mat(0x3a2a22), 0, 0.52, -0.1), ball(0.08, gold, 0, 0.36, 0.43));
      for (const s of [-1, 1]) add(h, box(0.26, 0.3, 0.04, mat(0x3a2a22), 0.5 * s, 0.3, -0.25));
      break;
    }
    case 'elder': {
      const w = mat(0xf4f1ea);
      add(h, ball(0.47, w, 0, 0.1, -0.12, 1, 0.95, 1), ball(0.17, w, 0, 0.6, -0.08), box(0.3, 0.06, 0.06, mat(0xc8322b), 0, 0.5, -0.08));
      break;
    }
    case 'buns': {
      add(h, ball(0.48, dark, 0, 0.08, -0.08));
      for (const s of [-1, 1]) add(h, ball(0.17, dark, 0.3 * s, 0.5, 0), box(0.1, 0.06, 0.1, mat(0xd9463a), 0.3 * s, 0.38, 0));
      break;
    }
    case 'helmet': {
      add(h, ball(0.5, gold, 0, 0.12, -0.03, 1, 0.9, 1), cone(0.12, 0.4, gold, 0, 0.7, 0, 8), ball(0.12, mat(0xd9463a), 0, 0.95, 0));
      for (const s of [-1, 1]) add(h, box(0.08, 0.5, 0.4, gold, 0.47 * s, -0.05, -0.05));
      break;
    }
  }
  // 背光
  if (p.halo) {
    const disc = cyl(0.86, 0.86, 0.04, emis(0xf7d774, 0x9a6a00), 0, hy + 0.05, -0.52, 28); disc.rotation.x = Math.PI / 2; f.add(disc);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.06, 8, 28), emis(0xffb347, 0x8a3a00)); ring.position.set(0, hy + 0.05, -0.52); f.add(ring);
    const big = new THREE.Mesh(new THREE.TorusGeometry(1.75, 0.07, 8, 36), gold); big.position.set(0, 1.55, -0.62); big.scale.set(1, 1.18, 1); f.add(big);
  }
  // 持物
  const L = hands[-1], R = hands[1];
  switch (p.held) {
    case 'vase': {
      const w = mat(0xeaf6ff, { emissive: 0x223344 });
      add(f, cyl(0.07, 0.15, 0.26, w, L[0], L[1] + 0.22, L[2], 10), ball(0.16, w, L[0], L[1] + 0.12, L[2], 1, 0.9, 1), cyl(0.05, 0.07, 0.14, w, L[0], L[1] + 0.4, L[2], 8));
      const tw = limb([R[0], R[1], R[2]], [R[0] + 0.15, R[1] + 0.7, R[2] + 0.1], 0.025, mat(0x3f8f5f)); f.add(tw);
      for (let i = 0; i < 4; i++) add(f, ball(0.08, mat(0x58b56b), R[0] + 0.1 + i * 0.03, R[1] + 0.4 + i * 0.12, R[2] + 0.12, 0.6, 1.4, 0.4, 6));
      break;
    }
    case 'sword': add(f, box(0.07, 1.5, 0.03, mat(0xdfe6ee, { emissive: 0x334455 }), R[0] + 0.05, R[1] + 0.8, R[2]), box(0.3, 0.06, 0.08, gold, R[0] + 0.05, R[1] + 0.1, R[2])); break;
    case 'lotus': add(f, limb(L, [L[0] - 0.1, L[1] + 0.8, L[2]], 0.03, mat(0x3f8f5f)), ball(0.2, emis(0xf7a8c0, 0x3a1020), L[0] - 0.1, L[1] + 0.9, L[2], 1, 0.7, 1)); break;
    case 'staff': add(f, cyl(0.035, 0.035, 2.6, gold, R[0] + 0.25, 1.4, R[2] - 0.1, 8), new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.03, 6, 14), gold).translateX(R[0] + 0.25).translateY(2.8).translateZ(R[2] - 0.1), ball(0.13, mat(0xeaf6ff, { emissive: 0x556677 }), L[0], L[1] + 0.16, L[2])); break;
    case 'tablet': { const t = box(0.2, 0.85, 0.05, gold, 0, 1.35 + S, 0.78); t.rotation.x = -0.12; f.add(t); break; }
    case 'book': add(f, box(0.42, 0.06, 0.3, mat(0x2a4f8f), L[0] + 0.05, L[1] + 0.14, L[2]), box(0.3, 0.07, 0.22, mat(0xfaf6ee), L[0] + 0.05, L[1] + 0.145, L[2])); break;
    case 'peach': add(f, ball(0.2, mat(0xff9d8a), 0, 1.1, 0.8, 1, 1.05, 1), cone(0.06, 0.12, mat(0x58b56b), 0, 1.32, 0.8, 6)); break;
    case 'ruyi': { const r = limb(L, [R[0] + 0.1, R[1] + 0.55, R[2] - 0.05], 0.04, gold); f.add(r); add(f, ball(0.14, gold, R[0] + 0.1, R[1] + 0.6, R[2] - 0.05, 1.2, 0.6, 1)); break; }
    case 'brush': add(f, cyl(0.03, 0.03, 0.8, mat(0x7a4a2c), R[0], R[1] + 0.45, R[2], 6), cone(0.06, 0.18, dark, R[0], R[1] + 0.94, R[2], 6)); break;
    case 'staffbook': {
      add(f, cyl(0.045, 0.05, 2.7, mat(0x7a4a2c), R[0] + 0.3, 1.4, R[2], 8), ball(0.13, mat(0x7a4a2c), R[0] + 0.3, 2.8, R[2]),
        box(0.4, 0.07, 0.3, mat(0xc8322b), L[0], L[1] + 0.14, L[2]));
      const thread = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.02, 6, 16), mat(0xff3b30, { emissive: 0x7a0a00 })); thread.position.set(R[0] + 0.3, 2.45, R[2]); f.add(thread);
      break;
    }
    case 'gourd': add(f, ball(0.16, mat(0xd9a441), L[0], L[1] + 0.16, L[2]), ball(0.1, mat(0xd9a441), L[0], L[1] + 0.38, L[2]), box(0.2, 0.03, 0.03, mat(0xc8322b), L[0], L[1] + 0.29, L[2] + 0.08)); break;
    case 'ingot': add(f, ball(0.2, gold, L[0], L[1] + 0.14, L[2], 1.3, 0.6, 0.8), ball(0.12, gold, L[0], L[1] + 0.24, L[2]), cyl(0.045, 0.05, 2.5, mat(0x7a4a2c), R[0] + 0.3, 1.3, R[2], 8)); break;
    case 'ring': { const t = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.05, 8, 20), gold); t.position.set(L[0] - 0.1, L[1] + 0.3, L[2]); f.add(t); add(f, cyl(0.03, 0.03, 2.4, mat(0xc8322b), R[0] + 0.3, 1.5, R[2], 6), cone(0.08, 0.3, gold, R[0] + 0.3, 2.85, R[2], 6)); break; }
    case 'vajra': { const v = cyl(0.06, 0.06, 1.6, gold, 0, 1.05 + S, 0.8, 8); v.rotation.z = Math.PI / 2; f.add(v); add(f, ball(0.12, gold, -0.8, 1.05 + S, 0.8), ball(0.12, gold, 0.8, 1.05 + S, 0.8)); break; }
    case 'blade': add(f, cyl(0.04, 0.04, 3.2, mat(0x7a4a2c), R[0] + 0.35, 1.7, R[2], 6), box(0.05, 0.8, 0.34, mat(0xdfe6ee, { emissive: 0x334455 }), R[0] + 0.35, 3.3, R[2] + 0.1)); break;
  }
  g.scale.setScalar(scale);
  return g;
}

// 小型配祀像（羅漢等）
export function buildMini(color = 0xe2b23c, scale = 1) {
  const g = new THREE.Group(), m = mat(color, { emissive: 0x3a2600 });
  add(g, cyl(0.42, 0.48, 0.12, mat(0x9c2a22), 0, 0.06, 0, 10), ball(0.4, m, 0, 0.3, 0.03, 1.15, 0.5, 1, 10), cyl(0.22, 0.34, 0.5, m, 0, 0.6, 0, 10),
    ball(0.21, m, 0, 1.02, 0, 1, 1.05, 1, 10), ball(0.08, m, 0, 1.24, 0, 1, 1, 1, 6));
  g.scale.setScalar(scale);
  return g;
}
