// 場景內的 3D 互動演出：擲筊、搖籤筒抽籤、供燈、淨手、獻供品
import * as THREE from 'three';
import { prop } from './models.js';
import { patch, canvasTex } from './gfx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const dirOf = (r) => V(Math.sin(r), 0, Math.cos(r));
const sideOf = (d) => V(d.z, 0, -d.x);

// ───────── 真實飽滿新月形 3D 筊杯（一面圓拱深朱紅漆木、一面平坦暖象牙原木，一秒分辨陰陽） ─────────
let bweiWoodTex = null, bweiDomeGeo = null, bweiFlatGeo = null;
function getBweiWoodTex() {
  if (bweiWoodTex) return bweiWoodTex;
  bweiWoodTex = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#f4e0bc'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(155, 108, 62, 0.24)'; g.lineWidth = 2.5;
    for (let y = 12; y < h; y += 14) {
      g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(w * 0.35, y - 6, w * 0.65, y + 6, w, y); g.stroke();
    }
    // 外緣一圈細緻朱紅漆邊，勾勒出平坦原木內面
    g.strokeStyle = '#9c1c14'; g.lineWidth = 14;
    g.beginPath(); g.arc(w / 2, h / 2, w / 2 - 4, 0, Math.PI * 2); g.stroke();
  });
  return bweiWoodTex;
}

function getBweiGeos() {
  if (bweiDomeGeo && bweiFlatGeo) return [bweiDomeGeo, bweiFlatGeo];
  const L = 0.13, W = 0.056, H = 0.054;
  const bendZ = (x) => 0.052 * (x * x - 0.5);

  // 1) 飽滿圓拱凸面（上半球頂點雕塑成新月彎月弧形，y >= 0）
  bweiDomeGeo = new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2);
  const dp = bweiDomeGeo.attributes.position;
  for (let i = 0; i < dp.count; i++) {
    const x = dp.getX(i), y = dp.getY(i), z = dp.getZ(i);
    dp.setXYZ(i, x * L, y * H, z * W + bendZ(x));
  }
  dp.needsUpdate = true;
  bweiDomeGeo.computeVertexNormals();

  // 2) 完全平坦的原木內面（與凸面底部邊緣 100% 吻合，法線朝 -Y；翻轉 π 後朝 +Y 向上）
  bweiFlatGeo = new THREE.CircleGeometry(1, 28);
  bweiFlatGeo.rotateX(Math.PI / 2);
  const fp = bweiFlatGeo.attributes.position, fu = bweiFlatGeo.attributes.uv;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i), z = fp.getZ(i);
    fp.setXYZ(i, x * L, 0, z * W + bendZ(x));
    fu.setXY(i, (x + 1) * 0.5, (z + 1) * 0.5);
  }
  fp.needsUpdate = true; fu.needsUpdate = true;
  bweiFlatGeo.computeVertexNormals();
  return [bweiDomeGeo, bweiFlatGeo];
}

export function buildClearBwei(scale = 1.25) {
  const [domeGeo, flatGeo] = getBweiGeos();
  const g = new THREE.Group();
  const redMat = new THREE.MeshStandardMaterial({ color: 0xa11b13, roughness: 0.36, metalness: 0.04 });
  const flatMat = new THREE.MeshStandardMaterial({ map: getBweiWoodTex(), color: 0xf7e7cc, roughness: 0.92, metalness: 0.0, side: THREE.DoubleSide });
  const domeMesh = new THREE.Mesh(domeGeo, redMat);
  const flatMesh = new THREE.Mesh(flatGeo, flatMat);
  domeMesh.castShadow = domeMesh.receiveShadow = true; domeMesh.userData.keep = true;
  flatMesh.castShadow = flatMesh.receiveShadow = true; flatMesh.userData.keep = true;
  g.add(domeMesh, flatMesh);
  g.scale.setScalar(scale);
  return g;
}

