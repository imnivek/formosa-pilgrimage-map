// 念佛功課（在禪修空間或廟裡的誦經區都能用）
// 功能對照「念佛助手」公開介紹的實用項目：多種修持模式、佛號選擇、每日目標、自動記錄、功課紀錄（日／月／年，可手動增刪改）、
// 迴向與分享、提醒、寶殿（累積功課解鎖佛菩薩像）。全部存在這台裝置的瀏覽器；帳號同步與「集氣共修牆」需要後端，尚未建置。
import { h } from './ui.js';
import { HEART_SUTRA } from './data.js';

export const MANTRAS = ['南無阿彌陀佛', '阿彌陀佛', '南無觀世音菩薩', '南無地藏王菩薩', '南無本師釋迦牟尼佛', '南無藥師琉璃光如來', '南無大勢至菩薩', '嗡嘛呢唄美吽'];
// 寶殿：累積念佛聲數解鎖，可請到禪修空間的佛桌上當本尊（門檻為示範值）
export const HALL = [
  { kind: 'guanyin', name: '觀世音菩薩', need: 0, intro: '大慈大悲、尋聲救苦，是最多人親近的菩薩。' },
  { kind: 'dizang', name: '地藏王菩薩', need: 108, intro: '「地獄不空，誓不成佛」，以大願著稱。' },
  { kind: 'wenshu', name: '文殊菩薩', need: 540, intro: '象徵智慧，手持寶劍斷除煩惱。' },
  { kind: 'puxian', name: '普賢菩薩', need: 1080, intro: '象徵大行，以十大願王導歸極樂。' },
  { kind: 'mazu', name: '天上聖母', need: 2160, intro: '媽祖，護佑航海與行旅平安。' },
  { kind: 'guangong', name: '關聖帝君', need: 3240, intro: '忠義的象徵，也是商界的守護神。' },
  { kind: 'tudigong', name: '福德正神', need: 5400, intro: '土地公，守護一方土地與家宅。' },
  { kind: 'wenchang', name: '文昌帝君', need: 10800, intro: '主掌文運功名，學子的守護神。' },
];
const DEDICATION = '願以此功德，莊嚴佛淨土。上報四重恩，下濟三途苦。若有見聞者，悉發菩提心。盡此一報身，同生極樂國。';
const SUTRA = '《心經》', SIT = '靜坐';

// ───────── 資料 ─────────
export function P(g) {
  const d = { mantra: MANTRAS[0], custom: [], goal: 108, remind: '07:00', remindOn: false, lastRemind: '', voice: false, tempo: 60, font: 1, honzon: 'guanyin', dedic: DEDICATION, records: [] };
  const p = (g.profile.practice ||= {});
  for (const k in d) if (p[k] === undefined) p[k] = Array.isArray(d[k]) ? [] : d[k];
  return p;
}
const fmt = (o) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei', ...o }).format(new Date());
export const today = () => fmt({});                                                       // YYYY-MM-DD（臺北時間）
const nowHM = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date());
export const sum = (g, f = () => true, unit = '聲') => P(g).records.reduce((n, r) => n + (r.u === unit && f(r) ? r.n : 0), 0);
export const todayCount = (g) => { const t = today(); return sum(g, (r) => r.d === t); };
export const totalCount = (g) => sum(g);
export const unlocked = (g) => { const t = totalCount(g); return HALL.filter((x) => t >= x.need); };

// 記一筆功課。自動記錄：同一天、同一個佛號累加在同一筆；每次變動後自動存檔，不必按「結束」。
let saveT = 0;
function add(g, m, n, u = '聲', manual = false, d = today()) {
  const p = P(g); let r = manual ? null : p.records.find((x) => x.d === d && x.m === m && x.u === u && !x.manual);
  if (!r) { r = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), d, m, n: 0, u, ts: Date.now() }; if (manual) r.manual = true; p.records.push(r); }
  r.n += n; r.ts = Date.now();
  clearTimeout(saveT); saveT = setTimeout(() => g.save(), 700);
  return r;
}
function speak(text) {
  try { const s = window.speechSynthesis; if (!s) return; s.cancel(); const u = new SpeechSynthesisUtterance(text.replace(/^南無/, '南摩')); u.lang = 'zh-TW'; u.rate = 0.85; u.volume = 0.8; s.speak(u); } catch { /* 裝置不支援語音 */ }
}

