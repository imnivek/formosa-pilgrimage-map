// 神民模型：載入 Blender 產出的 glTF（public/models），提供可動的信眾、神像與 3D 道具
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { patch, bend } from './gfx.js';
import { LOOKS, DEFAULT_LOOK } from './data.js';

const BASE = 'models/';
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map(), pending = new Map();
export let manifest = {};
// 網址加 ?classic 時一律用 Blender 產生器的原始模型；否則清單裡有 <名稱>_tripo 的就用 Tripo 圖轉 3D 的版本
export const CLASSIC = new URLSearchParams(location.search).has('classic');
export const variant = (name) => (!CLASSIC && manifest[`${name}_tripo`] ? `${name}_tripo` : name);
let env = null;

// 攝影棚環境光：讓金屬與釉面有反射（只影響 PBR 材質，原本的建築材質不受影響）
// 自己搭一個棚：暖灰牆面＋幾面大柔光箱，公仔表面才會出現乾淨的長條高光（神像大多面向 +z）
function studio() {
  const s = new THREE.Scene(), box = new THREE.BoxGeometry(1, 1, 1);
  const wall = (color, k, sx, sy, sz, x, y, z) => { const m = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide })); m.material.color.multiplyScalar(k); m.scale.set(sx, sy, sz); m.position.set(x, y, z); s.add(m); return m; };
  wall(0xb9b0a6, 0.55, 40, 0.1, 40, 0, 12, 0);     // 天花
  wall(0xa8876a, 0.42, 40, 0.1, 40, 0, -8, 0);     // 地面（偏暖，下巴與衣襬會帶一點暖色反光）
  wall(0x9c948c, 0.5, 40, 20, 0.1, 0, 2, -20); wall(0xa39b93, 0.5, 40, 20, 0.1, 0, 2, 20);
  wall(0x9c948c, 0.5, 0.1, 20, 40, -20, 2, 0); wall(0x9c948c, 0.5, 0.1, 20, 40, 20, 2, 0);
  wall(0xfff6ea, 9, 15, 9, 0.1, -9, 8.5, 16).lookAt(0, 0, 0);     // 主光：左前上方的大柔光箱
  wall(0xeaf2ff, 3.2, 8, 12, 0.1, 15, 4, 9).lookAt(0, 0, 0);       // 補光：右前方，偏冷
  wall(0xffe2b8, 7, 4, 13, 0.1, 13, 6, -14).lookAt(0, 0, 0);       // 輪廓光：右後方的暖色長條
  wall(0xffe9cf, 6, 4, 13, 0.1, -14, 6, -13).lookAt(0, 0, 0);      // 輪廓光：左後方
  wall(0xffffff, 6, 12, 0.1, 6, 0, 11.5, 2);                       // 頂光
  return s;
}
export function initEnv(renderer) {
  const pm = new THREE.PMREMGenerator(renderer), sc = studio();
  env = pm.fromScene(sc, 0.03).texture; pm.dispose();
  sc.traverse((o) => { if (o.isMesh) o.material.dispose(); });
  return env;
}
export function applyEnv(scene, intensity = 0.5) { scene.environment = env; scene.environmentIntensity = intensity; }

// 神民的材質：搪膠公仔的釉面清漆層＋邊緣透光（外緣帶一圈柔亮，像光從側面透進來），並套用滾筒世界彎曲
const rim = { value: 0.3 };
export function glaze(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBend = bend; sh.uniforms.uRim = rim;
    sh.vertexShader = 'uniform float uBend;\n' + sh.vertexShader.replace('#include <project_vertex>',
      '#include <project_vertex>\n mvPosition.y -= uBend * mvPosition.z * mvPosition.z;\n gl_Position = projectionMatrix * mvPosition;');
    sh.fragmentShader = 'uniform float uRim;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n { float rimK = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ); rimK = rimK * rimK * rimK;\n'
      + '   totalEmissiveRadiance += mix( diffuseColor.rgb, vec3( 1.0, 0.94, 0.86 ), 0.3 ) * rimK * uRim * ( 1.0 - 0.7 * metalnessFactor ); }');
  };
  return m;
}
function toGlaze(src) {
  const m = new THREE.MeshPhysicalMaterial();
  THREE.MeshStandardMaterial.prototype.copy.call(m, src);
  m.clearcoat = 0.75; m.clearcoatRoughness = 0.14;
  return glaze(m);
}

