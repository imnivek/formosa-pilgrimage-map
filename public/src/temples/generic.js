// 臨時行宮：信眾集氣達標、廟方尚未進駐前的通用小廟（之後由各宮廟依實景建造取代）
import * as THREE from 'three';
import { mat, box, cyl, add, plaque, mergeStatic, makeFadeable, C } from '../gfx.js';
import { hall, lantern, lanternRow, burner, offeringTable, tree, pot, slabMat, brickMat } from '../arch.js';
import { buildDeity } from '../deity.js';
import { prop } from '../models.js';

export function buildGeneric(temple) {
  const root = new THREE.Group(), S = new THREE.Group(); root.add(S);
  const boxes = [], circles = [], fades = [];
  const put = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; S.add(o); return o; };
  S.add(box(300, 0.2, 300, mat(0xbfd6a6), 0, -0.13, 0));
  S.add(box(34, 0.1, 44, slabMat(7, 9), 0, -0.04, 4));
  const hl = hall({ x: 0, z: -8, w: 13, d: 8, base: 0.6, colH: 4.6, nx: 4, nz: 2, dragonFront: 2, roofH: 2.9, lift: 1.1, over: 1.5, walls: { back: true, left: true, right: true } });
  S.add(hl.lower); root.add(hl.upper); fades.push({ box: [-9, 9, -4, 8], foot: [-8, 8, -13.5, -2.5], top: hl.top, meshes: makeFadeable(mergeStatic(hl.upper)), v: 1 });
  boxes.push([-7.3, 7.3, -12.8, -3.4]);
  S.add(box(10.5, 1.3, 2.4, mat(0x9c2a22, { emissive: 0x1a0806 }), 0, 1.25, -10.4)); S.add(box(10.7, 0.12, 2.6, C.gold(), 0, 1.94, -10.4));
  const statue = put(buildDeity(temple.deityKind, 1.05), 0, 2.0, -10.6);
  put(plaque(temple.deity, { w: 2.8, h: 0.5, bg: '#7a1f1a' }), 0, 1.6, -9.14);
  put(offeringTable(3.4), 0, 0.6, -6.2);
  // 行宮殿前右側擺設醒目朱金大籤筒，走上前即可直接抽靈籤
  S.add(box(1.05, 0.88, 0.88, mat(0x9c2a22), 3.0, 0.44, -2.6)); S.add(box(1.16, 0.08, 0.98, C.gold(), 3.0, 0.91, -2.6));
  const hallLot = prop('lot_tube', 2.45); hallLot.position.set(3.0, 0.96, -2.6); S.add(hallLot); boxes.push([2.4, 3.6, -3.1, -2.1]);
  put(plaque('求籤處', { w: 1.1, h: 0.38, bg: '#7a1f1a' }), 3.0, 0.5, -2.12);
  put(plaque(temple.name, { w: Math.min(5, 0.8 * [...temple.name].length), h: 0.95 }), 0, 4.75, -3.72);
  lanternRow(S, -4.4, 4.4, 4.2, -3.5, 2, 0.42);
  put(burner(1.05), 0, 0, 7.2); circles.push([0, 7.2, 1.15]);   // 香爐放在廟埕中央，不擋參拜鏡頭
  for (const s of [-1, 1]) {
    S.add(box(0.5, 2.2, 44, brickMat(12, 1), 17 * s, 1.1, 4)); boxes.push(s > 0 ? [16.7, 17.5, -18, 26] : [-17.5, -16.7, -18, 26]);
    put(tree(5), 12.5 * s, 0, 14); put(tree(4.2, 0x3f8f5f), 13 * s, 0, -2); put(pot(), 5.2 * s, 0, -2.6); put(pot(0xffd166), 8.4 * s, 0, 1.2);
    for (let i = 0; i < 5; i++) { const l = lantern(0.36, i % 2 ? 0xf2c443 : 0xd9302a); l.position.set(7 * s, 4.6, 8 + i * 2.6); S.add(l); }
    S.add(cyl(0.07, 0.09, 5.2, C.redDark(), 7 * s, 2.6, 7.4, 6)); S.add(cyl(0.07, 0.09, 5.2, C.redDark(), 7 * s, 2.6, 19, 6));
    S.add(cyl(0.34, 0.38, 5.4, C.stone(), 4.2 * s, 2.7, 22, 10)); circles.push([4.2 * s, 22, 0.6]);
  }
  S.add(box(46, 2.2, 0.5, brickMat(12, 1), 0, 1.1, -17));
  S.add(box(10.4, 0.7, 0.6, mat(0x9c2a22), 0, 5.6, 22)); put(plaque(temple.name, { w: 4.6, h: 1.0 }), 0, 4.75, 22.35);
  put(plaque('臨時行宮', { w: 2.4, h: 0.6, bg: '#5a4634', fg: '#f6e7c0', frame: '#3a2c20' }), 0, 6.3, 22.35);
  mergeStatic(S);
  const stations = [
    { id: 'main', kind: 'deity', deity: temple.deityKind, title: temple.deity, sub: `${temple.name}・主祀（可求籤）`, x: 0, z: -1.5, r: 1.5, face: Math.PI, look: [0, 3.5, -10.6], statue, back: 5,
      info: `${temple.blurb} 這裡是信眾集氣啟動的臨時行宮，廟方正式進駐後將依實景重建。`, extras: ['lot', 'bwei'] },
    { id: 'lot_main', kind: 'lot', title: '🎋 行宮求籤筒', sub: '殿前右側・走近即可搖籤', x: 3.0, z: -0.9, r: 1.55, face: Math.PI,
      info: `走到${temple.name}殿前的朱金大籤筒旁，即可直接雙手捧筒搖籤、擲筊請示靈籤。` },
    { id: 'burner', kind: 'auto', title: '香爐', sub: '廟埕中央', x: 0, z: 9.6, r: 1.5, rite: 'incense', info: '傳統上先在這裡朝外拜天公，再進殿拜主神。這個世界裡不點香，雙手合十就可以。', quiet: true },
    { id: 'exit', kind: 'exit', title: '廟門', sub: '離開廟宇・回到地圖', x: 0, z: 24.4, r: 1.8, info: '回到寶島神明地圖。' },
  ];
  return { id: temple.id, name: temple.name, group: root, boxes, circles, fades, stations, npcs: [], wanderers: [], lampTowers: [], route: ['main'], bounds: [-16.4, 16.4, -16, 25.6], spawn: { x: 0, z: 19, r: Math.PI }, board: { x: -6.2, z: 13.6, ry: 0.3 }, note: '這是信眾集氣啟動的臨時行宮' };
}
