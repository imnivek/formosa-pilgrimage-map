// Q 版信眾角色：外觀組裝 + 走路／合十參拜動畫
import * as THREE from 'three';
import { mat, box, cyl, ball, cone, add } from './gfx.js';
import { LOOKS, DEFAULT_LOOK } from './data.js';

const hex = (s) => parseInt(s.slice(1), 16);
const pick = (arr, i) => arr[((i | 0) % arr.length + arr.length) % arr.length];

export function buildCharacter(lookIn = {}) {
  const look = { ...DEFAULT_LOOK, ...lookIn };
  const skin = mat(hex(pick(LOOKS.skin, look.skin)));
  const hairM = mat(hex(pick(LOOKS.hairColor, look.hairColor)));
  const top = mat(hex(pick(LOOKS.top, look.top)));
  const pants = mat(0x4a5568), shoe = mat(0x3a2f2a), dark = mat(0x2a2422), blush = mat(0xff9d9d);

  const root = new THREE.Group();
  // 腿
  const legs = [-1, 1].map((s) => {
    const pivot = new THREE.Group(); pivot.position.set(0.14 * s, 0.34, 0);
    add(pivot, cyl(0.1, 0.09, 0.3, pants, 0, -0.15, 0, 8), ball(0.11, shoe, 0, -0.3, 0.04, 1, 0.6, 1.4, 8));
    root.add(pivot); return pivot;
  });
  // 上半身（鞠躬時整個前傾）
  const upper = new THREE.Group(); upper.position.y = 0.32; root.add(upper);
  add(upper, cyl(0.2, 0.31, 0.52, top, 0, 0.27, 0, 12), ball(0.2, top, 0, 0.5, 0, 1, 0.5, 1, 10));
  // 平安符
  add(upper, box(0.1, 0.13, 0.02, mat(0xc0392b), 0, 0.32, 0.27), box(0.06, 0.04, 0.025, mat(0xf0c040, { emissive: 0x5a3d00 }), 0, 0.33, 0.275));
  const arms = [-1, 1].map((s) => {
    const pivot = new THREE.Group(); pivot.position.set(0.27 * s, 0.47, 0);
    add(pivot, cyl(0.075, 0.07, 0.3, top, 0, -0.14, 0, 8), ball(0.085, skin, 0, -0.32, 0, 1, 1, 1, 8));
    pivot.rotation.z = 0.18 * s; upper.add(pivot); return pivot;
  });
  // 頭
  const head = new THREE.Group(); head.position.y = 0.86; upper.add(head);
  add(head, ball(0.36, skin, 0, 0, 0, 1, 0.93, 0.96, 18));
  for (const s of [-1, 1]) {
    add(head, ball(0.045, dark, 0.13 * s, 0.0, 0.325, 1, 1.25, 0.5, 8), ball(0.06, blush, 0.21 * s, -0.09, 0.285, 1, 0.6, 0.3, 8), ball(0.07, skin, 0.35 * s, -0.02, 0, 0.5, 1, 1, 8));
  }
  add(head, ball(0.03, mat(0xc96a5a), 0, -0.11, 0.335, 1.6, 0.6, 0.5, 8));
  // 頭髮
  const cap = (r, tl, m = hairM) => new THREE.Mesh(new THREE.SphereGeometry(r, 16, 10, 0, Math.PI * 2, 0, tl), m);
  const hair = new THREE.Group(); head.add(hair);
  const style = ((look.hair | 0) % LOOKS.hair.length + LOOKS.hair.length) % LOOKS.hair.length;
  if (style === 3) { const c = cap(0.372, 1.15); c.rotation.x = -0.15; hair.add(c); }
  else {
    const c = cap(0.385, 1.45); c.rotation.x = -0.42; c.scale.set(1, 0.95, 1); hair.add(c);
    add(hair, ball(0.12, hairM, -0.16, 0.22, 0.25, 1.5, 0.7, 0.8, 8), ball(0.12, hairM, 0.12, 0.24, 0.26, 1.6, 0.7, 0.8, 8));
    if (style === 1) add(hair, ball(0.13, hairM, -0.24, 0.33, -0.05), ball(0.13, hairM, 0.24, 0.33, -0.05));
    if (style === 2) add(hair, ball(0.3, hairM, 0, -0.2, -0.16, 1.15, 1.25, 0.6, 12));
    if (style === 4) add(hair, ball(0.11, hairM, 0, 0.12, -0.4), ball(0.1, hairM, 0, -0.08, -0.47, 0.9, 1.8, 0.9));
  }
  // 帽子
  const hat = (look.hat | 0) % LOOKS.hat.length;
  if (hat === 1) add(head, cone(0.58, 0.3, mat(0xe2c58a), 0, 0.36, 0, 16), cyl(0.59, 0.59, 0.02, mat(0xc9a868), 0, 0.21, 0, 16));
  if (hat === 2) {
    const c = cap(0.4, 1.2, mat(0xf6c945)); c.position.y = 0.03; head.add(c);
    add(head, cyl(0.26, 0.26, 0.025, mat(0xf6c945), 0, 0.2, 0.3, 14), box(0.2, 0.09, 0.02, mat(0xc0392b), 0, 0.2, 0.39));
  }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  const st = { t: Math.random() * 6, walk: 0, pray: 0, bowT: -1 };
  function update(dt, moving, praying) {
    st.t += dt;
    st.walk += ((moving ? 1 : 0) - st.walk) * Math.min(1, dt * 12);
    st.pray += ((praying ? 1 : 0) - st.pray) * Math.min(1, dt * 7);
    const sw = Math.sin(st.t * 11) * 0.75 * st.walk;
    legs[0].rotation.x = sw; legs[1].rotation.x = -sw;
    const idle = Math.sin(st.t * 2.2) * 0.03;
    upper.position.y = 0.32 + Math.abs(Math.sin(st.t * 11)) * 0.05 * st.walk + idle * (1 - st.walk);
    let bow = 0;
    if (st.bowT >= 0) { st.bowT += dt; bow = Math.sin(Math.min(1, st.bowT / 0.9) * Math.PI) * 0.55; if (st.bowT > 0.9) st.bowT = -1; }
    upper.rotation.x = bow + 0.06 * st.walk;
    arms.forEach((a, i) => {
      const s = i ? 1 : -1, p = st.pray;
      a.rotation.x = (i ? sw : -sw) * 0.9 * (1 - p) + -1.25 * p;
      a.rotation.z = 0.18 * s * (1 - p) + -0.62 * s * p;
    });
    head.rotation.x = -0.08 * st.pray;
  }
  return { group: root, update, bow: () => { st.bowT = 0; }, look };
}
