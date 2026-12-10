// 世界觀系統：神明圖鑑（結緣收集）、尋神、神明曆、宮廟布告欄與追蹤、科儀小卡、初心任務、選單
// 資料在 deities.js；這裡只管「玩家知道什麼、收集到什麼、接下來可以去哪」。進度一樣只存在本機。
import * as THREE from 'three';
import { h } from './ui.js';
import { TEMPLES, templeById } from './data.js';
import { DEITIES, NEEDS, FESTIVALS, RITES } from './deities.js';
import { makeDeity, variant, manifest, applyEnv } from './models.js';
import { t } from './i18n.js';
import { SKILLS, skillCount, openSkillBook } from './skills.js';
import { openDeityChat, hasDeityPersona } from './deity_chat.js';

const ST = (g) => { const p = g.profile; p.met ||= {}; p.follow ||= { d: [], t: [] }; p.rites ||= {}; p.quest ||= { i: 0, c: {}, done: {} }; p.quest.c ||= {}; p.quest.done ||= {}; return p; };
export const deityOf = (k) => DEITIES.find((d) => d.kind === k);
const ic = (name) => h('img', { class: 'ic', src: `icons/ui/${name}.png`, alt: '' });

// ───────── 哪間廟、哪一殿供奉哪些神明（龍山寺依場景裡實際擺放的神像；其他宮廟先只有主祀） ─────────
const ENSHRINED = {
  longshan: {
    sanbao: ['shijia', 'yaoshi', 'amituo'], guanyin: ['guanyin', 'wenshu', 'puxian', 'weituo', 'qielan', 'luohan'], tiangong: ['yuhuang'],
    mazu: ['mazu', 'shuixian', 'chenghuang', 'tudigong', 'zhusheng', 'chitou', 'longye'], wenchang: ['wenchang', 'kuixing', 'ziyang', 'maye'],
    guangong: ['guangong', 'sanguan', 'dizang'], huatuo: ['huatuo'], yuelao: ['yuelao'],
  },
};
const HALL_NAME = { sanbao: '前殿', guanyin: '正殿', tiangong: '正殿月台', mazu: '後殿・聖母殿', wenchang: '後殿・文昌殿', guangong: '後殿・關帝殿', huatuo: '東廂・華佗廳', yuelao: '西廂・月老廳', main: '正殿' };
const hallsOf = (t) => ENSHRINED[t.id] || { main: [t.deityKind] };
export const templeDeities = (t) => [...new Set(Object.values(hallsOf(t)).flat())].filter(deityOf);
export const stationDeities = (temple, s) => (s.deities || ENSHRINED[temple.id]?.[s.id] || (s.deity ? [s.deity] : [])).filter(deityOf);
export const whereIs = (kind) => TEMPLES.filter((t) => templeDeities(t).includes(kind)).map((t) => { const st = Object.keys(hallsOf(t)).find((k) => hallsOf(t)[k].includes(kind)); return { t, st, hall: HALL_NAME[st] || '' }; });

// ───────── 農曆 ─────────
const TPE = 'Asia/Taipei', CN = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
const CNM = { 正: 1, 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 冬: 11, 十二: 12, 臘: 12 };
const ymdF = new Intl.DateTimeFormat('en-CA', { timeZone: TPE }), ymd = (d) => ymdF.format(d);
let lf = null; try { lf = new Intl.DateTimeFormat('zh-TW-u-ca-chinese', { timeZone: TPE, month: 'numeric', day: 'numeric' }); if (!/chinese/.test(lf.resolvedOptions().calendar)) lf = null; } catch { lf = null; }
// 瀏覽器內建的農曆在「朔」剛好落在午夜前後幾分鐘時會差一天。已知兩處與官方曆書不同，在這裡修正：
// 2027 年春節是 2/6（內建算成 2/7）、2030 年春節是 2/3（內建算成 2/2）。其他月份若有落差，仍以廟方公告為準。
const FIX = [{ from: '2027-02-06', to: '2027-03-07', m: 1 }, { from: '2030-02-02', to: '2030-02-02', m: 12, d0: 30 }, { from: '2030-02-03', to: '2030-03-03', m: 1 }];
export function lunarOf(date = new Date()) {
  if (!lf) return null;
  const key = ymd(date), fx = FIX.find((f) => key >= f.from && key <= f.to);
  if (fx) return { m: fx.m, d: fx.d0 ?? Math.round((Date.parse(key) - Date.parse(fx.from)) / 864e5) + 1, leap: false };
  let m = '', d = 0; for (const p of lf.formatToParts(date)) { if (p.type === 'month') m = p.value; else if (p.type === 'day') d = parseInt(p.value, 10); }
  const leap = /閏/.test(m), s = m.replace(/[閏月]/g, ''), mm = /^\d+$/.test(s) ? +s : CNM[s];
  return mm && d ? { m: mm, d, leap } : null;
}
export const cnDay = (d) => (d <= 10 ? '初' + CN[d] : d < 20 ? '十' + CN[d - 10] : d === 20 ? '二十' : d < 30 ? '廿' + CN[d - 20] : '三十');
export const cnDate = (m, d) => `農曆${m === 1 ? '正' : CN[m]}月${cnDay(d)}`;
const md = (d) => { const [, m, dd] = ymd(d).split('-'); return `${+m}/${+dd}`; };
let tbl = null, tblDay = '';
function table() {   // 往後一年每一天的農曆日期 → 最近一次落在哪一天
  const today = ymd(new Date()); if (tbl && tblDay === today) return tbl;
  tbl = new Map(); tblDay = today; const t0 = Date.now();
  for (let i = 0; i < 385; i++) { const d = new Date(t0 + i * 864e5), l = lunarOf(d); if (!l || l.leap) continue; const k = l.m + '-' + l.d; if (!tbl.has(k)) tbl.set(k, { date: d, in: i }); }
  return tbl;
}
// 小月沒有三十：提前到廿九，並在回傳值帶上實際的日（d），顯示日期時才不會寫成不存在的「三十」
export const nextLunar = (m, d) => { const w = table().get(m + '-' + d); if (w || d !== 30) return w || null; const v = table().get(m + '-29'); return v ? { ...v, d: 29 } : null; };
const inDays = (n) => (n === 0 ? '就是今天' : n === 1 ? '明天' : `${n} 天後`);

