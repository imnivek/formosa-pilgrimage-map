// 個人禪修空間：每位信眾自己的房間（不與其他人同場）。每次開始都從這裡醒來，
// 可以直接在房裡禮佛、擲筊、敲木魚念佛、誦經、靜坐，翻功課簿、設定目標與提醒，或從院門出發去朝聖。
// 房間面向南邊的緣廊與庭院敞開（鏡頭從南邊看進來）。
import * as THREE from 'three';
import { mat, glow, texMat, box, cyl, ball, add, plaque, mergeStatic, canvasTex, C } from '../gfx.js';
import { tree, pot, offeringTable, lantern } from '../arch.js';
import { buildDeity } from '../deity.js';
import { prop, kit } from '../models.js';
import { P, HALL, unlocked, todayCount, openJournal, openGoal, openHall } from '../practice.js';

const FUTON = [-4.15, -2.65, 1.4, 3.8];
// 新家具模型的桌面／床面高度佔整體高度的比例（模型含靠背、桌上的書與筆筒、枕頭）
const ALTAR_TOP = 0.45, DESK_TOP = 0.6, BED_TOP = 0.55;

export function buildRoom(game) {
  const root = new THREE.Group(), S = new THREE.Group(); root.add(S);
  const boxes = [];
  const B = (x0, x1, z0, z1) => boxes.push([x0, x1, z0, z1]);
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; S.add(o); return o; };
  const p = P(game), honzon = HALL.find((x) => x.kind === p.honzon) || HALL[0];
  const wood = mat(0x8a5a36), woodL = mat(0xc79a62), cream = mat(0xf3e7d0);

  // 庭院、地板（榻榻米）、緣廊
  S.add(box(140, 0.2, 140, mat(0xa9cf8f), 0, -0.14, 0));
  const tatami = texMat(canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#d8c98f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(120,110,60,${Math.random() * 0.08})`; g.fillRect(Math.random() * w, Math.random() * h, 40, 1); }
    g.strokeStyle = '#5b6b3a'; g.lineWidth = 6; g.strokeRect(0, 0, w, h); g.strokeRect(0, 0, w / 2, h);
  }, { repeat: [2.5, 4] }));
  S.add(box(9.4, 0.2, 8.4, tatami, 0, -0.1, 0));
  S.add(box(9.4, 0.2, 1.7, woodL, 0, -0.1, 5.05)); S.add(box(2.2, 0.16, 0.9, C.stone(), 0, -0.14, 6.3));
  // 牆（北、東、西）與柱
  S.add(box(9.8, 3.0, 0.2, cream, 0, 1.5, -4.3)); S.add(box(9.8, 0.5, 0.24, wood, 0, 0.25, -4.3)); S.add(box(9.8, 0.16, 0.26, wood, 0, 3.0, -4.3));
  for (const s of [-1, 1]) {
    S.add(box(0.2, 3.0, 8.6, cream, 4.8 * s, 1.5, 0)); S.add(box(0.24, 0.5, 8.6, wood, 4.8 * s, 0.25, 0)); S.add(box(0.26, 0.16, 8.6, wood, 4.8 * s, 3.0, 0));
    for (const z of [-4.3, 4.2]) S.add(box(0.3, 3.1, 0.3, wood, 4.8 * s, 1.55, z));
  }
  // 西牆的窗
  S.add(box(0.08, 1.3, 2.0, glow(0xe4f3ff), -4.68, 1.75, 0.2)); S.add(box(0.12, 1.4, 0.08, wood, -4.66, 1.75, 0.2)); S.add(box(0.12, 0.08, 2.1, wood, -4.66, 1.75, 0.2));
  for (const z of [-0.85, 1.25]) S.add(box(0.12, 1.5, 0.1, wood, -4.66, 1.75, z));

  // 佛桌：本尊、蓮花燈、鮮花素果
  // 新畫風：有靠背的佛桌，本尊直接坐在桌面上；沒有模型時用原本的供桌加木座
  const tbl = kit('altar_table', { w: 2.7 });
  let topY = 0.96, lampZ = -3.3, statueY = 1.33, statueZ = -3.88;
  if (tbl) {
    const [, th, td] = tbl.userData.dim; put(tbl, 0, 0, -4.18 + td / 2);
    topY = th * ALTAR_TOP; statueY = topY; statueZ = -4.18 + td * 0.52; lampZ = -4.18 + td * 0.72;
  } else { put(offeringTable(2.6), 0, 0, -3.5); S.add(box(1.3, 0.34, 0.6, wood, 0, 1.13, -3.85)); S.add(box(1.4, 0.05, 0.7, C.gold(), 0, 1.31, -3.85)); }
  const statue = buildDeity(honzon.kind, 0.62); statue.position.set(0, statueY, statueZ); root.add(statue);
  for (const s of [-1, 1]) { const l = prop('lotus_lamp', 1.3); l.position.set(0.95 * s, topY, lampZ); S.add(l); }
  put(plaque(honzon.name, { w: 0.5, h: 0.28 * [...honzon.name].length, vertical: true, bg: '#f6ecd6', fg: '#4a2c1a', frame: '#7a4a2c' }), -1.85, 1.9, -4.18);
  put(plaque('清淨自在', { w: 0.5, h: 1.3, vertical: true, bg: '#f6ecd6', fg: '#4a2c1a', frame: '#7a4a2c' }), 1.85, 1.9, -4.18);
  B(-1.45, 1.45, -4.3, -2.9);

  // 寶殿架（西北角）：已解鎖的聖像
  const shelf = kit('shelf', { h: 1.5 });
  let shelfX = -4.25;
  if (shelf) { const [sw, , sd] = shelf.userData.dim; shelf.children[0].scale.x *= 2.6 / sw; shelfX = -4.68 + sd / 2; put(shelf, shelfX, 0, -2.5, Math.PI / 2); }
  else { S.add(box(0.7, 1.5, 2.6, wood, -4.25, 0.75, -2.5)); S.add(box(0.76, 0.06, 2.7, C.gold(), -4.25, 1.52, -2.5)); }
  unlocked(game).filter((x) => x.kind !== honzon.kind).slice(0, 6).forEach((x, i) => { const d = buildDeity(x.kind, 0.2); d.position.set(shelfX, 1.53, -3.5 + i * 0.42); d.rotation.y = Math.PI / 2; root.add(d); });
  put(plaque('寶殿', { w: 0.9, h: 0.4 }), -4.68, 2.5, -2.5, Math.PI / 2);
  B(-4.8, -3.85, -3.9, -1.1);

  // 書桌（東牆）：功課簿、檯燈
  const desk = kit('desk', { w: 1.9 });
  let deskTop = 0.76;
  if (desk) { const [, dh, dd] = desk.userData.dim; put(desk, 4.68 - dd / 2, 0, -1.0, -Math.PI / 2); deskTop = dh * DESK_TOP; }   // 桌上的書與筆筒已經做在模型裡
  else {
    S.add(box(0.9, 0.7, 2.0, wood, 4.1, 0.35, -1.0)); S.add(box(1.0, 0.06, 2.1, woodL, 4.1, 0.73, -1.0));
    S.add(box(0.42, 0.05, 0.58, mat(0xb5302a), 4.0, 0.78, -1.0)); S.add(box(0.36, 0.01, 0.5, mat(0xfaf6ee), 4.0, 0.81, -1.0));
    S.add(cyl(0.07, 0.06, 0.16, mat(0x2a6fa8), 4.25, 0.84, -0.3, 8)); for (let i = 0; i < 3; i++) S.add(cyl(0.008, 0.008, 0.3, C.black(), 4.23 + i * 0.02, 0.98, -0.3 + i * 0.015, 4));
  }
  const lamp = prop('lamp', 1.2); lamp.position.set(4.2, deskTop, -1.78); S.add(lamp);
  const seat = prop('cushion', 0.9); seat.position.set(3.15, 0, -1.0); seat.rotation.y = Math.PI / 2; S.add(seat);
  put(plaque('功課簿', { w: 1.0, h: 0.4 }), 4.68, 2.0, -1.0, -Math.PI / 2);
  B(3.6, 4.8, -2.05, 0.05);

  // 床鋪（西南）
  const bed = kit('bed', { d: 2.5 });
  let bedY = 0.16;
  if (bed) { bedY = Math.min(0.34, bed.userData.dim[1] * BED_TOP); put(bed, -3.4, 0, 2.6); }
  else { S.add(box(1.5, 0.16, 2.4, mat(0xf4ede0), -3.4, 0.08, 2.6)); S.add(box(1.52, 0.1, 1.2, mat(0x7fa6c9), -3.4, 0.2, 3.2)); S.add(box(0.9, 0.14, 0.4, mat(0xfaf6ee), -3.4, 0.23, 1.72)); }
  // 茶几（東南）
  const tea = kit('tea_table', { w: 1.15 });
  if (tea) put(tea, 2.9, 0, 2.7);
  else {
    S.add(box(1.0, 0.3, 0.7, wood, 2.9, 0.15, 2.7)); S.add(ball(0.13, mat(0x8a4a2c), 2.75, 0.42, 2.7, 1.2, 0.9, 1)); S.add(cyl(0.02, 0.03, 0.14, mat(0x8a4a2c), 2.92, 0.44, 2.7, 6));
    for (const dx of [0.2, 0.36]) S.add(cyl(0.05, 0.04, 0.07, mat(0xfaf6ee), 2.9 + dx, 0.34, 2.55 + dx * 0.5, 8));
  }
  B(2.4, 3.4, 2.3, 3.1);
  put(pot(0xf7a8c0), 4.25, 0, 3.6); put(lantern(0.3, 0xf2c443), -4.3, 2.5, 3.9); put(lantern(0.3, 0xf2c443), 4.3, 2.5, 3.9);

  // 庭院：踏石、院門、石燈籠、竹與樹
  [[0, 7.3], [0.35, 8.2], [0, 9.1]].forEach(([x, z], i) => { const st = kit('stepping_stone', { w: 0.95 }); if (st) put(st, x, -0.03, z, i * 1.3); else S.add(cyl(0.42, 0.45, 0.08, C.stone(), x, 0, z, 9)); });
  const gate = kit('gate', { h: 2.7 });
  if (gate) { put(gate, 0, 0, 10.2); put(plaque('朝聖去', { w: 1.3, h: 0.46, bg: '#5a4634', fg: '#f6e7c0', frame: '#c9962a' }), 0, 2.9, 10.2); }
  else {
    for (const s of [-1, 1]) S.add(box(0.26, 2.6, 0.26, wood, 1.3 * s, 1.3, 10));
    S.add(box(3.4, 0.22, 0.34, wood, 0, 2.55, 10)); S.add(box(3.9, 0.12, 0.7, mat(0x5a4634), 0, 2.74, 10));
    put(plaque('朝聖去', { w: 1.4, h: 0.5, bg: '#5a4634', fg: '#f6e7c0', frame: '#3a2c20' }), 0, 2.15, 9.82, Math.PI);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 9; i++) S.add(box(0.1, 1.1, 0.1, woodL, s * (2 + i * 1.4), 0.55, 10));
  const sl = kit('stone_lantern', { h: 1.35 });
  if (sl) put(sl, 3.4, 0, 7.8, -0.4);
  else { S.add(cyl(0.2, 0.26, 0.5, C.stone(), 3.4, 0.25, 7.8, 6)); S.add(box(0.5, 0.36, 0.5, glow(0xffe9b0), 3.4, 0.68, 7.8)); S.add(cyl(0.02, 0.5, 0.3, C.stoneDark(), 3.4, 1.0, 7.8, 4)); }
  const bamboo = [[-7.3, 5.8, 3.4, 0], [-6.2, 6.7, 2.6, 1.9], [7.2, 6.4, 3.0, 3.6]].map(([x, z, h, ry]) => { const b = kit('bamboo', { h }); return b && put(b, x, 0, z, ry); });
  if (!bamboo[0]) for (let i = 0; i < 6; i++) { const h = 3 + (i % 3) * 0.7; S.add(cyl(0.05, 0.06, h, mat(0x6fae5c), -7.4 + (i % 3) * 0.35, h / 2, 5.6 + Math.floor(i / 3) * 0.4, 6)); S.add(ball(0.5, mat(0x7fc26a), -7.4 + (i % 3) * 0.35, h, 5.6 + Math.floor(i / 3) * 0.4, 1, 0.5, 1, 7)); }
  for (const [x, z, h] of [[-12, 8.5, 5], [12, 8, 4.6], [10, -2, 5.5], [-9.5, -3, 5], [0, -9, 6], [6, -8.5, 5], [-6, -8.5, 4.6], [-12, 3, 5.2], [12, 4, 4.4]]) put(tree(h, z < 0 ? 0x3f8f5f : 0x4fa35a), x, 0, z);
  mergeStatic(S);

  const N = Math.PI, name = game.profile.name || '信眾';
  const stations = [
    { id: 'altar', kind: 'deity', deities: [honzon.kind], rite: 'offering', title: honzon.name, sub: '佛桌・本尊', x: 0, z: -0.7, r: 1.2, face: N, look: [0, 1.9, -3.9], statue, back: 4.0, up: 2.7, extras: ['bwei'],
      info: `${honzon.intro}每天起來先到佛桌前合十問訊，可以站著鞠躬，也可以跪在拜墊上叩首。`,
      more: () => [{ label: '🪷 寶殿・換本尊', fn: () => openHall(game, () => game.toHome(false, true)) }] },
    { id: 'zafu', kind: 'chant', title: '蒲團', sub: '念佛・誦經・靜坐', x: -2.0, z: 1.3, r: 1.1, face: N, info: '在蒲團上盤坐，敲木魚念佛、誦《心經》或靜坐。功課會自動記錄，不必另外按結束。' },
    { id: 'desk', kind: 'journal', title: '書桌', sub: '功課簿・目標・提醒', x: 3.0, z: -1.0, r: 1.05, info: '翻開功課簿，看每天、每月、每年的功課，也可以補登、修改，或設定每日目標與提醒時間。',
      more: () => [{ label: '📒 功課簿', primary: true, fn: () => openJournal(game) }, { label: '🎯 目標與提醒', fn: () => openGoal(game) }] },
    { id: 'hall', kind: 'hall', title: '寶殿', sub: '累積功課・解鎖聖像', x: -3.1, z: -2.5, r: 1.0, info: '功課累積到門檻，就能請新的佛菩薩聖像回來，選一尊供在佛桌上。',
      more: () => [{ label: '🪷 進寶殿', primary: true, fn: () => openHall(game, () => game.toHome(false, true)) }] },
    { id: 'door', kind: 'exit', title: '院門', sub: '出門朝聖・前往寶島地圖', x: 0, z: 5.1, r: 1.15, btn: '🚶 出門朝聖', info: '穿過庭院，出門到寶島各地的宮廟參拜。隨時可以從右上角的「選單」回到這裡。' },
  ];
  return {
    id: 'home', name: `${name}的禪修空間`, group: root, boxes, circles: [], fades: [], stations, npcs: [], wanderers: [], lampTowers: [], route: [],
    heightAt: (x, z) => (x > FUTON[0] && x < FUTON[1] && z > FUTON[2] && z < FUTON[3] ? bedY : z > 5.9 ? -0.04 : 0),
    bounds: [-4.35, 4.35, -3.9, 5.6], spawn: { x: 0, z: 3.4, r: Math.PI }, wake: { x: -3.4, z: 2.5, r: Math.PI / 2 },
    cams: { 0: { h: 7.8, back: 7.6 } }, bend: 0, sky: 0xf9ead2, private: true,
    sunbeams: [
      { x: -3.2, y: 0.1, z: 0.2, topR: 0.7, botR: 2.1, height: 6.2, tiltX: 0.12, tiltZ: -0.58, color: 0xffe8b8, opacity: 0.22 },
      { x: 0, y: 0.5, z: -3.2, topR: 0.8, botR: 1.9, height: 5.5, tiltX: 0.18, tiltZ: -0.12, color: 0xffe6a8, opacity: 0.18 },
    ],
    smokes: [
      { x: 0, y: 1.25, z: -3.15, count: 16, height: 2.8, spread: 0.32, color: 0xfaf2e6 },
    ],
    lights: [
      { x: 0, y: 2.1, z: -3.1, color: 0xffc870, intensity: 2.6, dist: 10, always: true },
      { x: 4.1, y: 1.35, z: -1.78, color: 0xffd285, intensity: 1.8, dist: 8, always: true },
      { x: -4.2, y: 2.2, z: 3.9, color: 0xffbd59, intensity: 1.9, dist: 10 },
      { x: 4.2, y: 2.2, z: 3.9, color: 0xffbd59, intensity: 1.9, dist: 10 },
      { x: 3.4, y: 1.1, z: 7.8, color: 0xffc468, intensity: 2.2, dist: 11 },
    ],
    onEnter(sc) {
      const hr = +new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', hour12: false }).format(new Date());
      const hi = hr < 5 ? '夜深了' : hr < 11 ? '早安' : hr < 18 ? '午安' : '晚安';
      sc.after(1.6, () => game.ui.toast(`${hi}，${name}。今日功課 ${todayCount(game)} / ${P(game).goal} 聲`));
    },
  };
}
