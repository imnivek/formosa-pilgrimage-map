// 世界級光影氛圍與神聖視覺特效系統：
// 漸層天空穹頂＋太陽／明月光暈、四時氛圍切換（晨曦／晴晝／暮霞／夜參）、
// 丁達爾聖光柱（God Rays）、裊裊香煙、浮動金光微塵與花瓣、神明賜福聖光陣、心願光球、青瓷動態海面
import * as THREE from 'three';
import { bend } from './gfx.js';

// ───────── 四時氛圍色票（晨曦／晴晝／暮霞／夜參） ─────────
export const MOODS = {
  morning: {
    id: 'morning', label: '晨曦', icon: '🌅',
    zenith: 0x6fb4e8, horizon: 0xffe4be, ground: 0xf4cfa0, fog: 0xf8dec0,
    sunColor: 0xffdfb0, sunInt: 2.35, sunPos: [34, 34, 24],
    hemiSky: 0xfff3de, hemiGnd: 0xa6896d, hemiInt: 1.45,
    envInt: 0.56, lanternInt: 1.4, rayOp: 0.24, moteColor: 0xffe9a8,
    bloomStr: 0.30, bloomThresh: 1.35, exposure: 1.04,
  },
  day: {
    id: 'day', label: '晴晝', icon: '☀️',
    zenith: 0x5ca9e6, horizon: 0xd9f0fc, ground: 0xe8dec6, fog: 0xd5ecfa,
    sunColor: 0xfff4e0, sunInt: 2.25, sunPos: [28, 52, 30],
    hemiSky: 0xfff8ec, hemiGnd: 0x9e8c78, hemiInt: 1.6,
    envInt: 0.52, lanternInt: 0.4, rayOp: 0.16, moteColor: 0xfff4c8,
    bloomStr: 0.24, bloomThresh: 1.55, exposure: 1.0,
  },
  sunset: {
    id: 'sunset', label: '暮霞', icon: '🌇',
    zenith: 0x3b4a82, horizon: 0xff9d66, ground: 0xc97b58, fog: 0xf0a67c,
    sunColor: 0xffa868, sunInt: 2.5, sunPos: [-38, 22, 26],
    hemiSky: 0xffcfb0, hemiGnd: 0x7a5648, hemiInt: 1.25,
    envInt: 0.50, lanternInt: 3.2, rayOp: 0.30, moteColor: 0xffd280,
    bloomStr: 0.38, bloomThresh: 1.15, exposure: 1.05,
  },
  night: {
    id: 'night', label: '夜參', icon: '🏮',
    zenith: 0x0b132b, horizon: 0x24345a, ground: 0x1a1e30, fog: 0x1b2644,
    sunColor: 0xa8c8ff, sunInt: 0.72, sunPos: [-22, 42, -24],
    hemiSky: 0x506a9e, hemiGnd: 0x452d20, hemiInt: 0.88,
    envInt: 0.32, lanternInt: 6.2, rayOp: 0.20, moteColor: 0xffcf6e,
    bloomStr: 0.46, bloomThresh: 0.95, exposure: 1.08,
  },
};
export const MOOD_ORDER = ['morning', 'day', 'sunset', 'night'];

// 依台北時間給出預設氛圍（也可由玩家自由切換）
export function defaultMood() {
  const hr = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', hour12: false }).format(new Date());
  if (hr >= 5 && hr < 10) return 'morning';
  if (hr >= 10 && hr < 16) return 'day';
  if (hr >= 16 && hr < 19) return 'sunset';
  return 'morning'; // 夜間首次進入仍以溫暖晨曦開場，保留震撼與親切感；玩家可隨時切「夜參」
}

