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
const ZH = 'zh-TW', HAN = /[㐀-鿿]/;

// ─────────────────────────────────────────────────────────────────────────────
// 全站翻譯層
// 程式裡的畫面文字一律寫繁體中文；這一層在文字「放上畫面的那一刻」查字典換成目前語言，
// 並記住原文，所以切換語言時整個畫面（含已經打開的卡片、彈窗、提示）會立刻跟著換。
// 字典來源（優先序）：上面的 DICT → 宮廟四語資料 L(...)（見 reg）→ i18n/<語言>.js 的整包字典。
// 字典的鍵就是中文原文；含 {0}、{1}、{km} 的鍵是樣板，會比對帶數字或名稱的句子。
// 查不到的句子維持中文，並記在 window.__i18nMiss，方便補字典。
// ─────────────────────────────────────────────────────────────────────────────
const packs = {};          // lang -> { exact: Map, pats: [], cache: Map, loaded: bool }
const dyn = {};            // lang -> Map（宮廟四語資料）
const listeners = new Set();
const miss = new Set();
if (typeof window !== 'undefined') window.__i18nMiss = miss;

const esc = (x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
function makePattern(key, out) {
  const toks = key.split(/(\{\w+\})/).filter((x) => x !== '');
  const lits = toks.filter((x) => !/^\{\w+\}$/.test(x)), lit = lits.join('');
  const q = lit.length >= 6 ? '*?' : '+?';     // 長樣板的空格可以是空的（句尾可有可無的補充）
  const names = [], blank = [];
  let src = '', prevPh = false;
  for (const tok of toks) {
    const m = /^\{(\w+)\}$/.exec(tok);
    if (!m) { src += esc(tok); prevPh = false; continue; }
    if (prevPh) blank.push(m[1]);               // 兩個空格黏在一起：合成一段一起查，譯文放在前一格
    else { names.push(m[1]); src += `([\\s\\S]${q})`; }
    prevPh = true;
  }
  const han = (lit.match(/[㐀-鿿]/g) || []).length;
  const hint = lits.slice().sort((a, b) => b.length - a.length)[0] || '';
  return { re: new RegExp('^' + src + '$'), names, blank, out, hint, han, w: lit.length };
}
function packOf(lang) {
  if (packs[lang]) return packs[lang];
  const p = packs[lang] = { exact: new Map(), pats: [], cache: new Map(), memo: new Map(), loaded: false };
  for (const [k, zh] of Object.entries(DICT[ZH])) {
    const v = DICT[lang]?.[k]; if (!v || /<\w/.test(zh)) continue;
    if (/\{\w+\}/.test(zh)) p.pats.push(makePattern(zh, v)); else p.exact.set(zh, v);
  }
  return p;
}
function addEntries(lang, obj, override = false) {
  const p = packOf(lang);
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v !== 'string' || !v) continue;
    if (/\{\w+\}/.test(k)) p.pats.push(makePattern(k, v));
    else if (override || !p.exact.has(k)) p.exact.set(k, v);
  }
  p.pats.sort((a, b) => b.w - a.w);
  p.cache.clear(); p.memo.clear();
}
async function loadPack(lang) {
  if (lang === ZH) return;
  const p = packOf(lang); if (p.loaded || p.loading) return p.loading;
  p.loading = import(`./i18n/${lang}.js`).then((m) => { addEntries(lang, m.default || {}); p.loaded = true; }).catch((e) => { console.warn('[i18n] 字典載入失敗', lang, e); p.loading = null; });
  return p.loading;
}

// 宮廟四語資料：建立 L(zh, en, ja, ko) 時順手登記，之後畫面上出現同一句中文就能換
export function reg(obj) {
  const zh = obj?.[ZH]; if (!zh) return obj;
  for (const l of LANGS) {
    if (l.code === ZH || obj[l.code] == null) continue;
    const m = dyn[l.code] || (dyn[l.code] = new Map()), v = obj[l.code];
    if (Array.isArray(zh)) zh.forEach((z, i) => { if (typeof z === 'string' && typeof v?.[i] === 'string' && !m.has(z.trim())) m.set(z.trim(), v[i]); });
    else if (typeof zh === 'string' && typeof v === 'string' && !m.has(zh.trim())) m.set(zh.trim(), v);
  }
  return obj;
}