function prep(gltf) {
  const made = new Map();
  gltf.scene.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.receiveShadow = false; o.userData.keep = true; o.frustumCulled = !o.isSkinnedMesh;
    const m = o.material;
    for (const t of [m.map, m.roughnessMap, m.metalnessMap]) if (t && (t.image?.width ?? 0) <= 128) { t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; }
    if (!made.has(m)) made.set(m, toGlaze(m));
    o.material = made.get(m);
  });
  // 背光由程式持續慢轉，不放在動作片段裡（避免切換動作時跳一下）
  for (const c of gltf.animations) c.tracks = c.tracks.filter((t) => !t.name.startsWith('halo.'));
  return gltf;
}
export function load(name) {
  if (cache.has(name)) return Promise.resolve(cache.get(name));
  if (!pending.has(name)) pending.set(name, loader.loadAsync(`${BASE}${name}.glb`).then((g) => { cache.set(name, prep(g)); return cache.get(name); }));
  return pending.get(name);
}
export async function preload(names) {
  if (!Object.keys(manifest).length) manifest = await fetch(`${BASE}manifest.json`).then((r) => r.json()).catch(() => ({}));
  // 道具兩版都載（新版沒有的品項退回原版）；kit 只有新版，?classic 時不載
  const list = new Set();
  for (const n of names) { if (n === 'kit') { if (variant(n) !== n) list.add(variant(n)); continue; } list.add(variant(n)); if (n === 'props') list.add(n); }
  await Promise.all([...list].map(load));
}
export const has = (name) => cache.has(name);

// ───────── 道具 ─────────
export function prop(name, scale = 1) {
  const src = cache.get(variant('props'))?.scene.getObjectByName(name) || cache.get('props')?.scene.getObjectByName(name);
  const g = new THREE.Group();
  if (src) { const m = src.clone(); m.position.set(0, 0, 0); m.userData.keep = true; g.add(m); }
  g.scale.setScalar(scale);
  return g;
}

// ───────── 場景單品（新畫風的擺設、構件、地圖元素、家具） ─────────
// 每件底部中心在原點。fit：{ h } 指定高度、{ w } 指定寬度、{ d } 指定深度、{ size } 指定最長邊
// 沒有這件（或 ?classic）時回傳 null，呼叫端退回原本用程式拼的造型
// recolor(material, key, fn)：把貼圖逐像素改色後回傳新材質（例如紅燈籠改成金黃燈籠），同一 key 只做一次
const recolored = new Map();
export function recolor(m, key, fn) {
  const id = m.uuid + key;
  if (!recolored.has(id)) {
    const img = m.map.image, cv = document.createElement('canvas'); cv.width = img.width; cv.height = img.height;
    const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, cv.width, cv.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const c = fn(a[i], a[i + 1], a[i + 2]); if (c) { a[i] = c[0]; a[i + 1] = c[1]; a[i + 2] = c[2]; } }
    g.putImageData(d, 0, 0);
    const t = new THREE.CanvasTexture(cv), o = m.map;
    t.flipY = o.flipY; t.colorSpace = o.colorSpace; t.wrapS = o.wrapS; t.wrapT = o.wrapT; t.channel = o.channel; t.anisotropy = o.anisotropy;
    const c = m.clone(); c.map = t; if (m.emissiveMap === o) c.emissiveMap = t; glaze(c); recolored.set(id, c);
  }
  return recolored.get(id);
}
export function kit(name, fit = {}) {
  const key = variant('kit'), dim = key !== 'kit' && manifest[key]?.items?.[name];
  const src = dim && cache.get(key)?.scene.getObjectByName(name);
  if (!src) return null;
  const s = fit.h != null ? fit.h / dim[1] : fit.w != null ? fit.w / dim[0] : fit.d != null ? fit.d / dim[2] : (fit.size ?? 1);
  const g = new THREE.Group(), m = src.clone();
  // 預設不標 keep：放進靜態場景後會被 mergeStatic 併成同材質一個網格（幾十個燈籠、盆花只算一次繪製）；會動或會淡出的傳 fit.keep
  m.position.set(0, 0, 0); m.traverse((o) => { o.userData.keep = !!fit.keep; });
  g.add(m); g.scale.setScalar(s);
  g.userData.dim = dim.map((v) => v * s);   // 實際寬、高、深
  return g;
}