// ───────── 漸層天空穹頂＋太陽／明月光暈 ─────────
export function createSkyDome() {
  const geo = new THREE.SphereGeometry(260, 32, 20);
  const uniforms = {
    uZenith: { value: new THREE.Color(MOODS.morning.zenith) },
    uHorizon: { value: new THREE.Color(MOODS.morning.horizon) },
    uGround: { value: new THREE.Color(MOODS.morning.ground) },
    uSunDir: { value: new THREE.Vector3(0.5, 0.5, 0.4).normalize() },
    uSunColor: { value: new THREE.Color(MOODS.morning.sunColor) },
    uTime: { value: 0 },
    uNight: { value: 0 },
  };
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, uniforms,
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 uZenith, uHorizon, uGround, uSunDir, uSunColor;
      uniform float uTime, uNight;
      varying vec3 vDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123); }
      float noise(vec2 p) {
        vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
      }
      void main() {
        vec3 d = normalize(vDir);
        float h = d.y;
        vec3 col = h >= 0.0
          ? mix(uHorizon, uZenith, pow(clamp(h, 0.0, 1.0), 0.58))
          : mix(uHorizon, uGround, pow(clamp(-h * 2.5, 0.0, 1.0), 0.7));
        // 太陽／明月散射光暈
        float sunDot = max(0.0, dot(d, normalize(uSunDir)));
        col += uSunColor * (pow(sunDot, 10.0) * 0.32 + pow(sunDot, 90.0) * 0.65 + smoothstep(0.996, 0.9992, sunDot) * 1.1);
        // 柔和流雲（高空薄雲）
        if (h > 0.04) {
          vec2 uv = d.xz / (h + 0.18) * 1.45 + vec2(uTime * 0.012, uTime * 0.005);
          float c = noise(uv) * 0.6 + noise(uv * 2.3 + 4.1) * 0.4;
          float cloud = smoothstep(0.56, 0.84, c) * smoothstep(0.04, 0.28, h) * (1.0 - smoothstep(0.65, 0.95, h));
          vec3 cloudCol = mix(mix(vec3(1.0, 0.98, 0.95), uSunColor, 0.35), vec3(0.25, 0.32, 0.52), uNight);
          col = mix(col, cloudCol, cloud * (0.48 - uNight * 0.25));
        }
        // 夜空微星
        if (uNight > 0.05 && h > 0.12) {
          vec2 grid = floor(d.xz / (h + 0.05) * 95.0);
          float s = hash(grid);
          if (s > 0.992) {
            float tw = 0.55 + 0.45 * sin(uTime * 2.4 + s * 400.0);
            col += vec3(1.0, 0.95, 0.85) * tw * uNight * smoothstep(0.12, 0.45, h) * 0.95;
          }
        }
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.renderOrder = -10; mesh.frustumCulled = false; mesh.userData.keep = true;
  return { mesh, uniforms };
}

// ───────── 軟光圓形粒子貼圖（共用） ─────────
let _glowTex = null;
function glowTex() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.28, 'rgba(255,246,214,0.85)');
  gr.addColorStop(0.65, 'rgba(255,220,145,0.22)');
  gr.addColorStop(1, 'rgba(255,200,120,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  _glowTex = new THREE.CanvasTexture(c);
  return _glowTex;
}