// 提醒：到了設定時間、今天還沒達標就提醒一次（只在這個頁面開著的時候有效）
export function checkReminder(g) {
  const p = P(g); if (!p.remindOn || !p.remind) return;
  const t = today(); if (p.lastRemind === t || nowHM() < p.remind) return;
  const n = todayCount(g); if (n >= p.goal) return;
  p.lastRemind = t; g.save();
  const msg = `📿 功課提醒：今天念了 ${n} / ${p.goal} 聲`;
  g.ui.toast(msg); g.sound.qing();
  try { if (window.Notification?.permission === 'granted') new Notification('寶島神明朝聖地圖', { body: msg }); } catch { /* 不支援通知 */ }
}

// ───────── 修行面板（疊在 3D 場景上，看得到自己盤坐敲木魚） ─────────
// host：{ tab, knock(), still(on), close() }
export function openPractice(g, host) {
  const p = P(g), el = document.getElementById('worship');
  let mode = host.tab || 'count', session = 0, running = false, timer = null, line = -1, sitStart = 0, sitTick = null, closed = false;
  const title = h('h2', {}), sub = h('p', {}), bar = h('i'), main = h('div', { class: 'p-main' });
  const stopAuto = () => { running = false; clearInterval(timer); timer = null; };
  const top = () => {
    const t = todayCount(g);
    title.textContent = mode === 'sutra' ? '般若波羅蜜多心經' : mode === 'sit' ? '靜坐' : p.mantra;
    sub.textContent = mode === 'sit' ? '放鬆身體，把注意力放在呼吸上' : `今日 ${t} / ${p.goal} 聲｜本次 ${session} 聲・第 ${Math.floor(session / 108) + 1} 圈 ${session % 108}/108`;
    bar.style.width = Math.min(100, (t / p.goal) * 100) + '%';
  };
  const count = () => {
    const before = todayCount(g);
    session++; add(g, p.mantra, 1); g.profile.stats.chant++; host.knock(); g.sound.muyu();
    if (session % 12 === 0) g.addMerit(1, false);
    if (session % 108 === 0) { g.sound.qing(); g.addMerit(10, false); g.ui.toast(`📿 第 ${session / 108} 圈圓滿（108 聲）`); }
    if (before < p.goal && before + 1 >= p.goal) { g.sound.chime(); g.addMerit(20, false); g.ui.toast(`🎯 今日目標 ${p.goal} 聲達成，功德 +20`); }
    if (p.voice && mode === 'auto') speak(p.mantra);
    top(); const k = main.querySelector('.p-knock'); if (k) { k.firstChild.textContent = session; k.classList.add('hit'); setTimeout(() => k.classList.remove('hit'), 90); }
  };
  const knockBtn = (label, fn) => { const b = h('button', { class: 'p-knock', 'aria-label': '敲木魚' }, h('b', {}, label), h('small', {}, '敲')); b.addEventListener('pointerdown', (e) => { e.preventDefault(); fn(); }); return b; };
  const views = {
    count: () => [knockBtn(session, count), h('p', { class: 'p-hint' }, '每點一下（或按空白鍵）念一聲，木魚跟著敲一下。')],
    auto: () => {
      const rate = h('b', {}, `每分鐘 ${p.tempo} 聲`), go = h('button', { class: 'btn primary' }, '▶ 開始');
      const start = () => { stopAuto(); running = true; timer = setInterval(count, 60000 / p.tempo); go.textContent = '⏸ 暫停'; };
      const toggle = () => { if (running) { stopAuto(); go.textContent = '▶ 繼續'; } else start(); };
      const step = (d) => { p.tempo = Math.max(30, Math.min(160, p.tempo + d)); rate.textContent = `每分鐘 ${p.tempo} 聲`; if (running) start(); };
      go.onclick = toggle; views.toggle = toggle;
      const voice = h('button', { class: 'cp' + (p.voice ? ' on' : ''), on: { click: () => { p.voice = !p.voice; voice.classList.toggle('on', p.voice); voice.textContent = p.voice ? '🔈 語音領念：開' : '🔈 語音領念：關'; if (!p.voice) window.speechSynthesis?.cancel(); } } }, p.voice ? '🔈 語音領念：開' : '🔈 語音領念：關');
      return [h('div', { class: 'p-row' }, h('button', { class: 'btn', on: { click: () => step(-5) } }, '−'), rate, h('button', { class: 'btn', on: { click: () => step(5) } }, '＋')),
        h('div', { class: 'p-row' }, go, voice), h('p', { class: 'p-hint' }, '木魚依固定節拍自動敲，跟著念就好；語音用的是裝置內建的朗讀。')];
    },
    sutra: () => {
      const view = h('div', { class: 'sutra', style: `font-size:${[14, 16, 19, 22][p.font]}px` });
      const render = () => view.replaceChildren(...[line - 2, line - 1].filter((k) => k >= 0).map((k) => h('div', {}, HEART_SUTRA[k])), h('div', { class: 'cur' }, line < 0 ? '敲一下木魚，開始誦讀' : line >= HEART_SUTRA.length ? '🙏 誦經圓滿，功德 +30' : HEART_SUTRA[line]));
      const next = () => {
        if (line >= HEART_SUTRA.length) return;
        host.knock(); g.sound.muyu(); line++;
        if (line >= HEART_SUTRA.length) { g.sound.bell(); g.profile.stats.sutra++; add(g, SUTRA, 1, '部'); g.addMerit(30, false); }
        render();
      };
      views.next = next; render();
      const size = (d) => { p.font = Math.max(0, Math.min(3, p.font + d)); view.style.fontSize = [14, 16, 19, 22][p.font] + 'px'; };
      return [view, h('div', { class: 'p-row' }, h('button', { class: 'cp', on: { click: () => size(-1) } }, 'A−'), knockBtn('誦', next), h('button', { class: 'cp', on: { click: () => size(1) } }, 'A＋'))];
    },
    sit: () => {
      const clock = h('div', { class: 'p-clock' }, '00:00'), go = h('button', { class: 'btn primary' }, '🔔 開始靜坐');
      const show = () => { const s = Math.floor((Date.now() - sitStart) / 1000); clock.textContent = `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
      go.onclick = () => {
        if (!sitStart) { sitStart = Date.now(); g.sound.qing(); sitTick = setInterval(show, 500); go.textContent = '🔔 結束靜坐'; }
        else { const min = endSit(); go.textContent = '🔔 開始靜坐'; clock.textContent = '00:00'; g.ui.toast(min ? `靜坐 ${min} 分鐘，已記入功課簿` : '靜坐未滿 1 分鐘，不記錄'); }
      };
      return [clock, h('div', { class: 'p-row' }, go), h('p', { class: 'p-hint' }, '引磬一聲開始、一聲結束，滿 1 分鐘會自動記入功課簿。')];
    },
  };
  const endSit = () => { if (!sitStart) return 0; const min = Math.floor((Date.now() - sitStart) / 60000); sitStart = 0; clearInterval(sitTick); g.sound.qing(); if (min) add(g, SIT, min, '分鐘'); return min; };
  const TABS = [['count', '📿 計數'], ['auto', '🥁 自動節拍'], ['sutra', '📖 誦經'], ['sit', '🧘 靜坐']];
  const tabs = h('div', { class: 'chips p-tabs' }, TABS.map(([k, label]) => h('button', { class: 'cp', 'data-k': k, on: { click: () => setMode(k) } }, label)));
  function setMode(k) {
    stopAuto(); endSit(); mode = k; views.toggle = views.next = null;
    tabs.querySelectorAll('.cp').forEach((c) => c.classList.toggle('on', c.dataset.k === k));
    host.still(k === 'sit'); main.replaceChildren(...views[k]()); top();
  }
  const key = (e) => {
    if (e.code !== 'Space' || g.ui.modals.length || /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    e.preventDefault(); if (e.repeat) return;
    if (mode === 'count') count(); else if (mode === 'auto') views.toggle?.(); else if (mode === 'sutra') views.next?.();
  };
  const close = () => {
    if (closed) return; closed = true; stopAuto(); endSit(); window.speechSynthesis?.cancel(); removeEventListener('keydown', key);
    clearTimeout(saveT); g.save(); g.ui.refreshMe();
    el.className = 'worship hidden'; el.replaceChildren(); document.body.classList.remove('worshiping'); g.input.enabled = true; host.close();
  };
  const finish = () => {   // 迴向
    stopAuto(); endSit();
    const text = h('textarea', { class: 'inp p-ta', rows: 4, value: p.dedic });
    const share = async () => {
      const msg = `${text.value}\n\n— 今日功課：${p.mantra} ${todayCount(g)} 聲（寶島神明朝聖地圖）`;
      try { if (navigator.share) await navigator.share({ text: msg }); else { await navigator.clipboard.writeText(msg); g.ui.toast('迴向文已複製，可以貼到想分享的地方'); } } catch { /* 使用者取消 */ }
    };
    g.ui.modal({ title: '迴向', lead: `本次念佛 ${session} 聲，今日累計 ${todayCount(g)} 聲。功課已自動存好。`, body: h('div', {}, text, h('p', { class: 'note' }, '迴向文可以改成自己的話，下次會沿用。')),
      actions: [{ label: '📤 分享', keep: true, fn: () => { share(); return false; } }, { label: '🙏 圓滿', primary: true, fn: () => { p.dedic = text.value.trim().slice(0, 300) || DEDICATION; g.sound.qing(); setTimeout(close, 50); } }] });
  };
  el.className = 'worship practice';
  el.replaceChildren(
    h('div', { class: 'w-top' }, title, sub, h('div', { class: 'p-bar' }, bar)),
    h('div', { class: 'w-bot' }, h('div', { class: 'w-in' }, tabs, main,
      h('div', { class: 'actions' },
        h('button', { class: 'btn', on: { click: () => openMantra(g, top) } }, '佛號'),
        h('button', { class: 'btn', on: { click: () => openGoal(g, top) } }, '目標'),
        h('button', { class: 'btn', on: { click: () => openJournal(g, top) } }, '功課簿'),
        h('button', { class: 'btn primary', on: { click: finish } }, '迴向・結束'),
        h('button', { class: 'btn ghost', on: { click: close } }, '離開')))));
  document.body.classList.add('worshiping'); g.input.enabled = false; addEventListener('keydown', key);
  setMode(mode);
}

// ───────── 佛號選擇 ─────────
export function openMantra(g, onChange) {
  const p = P(g), list = h('div', { class: 'list' }), inp = h('input', { class: 'inp', maxLength: 16, placeholder: '自訂佛號或咒語（最多 16 字）' });
  const render = () => list.replaceChildren(...[...MANTRAS, ...p.custom].map((m) => h('button', { class: 'item' + (m === p.mantra ? ' on' : ''), on: { click: () => { p.mantra = m; g.save(); g.sound.tick(); render(); onChange?.(); } } },
    h('span', { class: 'ic' }, '📿'), h('span', { class: 'col' }, h('b', {}, m), h('small', {}, `累計 ${sum(g, (r) => r.m === m)} 聲`)),
    p.custom.includes(m) ? h('span', { class: 'r', on: { click: (e) => { e.stopPropagation(); p.custom = p.custom.filter((x) => x !== m); if (p.mantra === m) p.mantra = MANTRAS[0]; g.save(); render(); onChange?.(); } } }, '刪除') : null)));
  render();
  g.ui.modal({ title: '選擇佛號', lead: '選一個要念的聖號，功課會依佛號分開累計。', body: h('div', {}, list, h('div', { class: 'p-row', style: 'margin-top:12px' }, inp,
    h('button', { class: 'btn', on: { click: () => { const v = inp.value.replace(/[<>]/g, '').trim().slice(0, 16); if (!v) return; if (![...MANTRAS, ...p.custom].includes(v)) p.custom.push(v); p.mantra = v; inp.value = ''; g.save(); render(); onChange?.(); } } }, '新增'))),
  actions: [{ label: '好了', primary: true }] });
}

// ───────── 每日目標與提醒 ─────────
export function openGoal(g, onChange) {
  const p = P(g), GOALS = [108, 324, 540, 1080, 3000, 10000];
  const num = h('input', { class: 'inp', type: 'number', min: 1, max: 1000000, value: p.goal, inputMode: 'numeric' });
  const chips = h('div', { class: 'chips' }, GOALS.map((n) => h('button', { class: 'pill' + (n === p.goal ? ' on' : ''), on: { click: () => { num.value = n; set(); } } }, n.toLocaleString())));
  const set = () => { p.goal = Math.max(1, Math.min(1000000, Math.round(+num.value) || 108)); chips.querySelectorAll('.pill').forEach((c, i) => c.classList.toggle('on', GOALS[i] === p.goal)); g.save(); onChange?.(); };
  num.onchange = set;
  const time = h('input', { class: 'inp', type: 'time', value: p.remind || '07:00', on: { change: () => { p.remind = time.value; p.lastRemind = ''; g.save(); } } });
  const state = h('small', {});
  const on = h('button', { class: 'pill' + (p.remindOn ? ' on' : ''), on: { click: async () => {
    p.remindOn = !p.remindOn; p.lastRemind = ''; g.save(); paint();
    if (p.remindOn && window.Notification && Notification.permission === 'default') { try { await Notification.requestPermission(); } catch { /* 略過 */ } paint(); }
  } } });
  const paint = () => {
    on.classList.toggle('on', p.remindOn); on.textContent = p.remindOn ? '提醒：開' : '提醒：關';
    state.textContent = !window.Notification ? '這個瀏覽器不支援系統通知，會改用畫面上的提示。' : Notification.permission === 'granted' ? '已允許系統通知。' : Notification.permission === 'denied' ? '系統通知被封鎖，會改用畫面上的提示。' : '';
  };
  paint();
  g.ui.modal({ title: '每日目標與提醒', lead: `今天已念 ${todayCount(g)} 聲。`, body: h('div', {},
    h('h4', {}, '每日目標（聲）'), chips, h('div', { style: 'margin-top:10px' }, num),
    h('h4', {}, '功課提醒'), h('div', { class: 'p-row' }, time, on), state,
    h('p', { class: 'note' }, '※ 提醒只在這個頁面開著的時候有效（到了時間、當天還沒達標就提醒一次）。關掉頁面也能收到的手機推播需要伺服器與帳號，這一版還沒有。')),
  actions: [{ label: '好了', primary: true }], onClose: set });
}

// ───────── 功課簿（依日／月／年檢視，可手動新增、修改、刪除） ─────────
export function openJournal(g, onChange) {
  const p = P(g), body = h('div', {}); let view = 'day';
  const unitOf = (m) => (m === SUTRA ? '部' : m === SIT ? '分鐘' : '聲');
  const changed = () => { g.save(); render(); onChange?.(); };
  const render = () => {
    const t = today(), stat = (v, l) => h('div', { class: 'stat' }, h('b', {}, v.toLocaleString()), h('small', {}, l));
    const keyOf = (r) => (view === 'day' ? r.d : view === 'month' ? r.d.slice(0, 7) : r.d.slice(0, 4));
    const groups = new Map(); for (const r of p.records) { const k = keyOf(r); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(r); }
    const keys = [...groups.keys()].sort().reverse().slice(0, view === 'day' ? 45 : 36);
    const rows = keys.map((k) => {
      const rs = groups.get(k), total = rs.reduce((n, r) => n + (r.u === '聲' ? r.n : 0), 0);
      let items;
      if (view === 'day') items = rs.map((r) => {
        const n = h('input', { class: 'inp p-num', type: 'number', min: 0, value: r.n, inputMode: 'numeric', on: { change: () => { r.n = Math.max(0, Math.round(+n.value) || 0); changed(); } } });
        return h('div', { class: 'p-rec' }, h('span', {}, r.m, r.manual ? h('small', {}, '（手動）') : null), n, h('small', {}, r.u), h('button', { class: 'p-del', 'aria-label': '刪除', on: { click: () => { p.records = p.records.filter((x) => x !== r); changed(); } } }, '✕'));
      });
      else { const by = new Map(); for (const r of rs) by.set(r.m, (by.get(r.m) || 0) + r.n); items = [...by].map(([m, n]) => h('div', { class: 'p-rec' }, h('span', {}, m), h('b', {}, n.toLocaleString()), h('small', {}, unitOf(m)))); }
      return h('div', { class: 'p-day' }, h('div', { class: 'p-dh' }, h('b', {}, k), h('small', {}, `念佛 ${total.toLocaleString()} 聲`)), items);
    });
    const date = h('input', { class: 'inp', type: 'date', value: t, max: t }), sel = h('select', { class: 'inp' }, [...MANTRAS, ...p.custom, SUTRA, SIT].map((m) => h('option', { value: m, selected: m === p.mantra }, m))), cnt = h('input', { class: 'inp p-num', type: 'number', min: 1, placeholder: '數量', inputMode: 'numeric' });
    body.replaceChildren(
      h('div', { class: 'stats' }, stat(todayCount(g), '今日（聲）'), stat(sum(g, (r) => r.d.startsWith(t.slice(0, 7))), '本月（聲）'), stat(sum(g, (r) => r.d.startsWith(t.slice(0, 4))), '今年（聲）')),
      h('div', { class: 'stats' }, stat(totalCount(g), '累計念佛（聲）'), stat(sum(g, undefined, '部'), '誦經（部）'), stat(sum(g, undefined, '分鐘'), '靜坐（分鐘）')),
      h('div', { class: 'chips', style: 'margin:4px 0 10px' }, [['day', '依日'], ['month', '依月'], ['year', '依年']].map(([k, l]) => h('button', { class: 'pill' + (k === view ? ' on' : ''), on: { click: () => { view = k; render(); } } }, l))),
      rows.length ? h('div', { class: 'list' }, rows) : h('p', { class: 'lead' }, '還沒有功課紀錄。到蒲團上念一聲佛號，就會自動記在這裡。'),
      h('h4', {}, '手動新增（補登不在這裡做的功課）'),
      h('div', { class: 'p-row' }, date, sel), h('div', { class: 'p-row', style: 'margin-top:8px' }, cnt,
        h('button', { class: 'btn', on: { click: () => { const n = Math.round(+cnt.value); if (!(n > 0) || !date.value || date.value > t) return g.ui.toast('請填日期與數量'); add(g, sel.value, n, unitOf(sel.value), true, date.value); changed(); } } }, '新增')),
      h('p', { class: 'note' }, '※ 念佛時會自動記錄並存檔，不必另外按結束。紀錄只存在這台裝置的瀏覽器裡；登入同步與「集氣共修牆」需要後端，這一版還沒有。'));
  };
  render();
  g.ui.modal({ title: '功課簿', lead: `每日目標 ${p.goal.toLocaleString()} 聲`, wide: true, body, actions: [{ label: '🎯 目標與提醒', fn: () => { setTimeout(() => openGoal(g, onChange), 50); } }, { label: '關閉', primary: true }] });
}

// ───────── 寶殿：累積功課解鎖佛菩薩像，選一尊請上佛桌 ─────────
export function openHall(g, onPick) {
  const p = P(g), total = totalCount(g);
  const m = g.ui.modal({ title: '寶殿', lead: `累計念佛 ${total.toLocaleString()} 聲。功課累積到門檻，就能請新的聖像回禪修空間。`, wide: true,
    body: h('div', {}, h('div', { class: 'list' }, HALL.map((x) => { const ok = total >= x.need; return h('button', { class: 'item' + (x.kind === p.honzon ? ' on' : ''), disabled: !ok, style: ok ? '' : 'opacity:.55',
      on: { click: () => { if (x.kind === p.honzon) return; p.honzon = x.kind; g.save(); g.sound.chime(); m.close(); onPick?.(x); } } },
    h('span', { class: 'ic' }, ok ? '🪷' : '🔒'), h('span', { class: 'col' }, h('b', {}, x.name), h('small', {}, x.intro)), h('span', { class: 'r' }, x.kind === p.honzon ? '供奉中' : ok ? '請上佛桌' : `${x.need.toLocaleString()} 聲解鎖`)); })),
    h('p', { class: 'note' }, '※ 解鎖門檻是示範數值，可依實際營運調整。')) });
}