// ───────── 信眾：色票貼圖換色 ─────────
const hexN = (s) => new THREE.Color(s);
const pick = (arr, i) => arr[((i | 0) % arr.length + arr.length) % arr.length];
const matCache = new Map();
function pilgrimMaterial(look) {
  const key = [look.skin, look.hairColor, look.top].join(',');
  if (matCache.has(key)) return matCache.get(key);
  const src = cache.get(variant('pilgrim')), pal = manifest.pilgrim?.palette || {};
  let base = null; src.scene.traverse((o) => { if (o.isMesh && !base) base = o.material; });
  if (variant('pilgrim') !== 'pilgrim') { matCache.set(key, base); return base; }   // Tripo 版是整張貼圖，不走色票換色
  const img = base.map.image, n = img.width, px = n / 8;
  const cv = document.createElement('canvas'); cv.width = cv.height = n;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const paint = (slot, color) => { const i = pal[slot]; if (i == null) return; g.fillStyle = '#' + color.getHexString(); g.fillRect((i % 8) * px, Math.floor(i / 8) * px, px, px); };
  const skin = hexN(pick(LOOKS.skin, look.skin)), hair = hexN(pick(LOOKS.hairColor, look.hairColor)), top = hexN(pick(LOOKS.top, look.top));
  paint('skin', skin); paint('skin2', skin.clone().lerp(hexN('#e8785a'), 0.3)); paint('blush', skin.clone().lerp(hexN('#ff6f7d'), 0.55));
  paint('hair', hair); paint('brow', hair.clone().multiplyScalar(0.85)); paint('top', top); paint('top2', top.clone().multiplyScalar(0.8));
  const tex = new THREE.CanvasTexture(cv);
  tex.flipY = false; tex.colorSpace = THREE.SRGBColorSpace; tex.magFilter = tex.minFilter = THREE.NearestFilter; tex.generateMipmaps = false;
  const m = glaze(base.clone()); m.map = tex;
  matCache.set(key, m); return m;
}

// ───────── 信眾（新畫風）：頭與身體各有自己的貼圖，膚色、髮色、帽T顏色用逐像素換色 ─────────
export const outfits = () => (variant('pilgrim') !== 'pilgrim' ? manifest[variant('pilgrim')]?.outfits || 1 : 1);
const SKIN0 = hexN(LOOKS.skin[0]);
function tripoMaterial(base, part, look) {
  const skinI = ((look.skin | 0) % LOOKS.skin.length + LOOKS.skin.length) % LOOKS.skin.length;
  const hairI = part === 'head' ? ((look.hairColor | 0) % LOOKS.hairColor.length + LOOKS.hairColor.length) % LOOKS.hairColor.length : 0;
  const topI = part === 'top' ? ((look.top | 0) % LOOKS.top.length + LOOKS.top.length) % LOOKS.top.length : 0;
  if (part === 'hat' || (!skinI && !hairI && !topI) || !base.map?.image) return base;
  const sk = hexN(LOOKS.skin[skinI]);
  const hc = hexN(LOOKS.hairColor[hairI]), tc = hexN(LOOKS.top[topI]);
  const srgb = (c) => { const o = c.clone().convertLinearToSRGB(); return [o.r * 255, o.g * 255, o.b * 255]; };
  const H = srgb(hc), T = srgb(tc), S = srgb(sk), S0 = srgb(SKIN0), kS = [S[0] / S0[0], S[1] / S0[1], S[2] / S0[2]];
  return recolor(base, `p${skinI},${hairI},${topI}`, (r, g, b) => {
    if (skinI && r > 165 && g > 0.6 * r && g < 0.93 * r && b > 0.48 * r && b < 0.88 * r) return [r * kS[0], g * kS[1], b * kS[2]];                // 膚色（含腮紅）
    if (hairI && r < 165 && r > g && g >= b * 0.95 && r - b > 26 && g > 0.36 * r && g < 0.74 * r) { const k = (r * 0.5 + g * 0.35 + b * 0.15) / 62; return [Math.min(255, H[0] * k), Math.min(255, H[1] * k), Math.min(255, H[2] * k)]; }   // 頭髮、眉毛與眼珠
    if (topI && r > 80 && g < 0.42 * r && b < 0.45 * r) { const k = r / 200; return [Math.min(255, T[0] * k), Math.min(255, T[1] * k), Math.min(255, T[2] * k)]; }   // 帽T的紅色
    return null;
  });
}

