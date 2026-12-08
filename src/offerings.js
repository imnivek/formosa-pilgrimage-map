// 3D 供品物件、手提祈福燈籠與艋舺龍山寺古蹟細節賞析資料
import * as THREE from 'three';
import { mat, glow, box, cyl, ball, cone, add, C } from './gfx.js';

// ───────── 5 款 3D 實體供品（可親手捧起並擺放在供桌上） ─────────
export const OFFERINGS = [
  {
    id: 'flowers', icon: '🪷', name: '清淨蘭花束', tag: '清淨莊嚴',
    desc: '以鮮花供佛，象徵心如蓮花清淨無染、人緣芬芳。',
    likes: ['guanyin', 'sanbao', 'dizang', 'amituo', 'yaoshi', 'shijia'],
    delight: '花香清雅，菩薩微笑受供：願你心境如花綻放，所到之處皆結善緣。',
  },
  {
    id: 'oranges', icon: '🍊', name: '大吉柑橘盤', tag: '大吉大利',
    desc: '「橘」與「吉」諧音，五顆金橘疊成福塔，全殿神明皆宜。',
    likes: ['mazu', 'tudigong', 'tiangong', 'guangong', 'sanguan'],
    delight: '金橘飽滿大吉！神明歡喜賜福：願你事事順心、好運連連。',
  },
  {
    id: 'peach', icon: '🍑', name: '壽桃紅龜粿', tag: '延年安康',
    desc: '傳統台灣敬神必備點心，祈求長輩康泰、全家平安長壽。',
    likes: ['huatuo', 'mazu', 'tudigong', 'zhusheng'],
    delight: '紅龜壽桃暖人心！神明點頭微笑：願你與家人身體硬朗、福壽綿長。',
  },
  {
    id: 'wenchang', icon: '🎋', name: '文昌三寶盤', tag: '包中聰明',
    desc: '青蔥（聰明）、芹菜（勤奮）、肉粽（包中），考生與上班族必拜！',
    likes: ['wenchang', 'kuixing', 'ziyang'],
    delight: '文昌帝君眼前一亮、提筆點魁！賜你文思泉湧、金榜題名、步步高升！',
  },
  {
    id: 'sweets', icon: '🍬', name: '喜糖桂圓茶', tag: '甜蜜良緣',
    desc: '月老最愛甜甜的喜糖與桂圓紅棗茶，象徵「甜甜蜜蜜、圓圓滿滿」。',
    likes: ['yuelao'],
    delight: '月老開心捻鬚大笑：「這糖真甜！紅線我幫你牽得更牢囉！」',
  },
];