// 清掉場上的演出道具（kind 省略＝全部，含手上捧著的東西、筊杯標籤與特寫鏡頭）
export function clear(sc, kind) {
  sc.litter = sc.litter.filter((o) => { if (kind && o.userData.kind !== kind) return true; o.parent?.remove(o); return false; });
  if (sc._bweiLabels) {
    if (!kind || kind === 'bwei') {
      for (const lb of sc._bweiLabels) sc.game.labels.remove(lb);
      sc._bweiLabels = [];
    }
  }
  if (kind) return;
  for (const c of sc.carried) c.obj.parent?.remove(c.obj);
  sc.carried.length = 0; sc.focus = null;
}

// 擲筊：鏡頭先拉近信眾捧筊 → 往前擲出 → 兩片高對比紅／象牙筊杯翻滾落地＋即時顯示正反面標籤
export function throwBwei(sc) {
  return new Promise((resolve) => {
    const g = sc.game, me = sc.me, r = Math.random(), key = r < 0.5 ? 'sheng' : r < 0.75 ? 'xiao' : 'yin';
    clear(sc, 'bwei');
    const flip = Math.random() < 0.5, flat = key === 'xiao' ? [true, true] : key === 'yin' ? [false, false] : [flip, !flip];   // true＝平面（陽）朝上、false＝凸面（陰）朝上
    const S = 1.45, pair = ['L', 'R'].map((side) => { const b = buildClearBwei(S); me.hold(side, b, 0, -0.06, 0.05); b.rotation.z = Math.PI / 2; return b; });
    me.play('throw'); g.sound.whoosh();

    // 動作一開始就拉近鏡頭特寫信眾捧筊，讓從實體籤筒或參拜都很有臨場感
    const dir0 = dirOf(sc.rot), side0 = sideOf(dir0), py0 = sc.y + 1.05;
    sc.focus = {
      p: V(sc.pos.x, py0, sc.pos.z).addScaledVector(side0, 2.0).addScaledVector(dir0, 1.5).add(V(0, 0.75, 0)),
      pp: V(sc.pos.x, py0, sc.pos.z).addScaledVector(side0, 1.4).addScaledVector(dir0, -2.0).add(V(0, 1.5, 0)),
      t: V(sc.pos.x, py0, sc.pos.z).addScaledVector(dir0, 0.45),
      fov: 36, range: 3.2,
    };

    let landed = 0;
    const finish = () => {
      g.profile.stats.bwei++; g.save();
      // 在每片落地的筊杯上方短暫浮出清晰「平面・陽」／「凸面・陰」標籤，一眼辨識
      sc._bweiLabels = pair.map((b, i) => {
        const isFlat = flat[i];
        const lb = g.labels.add('bubble ' + (isFlat ? 'bw-flat' : 'bw-round'), isFlat ? '☀️ 平面（陽）' : '🔴 凸面（陰）');
        lb.pos.set(b.position.x, b.position.y + 0.24, b.position.z);
        return lb;
      });
      if (key === 'sheng') {
        const mid = pair[0].position.clone().add(pair[1].position).multiplyScalar(0.5);
        g.sound.chime(); g.fx?.pulseBlessing?.();
        const rMat = patch(new THREE.MeshBasicMaterial({ color: 0xffdf7a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.28, 32), rMat);
        ring.rotation.x = -Math.PI / 2; ring.position.set(mid.x, sc.H(mid.x, mid.z) + 0.04, mid.z); ring.userData.keep = true;
        sc.scene.add(ring);
        let rt = 0;
        sc.tick((dt) => { rt += dt; const k = rt / 1.1; ring.scale.setScalar(1 + k * 4.2); rMat.opacity = Math.max(0, 0.85 * (1 - k)); if (k < 1) return false; sc.scene.remove(ring); ring.geometry.dispose(); rMat.dispose(); return true; });
      }
      sc.after(0.55, () => resolve(key));
      sc.after(2.4, () => {
        if (sc._bweiLabels) { for (const lb of sc._bweiLabels) g.labels.remove(lb); sc._bweiLabels = []; }
        sc.focus = null;
      });
    };

    sc.after(1.08, () => {   // 動作第 27 格左右鬆手
      const dir = dirOf(sc.rot), side = sideOf(dir);
      pair.forEach((b, i) => {
        sc.scene.attach(b); b.scale.setScalar(S); b.userData.kind = 'bwei'; sc.litter.push(b);
        const vel = dir.clone().multiplyScalar(1.15 + Math.random() * 0.4).addScaledVector(side, (i ? 1 : -1) * (0.34 + Math.random() * 0.22)); vel.y = 2.15 + Math.random() * 0.45;
        const axis = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(flat[i] ? Math.PI : 0, Math.random() * 6.28, 0, 'YXZ'));
        const rest = (flat[i] ? 0.052 : 0.012) * S;
        let spin = 13 + Math.random() * 5, bounces = 0, settle = -1;
        sc.tick((dt) => {
          const p = b.position, fy = sc.H(p.x, p.z);
          if (settle >= 0) {
            settle = Math.min(1, settle + dt / 0.16); b.quaternion.slerpQuaternions(q0, q1, settle); p.y += (fy + rest - p.y) * settle;
            if (settle < 1) return false;
            if (++landed === 2) finish();
            return true;
          }
          vel.y -= 9.8 * dt;
          if (sc.blocked(p.x + vel.x * dt * 3, p.z + vel.z * dt * 3)) { vel.x *= -0.35; vel.z *= -0.35; }
          p.addScaledVector(vel, dt); b.rotateOnWorldAxis(axis, spin * dt);
          if (p.y <= fy + 0.06 && vel.y < 0) {
            p.y = fy + 0.06;
            if (bounces++ === 0) { g.sound.noise(0.07, { vol: 0.5, freq: 1400 - i * 250 }); g.sound.haptic(12); vel.y *= -0.36; vel.x *= 0.45; vel.z *= 0.45; spin *= 0.55; }
            else { g.sound.noise(0.05, { vol: 0.3, freq: 1100 }); q0.copy(b.quaternion); settle = 0; }
          }
          return false;
        });
      });
      // 鏡頭俯角特寫兩片筊杯落點，正反面清楚可見
      const land = me.handPos('R', V()).addScaledVector(dir, 1.0); land.y = sc.H(land.x, land.z);
      sc.focus = {
        p: land.clone().addScaledVector(side, 1.55).addScaledVector(dir, -0.85).add(V(0, 1.75, 0)),
        pp: land.clone().addScaledVector(dir, -1.65).addScaledVector(side, 0.75).add(V(0, 2.75, 0)),
        t: land.clone().add(V(0, 0.12, 0)),
        fov: 34, range: 2.8,
      };
    });
  });
}