// 動作狀態機：上半身、下半身各一層。整身動作＝兩層同時播同一段；
// 跪著或坐著時下半身維持姿勢，上半身可以另外合十、敲木魚、擲筊。
const LOWER = /^(root|hips|leg_|shin_)/;
const subCache = new Map();
function sub(clip, part) {
  const key = clip.uuid + part;
  if (!subCache.has(key)) subCache.set(key, new THREE.AnimationClip(`${clip.name}@${part}`, clip.duration, clip.tracks.filter((t) => LOWER.test(t.name) === (part === 'lower'))));
  return subCache.get(key);
}
function animator(root, clips) {
  const mixer = new THREE.AnimationMixer(root), byName = {};
  for (const c of clips) byName[c.name] = c;
  const layer = (part) => {
    const L = { cur: null, shot: null, hold: false, done: null };
    L.fade = (name, t = 0.18, loop = true, speed = 1, repeat = 1) => {
      const clip = byName[name]; if (!clip) return null;
      const a = mixer.clipAction(sub(clip, part));
      if (L.cur === a && loop) return a;
      a.reset(); a.setLoop(loop || repeat > 1 ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : repeat); a.clampWhenFinished = !loop; a.timeScale = speed; a.setEffectiveWeight(1);
      if (L.cur && L.cur !== a) a.crossFadeFrom(L.cur, t, false);
      a.play(); L.cur = a; return a;
    };
    return L;
  };
  const up = layer('upper'), lo = layer('lower');
  mixer.addEventListener('finished', (e) => {
    for (const L of [up, lo]) if (e.action === L.shot) { const cb = L.done; L.done = null; if (!L.hold) L.shot = null; cb?.(); }
  });
  return {
    mixer, has: (n) => !!byName[n], clip: (n) => byName[n], add(c) { byName[c.name] = c; },
    // 設定底層循環動作（沒有單次動作在播時才生效）
    base(upper, lower = upper, t) { if (!up.shot) up.fade(upper, t); if (!lo.shot) lo.fade(lower, t); },
    // 播單次動作。o.layer：'both'（預設）或 'upper'；o.hold 停在最後一格直到 release()；o.repeat 重複次數
    play(name, o = {}) {
      const ls = o.layer === 'upper' ? [up] : [up, lo]; let fired = false;
      ls.forEach((L, i) => {
        const a = L.fade(name, o.fade ?? 0.14, false, o.speed ?? 1, o.repeat ?? 1);
        if (!a) { if (!fired) { fired = true; o.then?.(); } return; }
        const prev = L.done; L.done = null; prev?.();   // 前一個動作被打斷：仍然回報完成，避免流程卡住
        L.shot = a; L.hold = !!o.hold; L.done = i === 0 ? (o.then || null) : null;
      });
    },
    release() { for (const L of [up, lo]) { const cb = L.done; L.shot = L.done = null; L.hold = false; cb?.(); } },
    get busy() { return !!up.shot; },
    update(dt) { mixer.update(dt); },
  };
}