// 農曆日期是程式組出來的（農曆正月初九），用規則換算
const CN1 = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
const CNM = { 正: 1, ...CN1, 十一: 11, 冬: 11, 十二: 12, 臘: 12 };
const DAY = '初[一二三四五六七八九十]|十[一二三四五六七八九]|二十|廿[一二三四五六七八九]|三十';
const LUNAR = new RegExp(`^(農曆)?(閏)?(正|十一|十二|冬|臘|[一二三四五六七八九十])月(${DAY})?$`);
const LDAY = new RegExp(`^(${DAY})$`);
const dayNum = (s) => (s === '二十' ? 20 : s === '三十' ? 30 : (s[0] === '初' ? 0 : s[0] === '十' ? 10 : 20) + CN1[s[1]]);
function lunarRule(s, lang) {
  let m = LUNAR.exec(s);
  if (m && (m[1] || m[4])) {
    const mo = CNM[m[3]], d = m[4] ? dayNum(m[4]) : 0, leap = !!m[2];
    if (lang === 'en') return `Lunar ${leap ? 'leap ' : ''}${d ? `${mo}/${d}` : `month ${mo}`}`;
    if (lang === 'ja') return `旧暦${leap ? '閏' : ''}${mo}月${d ? d + '日' : ''}`;
    return `음력 ${leap ? '윤' : ''}${mo}월${d ? ` ${d}일` : ''}`;
  }
  m = LDAY.exec(s);
  if (m) { const d = dayNum(m[1]); return lang === 'en' ? `day ${d}` : lang === 'ja' ? `${d}日` : `${d}일`; }
  return null;
}

const SEPS = [/\s*\n\s*/g, /[ \t]*　[ \t]*/g, /\s*[｜|]\s*/g, /\s+[—·]\s+/g, /\s*[／：]\s*/g, /\s*[（）]\s*/g, /\s*・\s*/g, /\s*、\s*/g];
const PUNCT = { '・': ' · ', '｜': ' | ', '|': ' | ', '／': ' / ', '（': ' (', '）': ') ', '：': ': ', '、': ', ', '，': ', ', '。': '. ', '；': '; ', '！': '! ', '？': '? ', '「': ' “', '」': '” ', '『': ' “', '』': '” ', '\u3000': ' — ' };
const fixSep = (x, lang) => (lang === 'ja' || /\n/.test(x) ? x : PUNCT[x.trim() || (x.includes('\u3000') ? '\u3000' : x)] || x);
// 英文、韓文不用全形標點：譯文裡殘留的全形標點一律換成半形
const punct = (x) => x.replace(/[・｜／（）：、，。；！？「」『』\u3000]/g, (c) => PUNCT[c]).replace(/ {2,}/g, ' ').replace(/\( /g, '(').replace(/ ([),.;!?:”])/g, '$1').replace(/“ /g, '“').trim();
const AFFIX = /^([^\p{L}]*)([\s\S]*?)([^\p{L}]*)$/u;
const tidy = (x) => x.replace(/ {2,}/g, ' ').replace(/\( /g, '(').replace(/ \)/g, ')').trim();