// 求籤：一開始就拉近 3/4 特寫鏡頭看信眾雙手捧起大籤筒搖晃 → 紅頭靈籤跳出落地
export function shakeLot(sc) {
  return new Promise((resolve) => {
    const g = sc.game, me = sc.me, n = 1 + Math.floor(Math.random() * 100);
    clear(sc, 'stick');
    const tube = prop('lot_tube', 1.25); sc.scene.add(tube);
    const c = { obj: tube, y: -0.18, fwd: 0.1, tilt: 0.52 }; sc.carried.push(c);
    me.play('shake', { repeat: 5, speed: 1.15 });

    // 立即推近近距離電影特寫鏡頭，清楚看得到信眾雙手搖動籤筒
    const dir0 = dirOf(sc.rot), side0 = sideOf(dir0), py0 = sc.y + 1.05;
    sc.focus = {
      p: V(sc.pos.x, py0, sc.pos.z).addScaledVector(side0, 1.65).addScaledVector(dir0, 1.65).add(V(0, 0.55, 0)),
      pp: V(sc.pos.x, py0, sc.pos.z).addScaledVector(side0, 1.25).addScaledVector(dir0, 1.95).add(V(0, 0.75, 0)),
      t: V(sc.pos.x, py0 + 0.05, sc.pos.z).addScaledVector(dir0, 0.25),
      fov: 33, range: 2.6,
    };

    // 搖籤過程讓籤筒更有節奏地前後抖動
    let shT = 0;
    sc.tick((dt) => {
      shT += dt;
      if (shT > 2.05) return true;
      c.tilt = 0.54 + Math.sin(shT * 26) * 0.22;
      return false;
    });

    for (let i = 0; i < 9; i++) sc.after(0.1 + i * 0.22, () => { g.sound.noise(0.09, { vol: 0.24, freq: 2200 + (i % 3) * 300 }); g.sound.haptic(8); });
    sc.after(2.05, () => {
      const stick = prop('lot_stick', 1.65); stick.userData.kind = 'stick'; sc.scene.add(stick); sc.litter.push(stick);
      const dir = dirOf(sc.rot), side = sideOf(dir); stick.position.copy(tube.position); stick.quaternion.copy(tube.quaternion);
      const up = V(0, 1, 0).applyQuaternion(tube.quaternion), vel = V();
      const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sc.rot + 0.6, Math.PI / 2, 'YXZ'));
      let t = 0, phase = 0; g.sound.tick(); g.sound.chime();
      sc.tick((dt) => {
        t += dt; const p = stick.position;
        if (phase === 0) { p.addScaledVector(up, 1.15 * dt); if (t > 0.32) { phase = 1; vel.copy(dir).multiplyScalar(1.0).addScaledVector(up, 1.8); } return false; }
        if (phase === 1) {
          vel.y -= 9.8 * dt; p.addScaledVector(vel, dt); stick.rotateOnWorldAxis(side, -6 * dt);
          const fy = sc.H(p.x, p.z) + 0.03;
          if (p.y <= fy && vel.y < 0) {
            p.y = fy; phase = 2; t = 0; q0.copy(stick.quaternion); g.sound.noise(0.05, { vol: 0.4, freq: 1700 });
            sc.focus = { p: p.clone().addScaledVector(side, 1.6).addScaledVector(dir, -0.75).add(V(0, 1.45, 0)), pp: p.clone().addScaledVector(dir, -1.75).addScaledVector(side, 0.85).add(V(0, 2.5, 0)), t: p.clone().add(V(0, 0.14, 0)), fov: 34, range: 2.5 };
          }
          return false;
        }
        const k = Math.min(1, t / 0.15); stick.quaternion.slerpQuaternions(q0, q1, k);
        if (k < 1) return false;
        sc.after(0.6, () => { sc.carried = sc.carried.filter((x) => x !== c); tube.parent?.remove(tube); resolve(n); });
        sc.after(1.6, () => { sc.focus = null; });
        return true;
      });
    });
  });
}

