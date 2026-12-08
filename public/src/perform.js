// 場景內的 3D 互動演出：擲筊、搖籤筒抽籤、供燈、淨手
// 道具是 Blender 產出的立體模型（public/models/props.glb），由角色的動作帶動，落地用簡單的拋體運動模擬。
import * as THREE from 'three';
import { prop } from './models.js';
import { patch } from './gfx.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const dirOf = (r) => V(Math.sin(r), 0, Math.cos(r));
const sideOf = (d) => V(d.z, 0, -d.x);

// 清掉場上的演出道具（kind 省略＝全部，含手上捧著的東西與特寫鏡頭）
export function clear(sc, kind) {
  sc.litter = sc.litter.filter((o) => { if (kind && o.userData.kind !== kind) return true; o.parent?.remove(o); return false; });
  if (kind) return;
  for (const c of sc.carried) c.obj.parent?.remove(c.obj);
  sc.carried.length = 0; sc.focus = null;
}

// 擲筊：雙手捧筊過額 → 往前擲出 → 兩片筊杯翻滾落地。回傳 'sheng'（聖筊）｜'xiao'（笑筊）｜'yin'（陰筊）
export function throwBwei(sc) {
  return new Promise((resolve) => {
    const g = sc.game, me = sc.me, r = Math.random(), key = r < 0.5 ? 'sheng' : r < 0.75 ? 'xiao' : 'yin';
    clear(sc, 'bwei');
    const flip = Math.random() < 0.5, flat = key === 'xiao' ? [true, true] : key === 'yin' ? [false, false] : [flip, !flip];   // 平面朝上＝陽
    const S = 1.25, pair = ['L', 'R'].map((side) => { const b = prop('bwei', S); me.hold(side, b, 0, -0.1, 0.03); b.rotation.z = Math.PI / 2; return b; });
    me.play('throw'); g.sound.whoosh();
    let landed = 0;
    const finish = () => {
      g.profile.stats.bwei++; g.save();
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
      sc.after(0.4, () => resolve(key)); sc.after(1.9, () => { sc.focus = null; });
    };
    sc.after(1.08, () => {   // 動作第 27 格左右鬆手
      const dir = dirOf(sc.rot), side = sideOf(dir);
      pair.forEach((b, i) => {
        sc.scene.attach(b); b.scale.setScalar(S); b.userData.kind = 'bwei'; sc.litter.push(b);
        const vel = dir.clone().multiplyScalar(1.2 + Math.random() * 0.45).addScaledVector(side, (i ? 1 : -1) * (0.3 + Math.random() * 0.3)); vel.y = 2.2 + Math.random() * 0.5;
        const axis = V(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
        const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(flat[i] ? Math.PI : 0, Math.random() * 6.28, 0, 'YXZ'));
        const rest = (flat[i] ? 0.057 : 0.008) * S;
        let spin = 13 + Math.random() * 5, bounces = 0, settle = -1;
        sc.tick((dt) => {
          const p = b.position, fy = sc.H(p.x, p.z);
          if (settle >= 0) {   // 躺平成最後的正反面
            settle = Math.min(1, settle + dt / 0.16); b.quaternion.slerpQuaternions(q0, q1, settle); p.y += (fy + rest - p.y) * settle;
            if (settle < 1) return false;
            if (++landed === 2) finish();
            return true;
          }
          vel.y -= 9.8 * dt;
          if (sc.blocked(p.x + vel.x * dt * 3, p.z + vel.z * dt * 3)) { vel.x *= -0.35; vel.z *= -0.35; }   // 碰到供桌、牆就彈回來
          p.addScaledVector(vel, dt); b.rotateOnWorldAxis(axis, spin * dt);
          if (p.y <= fy + 0.06 && vel.y < 0) {
            p.y = fy + 0.06;
            if (bounces++ === 0) { g.sound.noise(0.07, { vol: 0.5, freq: 1400 - i * 250 }); g.sound.haptic(12); vel.y *= -0.36; vel.x *= 0.45; vel.z *= 0.45; spin *= 0.55; }
            else { g.sound.noise(0.05, { vol: 0.3, freq: 1100 }); q0.copy(b.quaternion); settle = 0; }
          }
          return false;
        });
      });
      // 鏡頭帶到落點旁邊，看得到筊杯與彎身的信眾
      const land = me.handPos('R', V()).addScaledVector(dir, 0.95); land.y = sc.H(land.x, land.z);
      sc.focus = { p: land.clone().addScaledVector(side, 2.4).addScaledVector(dir, -1.0).add(V(0, 1.9, 0)), pp: land.clone().addScaledVector(dir, -2.3).addScaledVector(side, 1.0).add(V(0, 4.3, 0)), t: land.clone().add(V(0, 0.2, 0)), fov: 40 };   // pp＝直式畫面改從信眾背後俯看
    });
  });
}

// 求籤：雙手捧籤筒搖動 → 一支籤跳出來落在地上。回傳籤號 1–100
export function shakeLot(sc) {
  return new Promise((resolve) => {
    const g = sc.game, me = sc.me, n = 1 + Math.floor(Math.random() * 100);
    clear(sc, 'stick');
    const tube = prop('lot_tube', 1); sc.scene.add(tube);
    const c = { obj: tube, y: -0.22, fwd: 0.04, tilt: 0.55 }; sc.carried.push(c);
    me.play('shake', { repeat: 5, speed: 1.15 });
    for (let i = 0; i < 9; i++) sc.after(0.1 + i * 0.22, () => g.sound.noise(0.09, { vol: 0.22, freq: 2200 + (i % 3) * 300 }));
    sc.after(2.05, () => {
      const stick = prop('lot_stick', 1.3); stick.userData.kind = 'stick'; sc.scene.add(stick); sc.litter.push(stick);
      const dir = dirOf(sc.rot), side = sideOf(dir); stick.position.copy(tube.position); stick.quaternion.copy(tube.quaternion);
      const up = V(0, 1, 0).applyQuaternion(tube.quaternion), vel = V();
      const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, sc.rot + 0.6, Math.PI / 2, 'YXZ'));
      let t = 0, phase = 0; g.sound.tick();
      sc.tick((dt) => {
        t += dt; const p = stick.position;
        if (phase === 0) { p.addScaledVector(up, 0.9 * dt); if (t > 0.3) { phase = 1; vel.copy(dir).multiplyScalar(1.0).addScaledVector(up, 1.7); } return false; }
        if (phase === 1) {
          vel.y -= 9.8 * dt; p.addScaledVector(vel, dt); stick.rotateOnWorldAxis(side, -6 * dt);
          const fy = sc.H(p.x, p.z) + 0.03;
          if (p.y <= fy && vel.y < 0) {
            p.y = fy; phase = 2; t = 0; q0.copy(stick.quaternion); g.sound.noise(0.05, { vol: 0.4, freq: 1700 });
            sc.focus = { p: p.clone().addScaledVector(side, 2.2).addScaledVector(dir, -0.9).add(V(0, 1.8, 0)), pp: p.clone().addScaledVector(dir, -2.3).addScaledVector(side, 1.0).add(V(0, 4.3, 0)), t: p.clone().add(V(0, 0.2, 0)), fov: 40 };
          }
          return false;
        }
        const k = Math.min(1, t / 0.15); stick.quaternion.slerpQuaternions(q0, q1, k);
        if (k < 1) return false;
        sc.after(0.6, () => { sc.carried = sc.carried.filter((x) => x !== c); tube.parent?.remove(tube); resolve(n); });
        sc.after(1.5, () => { sc.focus = null; });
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