function lookup(core, lang, depth) {
  const p = packOf(lang);
  if (p.memo.has(core)) return p.memo.get(core);
  const r = lookup1(core, lang, depth, p);
  if (depth === 0 || r != null) p.memo.set(core, r);
  return r;
}
function lookup1(core, lang, depth, p) {
  let v = p.exact.get(core); if (v != null) return v;
  v = dyn[lang]?.get(core); if (v != null) return v;
  v = lunarRule(core, lang); if (v != null) return v;
  if (depth > 5) return null;
  const sub = (x) => { if (!HAN.test(x)) return x; const t = x.trim(); const r = lookup(t, lang, depth + 1); return r == null ? x : x.replace(t, () => r); };
  // 樣板（帶數字或名稱的句子）
  for (const pat of p.pats) {
    if (pat.hint && !core.includes(pat.hint)) continue;
    const m = pat.re.exec(core); if (!m) continue;
    const caps = m.slice(1);
    if ((pat.w < 6 || pat.han < 2) && caps.some((x) => HAN.test(x) && lookup(x.trim(), lang, depth + 1) == null)) continue;   // 短樣板帶入的名稱要查得到，才不會半中半外
    if (caps.some((x) => /[｜|\n\u3000]|\s[—·]\s/.test(x) || (/・/.test(x) && lookup(x.trim(), lang, depth + 1) == null))) continue;   // 帶入的值不該跨過分隔符號
    return pat.out.replace(/\{(\w+)\}/g, (all, name) => { if (pat.blank.includes(name)) return ''; const i = pat.names.indexOf(name); return i < 0 ? all : sub(m[i + 1]); });
  }
  // 前後的符號、數字先拿掉再查（「🙏 合十參拜」「功德 12」「1. 山門」）
  const a = AFFIX.exec(core);
  if (a && (a[1] || a[3]) && a[2] && !/[・｜|\n、—·\u3000]/.test(a[1] + a[3])) {
    const mid = lookup(a[2], lang, depth + 1);
    if (mid != null) return a[1] + mid + a[3];
  }
  // 從分隔符號切成兩半各自查（先切大的分隔，再切小的）；有一半查不到就換下一個切點，都不行就整句不動
  for (const re of SEPS) {
    re.lastIndex = 0; const cuts = [];
    for (let m = re.exec(core); m && cuts.length < 6; m = re.exec(core)) { cuts.push([m.index, m[0]]); if (!m[0].length) re.lastIndex++; }
    for (const [i, sepStr] of cuts) {
      const L = core.slice(0, i), R = core.slice(i + sepStr.length);
      if (!L.trim() || !R.trim()) continue;
      const l = HAN.test(L) ? lookup(L.trim(), lang, depth + 1) : L; if (l == null) continue;
      const r = HAN.test(R) ? lookup(R.trim(), lang, depth + 1) : R; if (r == null) continue;
      return tidy(l + fixSep(sepStr, lang) + r);
    }
  }
  // 兩個詞直接黏在一起（神明名＋「聖誕」「飛昇紀念日」）：前半要是字典裡的詞，後半查得到才算
  if (depth < 4 && !/\s/.test(core)) for (let i = core.length - 2; i >= 2; i--) {
    const L = p.exact.get(core.slice(0, i)) ?? dyn[lang]?.get(core.slice(0, i)); if (L == null) continue;
    const R = lookup(core.slice(i), lang, depth + 2); if (R == null) continue;
    return lang === 'ja' ? L + R : `${L} ${R}`;
  }
  return null;
}

// 把一句中文換成目前語言；查不到就回傳原文。畫在 canvas 上的字（小地圖）請直接呼叫這個。
export function tr(s) {
  if (currentLang === ZH || typeof s !== 'string' || !HAN.test(s)) return s;
  const p = packOf(currentLang);
  const c = p.cache.get(s); if (c !== undefined) return c;
  const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s);
  let o = lookup(m[2], currentLang, 0);
  if (o != null && currentLang !== 'ja') o = punct(o);
  const out = o == null ? s : m[1] + o + m[3];
  if (o == null && p.loaded && miss.size < 800) miss.add(m[2]);
  if (p.cache.size > 6000) { p.cache.clear(); p.memo.clear(); }
  p.cache.set(s, out);
  return out;
}