// 供燈／奉獻：雙手捧起道具舉過眉，蓮花燈附帶柔和暖金點光映照信眾臉龐
export function offer(sc, name = 'lotus_lamp') {
  return new Promise((resolve) => {
    const o = prop(name, 1.25);
    const glowL = new THREE.PointLight(0xffcf6e, 3.6, 8, 1.5); glowL.position.y = 0.2; o.add(glowL);
    sc.scene.add(o);
    const c = { obj: o, y: 0.02, fwd: 0.03, tilt: 0 }; sc.carried.push(c);
    sc.game.sound.chime();
    sc.me.play('offer', { then: () => { sc.carried = sc.carried.filter((x) => x !== c); o.parent?.remove(o); resolve(); } });
  });
}

// 淨手：彎身搓手，水花四濺＋清涼水波紋
let dropGeo = null, dropMat = null;
export function wash(sc) {
  return new Promise((resolve) => {
    const g = sc.game; g.sound.splash(); sc.after(0.55, () => g.sound.splash());
    dropGeo ||= new THREE.SphereGeometry(0.028, 6, 5); dropMat ||= patch(new THREE.MeshBasicMaterial({ color: 0xbfe9ff, transparent: true, opacity: 0.85 }));
    const spawn = () => {
      sc.me.group.updateMatrixWorld(true);
      const at = sc.me.handPos('L', V()).add(sc.me.handPos('R', V())).multiplyScalar(0.5);
      for (let i = 0; i < 8; i++) {
        const d = new THREE.Mesh(dropGeo, dropMat); d.position.copy(at); d.userData.keep = true; sc.scene.add(d);
        const vel = V((Math.random() - 0.5) * 1.6, 0.8 + Math.random() * 1.2, (Math.random() - 0.5) * 1.6); let t = 0;
        sc.tick((dt) => { t += dt; vel.y -= 9.8 * dt; d.position.addScaledVector(vel, dt); if (t < 0.55) return false; sc.scene.remove(d); return true; });
      }
      const rMat = patch(new THREE.MeshBasicMaterial({ color: 0xcff2ff, transparent: true, opacity: 0.6, depthWrite: false, side: THREE.DoubleSide }));
      const rip = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.14, 24), rMat);
      rip.rotation.x = -Math.PI / 2; rip.position.set(at.x, sc.H(at.x, at.z) + 0.05, at.z); rip.userData.keep = true; sc.scene.add(rip);
      let rt = 0;
      sc.tick((dt) => { rt += dt; const k = rt / 0.7; rip.scale.setScalar(1 + k * 3.2); rMat.opacity = Math.max(0, 0.6 * (1 - k)); if (k < 1) return false; sc.scene.remove(rip); rip.geometry.dispose(); rMat.dispose(); return true; });
    };
    for (let i = 0; i < 5; i++) sc.after(0.15 + i * 0.25, spawn);
    sc.me.play('wash', { repeat: 3, then: resolve });
  });
}