// 依品項建出公仔畫風的 3D 供品模型（底部中心在原點）
export function buildOffering3D(id) {
  const g = new THREE.Group();
  // 朱紅金邊圓形供盤
  add(g,
    cyl(0.28, 0.22, 0.05, C.red(), 0, 0.025, 0, 18),
    cyl(0.29, 0.29, 0.015, C.gold(), 0, 0.052, 0, 18),
  );
  if (id === 'flowers') {
    add(g, cyl(0.08, 0.11, 0.24, mat(0x2a7a9b), 0, 0.17, 0, 12), cyl(0.09, 0.09, 0.02, C.gold(), 0, 0.29, 0, 12));
    const cols = [0xf7a8c0, 0xffd778, 0xff8fab, 0xfaf6ee, 0xf7a8c0];
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      add(g, ball(0.075, mat(cols[i]), Math.cos(a) * 0.09, 0.34 + (i % 2) * 0.05, Math.sin(a) * 0.09, 1, 0.85, 1, 10));
    }
    add(g, ball(0.06, mat(0xffe066), 0, 0.4, 0, 1, 0.8, 1, 8));
  } else if (id === 'oranges') {
    const org = mat(0xff8c24), leaf = mat(0x3f9b53);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      add(g, ball(0.085, org, Math.cos(a) * 0.11, 0.13, Math.sin(a) * 0.11, 1.05, 0.92, 1.05, 10));
    }
    add(g, ball(0.09, org, 0, 0.26, 0, 1.05, 0.92, 1.05, 10), box(0.08, 0.015, 0.04, leaf, 0.04, 0.35, 0));
  } else if (id === 'peach') {
    const pk = mat(0xff88a8), cr = mat(0xfff0d4), rd = mat(0xd9382e);
    add(g,
      ball(0.11, cr, -0.09, 0.15, 0.04, 1, 1.08, 1, 10),
      cone(0.07, 0.09, pk, -0.09, 0.25, 0.04, 10),
      ball(0.11, cr, 0.09, 0.15, 0.04, 1, 1.08, 1, 10),
      cone(0.07, 0.09, pk, 0.09, 0.25, 0.04, 10),
      ball(0.12, rd, 0, 0.11, -0.1, 1.25, 0.48, 0.9, 10),
    );
  } else if (id === 'wenchang') {
    const gr = mat(0x4ea854), gr2 = mat(0x76c86a), wh = mat(0xf6f2e8), leaf = mat(0x3d7d44);
    for (let i = 0; i < 3; i++) {
      const s = cyl(0.018, 0.022, 0.34, i % 2 ? gr : gr2, -0.08 + i * 0.04, 0.14, -0.05 + i * 0.04, 8);
      s.rotation.z = -0.7; g.add(s);
    }
    add(g, cone(0.1, 0.18, leaf, 0.09, 0.15, 0.05, 4), ball(0.075, wh, -0.1, 0.12, 0.08, 1.1, 0.85, 1.1, 10));
  } else {
    const cup = mat(0xf6e6c4), tea = mat(0x8c3a1e), pk = mat(0xff7aa8), yl = mat(0xffd25a), bl = mat(0x7cc6fe);
    add(g, cyl(0.07, 0.05, 0.11, cup, -0.09, 0.11, 0, 12), cyl(0.06, 0.06, 0.01, tea, -0.09, 0.165, 0, 12));
    add(g, ball(0.055, pk, 0.08, 0.11, 0.07, 1.3, 0.8, 0.8, 8), ball(0.055, yl, 0.11, 0.11, -0.05, 1.3, 0.8, 0.8, 8), ball(0.055, bl, 0.03, 0.17, 0.01, 1.3, 0.8, 0.8, 8));
  }
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.userData.keep = true; } });
  return g;
}

// ───────── 手提祈福燈籠（角色可隨時提在手上逛廟，帶真實暖光） ─────────
export function buildHandheldLantern() {
  const g = new THREE.Group();
  const handle = cyl(0.016, 0.016, 0.42, mat(0x7a4a2c), 0, 0.12, 0.12, 6);
  handle.rotation.x = 1.15;
  g.add(handle);
  const hang = new THREE.Group(); hang.position.set(0, 0.12, 0.3);
  add(hang,
    cyl(0.008, 0.008, 0.18, C.gold(), 0, -0.09, 0, 5),
    ball(0.16, mat(0xd9302a, { emissive: 0xff6b2b, emissiveIntensity: 0.9 }), 0, -0.26, 0, 1, 1.12, 1, 14),
    cyl(0.085, 0.085, 0.035, C.gold(), 0, -0.11, 0, 12),
    cyl(0.085, 0.085, 0.035, C.gold(), 0, -0.41, 0, 12),
    cyl(0.012, 0.022, 0.16, mat(0xf6c544, { emissive: 0x6a4700 }), 0, -0.5, 0, 6),
    ball(0.07, glow(0xffe6a0), 0, -0.26, 0, 1, 1, 1, 8),
  );
  const light = new THREE.PointLight(0xffb44c, 4.2, 11, 1.45);
  light.position.set(0, -0.26, 0);
  hang.add(light);
  g.add(hang);
  g.userData.hang = hang; g.userData.light = light;
  g.traverse((o) => { if (o.isMesh) o.userData.keep = true; });
  return g;
}

