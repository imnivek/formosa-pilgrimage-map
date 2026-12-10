// 四語國際化引擎：繁體中文（預設）／English／日本語／한국어
import { h } from './ui.js';

export const LANGS = [
  { code: 'zh-TW', label: '繁體中文', short: '繁中', flag: '🇹🇼' },
  { code: 'en',    label: 'English',  short: 'EN',   flag: '🌐' },
  { code: 'ja',    label: '日本語',    short: '日本', flag: '🇯🇵' },
  { code: 'ko',    label: '한국어',    short: '한국', flag: '🇰🇷' },
];

const DICT = {
  'zh-TW': {
    app_seal: '寶島',
    app_title: '神明朝聖地圖',
    app_tag: '探索全臺 20 大百年宮廟・3D 線上參拜 × 真實旅遊朝聖<br>交通導覽・平面圖・古蹟科普・擲筊求籤',
    app_start: '🗺️ 開啟臺灣朝聖地圖',
    app_fine: 'O2O 線上線下整合｜支援 繁中・EN・日本語・한국어',
    cr_title: '建立你的朝聖旅人',
    cr_name: '暱稱',
    cr_ph: '例如：阿明、Sakura、Alex',
    cr_ok: '完成，出發朝聖！',
    hud_merit: '功德',
    hud_lang: '語言',
    hud_audio: '音景',
    hud_home: '禪房',
    hud_map: '地圖',
    hud_menu: '選單',
    hud_mood: '時辰',
    hud_lantern: '提燈',
    hud_emote: '招呼',
    hud_minimap: '🗺️ 廟內地圖',
    map_place: '臺灣 20 大宮廟朝聖地圖',
    map_guide: '點選全臺 20 大宮廟，開啟 3D 參拜或真實交通古蹟指南',
    map_all: '全部 (20)',
    reg_north: '北部',
    reg_central: '中部',
    reg_south: '南部',
    reg_east: '東部',
    reg_island: '離島',
    map_list_btn: '📋 20大廟',
    badge_open: '3D 開放參拜',
    badge_lock: '集氣中',
    badge_here: '你在這裡',
    btn_enter_3d: '⛩️ 進入 3D 參拜',
    btn_travel: '🧭 前往（約 {km} 公里）',
    btn_support: '🙏 集氣解鎖',
    btn_supported: '🙏 已集氣',
    btn_o2o: '📖 交通・平面圖・古蹟',
    btn_gmaps: '📍 Google 地圖',
    btn_board: '📌 布告欄',
    o2o_tab_transit: '🚌 觀光交通',
    o2o_tab_floor: '🏛️ 平面圖',
    o2o_tab_heritage: '📸 文化史跡',
    o2o_addr: '實際地址',
    o2o_hours: '開放時間',
    o2o_transit_title: '國際觀光客最推薦大眾運輸',
    o2o_nearby: '周邊順遊推薦',
    o2o_floor_hint: '點選各殿查看主祀神明與參拜重點（由前門往後殿配置）',
    o2o_heritage_title: '必看建築與文化史跡亮點',
    o2o_open_maps: '📍 開啟 Google 地圖實地導航',
    o2o_photo_real: '📸 廟宇實景攝影',
    o2o_photo_art: '🏛️ 廟宇意象典藏',
    hub_title: '朝聖導覽選單',
    hub_map: '臺灣朝聖地圖',
    hub_map_sub: '20 大宮廟 O2O 導覽',
    hub_list: '20 大廟宇指南',
    hub_list_sub: '交通・平面圖・古蹟',
    hub_home: '個人禪修空間',
    hub_home_sub: '靜坐・念佛・讀經',
    hub_dex: '神明圖鑑',
    hub_find: '尋神指引',
    hub_find_sub: '依心願找守護神',
    hub_cal: '神明曆',
    hub_pass: '朝聖護照',
    hub_journal: '念佛功課簿',
    hub_audio: '音景與佛經',
    hub_audio_sub: '白噪音・梵音伴誦',
    hub_lang: '語言切換',
    hub_look: '更換造型',
    lang_title: '🌐 選擇介面語言',
    lang_lead: '即時切換繁體中文、English、日本語、한국어，方便海內外旅客朝聖。',
    close: '關閉',
    back_map: '回臺灣地圖',
  },
  en: {
    app_seal: 'FORMOSA',
    app_title: 'Taiwan Temple Pilgrimage',
    app_tag: 'Explore Taiwan’s Top 20 Iconic Temples · 3D Virtual Worship × Real Travel Guide<br>Tourist Transit · Floorplans · Heritage Education · Fortune Sticks',
    app_start: '🗺️ Open Taiwan Pilgrimage Map',
    app_fine: 'O2O Online-to-Offline Guide | 繁中 · EN · 日本語 · 한국어',
    cr_title: 'Create Your Pilgrim Avatar',
    cr_name: 'Name',
    cr_ph: 'e.g., Alex, Sakura, Ming',
    cr_ok: 'Start Pilgrimage!',
    hud_merit: 'Merit',
    hud_lang: 'Lang',
    hud_audio: 'Audio',
    hud_home: 'Zen',
    hud_map: 'Map',
    hud_menu: 'Menu',
    hud_mood: 'Light',
    hud_lantern: 'Lantern',
    hud_emote: 'Emote',
    hud_minimap: '🗺️ Temple Map',
    map_place: 'Taiwan Top 20 Temples Map',
    map_guide: 'Tap any temple for 3D worship or real-world tourist transit & heritage',
    map_all: 'All (20)',
    reg_north: 'North',
    reg_central: 'Central',
    reg_south: 'South',
    reg_east: 'East',
    reg_island: 'Islands',
    map_list_btn: '📋 Top 20',
    badge_open: '3D Open',
    badge_lock: 'Unlocking',
    badge_here: 'You are here',
    btn_enter_3d: '⛩️ Enter 3D Temple',
    btn_travel: '🧭 Travel ({km} km)',
    btn_support: '🙏 Pledge to Unlock',
    btn_supported: '🙏 Pledged',
    btn_o2o: '📖 Transit · Map · Heritage',
    btn_gmaps: '📍 Google Maps',
    btn_board: '📌 Noticeboard',
    o2o_tab_transit: '🚌 Tourist Transit',
    o2o_tab_floor: '🏛️ Floorplan',
    o2o_tab_heritage: '📸 Heritage',
    o2o_addr: 'Address',
    o2o_hours: 'Opening Hours',
    o2o_transit_title: 'Best Public Transit for Visitors',
    o2o_nearby: 'Nearby Highlights',
    o2o_floor_hint: 'Tap any hall to view deities & architecture (Front Gate → Rear Hall)',
    o2o_heritage_title: 'Must-See Architecture & Cultural Heritage',
    o2o_open_maps: '📍 Navigate with Google Maps',
    o2o_photo_real: '📸 Real Temple Photo',
    o2o_photo_art: '🏛️ Temple Archive Card',
    hub_title: 'Pilgrimage Menu',
    hub_map: 'Taiwan Map',
    hub_map_sub: 'Top 20 Temples O2O',
    hub_list: 'Top 20 Directory',
    hub_list_sub: 'Transit · Floorplans',
    hub_home: 'Zen Room',
    hub_home_sub: 'Meditation & Sutras',
    hub_dex: 'Deity Guide',
    hub_find: 'Find a Deity',
    hub_find_sub: 'Match by your wish',
    hub_cal: 'Festival Calendar',
    hub_pass: 'Pilgrim Passport',
    hub_journal: 'Practice Log',
    hub_audio: 'Soundscapes',
    hub_audio_sub: 'Rain · Bowls · Chants',
    hub_lang: 'Language',
    hub_look: 'Edit Avatar',
    lang_title: '🌐 Choose Language',
    lang_lead: 'Switch instantly between Traditional Chinese, English, Japanese, and Korean.',
    close: 'Close',
    back_map: 'Back to Taiwan Map',
  },
  ja: {
    app_seal: '宝島',
    app_title: '台湾パワースポット巡礼マップ',
    app_tag: '台湾を代表する20大名刹を巡る・3Dオンライン参拝 × 現地観光ガイド<br>アクセス案内・境内図・文化財解説・おみくじ',
    app_start: '🗺️ 台湾巡礼マップを開く',
    app_fine: 'O2O オンライン＆現地連動｜繁中・EN・日本語・한국어',
    cr_title: '旅人アバターを作成',
    cr_name: 'ニックネーム',
    cr_ph: '例：さくら、ケンジ',
    cr_ok: '巡礼へ出発！',
    hud_merit: '功徳',
    hud_lang: '言語',
    hud_audio: '音景',
    hud_home: '禅室',
    hud_map: '地図',
    hud_menu: 'メニュー',
    hud_mood: '光影',
    hud_lantern: '提灯',
    hud_emote: '挨拶',
    hud_minimap: '🗺️ 境内マップ',
    map_place: '台湾20大廟 巡礼マップ',
    map_guide: 'お寺をタップして3D参拝や現地アクセス・文化財ガイドを確認',
    map_all: 'すべて (20)',
    reg_north: '北部',
    reg_central: '中部',
    reg_south: '南部',
    reg_east: '東部',
    reg_island: '離島',
    map_list_btn: '📋 20大廟',
    badge_open: '3D参拝可',
    badge_lock: '応援中',
    badge_here: '現在地',
    btn_enter_3d: '⛩️ 3D境内へ入る',
    btn_travel: '🧭 移動する（約 {km} km）',
    btn_support: '🙏 開放を応援する',
    btn_supported: '🙏 応援済み',
    btn_o2o: '📖 交通・境内図・文化財',
    btn_gmaps: '📍 Googleマップ',
    btn_board: '📌 掲示板',
    o2o_tab_transit: '🚌 観光アクセス',
    o2o_tab_floor: '🏛️ 境内配置図',
    o2o_tab_heritage: '📸 文化財・見どころ',
    o2o_addr: '住所',
    o2o_hours: '参拝時間',
    o2o_transit_title: '旅行者におすすめの公共交通アクセス',
    o2o_nearby: '周辺のおすすめスポット',
    o2o_floor_hint: '各殿をタップすると御祭神と参拝ポイントが見られます（山門→後殿）',
    o2o_heritage_title: '必見の建築・歴史文化財',
    o2o_open_maps: '📍 Googleマップで経路を開く',
    o2o_photo_real: '📸 現地実景写真',
    o2o_photo_art: '🏛️ 廟宇アーカイブ',
    hub_title: '巡礼メニュー',
    hub_map: '台湾巡礼マップ',
    hub_map_sub: '20大名刹 O2O案内',
    hub_list: '20大廟ガイド',
    hub_list_sub: '交通・境内図・史跡',
    hub_home: '個人禅室',
    hub_home_sub: '瞑想・読経・写経',
    hub_dex: '神様図鑑',
    hub_find: '願い別ガイド',
    hub_find_sub: '願いから神様を探す',
    hub_cal: '祭事カレンダー',
    hub_pass: '巡礼パスポート',
    hub_journal: '修行ノート',
    hub_audio: '音景・読経',
    hub_audio_sub: '雨音・シンギングボウル',
    hub_lang: '言語設定',
    hub_look: 'アバター変更',
    lang_title: '🌐 表示言語を選択',
    lang_lead: '繁體中文・English・日本語・한국어 をいつでも切り替えられます。',
    close: '閉じる',
    back_map: '台湾マップへ',
  },
  ko: {
    app_seal: '대만',
    app_title: '대만 사찰 순례 지도',
    app_tag: '대만 대표 20대 사찰 탐방 · 3D 온라인 참배 × 현지 여행 가이드<br>대중교통 안내 · 평면도 · 문화유산 해설 · 운세 점괘',
    app_start: '🗺️ 대만 순례 지도 열기',
    app_fine: 'O2O 온·오프라인 통합 | 繁中 · EN · 日本語 · 한국어',
    cr_title: '순례자 아바타 만들기',
    cr_name: '닉네임',
    cr_ph: '예: 민수, 지은',
    cr_ok: '순례 출발!',
    hud_merit: '공덕',
    hud_lang: '언어',
    hud_audio: '사운드',
    hud_home: '선방',
    hud_map: '지도',
    hud_menu: '메뉴',
    hud_mood: '조명',
    hud_lantern: '등불',
    hud_emote: '인사',
    hud_minimap: '🗺️ 사찰 지도',
    map_place: '대만 20대 사찰 순례 지도',
    map_guide: '사찰을 선택해 3D 참배 또는 현지 교통·문화유산 가이드를 확인하세요',
    map_all: '전체 (20)',
    reg_north: '북부',
    reg_central: '중부',
    reg_south: '남부',
    reg_east: '동부',
    reg_island: '섬 지역',
    map_list_btn: '📋 20대 사찰',
    badge_open: '3D 참배 가능',
    badge_lock: '응원 중',
    badge_here: '현재 위치',
    btn_enter_3d: '⛩️ 3D 사찰 입장',
    btn_travel: '🧭 이동하기 (약 {km} km)',
    btn_support: '🙏 개방 응원하기',
    btn_supported: '🙏 응원 완료',
    btn_o2o: '📖 교통 · 평면도 · 유산',
    btn_gmaps: '📍 구글 지도',
    btn_board: '📌 게시판',
    o2o_tab_transit: '🚌 관광객 교통',
    o2o_tab_floor: '🏛️ 사찰 평면도',
    o2o_tab_heritage: '📸 문화유산',
    o2o_addr: '주소',
    o2o_hours: '개방 시간',
    o2o_transit_title: '외국인 여행자 추천 대중교통',
    o2o_nearby: '주변 추천 코스',
    o2o_floor_hint: '각 전각을 누르면 모신 신과 참배 포인트를 볼 수 있습니다 (정문→후전)',
    o2o_heritage_title: '꼭 봐야 할 건축 및 문화유산',
    o2o_open_maps: '📍 구글 지도로 길찾기',
    o2o_photo_real: '📸 사찰 실경 사진',
    o2o_photo_art: '🏛️ 사찰 아카이브',
    hub_title: '순례 메뉴',
    hub_map: '대만 순례 지도',
    hub_map_sub: '20대 사찰 O2O 안내',
    hub_list: '20대 사찰 가이드',
    hub_list_sub: '교통 · 평면도 · 유산',
    hub_home: '개인 선방',
    hub_home_sub: '명상 · 염불 · 독경',
    hub_dex: '신령 도감',
    hub_find: '소원별 신 찾기',
    hub_find_sub: '소원에 맞는 수호신',
    hub_cal: '축제 달력',
    hub_pass: '순례 여권',
    hub_journal: '수행 일지',
    hub_audio: '사운드·독경',
    hub_audio_sub: '빗소리 · 싱잉볼',
    hub_lang: '언어 설정',
    hub_look: '아바타 변경',
    lang_title: '🌐 언어 선택',
    lang_lead: '繁體中文, English, 日本語, 한국어로 즉시 전환할 수 있습니다.',
    close: '닫기',
    back_map: '대만 지도로',
  },
};

