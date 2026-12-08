// 繪圖共用工具：材質（含「滾筒世界」彎曲效果）、幾何輔助、文字貼圖、靜態合併
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// ───────── 滾筒世界彎曲（類似動物森友會的地平線） ─────────
export const bend = { value: 0 };
export function patch(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBend = bend;
    sh.vertexShader = 'uniform float uBend;\n' + sh.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\n mvPosition.y -= uBend * mvPosition.z * mvPosition.z;\n gl_Position = projectionMatrix * mvPosition;',
    );
  };
  return m;
}

// ───────── 新畫風（搪膠公仔）：程式拼的建築也用帶光澤的材質，並把石灰、磚紅、青銅色換成象牙白、朱紅與金 ─────────
// 網址加 ?classic 會回到原本的霧面材質與配色
export const CLASSIC = new URLSearchParams(location.search).has('classic');
const TOY = {
  0xb9b2a6: 0xe6d9bd, 0x8f897e: 0xcfb98f, 0xc4bdac: 0xd6cab0, 0xa9a294: 0xd8caaa, 0xd8d2c4: 0xe8dec6,   // 石材 → 象牙白
  0xb5302a: 0xd23a2b, 0x8a2520: 0xab2a22, 0x9c2a22: 0xc43328, 0xa63a2c: 0xcf4030, 0x7a2a22: 0xa82c24, 0xc9532c: 0xd8472d, 0xb2533a: 0xcf4a34,   // 紅 → 朱紅
  0x7a4a2c: 0x9a5a34, 0x8a5a36: 0xa9603a, 0xc79a62: 0xdaa868, 0x9c6a42: 0xb87a48, 0x5a4634: 0x7a5236,   // 木色偏暖
  0x6b5a3a: 0xb8862e, 0x8a7444: 0xd2a23c,   // 青銅 → 金銅
  0x2f8f8f: 0xf3e7cf,                        // 屋脊色帶 → 象牙白
  0x4fbbe6: 0x5cc4c8, 0x7fd4ee: 0x8fdcd6,   // 地圖的海 → 青瓷色
};
const GOLD = new Set([0xf0c040, 0xc9962a, 0xf2c443, 0xb8862e, 0xd2a23c]);
function toy(color, o) {
  const c = TOY[color] ?? color, gold = GOLD.has(c);
  const p = { color: c, roughness: gold ? 0.3 : 0.4, metalness: gold ? 0.6 : 0, envMapIntensity: gold ? 1 : 0.28, ...o };
  if (gold && p.emissive != null) p.emissive = new THREE.Color(p.emissive).multiplyScalar(0.45);
  return new THREE.MeshStandardMaterial(p);
}
const cache = new Map();
export function mat(color, o = {}) {
  const key = color + JSON.stringify(o);
  let m = cache.get(key);
  if (!m) { m = patch(CLASSIC ? new THREE.MeshLambertMaterial({ color, ...o }) : toy(color, o)); cache.set(key, m); }
  return m;
}
export function glow(color, o = {}) {
  const key = 'g' + color + JSON.stringify(o);
  let m = cache.get(key);
  if (!m) { m = patch(new THREE.MeshBasicMaterial({ color, ...o })); cache.set(key, m); }
  return m;
}
export const texMat = (map, o = {}) => patch(CLASSIC ? new THREE.MeshLambertMaterial({ map, ...o }) : new THREE.MeshStandardMaterial({ map, roughness: 0.45, metalness: 0, envMapIntensity: 0.28, ...o }));
export const texGlow = (map, o = {}) => patch(new THREE.MeshBasicMaterial({ map, ...o }));

// 常用色
export const C = {
  gold: () => mat(0xf0c040, { emissive: 0x5a3d00 }),
  goldDark: () => mat(0xc9962a, { emissive: 0x3a2600 }),
  red: () => mat(0xb5302a),
  redDark: () => mat(0x8a2520),
  stone: () => mat(0xb9b2a6),
  stoneDark: () => mat(0x8f897e),
  wood: () => mat(0x7a4a2c),
  white: () => mat(0xfaf6ee),
  black: () => mat(0x2a2422),
  green: () => mat(0x3f8f5f),
};

// ───────── 幾何輔助 ─────────
const geoCache = new Map();
function geo(key, make) { let g = geoCache.get(key); if (!g) { g = make(); geoCache.set(key, g); } return g; }
export function box(w, h, d, m, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo(`b${w},${h},${d}`, () => new THREE.BoxGeometry(w, h, d)), m);
  mesh.position.set(x, y, z); return mesh;
}
export function cyl(rt, rb, h, m, x = 0, y = 0, z = 0, seg = 12) {
  const mesh = new THREE.Mesh(geo(`c${rt},${rb},${h},${seg}`, () => new THREE.CylinderGeometry(rt, rb, h, seg)), m);
  mesh.position.set(x, y, z); return mesh;
}
export function ball(r, m, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1, seg = 14) {
  const mesh = new THREE.Mesh(geo(`s${r},${seg}`, () => new THREE.SphereGeometry(r, seg, Math.max(8, seg - 4))), m);
  mesh.position.set(x, y, z); mesh.scale.set(sx, sy, sz); return mesh;
}
export function cone(r, h, m, x = 0, y = 0, z = 0, seg = 12) {
  const mesh = new THREE.Mesh(geo(`k${r},${h},${seg}`, () => new THREE.ConeGeometry(r, h, seg)), m);
  mesh.position.set(x, y, z); return mesh;
}
export function add(parent, ...children) { for (const c of children) parent.add(c); return parent; }