// 一整年的神明聖誕與歲時節日，依距離今天的天數排序
export function events(g) {
  const p = ST(g), out = [], seen = new Set();
  const mine = (kinds) => kinds.some((k) => p.follow.d.includes(k)) || p.follow.t.some((id) => { const t = templeById(id); return t && templeDeities(t).some((k) => kinds.includes(k)); });
  for (const d of DEITIES) for (const day of d.days || []) {
    const w = nextLunar(day.m, day.d); if (!w) continue;
    seen.add(`${day.m}-${day.d}-${d.kind}`); out.push({ id: `${d.kind}-${day.m}-${day.d}`, m: day.m, d: w.d || day.d, when: w, title: `${d.name}${day.label || '聖誕'}`, text: d.intro, kinds: [d.kind], deity: d, mine: mine([d.kind]) });
  }
  for (const f of FESTIVALS) {
    const w = nextLunar(f.m, f.d); if (!w) continue;
    if ((f.kinds || []).length === 1 && seen.has(`${f.m}-${f.d}-${f.kinds[0]}`)) { const e = out.find((x) => x.id === `${f.kinds[0]}-${f.m}-${f.d}`); if (e) { e.title = f.name; e.text = f.text; } continue; }
    out.push({ id: 'f-' + f.id, m: f.m, d: w.d || f.d, when: w, title: f.name, text: f.text, kinds: (f.kinds || []).filter(deityOf), fest: true, mine: mine(f.kinds || []) });
  }
  return out.sort((a, b) => a.when.in - b.when.in);
}
export const soon = (g, days = 7) => events(g).filter((e) => e.mine && e.when.in <= days);

// ───────── 結緣（收集）與科儀小卡 ─────────
const BOND = [[1, '初識'], [3, '結緣'], [7, '常客'], [15, '虔誠'], [30, '護持']];
export function bondOf(n) { let lv = 0; for (let i = 0; i < BOND.length; i++) if (n >= BOND[i][0]) lv = i + 1; return { lv, name: lv ? BOND[lv - 1][1] : '未結緣', next: BOND[lv]?.[0] ?? null }; }
export const metCount = (g) => DEITIES.filter((d) => ST(g).met[d.kind]?.n).length;
// 在某一殿完成參拜：同殿供奉的神明都算見過一次；第一次見到的會收進圖鑑
export function meet(g, kinds) {
  const p = ST(g), fresh = [];
  for (const k of kinds) { if (!deityOf(k)) continue; const r = (p.met[k] ||= { n: 0, ts: Date.now() }); if (!r.n) fresh.push(deityOf(k).name); r.n++; }
  if (fresh.length) {
    g.addMerit(Math.min(60, 20 * fresh.length), false); g.sound.chime();
    g.ui.toast(`✨ 與${fresh.slice(0, 3).join('、')}${fresh.length > 3 ? `等 ${fresh.length} 位` : ''}結緣，已收進圖鑑（${metCount(g)}/${DEITIES.length}）`);
  }
  if (kinds.length) { g.save(); g.quest.on('meet'); g.ui.badge(); }
  return fresh;
}
export function rite(g, id) {
  const p = ST(g), r = RITES.find((x) => x.id === id); if (!r || p.rites[id]) return;
  p.rites[id] = Date.now(); g.save();
  g.ui.toast(`📜 科儀小卡「${r.title}」：${r.tip}`);
}
export function toggleFollow(g, type, id) {
  const p = ST(g), a = p.follow[type], i = a.indexOf(id);
  if (i >= 0) a.splice(i, 1); else { a.push(id); g.sound.chime(); g.quest.on('follow'); }
  g.save(); g.ui.badge(); return i < 0;
}