// 取一段動作的第一格做成靜止姿勢（模型裡還沒有對應的循環動作時當替代）
const hold0 = (name, clip) => new THREE.AnimationClip(name, 1, clip.tracks.map((t) => { const n = t.getValueSize(), v = Array.from(t.values.slice(0, n)); return new t.constructor(t.name, [0, 1], [...v, ...v]); }));
// 把道具轉成「掛著」的方向：環圈立起來、穗子朝下、圈的最高點在原點（念珠原本是斜躺著的）
const DOWN = new THREE.Vector3(0, -1, 0), _p = new THREE.Vector3(), _q = new THREE.Vector3(), _w = new THREE.Vector3();
function hangRig(obj) {
  const pts = []; obj.updateMatrixWorld(true);
  obj.traverse((o) => { const a = o.geometry?.attributes?.position; if (!a) return; for (let i = 0; i < a.count; i += 3) pts.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld)); });
  const g = new THREE.Group(); g.add(obj); if (pts.length < 8) return g;
  let my = 0, mz = 0; for (const v of pts) { my += v.y; mz += v.z; } my /= pts.length; mz /= pts.length;
  let syy = 0, szz = 0, syz = 0; for (const v of pts) { const y = v.y - my, z = v.z - mz; syy += y * y; szz += z * z; syz += y * z; }
  const a = 0.5 * Math.atan2(2 * syz, szz - syy), uy = Math.sin(a), uz = Math.cos(a);   // 圈面在 yz 平面上的主軸方向
  let lo = 0, hi = 0; for (const v of pts) { const t = (v.y - my) * uy + (v.z - mz) * uz; lo = Math.min(lo, t); hi = Math.max(hi, t); }
  const sgn = hi > -lo ? 1 : -1, top = sgn > 0 ? -lo : hi;   // 伸得比較遠的那一端是穗子，另一端是圈頂
  obj.position.set(0, -my, -mz);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, uy * sgn, uz * sgn), DOWN);
  const out = new THREE.Group(); g.position.y = -top * obj.scale.x; out.add(g); return out;
}