let currentLang = 'zh-TW';

export function initLang(profile) {
  const saved = profile?.lang || localStorage.getItem('formosa-lang') || 'zh-TW';
  currentLang = DICT[saved] ? saved : 'zh-TW';
  if (profile) profile.lang = currentLang;
  applyDOMi18n();
  return currentLang;
}

export function getLang() { return currentLang; }

export function t(key, vars) {
  let s = (DICT[currentLang] && DICT[currentLang][key]) || DICT['zh-TW'][key] || key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

export function pick(obj, fallback = '') {
  if (!obj) return fallback;
  if (typeof obj === 'string') return obj;
  return obj[currentLang] || obj['zh-TW'] || obj.en || fallback;
}

export function setLang(game, code) {
  if (!DICT[code]) return;
  currentLang = code;
  localStorage.setItem('formosa-lang', code);
  if (game?.profile) { game.profile.lang = code; game.save(); }
  document.documentElement.lang = code === 'zh-TW' ? 'zh-Hant-TW' : code;
  applyDOMi18n();
  // 同步更新目前畫面（地圖／廟宇／HUD）
  if (game?.ui) {
    game.ui.refreshMe();
    const langBtn = document.getElementById('btn-lang');
    const meta = LANGS.find((l) => l.code === code);
    if (langBtn && meta) {
      const lb = langBtn.querySelector('.m-lb');
      if (lb) lb.textContent = meta.short;
    }
  }
  if (game?.scene === game?.map && game?.entered) {
    game.map.hud();
    game.map.refreshAll();
    game.map.renderRegionBar?.();
  }
}

export function applyDOMi18n() {
  const setTxt = (id, key, html = false) => {
    const el = document.getElementById(id); if (!el) return;
    if (html) el.innerHTML = t(key); else el.textContent = t(key);
  };
  setTxt('t-seal', 'app_seal');
  setTxt('t-title', 'app_title');
  setTxt('t-tag', 'app_tag', true);
  setTxt('btn-start', 'app_start');
  setTxt('t-fine', 'app_fine');
  setTxt('cr-title', 'cr_title');
  setTxt('cr-name-lb', 'cr_name');
  setTxt('cr-ok', 'cr_ok');
  const crName = document.getElementById('cr-name'); if (crName) crName.placeholder = t('cr_ph');
  const meritLb = document.getElementById('hud-merit-lb'); if (meritLb) meritLb.textContent = t('hud_merit');
  const mapBtn = (id, key) => { const el = document.querySelector(`#${id} .m-lb, #${id} span:last-child`); if (el) el.textContent = t(key); };
  mapBtn('btn-audio', 'hud_audio');
  mapBtn('btn-home', 'hud_home');
  mapBtn('btn-backmap', 'hud_map');
  mapBtn('btn-menu', 'hud_menu');
  mapBtn('btn-mood', 'hud_mood');
  mapBtn('btn-lantern', 'hud_lantern');
  mapBtn('btn-emote', 'hud_emote');
  const mmTag = document.querySelector('#minimap-wrap .mm-tag'); if (mmTag) mmTag.textContent = t('hud_minimap');
  const meta = LANGS.find((l) => l.code === currentLang);
  const langLb = document.querySelector('#btn-lang .m-lb');
  if (langLb && meta) langLb.textContent = meta.short;
  // 更新首頁語言按鈕高亮
  document.querySelectorAll('#title-langs button').forEach((b) => b.classList.toggle('on', b.dataset.lang === currentLang));
}

export function openLangPicker(game) {
  const list = h('div', { class: 'list' }, LANGS.map((l) => h('button', {
    class: 'item' + (l.code === currentLang ? ' on' : ''),
    on: { click: () => { game.sound.tick(); setLang(game, l.code); m.close(); game.ui.toast(`${l.flag} ${l.label}`); } },
  }, h('span', { class: 'ic' }, l.flag), h('div', { class: 'col' }, h('b', {}, l.label), h('small', {}, l.code)), h('span', { class: 'r' }, l.code === currentLang ? '✓' : '▸'))));
  const m = game.ui.modal({ title: t('lang_title'), lead: t('lang_lead'), body: list, actions: [{ label: t('close') }] });
}