// ───────── 艋舺龍山寺 6 大古蹟細節賞析點（寓教於樂特寫導覽） ─────────
export const LONGSHAN_HERITAGE = [
  {
    id: 'h_lion', title: '廟埕石獅的秘密', sub: '三川殿前・分辨公獅與母獅',
    x: 5.2, z: 41.2, r: 1.9,
    cam: { p: [7.8, 2.3, 42.6], t: [5.2, 1.2, 39.4], fov: 36 },
    icon: '🦁', badge: '古蹟細節 1/6',
    art: 'lion',
    story: '走進龍山寺三川殿前，左右兩尊石獅可是有性別之分的！依傳統「男左女右（以神明視線為準）」，面對廟門時右邊是公獅、左邊是母獅。',
    fact: '觀察獅子的嘴巴和腳下：公獅通常張口含珠、腳踩繡球（象徵威武與有求必應）；母獅多半閉口微笑、腳下戲弄著小獅子（象徵守護家庭、子孫滿堂）。',
    quiz: { q: '面對廟門時，哪一隻石獅腳下會帶著小獅子？', opts: ['左邊的母獅', '右邊的公獅'], ans: 0, ok: '答對了！母獅懷抱幼獅，守護著前來參拜的每一個家庭。' },
  },
  {
    id: 'h_bronze', title: '全台罕見・銅鑄蟠龍柱', sub: '三川殿正面・歷經戰火的國寶',
    x: 2.8, z: 36.6, r: 1.8,
    cam: { p: [5.4, 3.0, 39.2], t: [1.6, 2.7, 36.2], fov: 35 },
    icon: '🐉', badge: '古蹟細節 2/6',
    art: 'dragon',
    story: '台灣多數廟宇的龍柱都是石雕，唯獨艋舺龍山寺三川殿正面立著全台絕無僅有的「銅鑄龍柱」，由近代雕刻名師洪坤福與鑄造師聯手打造。',
    fact: '龍柱上的雙龍盤旋而上、龍身鏤空雕刻細膩生動，連封神榜人物都藏在雲紋裡！二戰台北大空襲時正殿受損，這對銅龍柱卻奇蹟般安然無恙。',
    quiz: { q: '龍山寺三川殿最特別的這對龍柱是用什麼材質打造的？', opts: ['青銅鑄造', '大理石雕刻'], ans: 0, ok: '沒錯！銅鑄龍柱是龍山寺最具代表性的建築瑰寶之一。' },
  },
  {
    id: 'h_zaojing', title: '不用一根釘子・八角藻井', sub: '三川殿頂・木作斗拱奇蹟',
    x: 0, z: 30.2, r: 1.8,
    cam: { p: [0.6, 2.2, 32.8], t: [0, 6.2, 30.0], fov: 46 },
    icon: '🕸️', badge: '古蹟細節 3/6',
    art: 'zaojing',
    story: '抬頭看看三川殿正上方的天花板！這座像蜘蛛網般層層往上收束的「八角藻井」，是台灣傳統大木匠師最炫技的結構傑作。',
    fact: '整座藻井完全依靠精密的「斗拱榫卯」彼此卡合支撐，完全不用一根鐵釘！古人相信「藻」代表水草，能壓制木造建築最怕的火災。',
    quiz: { q: '古人在木造廟宇屋頂設計「藻井」，除了美觀之外還有什麼寓意？', opts: ['以水草意象祈求防火平安', '用來收集雨水灌溉'], ans: 0, ok: '完全正確！「藻」屬水，寄託了古人祈求免於祝融之災的智慧。' },
  },
  {
    id: 'h_yulu', title: '正殿御路石・神明專屬步道', sub: '圓通寶殿月台前・九龍陛石',
    x: 0, z: 17.5, r: 1.9,
    cam: { p: [3.2, 2.4, 18.8], t: [0, 0.8, 15.6], fov: 36 },
    icon: '🪜', badge: '古蹟細節 4/6',
    art: 'yulu',
    story: '正殿月台中央這塊斜斜的石雕斜坡，叫做「御路（螭陛）」，兩旁才是信眾走的石階。',
    fact: '古代御路是皇帝與神明鑾轎經過的尊貴通道，上面雕著祥雲與蟠龍，信眾上台階時記得走左右兩側的階梯，把正中央留給神明喔！',
    quiz: { q: '登上正殿月台時，信眾應該怎麼走才合乎禮節？', opts: ['走左右兩側石階，不踩中間御路', '直接從正中央斜坡走上去'], ans: 0, ok: '太棒了！懂得敬重禮俗，參拜起來也更有儀式感。' },
  },
  {
    id: 'h_bell', title: '晨鐘暮鼓・護龍鐘鼓樓', sub: '東護龍屋頂・除夕 108 響平安鐘',
    x: 13.8, z: 14.0, r: 2.0,
    cam: { p: [9.2, 4.2, 18.8], t: [17.9, 8.2, 14.0], fov: 40 },
    icon: '🔔', badge: '古蹟細節 5/6',
    art: 'bell',
    story: '抬頭望向東西護龍的屋頂，東側是鐘樓、西側是鼓樓，採用台灣少見的「扁六角轎頂式重簷」造型，線條優雅又莊嚴。',
    fact: '俗話說「左鐘右鼓、晨鐘暮鼓」：早晨先敲鐘喚醒眾生，傍晚擊鼓安定人心。每年除夕夜，龍山寺更會敲響 108 響平安鐘，象徵消除人生 108 種煩惱。',
    quiz: { q: '除夕夜敲響 108 響平安鐘，在傳統文化裡代表什麼意思？', opts: ['消除人生 108 種煩惱、迎來平安', '代表建廟 108 週年'], ans: 0, ok: '答對了！鐘聲悠遠，願你一整年的煩惱都隨鐘聲散去。' },
  },
  {
    id: 'h_yuelao', title: '月老廳與紅線傳說', sub: '西廂・全台最靈驗的姻緣聖地之一',
    x: -13.6, z: -7.2, r: 1.8,
    cam: { p: [-12.6, 2.4, -8.0], t: [-19.3, 2.2, -10.15], fov: 38 },
    icon: '🧵', badge: '古蹟細節 6/6',
    art: 'yuelao',
    story: '龍山寺西廂的月老神君享譽海內外，無論祈求正緣、感情升溫，還是商場人緣貴人，總吸引滿滿信眾前來。',
    fact: '傳統求紅線前，記得先從正殿一路參拜完所有神明，最後才到月老廳稟報姓名與心願，連續擲得聖筊才把紅線過香爐帶回家珍藏！',
    quiz: { q: '依龍山寺傳統，想向月老求紅線前，應該怎麼做最有禮貌？', opts: ['先從正殿依序拜完各殿神明，再來月老廳', '一進廟門直接衝去拿紅線'], ans: 0, ok: '答對了！先向主神與眾神明打招呼，再請月老幫忙最周到！' },
  },
];