let xrayMat = null;
export function makePilgrim(lookIn = {}) {
  const look = { ...DEFAULT_LOOK, ...lookIn }, src = cache.get(variant('pilgrim'));
  const root = SkeletonUtils.clone(src.scene), group = new THREE.Group(); group.add(root);
  const tripo = variant('pilgrim') !== 'pilgrim', info = manifest[variant('pilgrim')] || {};
  const nHair = tripo ? info.hair || 1 : 5, nOut = tripo ? info.outfits || 1 : 1;
  const m = pilgrimMaterial(look), hair = ((look.hair | 0) % nHair + nHair) % nHair, hat = ((look.hat | 0) % 3 + 3) % 3, outfit = ((look.outfit | 0) % nOut + nOut) % nOut;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const nm = o.name;
    o.frustumCulled = false; o.castShadow = true; o.userData.keep = true;
    if (nm.startsWith('hair_')) o.visible = nm === `hair_${hair}`;
    if (nm.startsWith('hat_')) o.visible = nm === `hat_${hat}`;
    if (nm.startsWith('body_')) o.visible = nm === `body_${outfit}`;
    if (!tripo) o.material = m;
    else if (o.visible) o.material = tripoMaterial(o.material, nm.startsWith('hair_') ? 'head' : nm.startsWith('hat_') ? 'hat' : nm === 'body_0' ? 'top' : 'body', look);
  });
  const an = animator(root, src.animations);
  if (!an.has('chant') && an.has('knock')) an.add(hold0('chant', an.clip('knock')));
  let stance = 'stand', upper = null;   // stand｜kneel｜sit；upper：坐姿時上半身的底層動作
  const dangles = [];
  const ghosts = [];
  const bones = { L: root.getObjectByName('hand_L'), R: root.getObjectByName('hand_R'), head: root.getObjectByName('head') };
  const api = {
    group, look, bones,
    update(dt, moving, praying) {
      if (stance === 'stand') { const b = moving ? 'walk' : praying ? 'pray' : 'idle'; an.base(b, b); }
      else an.base(stance === 'sit' && !praying ? (upper || 'sit') : stance === 'sit' ? 'pray' : 'kneel', stance);
      an.update(dt);
      for (const d of dangles) d.update(dt);
    },
    // 禮拜：站著是合十鞠躬，跪著是叩首
    bow(then) { an.play(stance === 'kneel' ? 'kowtow' : 'bow', { then }); },
    // 播放動作；跪／坐時預設只動上半身
    play(name, o = {}) { an.play(name, { layer: stance === 'stand' ? 'both' : 'upper', ...o }); },
    release() { an.release(); },
    get busy() { return an.busy; },
    kneel(on, then) {
      if (on && stance !== 'kneel') { an.release(); an.play('kneel_in', { then: () => { stance = 'kneel'; then?.(); } }); }
      else if (!on && stance === 'kneel') { stance = 'stand'; an.release(); an.play('kneel_out', { then }); } else then?.();
    },
    // 坐下／起身：模型裡有過場動作就播，沒有就直接換姿勢
    sit(on, then) {
      if (on && stance !== 'sit') { an.release(); if (an.has('sit_in')) an.play('sit_in', { then: () => { stance = 'sit'; then?.(); } }); else { stance = 'sit'; then?.(); } }
      else if (!on && stance === 'sit') { stance = 'stand'; upper = null; an.release(); if (an.has('sit_out')) an.play('sit_out', { fade: 0.1, then }); else then?.(); }
      else then?.();
    },
    // 坐姿時上半身的底層動作（念佛時是 chant：左手立掌、右手持槌）；null＝雙手放腿上
    setUpper(name) { upper = name && an.has(name) ? name : null; },
    has: (n) => an.has(n),
    // 直接設定姿勢（同步其他信眾時用，不播過場）
    setStance(s) { if (stance !== s) { stance = s; upper = null; an.release(); } },
    wake(then) { stance = 'stand'; an.play('wake', { fade: 0, then }); },
    get stance() { return stance; },
    // 把道具掛到手上（座標為手腕的世界軸向偏移）
    hold(side, obj, x = 0, y = -0.08, z = 0.05) { obj.parent?.remove(obj); obj.position.set(x, y, z); obj.rotation.set(0, 0, 0); bones[side].add(obj); return obj; },
    handPos(side, out = new THREE.Vector3()) { return bones[side].getWorldPosition(out); },
    // 掛在手上、受重力垂下的道具（念珠）：只跟著手的位置走，不跟著手腕轉，手一動會輕輕擺盪再停下來。
    // 回傳 { group, remove() }；x、y、z 是相對手腕的偏移（角色座標：x 左、y 上、z 前）
    dangle(side, obj, o = {}) {
      const pivot = hangRig(obj), bob = new THREE.Vector3(), vel = new THREE.Vector3(), L = o.len ?? 0.22; let init = false;
      pivot.traverse((c) => { c.userData.keep = true; }); group.add(pivot);
      const d = { group: pivot,
        update(dt) {
          bones[side].updateWorldMatrix(true, false);
          group.worldToLocal(_p.setFromMatrixPosition(bones[side].matrixWorld)); _p.x += o.x || 0; _p.y += o.y || 0; _p.z += o.z || 0;
          _q.copy(_p); _q.y -= L;
          if (!init) { bob.copy(_q); init = true; }
          const k = Math.min(dt, 0.034);
          vel.addScaledVector(_w.copy(_q).sub(bob), 80 * k); vel.multiplyScalar(Math.exp(-7 * k)); bob.addScaledVector(vel, k);
          _w.copy(bob).sub(_p); if (_w.y > -0.05) _w.y = -0.05; _w.normalize();
          pivot.position.copy(_p); pivot.quaternion.setFromUnitVectors(DOWN, _w);
        },
        remove() { const i = dangles.indexOf(d); if (i >= 0) dangles.splice(i, 1); group.remove(pivot); } };
      dangles.push(d); return d;
    },
    // 透視輪廓：角色被柱子、牆、供桌擋住時，仍看得到一個淡淡的剪影（只給玩家自己用）
    // 坐在蒲團上時腿本來就陷在墊子裡，輪廓會透出來變成一塊白影，所以修行時關掉
    xrayOn(on) { if (ghosts.length && ghosts[0].visible !== on) for (const g of ghosts) g.visible = on; },
    xray() {
      xrayMat ||= patch(new THREE.MeshBasicMaterial({ color: 0xfff3d6, transparent: true, opacity: 0.55, depthFunc: THREE.GreaterDepth, depthWrite: false,
        stencilWrite: true, stencilRef: 1, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp }));
      // 自己的身體改到場景之後才畫，並在「真的畫出來」的像素記上模板 1；輪廓只畫在沒記到的地方，就不會疊在自己身上
      // 新畫風的頭、身體、帽子各用各的貼圖，所以要逐個材質各做一份
      const owns = new Map(), ownOf = (src) => {
        if (!owns.has(src)) { const w = glaze(src.clone()); w.transparent = true; w.stencilWrite = true; w.stencilRef = 1; w.stencilFunc = THREE.AlwaysStencilFunc; w.stencilZPass = THREE.ReplaceStencilOp; owns.set(src, w); }
        return owns.get(src);
      };
      const list = []; root.traverse((o) => { if (o.isMesh && !o.userData.xr && o.visible) { o.material = ownOf(tripo ? o.material : m); o.renderOrder = 50; list.push(o); } });
      for (const o of list) {
        const g = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, xrayMat) : new THREE.Mesh(o.geometry, xrayMat);
        if (o.isSkinnedMesh) g.bind(o.skeleton, o.bindMatrix);
        g.position.copy(o.position); g.quaternion.copy(o.quaternion); g.scale.copy(o.scale);
        g.frustumCulled = false; g.renderOrder = 60; g.userData.xr = g.userData.keep = true; o.parent.add(g); ghosts.push(g);
      }
      return api;
    },
  };
  an.base('idle', 'idle', 0);
  return api;
}