// ───────── 初心任務（第一次進來的引導） ─────────
const QUEST = [
  { id: 'pray', text: '到佛桌前合十參拜', scene: 'home', st: 'altar' },
  { id: 'chant', text: '到蒲團念佛 9 聲', scene: 'home', st: 'zafu', need: 9 },
  { id: 'map', text: '走到院門，出門朝聖', scene: 'home', st: 'door' },
  { id: 'temple', text: '在地圖上選一間宮廟，走進去' },
  { id: 'meet', text: '跟著金色光柱參拜，與一位神明結緣' },
  { id: 'dex', text: '打開「圖鑑」，看看剛結緣的神明' },
  { id: 'follow', text: '在神明卡或布告欄按「追蹤」' },
];
export function makeQuest(g) {
  const el = document.getElementById('quest'), p = ST(g).quest;
  const q = {
    get step() { return p.off ? null : QUEST[p.i] || null; },
    // 事件可以不照順序發生：先做到後面的步驟會先記著，輪到時自動跳過
    on(ev, n) {
      const s = QUEST.find((x) => x.id === ev); if (!s || p.done[ev]) return;
      if (s.need) { p.c[ev] = Math.max(p.c[ev] || 0, n ?? (p.c[ev] || 0) + 1); if (p.c[ev] < s.need) return q.paint(); }
      p.done[ev] = true;
      while (QUEST[p.i] && p.done[QUEST[p.i].id]) {
        const fin = QUEST[p.i]; p.i++;
        if (!p.off) { g.addMerit(10, false); g.ui.toast(`🌱 初心任務完成：${fin.text}（功德 +10）`); }
      }
      if (p.i >= QUEST.length && !p.fin) { p.fin = true; if (!p.off) { g.addMerit(50, false); setTimeout(() => { g.sound.bell(); g.ui.toast('🎉 初心任務全部完成，功德 +50。接下來就照自己的步調走吧'); }, 1200); } }
      g.save(); q.paint();
    },
    // 目前這一步在這個場景裡要去的站點
    target(sceneId) { const s = q.step; return s && s.scene === sceneId ? s : null; },
    paint() {
      const s = q.step; document.body.classList.toggle('has-quest', !!s); el.classList.toggle('hidden', !s); if (!s) return;
      el.querySelector('.n').textContent = `初心 ${p.i + 1}/${QUEST.length}`;
      el.querySelector('.txt').textContent = s.text + (s.need ? `（${Math.min(s.need, p.c[s.id] || 0)}/${s.need}）` : '');
    },
    open() {
      const m = g.ui.modal({ title: '🌱 初心任務', lead: '第一次來，照著走一遍就認識整個世界了。不照順序也可以。',
        body: h('div', { class: 'list' }, QUEST.map((s, i) => h('div', { class: 'item' + (i === p.i ? ' on' : '') }, h('span', { class: 'ic' }, p.done[s.id] || i < p.i ? '✅' : i === p.i ? '👉' : '▫️'), h('span', { class: 'col' }, h('b', {}, s.text), s.need ? h('small', {}, `${Math.min(s.need, p.c[s.id] || 0)} / ${s.need}`) : null)))),
        actions: [{ label: '不再顯示', fn: () => { p.off = true; g.save(); q.paint(); } }, { label: '知道了', primary: true }] });
      return m;
    },
  };
  el.onclick = () => { g.sound.tick(); q.open(); };
  q.paint(); return q;
}