// ───────── 貼圖 ─────────
export function canvasTex(w, h, draw, { repeat } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat[0], repeat[1]); }
  return t;
}
const FONT = '"Songti TC","Noto Serif TC","PMingLiU","PingFang TC","Microsoft JhengHei",serif';
// 匾額／名牌：橫式或直式文字（立體金框＋微陰刻陰影）
export function plaque(text, { w = 2.4, h = 0.8, bg = '#1c2a4a', fg = '#f6d36b', frame = '#c9962a', vertical = false, lit = true } = {}) {
  const px = 128, cw = Math.round(w * px), ch = Math.round(h * px);
  const tex = canvasTex(cw, ch, (g) => {
    const fgGr = g.createLinearGradient(0, 0, cw, ch);
    fgGr.addColorStop(0, frame); fgGr.addColorStop(0.5, '#f6d67a'); fgGr.addColorStop(1, frame);
    g.fillStyle = fgGr; g.fillRect(0, 0, cw, ch);
    const b = Math.round(Math.min(cw, ch) * 0.09);
    g.fillStyle = bg; g.fillRect(b, b, cw - 2 * b, ch - 2 * b);
    g.strokeStyle = 'rgba(255,232,160,0.45)'; g.lineWidth = Math.max(2, b * 0.22);
    g.strokeRect(b * 1.35, b * 1.35, cw - 2.7 * b, ch - 2.7 * b);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const chars = [...text];
    const drawChar = (c, x, y, size) => {
      g.font = `bold ${size}px ${FONT}`;
      g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillText(c, x + size * 0.03, y + size * 0.04);
      g.fillStyle = fg; g.fillText(c, x, y);
    };
    if (vertical) {
      const size = Math.min((ch - 3 * b) / chars.length, (cw - 3 * b)) * 0.92;
      chars.forEach((c, i) => drawChar(c, cw / 2, b * 1.5 + (ch - 3 * b) * ((i + 0.5) / chars.length), size));
    } else {
      const size = Math.min((cw - 3 * b) / chars.length, (ch - 3 * b)) * 0.92;
      chars.forEach((c, i) => drawChar(c, b * 1.5 + (cw - 3 * b) * ((i + 0.5) / chars.length), ch / 2 + size * 0.04, size));
    }
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lit ? texGlow(tex) : texMat(tex));
  mesh.userData.keep = true; // 不參與合併（各自貼圖）
  return mesh;
}

// ───────── 靜態合併：把同材質的網格合成一個，降低 draw call ─────────
export function mergeStatic(root, { cast = true, receive = true } = {}) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const buckets = new Map(), remove = [];
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.userData.keep) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (!g.attributes.normal) g.computeVertexNormals();
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    const key = o.material.uuid;
    if (!buckets.has(key)) buckets.set(key, { m: o.material, g: [] });
    buckets.get(key).g.push(g); remove.push(o);
  });
  for (const o of remove) o.parent.remove(o);
  const out = [];
  for (const { m, g } of buckets.values()) {
    const mesh = new THREE.Mesh(mergeGeometries(g, false), m);
    mesh.castShadow = cast; mesh.receiveShadow = receive; mesh.userData.keep = true;
    root.add(mesh); out.push(mesh);
  }
  return out;
}

// 讓一組合併後的網格可以淡出（玩家走到屋簷下時屋頂變透明）
export function makeFadeable(meshes) {
  for (const m of meshes) {
    const map = m.material.map;
    m.material = patch(m.material.clone());
    m.material.map = map; m.material.transparent = true;
  }
  return meshes;
}

// 世界座標 → 螢幕座標（含彎曲修正），給 DOM 標籤用
const _v = new THREE.Vector3();
export function toScreen(pos, camera, w, h, out) {
  _v.copy(pos).applyMatrix4(camera.matrixWorldInverse);
  const depth = _v.z;
  _v.y -= bend.value * depth * depth;
  _v.applyMatrix4(camera.projectionMatrix);
  out.x = (_v.x * 0.5 + 0.5) * w; out.y = (-_v.y * 0.5 + 0.5) * h;
  out.visible = depth < -0.5 && Math.abs(_v.x) < 1.15 && Math.abs(_v.y) < 1.15;
  out.depth = -depth;
  return out;
}