// ───────── 畫面文字自動翻譯（文字節點與幾個屬性） ─────────
const ATTRS = ['placeholder', 'aria-label', 'title', 'alt'];
const srcText = new WeakMap();   // 文字節點 -> { src, out }
const srcAttr = new WeakMap();   // 元素 -> { 屬性: { src, out } }
const skip = (el) => !el || /^(SCRIPT|STYLE|TEXTAREA)$/.test(el.nodeName) || !!el.closest?.('[data-notr]');
function trText(n) {
  const cur = n.data; let rec = srcText.get(n);
  if (!rec || rec.out !== cur) rec = { src: cur, out: cur };      // 不是我們寫的＝程式剛放了新文字
  if (currentLang === ZH) { srcText.delete(n); if (rec.src !== cur) n.data = rec.src; return; }
  if (!HAN.test(rec.src)) { srcText.delete(n); return; }
  rec.out = tr(rec.src); srcText.set(n, rec);
  if (rec.out !== cur) n.data = rec.out;
}
function trAttrs(el) {
  let recs = srcAttr.get(el);
  for (const a of ATTRS) {
    const cur = el.getAttribute(a); if (cur == null) continue;
    let rec = recs?.[a];
    if (!rec || rec.out !== cur) rec = { src: cur, out: cur };
    if (currentLang === ZH) { if (recs) delete recs[a]; if (rec.src !== cur) el.setAttribute(a, rec.src); continue; }
    if (!HAN.test(rec.src)) continue;
    rec.out = tr(rec.src); (recs || (recs = {}))[a] = rec; srcAttr.set(el, recs);
    if (rec.out !== cur) el.setAttribute(a, rec.out);
  }
}
const ATTR_SEL = ATTRS.map((a) => `[${a}]`).join(',');
function trTree(root) {
  if (root.nodeType === 3) { if (!skip(root.parentElement)) trText(root); return; }
  if (root.nodeType !== 1 || skip(root)) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) if (!skip(n.parentElement)) trText(n);
  if (root.matches(ATTR_SEL)) trAttrs(root);
  root.querySelectorAll(ATTR_SEL).forEach((el) => { if (!skip(el)) trAttrs(el); });
}
let observer = null;
function watch() {
  if (observer || typeof MutationObserver === 'undefined') return;
  observer = new MutationObserver((muts) => {
    if (currentLang === ZH) return;
    for (const m of muts) {
      if (m.type === 'characterData') { if (!skip(m.target.parentElement)) trText(m.target); }
      else if (m.type === 'attributes') { if (!skip(m.target)) trAttrs(m.target); }
      else for (const n of m.addedNodes) trTree(n);
    }
  });
  observer.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
}
function retranslate() {
  if (typeof document === 'undefined' || !document.body) return;
  trTree(document.body);
  document.title = currentLang === ZH ? '寶島神明朝聖地圖' : `${real('app_title')}`;
  for (const fn of listeners) { try { fn(currentLang); } catch (e) { console.warn(e); } }
}
function activate() {
  watch(); retranslate();
  const lang = currentLang;
  if (lang !== ZH) loadPack(lang)?.then(() => { if (currentLang === lang) retranslate(); });
}
// 畫在 canvas 上、不會自動更新的東西（小地圖）用這個接語言切換
export function onLang(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function initLang(profile) {
  const saved = profile?.lang || localStorage.getItem('formosa-lang') || ZH;
  currentLang = DICT[saved] ? saved : ZH;
  if (profile) profile.lang = currentLang;
  document.documentElement.lang = currentLang === ZH ? 'zh-Hant-TW' : currentLang;
  applyDOMi18n(); activate();
  return currentLang;
}

export function getLang() { return currentLang; }

// 目前語言的實際譯文（只給首頁那幾個固定欄位用）
function real(key) { return (DICT[currentLang] && DICT[currentLang][key]) || DICT[ZH][key] || key; }

// 介面字串：一律回傳中文原文，交給翻譯層在上畫面時換成目前語言（這樣切換語言時已顯示的也會跟著換）
export function t(key, vars) {
  let s = DICT[ZH][key] || key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

// 四語資料物件：回傳中文原文（譯文在 reg 登記過，由翻譯層負責換）
export function pick(obj, fallback = '') {
  if (!obj) return fallback;
  if (typeof obj === 'string') return obj;
  if (obj[ZH] != null) { reg(obj); return obj[ZH]; }
  return obj[currentLang] || obj.en || fallback;
}

export function setLang(game, code) {
  if (!DICT[code]) return;
  currentLang = code;
  localStorage.setItem('formosa-lang', code);
  if (game?.profile) { game.profile.lang = code; game.save(); }
  document.documentElement.lang = code === ZH ? 'zh-Hant-TW' : code;
  applyDOMi18n();
  activate();
}

// 首頁的固定欄位直接換（不必等整包字典下載）；其餘畫面都交給翻譯層
export function applyDOMi18n() {
  const setTxt = (id, key, html = false) => {
    const el = document.getElementById(id); if (!el) return;
    el.dataset.notr = '';   // 這幾格已經是譯文，翻譯層不用再碰
    if (html) el.innerHTML = real(key); else el.textContent = real(key);
  };
  setTxt('t-seal', 'app_seal');
  setTxt('t-title', 'app_title');
  setTxt('t-tag', 'app_tag', true);
  setTxt('btn-start', 'app_start');
  setTxt('t-fine', 'app_fine');
  const meta = LANGS.find((l) => l.code === currentLang);
  const langLb = document.querySelector('#btn-lang .m-lb');
  if (langLb && meta) langLb.textContent = meta.short;
  document.querySelectorAll('#title-langs button').forEach((b) => b.classList.toggle('on', b.dataset.lang === currentLang));
}

export function openLangPicker(game) {
  const list = h('div', { class: 'list', 'data-notr': '' }, LANGS.map((l) => h('button', {
    class: 'item' + (l.code === currentLang ? ' on' : ''),
    on: { click: () => { game.sound.tick(); setLang(game, l.code); m.close(); game.ui.toast(`${l.flag} ${l.label}`); } },
  }, h('span', { class: 'ic' }, l.flag), h('div', { class: 'col' }, h('b', {}, l.label), h('small', {}, l.code)), h('span', { class: 'r' }, l.code === currentLang ? '✓' : '▸'))));
  const m = game.ui.modal({ title: t('lang_title'), lead: t('lang_lead'), body: list, actions: [{ label: t('close') }] });
}