// 3D 親手獻供品：雙手捧起實體 3D 供品舉過眉，再優雅擺放到供桌上並留存發光
export function placeOffering(sc, mesh, station) {
  return new Promise((resolve) => {
    const g = sc.game, me = sc.me, dir = dirOf(sc.rot), side = sideOf(dir);
    sc.scene.add(mesh);
    const c = { obj: mesh, y: 0.04, fwd: 0.16, tilt: 0 }; sc.carried.push(c);
    g.sound.chime();
    me.play('offer', {
      then: () => {
        sc.carried = sc.carried.filter((x) => x !== c);
        const start = mesh.position.clone();
        const slots = (station._offered = (station._offered || 0) + 1);
        const offSide = ((slots - 1) % 3 - 1) * 0.62 + (Math.random() - 0.5) * 0.12;
        const dist = station.id === 'altar' ? 2.45 : Math.min(3.5, Math.max(1.5, (station.back || 3.8) * 0.52));
        const end = V(station.x + dir.x * dist + side.x * offSide, sc.H(station.x, station.z, station.level) + 0.96, station.z + dir.z * dist + side.z * offSide);
        const mid = start.clone().lerp(end, 0.5); mid.y += 0.55;
        let t = 0;
        sc.tick((dt) => {
          t += dt; const k = Math.min(1, t / 0.55), u = 1 - k;
          mesh.position.set(
            u * u * start.x + 2 * u * k * mid.x + k * k * end.x,
            u * u * start.y + 2 * u * k * mid.y + k * k * end.y,
            u * u * start.z + 2 * u * k * mid.z + k * k * end.z,
          );
          mesh.rotation.y = sc.rot;
          if (k < 1) return false;
          g.sound.tick();
          const rMat = patch(new THREE.MeshBasicMaterial({ color: 0xffdf7a, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
          const ring = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.3, 28), rMat);
          ring.rotation.x = -Math.PI / 2; ring.position.set(end.x, end.y + 0.03, end.z); ring.userData.keep = true; sc.scene.add(ring);
          let rt = 0;
          sc.tick((dt2) => { rt += dt2; const rk = rt / 0.85; ring.scale.setScalar(1 + rk * 2.6); rMat.opacity = Math.max(0, 0.8 * (1 - rk)); if (rk < 1) return false; sc.scene.remove(ring); ring.geometry.dispose(); rMat.dispose(); return true; });
          resolve();
          return true;
        });
      },
    });
  });
}