// ───────── 浮動金光微塵／祈福光點（跟隨玩家周圍漂浮） ─────────
export function createMotes({ count = 110, radius = 26, height = 10, color = 0xffe9a8, size = 0.32 } = {}) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * radius * 2;
    pos[i * 3 + 1] = 0.5 + Math.random() * height;
    pos[i * 3 + 2] = (Math.random() - 0.5) * radius * 2;
    seed[i * 3] = Math.random() * 6.28;
    seed[i * 3 + 1] = 0.35 + Math.random() * 0.85;
    seed[i * 3 + 2] = 0.6 + Math.random() * 0.9;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  const uniforms = {
    uTime: { value: 0 }, uBend: bend, uColor: { value: new THREE.Color(color) },
    uSize: { value: size }, uCenter: { value: new THREE.Vector3() }, uRadius: { value: radius }, uHeight: { value: height }, uOpacity: { value: 0.72 },
  };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms,
    vertexShader: `
      uniform float uTime, uBend, uSize, uRadius, uHeight;
      uniform vec3 uCenter;
      attribute vec3 aSeed;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.45 * aSeed.y + aSeed.x) * 1.1;
        p.z += cos(uTime * 0.38 * aSeed.y + aSeed.x * 1.7) * 1.1;
        p.y = mod(p.y + uTime * 0.24 * aSeed.y, uHeight) + 0.35;
        // 環繞中心無限循環
        vec2 rel = p.xz - uCenter.xz;
        rel = mod(rel + uRadius, uRadius * 2.0) - uRadius;
        vec3 wp = vec3(uCenter.x + rel.x, uCenter.y + p.y, uCenter.z + rel.y);
        vec4 mv = modelViewMatrix * vec4(wp, 1.0);
        mv.y -= uBend * mv.z * mv.z;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(uSize * aSeed.z * (260.0 / max(1.0, -mv.z)), 2.0, 26.0);
        float edge = 1.0 - smoothstep(uRadius * 0.65, uRadius, length(rel));
        float hFade = smoothstep(0.35, 1.4, p.y) * (1.0 - smoothstep(uHeight - 1.5, uHeight, p.y));
        vAlpha = edge * hFade * (0.45 + 0.55 * sin(uTime * 2.1 * aSeed.y + aSeed.x * 3.0));
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity;
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float glow = pow(1.0 - d, 2.2);
        gl_FragColor = vec4(uColor, glow * vAlpha * uOpacity);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.userData.keep = true;
  return { points: pts, uniforms, update(t, cx, cy, cz) { uniforms.uTime.value = t; uniforms.uCenter.value.set(cx, cy, cz); } };
}

// ───────── 丁達爾聖光柱（Volumetric God-Ray Shaft） ─────────
export function createSunbeam({ x = 0, y = 0, z = 0, topR = 1.3, botR = 3.2, height = 13, tiltX = 0.26, tiltZ = -0.18, color = 0xffe7b3, opacity = 0.18 } = {}) {
  const geo = new THREE.CylinderGeometry(topR, botR, height, 24, 1, true);
  geo.translate(0, height / 2, 0);
  const uniforms = { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uTime: { value: 0 }, uBend: bend };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms,
    vertexShader: `
      uniform float uBend;
      varying vec2 vUv; varying vec3 vNormalV, vViewDir;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        mv.y -= uBend * mv.z * mv.z;
        vNormalV = normalize(normalMatrix * normal);
        vViewDir = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: `
      uniform vec3 uColor; uniform float uOpacity, uTime;
      varying vec2 vUv; varying vec3 vNormalV, vViewDir;
      void main() {
        float fres = pow(abs(dot(normalize(vNormalV), normalize(vViewDir))), 1.7);
        float vFade = smoothstep(0.0, 0.22, vUv.y) * (1.0 - smoothstep(0.62, 1.0, vUv.y));
        float shimmer = 0.85 + 0.15 * sin(vUv.x * 18.849 + uTime * 0.55) * sin(vUv.y * 6.28 - uTime * 0.4);
        gl_FragColor = vec4(uColor, fres * vFade * shimmer * uOpacity);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z); mesh.rotation.set(tiltX, 0, tiltZ);
  mesh.renderOrder = 12; mesh.userData.keep = true;
  return { mesh, uniforms, baseOp: opacity };
}

// ───────── 裊裊香煙（從香爐緩緩升起並隨微風搖曳） ─────────
export function createIncenseSmoke(x, y, z, { count = 28, height = 5.5, spread = 0.65, color = 0xf5efe6 } = {}) {
  const pos = new Float32Array(count * 3), seed = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 0.35;
    pos[i * 3 + 1] = (i / count) * height;
    pos[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
    seed[i * 3] = Math.random() * 6.28;
    seed[i * 3 + 1] = 0.65 + Math.random() * 0.55;
    seed[i * 3 + 2] = 0.7 + Math.random() * 0.6;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));
  const uniforms = { uTime: { value: 0 }, uBend: bend, uOrigin: { value: new THREE.Vector3(x, y, z) }, uHeight: { value: height }, uSpread: { value: spread }, uColor: { value: new THREE.Color(color) } };
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms,
    vertexShader: `
      uniform float uTime, uBend, uHeight, uSpread;
      uniform vec3 uOrigin;
      attribute vec3 aSeed;
      varying float vLife;
      void main() {
        float y = mod(position.y + uTime * 0.62 * aSeed.y, uHeight);
        float k = y / uHeight; vLife = k;
        vec3 wp = uOrigin + vec3(
          position.x * (1.0 + k * 2.2) + sin(uTime * 0.9 + k * 4.5 + aSeed.x) * uSpread * k,
          y,
          position.z * (1.0 + k * 2.2) + cos(uTime * 0.75 + k * 3.8 + aSeed.x) * uSpread * k
        );
        vec4 mv = modelViewMatrix * vec4(wp, 1.0);
        mv.y -= uBend * mv.z * mv.z;
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((24.0 + k * 56.0) * aSeed.z * (18.0 / max(2.0, -mv.z)), 4.0, 90.0);
      }`,
    fragmentShader: `
      uniform vec3 uColor; varying float vLife;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float puff = pow(1.0 - d, 1.9);
        float alpha = smoothstep(0.0, 0.16, vLife) * (1.0 - smoothstep(0.45, 1.0, vLife)) * 0.20;
        gl_FragColor = vec4(uColor, puff * alpha);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false; pts.userData.keep = true;
  return { points: pts, update(t) { uniforms.uTime.value = t; } };
}