// ───────── 神像 ─────────
const live = new Set();
export function makeDeity(kind, scale = 1) {
  const group = new THREE.Group(); group.scale.setScalar(scale);
  const h = { group, an: null, halo: null, root: null, rigid: false, blessT: 0, t: Math.random() * 10, bless() { if (this.rigid) this.blessT = 1.6; else this.an?.play('bless'); } };
  group.userData.deity = h;
  load(has(kind) || manifest[kind] ? kind : 'wangye').then((src) => {
    const root = SkeletonUtils.clone(src.scene);
    root.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.userData.keep = true; } });
    group.add(root); h.root = root; h.rigid = !src.animations.length; h.an = animator(root, src.animations); h.an.base('idle', 'idle', 0); h.halo = root.getObjectByName('halo');
    live.add(h);
  });
  return h;
}
// 每幀更新目前場景中的神像（呼吸、背光慢轉）
export function tickDeities(dt, scene) {
  for (const h of live) {
    let p = h.group; while (p.parent) p = p.parent;
    if (p !== scene) continue;
    h.t += dt; h.an.base('idle', 'idle'); h.an.update(dt);
    if (h.halo) h.halo.rotation.z = h.t * 0.35;
    if (h.rigid) {   // 一體成形模型：緩慢起伏當呼吸；賜福時向前微傾再回正
      const b = Math.sin(h.t * 1.6) * 0.006; h.root.scale.set(1 - b * 0.5, 1 + b, 1 - b * 0.5);
      if (h.blessT > 0) { h.blessT = Math.max(0, h.blessT - dt); const k = Math.sin((1 - h.blessT / 1.6) * Math.PI); h.root.rotation.x = k * 0.14; h.root.position.y = k * 0.05; }
    }
  }
}
export function staticModel(name, scale = 1) {
  const g = new THREE.Group(); g.scale.setScalar(scale);
  load(name).then((src) => { const c = src.scene.clone(); c.traverse((o) => { if (o.isMesh) o.userData.keep = true; }); g.add(c); });
  return g;
}