// 精緻內嵌 SVG 建築插畫圖騰（給古蹟賞析卡與影像化布告欄用，純向量零外部依賴）
export function heritageSVG(art) {
  const wrap = (inner, bg = '#fdf2da') => `<svg viewBox="0 0 240 120" class="h-svg" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="120" rx="14" fill="${bg}"/>${inner}</svg>`;
  if (art === 'lion') return wrap(`<circle cx="120" cy="64" r="46" fill="#f6e0b3"/><rect x="52" y="92" width="136" height="14" rx="4" fill="#c9b48a"/><circle cx="90" cy="66" r="22" fill="#e6d6b5" stroke="#8a5a36" stroke-width="2.5"/><circle cx="150" cy="66" r="22" fill="#e6d6b5" stroke="#8a5a36" stroke-width="2.5"/><circle cx="90" cy="85" r="9" fill="#d23a2b"/><text x="90" y="34" text-anchor="middle" font-size="11" fill="#8a1c16" font-weight="700">公獅・踩繡球</text><circle cx="156" cy="84" r="7" fill="#f3e6ca" stroke="#8a5a36" stroke-width="2"/><text x="150" y="34" text-anchor="middle" font-size="11" fill="#8a1c16" font-weight="700">母獅・戲幼獅</text>`);
  if (art === 'dragon') return wrap(`<rect x="102" y="14" width="36" height="92" rx="6" fill="#b8862e" stroke="#6b4a14" stroke-width="2.5"/><path d="M92 92 C148 80, 92 60, 148 46 C128 32, 98 30, 120 18" fill="none" stroke="#f6d36b" stroke-width="7" stroke-linecap="round"/><circle cx="120" cy="18" r="7" fill="#d23a2b"/><text x="188" y="64" text-anchor="middle" font-size="12" fill="#6b4226" font-weight="700">銅鑄鏤空</text><text x="52" y="64" text-anchor="middle" font-size="12" fill="#6b4226" font-weight="700">蟠龍盤柱</text>`);
  if (art === 'zaojing') return wrap(`<polygon points="120,12 162,28 178,60 162,92 120,108 78,92 62,60 78,28" fill="#9c2a22" stroke="#f2c443" stroke-width="3"/><polygon points="120,24 150,36 162,60 150,84 120,96 90,84 78,60 90,36" fill="#c93a2b" stroke="#f6d98a" stroke-width="2.5"/><polygon points="120,38 138,46 146,60 138,74 120,82 102,74 94,60 102,46" fill="#f2c443"/><circle cx="120" cy="60" r="9" fill="#8a1c16"/>`);
  if (art === 'yulu') return wrap(`<rect x="28" y="24" width="52" height="76" fill="#dfd2b5" stroke="#a68d60" stroke-width="2"/><rect x="160" y="24" width="52" height="76" fill="#dfd2b5" stroke="#a68d60" stroke-width="2"/><path d="M28 42 H80 M28 58 H80 M28 74 H80 M28 90 H80 M160 42 H212 M160 58 H212 M160 74 H212 M160 90 H212" stroke="#a68d60" stroke-width="2"/><rect x="86" y="24" width="68" height="76" rx="4" fill="#c9b48a" stroke="#d9a441" stroke-width="2.5"/><path d="M102 84 Q120 62 108 48 Q126 36 138 56 Q124 72 136 86" fill="none" stroke="#8a5a36" stroke-width="3.5" stroke-linecap="round"/><text x="120" y="18" text-anchor="middle" font-size="11" fill="#8a1c16" font-weight="700">中走神明・兩側信眾</text>`);
  if (art === 'bell') return wrap(`<path d="M74 44 L120 18 L166 44 Z" fill="#e8742f" stroke="#f2c443" stroke-width="2.5"/><rect x="92" y="44" width="56" height="54" fill="#9c2a22"/><path d="M104 54 C104 48,136 48,136 54 L142 86 L98 86 Z" fill="#d9a441" stroke="#6b4a14" stroke-width="2"/><circle cx="120" cy="88" r="5" fill="#fff2b8"/><text x="48" y="72" text-anchor="middle" font-size="12" fill="#8a1c16" font-weight="700">東・晨鐘</text><text x="192" y="72" text-anchor="middle" font-size="12" fill="#8a1c16" font-weight="700">西・暮鼓</text>`);
  return wrap(`<circle cx="76" cy="60" r="24" fill="#ffccd8"/><circle cx="164" cy="60" r="24" fill="#ffd9a0"/><path d="M76 60 C102 28, 138 92, 164 60" fill="none" stroke="#d23a2b" stroke-width="4" stroke-dasharray="5 3"/><circle cx="120" cy="60" r="8" fill="#d23a2b"/><text x="120" y="104" text-anchor="middle" font-size="12" fill="#8a1c16" font-weight="700">千里姻緣一線牽</text>`);
}