// ───────── 神明賜福聖光演出（三拜圓滿時在神像周圍綻放金色蓮華光環與上昇光點） ─────────
export function spawnBlessingAura(sc, targetPos, scale = 1.6) {
  const grp = new THREE.Group();
  grp.position.copy(targetPos);
  grp.userData.keep = true;

  // 1. 擴散的金色光環（水平＋神像背後光輪）
  const ringMat = new THREE.MeshBasicMaterial({ color: 0xffdf7a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const haloMat = new THREE.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.45 * scale, 0.62 * scale, 48), ringMat);
  ring.rotation.x = -Math.PI / 2; ring.position.y = -0.55 * scale;
  const halo = new THREE.Mesh(new THREE.RingGeometry(0.65 * scale, 0.92 * scale, 48), haloMat);
  halo.position.z = -0.35;
  grp.add(ring, halo);

  // 2. 螺旋上升的賜福金光粒子
  const N = 64, pos = new Float32Array(N * 3), ang = [], rad = [], spd = [];
  for (let i = 0; i < N; i++) {
    const a = (i / N) * Math.PI * 2 + Math.random() * 0.4, r = (0.35 + Math.random() * 0.95) * scale;
    ang.push(a); rad.push(r); spd.push(0.65 + Math.random() * 0.9);
    pos[i * 3] = Math.cos(a) * r; pos[i * 3 + 1] = -0.7 * scale + Math.random() * 0.5; pos[i * 3 + 2] = Math.sin(a) * r;
  }
  const pGeo = new THREE.BufferGeometry(); pGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const pMat = new THREE.PointsMaterial({ color: 0xffe58f, map: glowTex(), size: 0.42 * scale, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const pts = new THREE.Points(pGeo, pMat);
  grp.add(pts);

  // 3. 瞬間柔和暖金點光
  const light = new THREE.PointLight(0xffd97d, 0, 14, 1.5);
  grp.add(light);

  sc.scene.add(grp);
  let t = 0; const dur = 3.8;
  sc.tick((dt) => {
    t += dt; const k = Math.min(1, t / dur);
    const easeOut = 1 - (1 - k) ** 3;
    const fade = k < 0.2 ? k / 0.2 : 1 - Math.max(0, (k - 0.52) / 0.48);
    ring.scale.setScalar(0.5 + easeOut * 2.3); ringMat.opacity = fade * 0.72;
    halo.scale.setScalar(0.65 + easeOut * 1.45); halo.rotation.z = t * 0.6; haloMat.opacity = fade * 0.68;
    halo.lookAt(sc.camera.position);
    light.intensity = Math.sin(k * Math.PI) * 9.5;
    pMat.opacity = fade * 0.95;
    const arr = pGeo.attributes.position.array;
    for (let i = 0; i < N; i++) {
      const a = ang[i] + t * (1.2 + spd[i] * 0.5);
      const r = rad[i] * (1 + k * 0.55);
      arr[i * 3] = Math.cos(a) * r;
      arr[i * 3 + 1] += dt * (0.9 + spd[i] * 0.75);
      arr[i * 3 + 2] = Math.sin(a) * r;
    }
    pGeo.attributes.position.needsUpdate = true;
    if (k < 1) return false;
    sc.scene.remove(grp);
    ring.geometry.dispose(); ringMat.dispose(); halo.geometry.dispose(); haloMat.dispose(); pGeo.dispose(); pMat.dispose();
    return true;
  });
}

// ───────── 心願光球（信眾祈願時，一縷金光從雙手升起飛向神明） ─────────
export function spawnPrayerOrb(sc, fromPos, toPos) {
  const mat = new THREE.SpriteMaterial({ map: glowTex(), color: 0xffdf7a, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
  const orb = new THREE.Sprite(mat); orb.scale.setScalar(0.68); orb.position.copy(fromPos); orb.userData.keep = true;
  const light = new THREE.PointLight(0xffd26a, 2.8, 7, 1.6); orb.add(light);
  sc.scene.add(orb);
  const mid = fromPos.clone().lerp(toPos, 0.5); mid.y += 1.45;
  let t = 0; const dur = 1.45;
  sc.tick((dt) => {
    t += dt; const k = Math.min(1, t / dur);
    const e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    // 二次貝茲弧線
    const u = 1 - e;
    orb.position.set(
      u * u * fromPos.x + 2 * u * e * mid.x + e * e * toPos.x + Math.sin(t * 9) * 0.06,
      u * u * fromPos.y + 2 * u * e * mid.y + e * e * toPos.y,
      u * u * fromPos.z + 2 * u * e * mid.z + e * e * toPos.z,
    );
    const s = 0.45 + Math.sin(k * Math.PI) * 0.55;
    orb.scale.setScalar(s); mat.opacity = k > 0.8 ? (1 - k) * 5 : 0.95; light.intensity = 2.6 * (1 - k * 0.6);
    if (k < 1) return false;
    sc.scene.remove(orb); mat.dispose();
    return true;
  });
}

// ───────── 腳步微塵（走路時腳邊輕柔揚起的微小光塵） ─────────
let _puffMat = null;
export function spawnFootstepPuff(sc, x, y, z) {
  _puffMat ||= new THREE.SpriteMaterial({ map: glowTex(), color: 0xf7ecd6, transparent: true, opacity: 0.45, depthWrite: false });
  const sp = new THREE.Sprite(_puffMat.clone());
  sp.position.set(x + (Math.random() - 0.5) * 0.25, y + 0.08, z + (Math.random() - 0.5) * 0.25);
  sp.scale.setScalar(0.24); sp.userData.keep = true;
  sc.scene.add(sp);
  let t = 0;
  sc.tick((dt) => {
    t += dt; const k = t / 0.42;
    sp.position.y += dt * 0.35; sp.scale.setScalar(0.24 + k * 0.34); sp.material.opacity = Math.max(0, 0.38 * (1 - k));
    if (k < 1) return false;
    sc.scene.remove(sp); sp.material.dispose();
    return true;
  });
}

// ───────── 青瓷動態海面（寶島地圖專用） ─────────
export function createOcean() {
  const geo = new THREE.PlaneGeometry(600, 600, 1, 1);
  geo.rotateX(-Math.PI / 2);
  const uniforms = {
    uTime: { value: 0 },
    uDeep: { value: new THREE.Color(0x3ca9b8) },
    uShallow: { value: new THREE.Color(0x78dcd8) },
    uSun: { value: new THREE.Color(0xfff4d6) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: `
      uniform float uTime; uniform vec3 uDeep, uShallow, uSun;
      varying vec3 vWorld;
      void main() {
        vec2 p = vWorld.xz * 0.22;
        float w1 = sin(p.x * 1.4 + uTime * 1.15 + sin(p.y * 0.9 + uTime * 0.7));
        float w2 = cos(p.y * 1.6 - uTime * 0.95 + cos(p.x * 1.1 - uTime * 0.6));
        float wave = (w1 + w2) * 0.25 + 0.5;
        float dist = length(vWorld.xz * vec2(1.0, 0.55));
        float coastal = 1.0 - smoothstep(6.0, 32.0, dist);
        vec3 col = mix(uDeep, uShallow, clamp(coastal * 0.72 + wave * 0.28, 0.0, 1.0));
        // 陽光在水面上的細碎波光
        float sparkle = pow(max(0.0, sin(p.x * 3.8 + uTime * 1.8) * cos(p.y * 3.4 - uTime * 1.4)), 10.0);
        col += uSun * sparkle * 0.26 * (0.4 + coastal * 0.6);
        // 遠景柔淡融入地平線
        float fogK = smoothstep(75.0, 210.0, length(vWorld.xz));
        col = mix(col, vec3(0.68, 0.90, 0.97), fogK);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -0.3; mesh.receiveShadow = true; mesh.userData.keep = true;
  return { mesh, update(t) { uniforms.uTime.value = t; } };
}