// ───────── 圖鑑裡會轉的 3D 神像 ─────────
// 用主畫面的繪圖器在角落畫一小塊，再貼到卡片的畫布上（不另開繪圖環境，手機比較省）。還沒結緣的只看得到剪影。
const hasModel = (kind) => !!manifest[variant(kind)];
function viewer(g, kind, met) {
  const cv = h('canvas', { class: 'dex-view', width: 440, height: 440 }), ctx = cv.getContext('2d');
  const scene = new THREE.Scene(); scene.background = new THREE.Color(met ? 0xf7e8cc : 0xe9dcc4); applyEnv(scene, 0.6);
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0xa08a70, 1.5)); const key = new THREE.DirectionalLight(0xfff1dc, 2.4); key.position.set(2.5, 4, 5); scene.add(key);
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 80), d = makeDeity(variant(kind)), box = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3(), full = new THREE.Vector2();
  const dark = new THREE.MeshBasicMaterial({ color: 0x5a4332 });
  scene.add(d.group);
  let yaw = 0.45, drag = null, ready = false;
  cv.addEventListener('pointerdown', (e) => { drag = e.clientX; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', (e) => { if (drag == null) return; yaw += (e.clientX - drag) * 0.012; drag = e.clientX; });
  const end = () => { drag = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  const v = {
    el: cv,
    render(dt) {
      if (!cv.isConnected) { if (ready) v.close(); return; }
      if (drag == null) yaw += dt * 0.45; d.group.rotation.y = yaw;
      if (!ready) {
        if (!d.root) return; box.setFromObject(d.group); if (box.isEmpty()) return;
        box.getCenter(c); box.getSize(sz); const r = Math.max(sz.y, sz.x, sz.z) * 0.62, dist = r / Math.tan((cam.fov * Math.PI) / 360) * 1.06;
        cam.position.set(c.x, c.y + sz.y * 0.1, c.z + dist); cam.lookAt(c.x, c.y, c.z); ready = true;
      }
      const R = g.renderer, el = R.domElement, pr = R.getPixelRatio(), px = Math.min(cv.width, el.width, el.height), s = px / pr;
      R.getSize(full); R.setRenderTarget(null); R.setViewport(0, 0, s, s); R.setScissor(0, 0, s, s); R.setScissorTest(true);
      scene.overrideMaterial = met ? null : dark; R.render(scene, cam);
      R.setScissorTest(false); R.setViewport(0, 0, full.x, full.y);
      ctx.drawImage(el, 0, el.height - px, px, px, 0, 0, cv.width, cv.height);
    },
    close() { if (g.viewer === v) g.viewer = null; dark.dispose(); },
  };
  g.viewer = v; return v;
}

// ───────── 神明卡 ─────────
export function openDeity(g, kind) {
  const d = deityOf(kind); if (!d) return;
  const p = ST(g), rec = p.met[kind], n = rec?.n || 0, bond = bondOf(n), where = whereIs(kind), sc = g.scene;
  const days = (d.days || []).map((day) => { const w = nextLunar(day.m, day.d); return h('div', { class: 'item' }, h('span', { class: 'ic' }, '📅'), h('span', { class: 'col' }, h('b', {}, `${cnDate(day.m, day.d)}　${day.label || '聖誕'}`), w ? h('small', {}, `最近一次是國曆 ${md(w.date)}${w.d ? '（這個月是小月，提前到廿九）' : ''}`) : null), w ? h('span', { class: 'r' }, inDays(w.in)) : null); });
  const go = (w) => {
    m.close();
    if (sc?.temple?.id === w.t.id && sc.seekTo) { sc.seekTo(w.st); g.ui.toast(`跟著箭頭走，${d.name}在${w.hall || '殿內'}`); }
    else if (g.net.isUnlocked(w.t)) { if (g.scene !== g.map) g.toMap(); setTimeout(() => { g.map.select(w.t); g.ui.toast(`${d.name}在${w.t.name}${w.hall ? '・' + w.hall : ''}`); }, g.scene === g.map ? 0 : 900); }
    else { if (g.scene !== g.map) g.toMap(); setTimeout(() => { g.map.select(w.t); g.ui.toast(`${w.t.name}還在集氣中，幫忙集氣就能早點啟動`); }, g.scene === g.map ? 0 : 900); }
  };
  const fol = h('button', { class: 'btn' + (p.follow.d.includes(kind) ? ' gold' : ''), on: { click: () => { const on = toggleFollow(g, 'd', kind); fol.className = 'btn' + (on ? ' gold' : ''); fol.textContent = on ? '⭐ 已追蹤（聖誕前會提醒）' : '☆ 追蹤這位神明'; } } }, p.follow.d.includes(kind) ? '⭐ 已追蹤（聖誕前會提醒）' : '☆ 追蹤這位神明');
  const view = hasModel(kind) ? viewer(g, kind, n > 0) : null;
  const m = g.ui.modal({ title: n ? d.name : `${d.name}（未結緣）`, lead: d.role, wide: true, onClose: () => view?.close(),
    body: h('div', { class: 'dex-card' },
      h('div', { class: 'dex-top' },
        view ? view.el : h('div', { class: 'dex-view none' }, '此處不設神像', h('small', {}, '朝天行禮')),
        h('div', { class: 'col' },
          h('div', { class: 'chips' }, h('span', { class: 'tagc' }, d.group), (d.alias || []).map((a) => h('span', { class: 'tagc soft' }, a))),
          h('div', { class: 'chips' }, (d.needs || []).map((id) => { const x = NEEDS.find((y) => y.id === id); return x ? h('span', { class: 'tagc need' }, `${x.icon} ${x.name}`) : null; })),
          h('div', { class: 'bond' }, h('b', {}, `緣分：${bond.name}`), h('small', {}, n ? `參拜 ${n} 次${bond.next ? `｜再 ${bond.next - n} 次升級` : '｜已達最高'}` : '完成一次三拜就能結緣'), h('div', { class: 'bar' }, h('i', { style: `width:${bond.next ? Math.min(100, (n / bond.next) * 100) : 100}%` }))),
          view ? h('small', { class: 'hint' }, n ? '← 左右拖曳可以轉動神像' : '結緣後才看得到真容') : null)),
      h('p', { class: 'dex-intro' }, d.intro),
      n ? h('div', {}, h('h4', {}, '來歷'), h('p', { class: 'dex-text' }, d.story), h('h4', {}, '怎麼拜'), h('p', { class: 'dex-text' }, d.how))
        : h('p', { class: 'dex-lock' }, '🔒 祂的來歷與參拜小提醒，要親自到祂面前拜過一次才會解開。'),
      h('h4', {}, '哪裡可以拜'),
      where.length ? h('div', { class: 'list' }, where.map((w) => h('button', { class: 'item', on: { click: () => go(w) } }, h('span', { class: 'ic' }, g.net.isUnlocked(w.t) ? '⛩️' : '🔒'), h('span', { class: 'col' }, h('b', {}, w.t.name), h('small', {}, `${w.t.city}${w.hall ? '｜' + w.hall : ''}`)), h('span', { class: 'r' }, '帶我去 ▸'))))
        : h('p', { class: 'note' }, '目前地圖上的宮廟還沒有供奉這位神明，之後有宮廟進駐會出現在這裡。'),
      days.length || d.dayNote ? h('h4', {}, '聖誕與紀念日') : null, days.length ? h('div', { class: 'list' }, days) : null,
      d.dayNote ? h('p', { class: 'note' }, '※ ' + d.dayNote) : null,
      h('p', { class: 'note' }, '※ 日期採常見說法，各宮廟可能不同，請以廟方公告為準。')),
    actions: [{ label: '', keep: true, fn: () => false }, ...(hasDeityPersona(kind) ? [{ label: '💬 與祂直球對談', fn: () => { setTimeout(() => openDeityChat(g, kind), 30); } }] : []), { label: '關閉', primary: true }] });
  m.sheet.querySelector('.actions .btn').replaceWith(fol);
  g.quest.on('dex');
}

// ───────── 圖鑑 ─────────
export function openPantheon(g, tab = 'deity') {
  const p = ST(g), body = h('div', {});
  const render = () => {
    const nR = RITES.filter((r) => p.rites[r.id]).length;
    const tabs = h('div', { class: 'seg' }, [['deity', `神明 ${metCount(g)}/${DEITIES.length}`], ['rite', `科儀小卡 ${nR}/${RITES.length}`]].map(([k, l]) => h('button', { class: k === tab ? 'on' : '', on: { click: () => { tab = k; render(); } } }, l)));
    const grid = tab === 'deity'
      ? h('div', { class: 'dex-grid' }, DEITIES.map((d) => { const n = p.met[d.kind]?.n || 0, b = bondOf(n); return h('button', { class: 'dex-cell' + (n ? ' got' : ''), on: { click: () => { g.sound.tick(); m.close(); setTimeout(() => openDeity(g, d.kind), 30); } } },
        h('span', { class: 'seal2 g-' + ({ 佛教: 'b', 道教: 'd' }[d.group] || 'f') }, n ? [...d.name].find((ch) => !'南無'.includes(ch)) : '？'), h('b', {}, d.name), h('small', {}, n ? `${b.name}・${n} 次` : '未結緣'), p.follow.d.includes(d.kind) ? h('i', { class: 'star' }, '⭐') : null); }))
      : h('div', { class: 'list' }, RITES.map((r) => (p.rites[r.id]
        ? h('div', { class: 'item rite' }, h('span', { class: 'ic' }, r.icon), h('span', { class: 'col' }, h('b', {}, r.title), h('small', { class: 'tip' }, r.tip), h('small', {}, r.text)))
        : h('div', { class: 'item rite lock' }, h('span', { class: 'ic' }, '🔒'), h('span', { class: 'col' }, h('b', {}, r.title), h('small', {}, '在廟裡親自做一次，就會收進來。'))))));
    body.replaceChildren(tabs, tab === 'deity' ? h('p', { class: 'note', style: 'margin:0 0 10px' }, '到神明面前完成三拜就會結緣。點任何一格都能看到去哪裡拜。') : null, grid);
  };
  render();
  const m = g.ui.modal({ title: '神明圖鑑', wide: true, body, actions: [{ label: '🧭 尋神', fn: () => { setTimeout(() => openFinder(g), 30); } }, { label: '📅 神明曆', fn: () => { setTimeout(() => openCalendar(g), 30); } }, { label: '關閉', primary: true }] });
  g.quest.on('dex');
}

// ───────── 尋神：想求什麼 → 該找哪位、去哪裡拜 ─────────
export function openFinder(g, need = '') {
  const p = ST(g), list = h('div', { class: 'list' }), chips = h('div', { class: 'chips' });
  const render = () => {
    chips.replaceChildren(...NEEDS.map((x) => h('button', { class: 'pill' + (x.id === need ? ' on' : ''), on: { click: () => { need = need === x.id ? '' : x.id; g.sound.tick(); render(); } } }, `${x.icon} ${x.name}`)));
    const ds = DEITIES.filter((d) => !need || (d.needs || []).includes(need)).sort((a, b) => whereIs(b.kind).length - whereIs(a.kind).length);
    list.replaceChildren(...ds.map((d) => { const w = whereIs(d.kind), n = p.met[d.kind]?.n || 0, open = w.find((x) => g.net.isUnlocked(x.t)) || w[0];
      return h('button', { class: 'item', on: { click: () => { m.close(); setTimeout(() => openDeity(g, d.kind), 30); } } }, h('span', { class: 'ic' }, n ? '🪷' : '❓'), h('span', { class: 'col' }, h('b', {}, d.name), h('small', {}, d.role), h('small', {}, open ? `📍 ${open.t.name}${open.hall ? '・' + open.hall : ''}${w.length > 1 ? ` 等 ${w.length} 間` : ''}` : '📍 目前地圖上還沒有')), h('span', { class: 'r' }, n ? bondOf(n).name : '未結緣')); }));
  };
  render();
  const m = g.ui.modal({ title: '尋神', lead: '想求什麼？選一項，看看該找哪位神明、去哪裡拜。', wide: true, body: h('div', {}, chips, h('div', { style: 'height:12px' }), list), actions: [{ label: '關閉', primary: true }] });
}

// ───────── 神明曆 ─────────
export function openCalendar(g, only = false) {
  const p = ST(g), body = h('div', {}), L = lunarOf(), today = new Date();
  const render = () => {
    const evs = events(g).filter((e) => !only || e.mine).slice(0, 60);
    body.replaceChildren(
      h('div', { class: 'seg' }, [[false, '全部'], [true, `我追蹤的（${p.follow.d.length + p.follow.t.length}）`]].map(([k, l]) => h('button', { class: k === only ? 'on' : '', on: { click: () => { only = k; render(); } } }, l))),
      evs.length ? h('div', { class: 'list' }, evs.map((e) => h('button', { class: 'item cal' + (e.when.in <= 7 ? ' near' : ''), on: { click: () => { if (e.deity || e.kinds.length === 1) { m.close(); setTimeout(() => openDeity(g, e.kinds[0]), 30); } else openEvent(g, e); } } },
        h('span', { class: 'date' }, h('b', {}, md(e.when.date)), h('small', {}, inDays(e.when.in))),
        h('span', { class: 'col' }, h('b', {}, e.title, e.mine ? ' ⭐' : ''), h('small', {}, cnDate(e.m, e.d)), e.kinds.length ? h('small', {}, '📍 ' + ([...new Set(e.kinds.flatMap((k) => whereIs(k).map((w) => w.t.name)))].slice(0, 2).join('、') || '地圖上還沒有供奉的宮廟')) : null),
        h('span', { class: 'r' }, '▸'))))
        : h('p', { class: 'lead' }, only ? '還沒有追蹤任何神明或宮廟。到神明卡或宮廟布告欄按「追蹤」，祂的日子就會出現在這裡。' : lf ? '查不到日期。' : '這個瀏覽器不支援農曆換算，沒辦法顯示日期。'),
      h('p', { class: 'note' }, '※ 日期採常見說法，各宮廟可能不同，請以廟方公告為準。提醒只在開著這個頁面時有效；關掉也收得到的推播需要伺服器與帳號，這一版還沒有。'));
  };
  render();
  const m = g.ui.modal({ title: '神明曆', lead: `今天是國曆 ${md(today)}${L ? `，${cnDate(L.m, L.d)}` : ''}。`, wide: true, body, actions: [{ label: '關閉', primary: true }] });
}
function openEvent(g, e) {
  g.ui.modal({ title: e.title, lead: `${cnDate(e.m, e.d)}｜國曆 ${md(e.when.date)}（${inDays(e.when.in)}）`,
    body: h('div', {}, h('p', { class: 'dex-text' }, e.text || ''), e.kinds.length ? h('div', { class: 'list' }, e.kinds.map((k) => { const d = deityOf(k); return h('button', { class: 'item', on: { click: () => { g.ui.modals.slice().forEach((x) => x.close()); setTimeout(() => openDeity(g, k), 30); } } }, h('span', { class: 'ic' }, '🪷'), h('span', { class: 'col' }, h('b', {}, d.name), h('small', {}, d.role)), h('span', { class: 'r' }, '看神明卡 ▸')); })) : null),
    actions: [{ label: '知道了', primary: true }] });
}

// ───────── 宮廟布告欄（影像化木雕彩繪布告欄：牌樓橫幅、撕頁倒數日曆卡、神明圖騰卡牆、廟方視覺海報） ─────────
export function openBoard(g, t) {
  const p = ST(g), kinds = templeDeities(t), open = g.net.isUnlocked(t), inside = g.scene?.temple?.id === t.id && !!g.scene.def;
  const evs = events(g).filter((e) => e.kinds.some((k) => kinds.includes(k))).slice(0, 4);
  const fol = h('button', { class: 'btn' + (p.follow.t.includes(t.id) ? ' gold' : ''), on: { click: () => { const on = toggleFollow(g, 't', t.id); fol.className = 'btn' + (on ? ' gold' : ''); fol.textContent = on ? '⭐ 已成為信眾（有活動會提醒）' : '☆ 成為這間廟的信眾'; } } }, p.follow.t.includes(t.id) ? '⭐ 已成為信眾（有活動會提醒）' : '☆ 成為這間廟的信眾');
  const metN = kinds.filter((k) => p.met[k]?.n).length;
  const posters = [
    { ic: '🏮', tag: '祈福點燈', title: '年度光明燈・平安太歲', sub: '線上點燈即時亮起，為家人照亮一整年元辰光彩', cls: 'p-red' },
    { ic: '🔔', tag: '歲時祭典', title: '神明聖誕慶典與法會', sub: '追蹤本廟後，每逢神明聖誕前七天自動跳出提醒', cls: 'p-gold' },
    { ic: '🧭', tag: '古蹟文化', title: '宮廟建築細節賞析導覽', sub: '走近龍柱、藻井、石獅與鐘鼓樓發掘國寶故事', cls: 'p-jade' },
  ];
  const m = g.ui.modal({ title: `${t.name}・布告欄`, wide: true,
    body: h('div', { class: 'vboard' },
      // 1. 頂部視覺化牌樓橫幅
      h('div', { class: 'vb-hero' },
        h('div', { class: 'vb-seal' }, '廟埕'),
        h('div', { class: 'vb-meta' },
          h('span', { class: 'vb-city' }, `${t.city}｜主祀 ${t.deity}`),
          h('b', {}, t.name),
          h('small', {}, `殿內供奉 ${kinds.length} 位神明・已結緣 ${metN}/${kinds.length}`),
        ),
      ),
      // 2. 撕頁農曆倒數日曆卡
      h('h4', {}, '📅 近期神明聖誕倒數'),
      evs.length ? h('div', { class: 'vb-cals' }, evs.map((e) => h('button', { class: 'vb-cal' + (e.when.in <= 7 ? ' near' : ''), on: { click: () => { if (e.kinds[0]) { m.close(); setTimeout(() => openDeity(g, e.kinds[0]), 30); } } } },
        h('div', { class: 'vc-top' }, inDays(e.when.in)),
        h('div', { class: 'vc-day' }, md(e.when.date)),
        h('b', {}, e.title),
        h('small', {}, cnDate(e.m, e.d)),
      ))) : h('p', { class: 'note' }, '近期沒有這間廟供奉神明的聖誕。'),
      // 3. 神明圖騰卡牆（可直接點看 3D 神像）
      h('h4', {}, '🪷 殿內供奉神明（點擊賞 3D 聖像）'),
      h('div', { class: 'vb-deities' }, kinds.map((k) => {
        const d = deityOf(k), met = !!p.met[k]?.n;
        return h('button', { class: 'vb-d' + (met ? ' got' : ''), on: { click: () => { m.close(); setTimeout(() => openDeity(g, k), 30); } } },
          h('span', { class: 'seal2 g-' + ({ 佛教: 'b', 道教: 'd' }[d.group] || 'f') }, met ? [...d.name].find((ch) => !'南無'.includes(ch)) : '？'),
          h('b', {}, d.name),
          h('small', {}, met ? '已結緣 ✓' : '待參拜'),
        );
      })),
      // 4. 廟方視覺海報牆（示範版位）
      h('h4', {}, '📣 廟方活動海報牆（示範）'),
      h('div', { class: 'vb-posters' }, posters.map((ps) => h('div', { class: 'vb-poster ' + ps.cls },
        h('span', { class: 'vp-tag' }, ps.tag),
        h('div', { class: 'vp-ic' }, ps.ic),
        h('b', {}, ps.title),
        h('small', {}, ps.sub),
      ))),
      h('p', { class: 'note' }, `※ 「近期聖誕」依農曆通行說法換算；海報牆為廟方進駐後之示範版位，實際祭典請以${t.name}公告為準。`)),
    actions: [{ label: '', keep: true, fn: () => false }, inside ? { label: '🎬 看進場介紹', fn: () => { setTimeout(() => g.intro?.(g.scene, true), 60); } } : null, { label: '關閉', primary: true }].filter(Boolean) });
  m.sheet.querySelector('.actions .btn').replaceWith(fol);
  void open;
}

// 這一殿供奉哪幾位（站點卡上的「認識祂」）：只有一位就直接開神明卡
export function openShrine(g, temple, s) {
  const kinds = stationDeities(temple, s), p = ST(g);
  const m = g.ui.modal({ title: s.title, lead: s.sub, wide: true,
    body: h('div', {}, h('p', { class: 'dex-text' }, s.info || ''),
      kinds.length ? h('h4', {}, kinds.length > 1 ? `這一殿供奉 ${kinds.length} 位神明（在這裡完成三拜就會一起結緣）` : '這一站供奉') : null,
      kinds.length ? h('div', { class: 'list' }, kinds.map((k) => { const d = deityOf(k), n = p.met[k]?.n || 0; return h('button', { class: 'item', on: { click: () => { m.close(); setTimeout(() => openDeity(g, k), 30); } } }, h('span', { class: 'ic' }, n ? '🪷' : '❓'), h('span', { class: 'col' }, h('b', {}, d.name), h('small', {}, d.role)), h('span', { class: 'r' }, n ? bondOf(n).name + ' ▸' : '未結緣 ▸')); })) : null),
    actions: [{ label: '關閉', primary: true }] });
}
// 這間廟最近的一個日子（進場介紹用）
export function templeSoon(g, t, days = 45) {
  const kinds = templeDeities(t), e = events(g).find((x) => x.kinds.some((k) => kinds.includes(k)));
  return e && e.when.in <= days ? `📅 ${inDays(e.when.in)}（國曆 ${md(e.when.date)}・${cnDate(e.m, e.d)}）是${e.title}` : '';
}

// ───────── 收斂式手機優先主選單（四語支援） ─────────
export function openHub(g) {
  const p = ST(g), ev = events(g)[0], inTemple = document.body.classList.contains('mode-temple'), home = g.scene === g.home;
  const tile = (icon, label, sub, fn, cls = '') => h('button', { class: 'tile ' + cls, on: { click: () => { g.sound.tick(); m.close(); setTimeout(fn, 30); } } }, ic(icon), h('b', {}, label), h('small', {}, sub));
  const emojiTile = (emo, label, sub, fn, cls = '') => h('button', { class: 'tile ' + cls, on: { click: () => { g.sound.tick(); m.close(); setTimeout(fn, 30); } } }, h('span', { class: 'tile-emo' }, emo), h('b', {}, label), h('small', {}, sub));
  const m = g.ui.modal({ title: t('hub_title'), wide: true, body: h('div', { class: 'tiles' },
    emojiTile('🪷', '與神對談', '觀音・關公・月老', () => openDeityChat(g), 'hot'),
    g.scene === g.map ? null : tile('map', t('hub_map'), t('hub_map_sub'), () => g.toMap(), 'hot'),
    tile('lamp', t('hub_list'), t('hub_list_sub'), () => g.openTempleList(), 'hot'),
    home ? null : tile('temple', t('hub_home'), t('hub_home_sub'), () => g.toHome()),
    tile('book', t('hub_dex'), `${metCount(g)}/${DEITIES.length}`, () => openPantheon(g)),
    emojiTile('🎓', '朝聖技能', `已學會 ${skillCount(g)}/${SKILLS.length}`, () => openSkillBook(g), 'hot'),
    tile('compass', t('hub_find'), t('hub_find_sub'), () => openFinder(g)),
    tile('bell', t('hub_cal'), ev ? `${ev.title}・${inDays(ev.when.in)}` : 'Festival', () => openCalendar(g)),
    tile('stamp', t('hub_pass'), `${t('hud_merit')} ${p.merit}`, () => g.openPassport()),
    tile('beads', t('hub_journal'), t('hub_home_sub'), () => g.openJournal()),
    emojiTile('🎵', t('hub_audio'), t('hub_audio_sub'), () => g.openSoundscape?.()),
    emojiTile('🌐', t('hub_lang'), '繁中・EN・日本・한국', () => g.openLangPicker?.()),
    emojiTile('👤', t('hub_look'), p.name || 'Pilgrim', () => g.openCreator()),
    inTemple ? tile('camera', '視角回正', 'Reset View', () => g.scene?.resetView?.()) : null),
  actions: [{ label: t('close'), primary: true }] });
}

// 進場提醒：追蹤的神明或宮廟七天內有日子，回到房間時說一聲
export function remind(g) {
  const key = ymd(new Date()), p = ST(g); if (p.lastSoon === key) return;
  const e = soon(g)[0]; if (!e) return;
  p.lastSoon = key; g.save(); g.ui.toast(`📅 ${inDays(e.when.in)}是${e.title}（${cnDate(e.m, e.d)}）`);
}
