// 各項信仰體驗：參拜、擲筊、求籤、念佛、誦經、點燈、朝聖護照、交通選擇…
import { h } from './ui.js';
import { LOTS, HEART_SUTRA, LAMPS, WISHES, TEMPLES, LOOKS } from './data.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fmtDate = (ts) => { const d = new Date(ts); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; };

// ───────── 擲筊元件 ─────────
const BWEI = {
  sheng: { name: '聖筊', desc: '一正一反：神明應允、表示同意。' },
  xiao: { name: '笑筊', desc: '兩平面朝上：神明微笑，問題不夠清楚或時機未到，可再請示一次。' },
  yin: { name: '陰筊', desc: '兩凸面朝上：神明不同意，或請再多想一想。' },
};
function bweiWidget(g) {
  const a = h('div', { class: 'jiao' }), b = h('div', { class: 'jiao r flat' }), box = h('div', { class: 'bwei' }, a, b), res = h('div', { class: 'result' }, h('span', {}, '雙手合十，在心中把問題說清楚，再擲筊請示。'));
  let busy = false;
  async function toss() {
    if (busy) return null; busy = true;
    const r = Math.random(), key = r < 0.5 ? 'sheng' : r < 0.75 ? 'xiao' : 'yin';
    box.classList.remove('toss'); void box.offsetWidth; box.classList.add('toss'); res.replaceChildren(h('span', {}, '……')); g.sound.whoosh();
    await wait(640);
    const flip = Math.random() < 0.5;
    a.classList.toggle('flat', key === 'xiao' || (key === 'sheng' && flip)); b.classList.toggle('flat', key === 'xiao' || (key === 'sheng' && !flip));
    await wait(230); g.sound.clack();
    res.replaceChildren(h('b', {}, BWEI[key].name), h('span', {}, BWEI[key].desc));
    g.profile.stats.bwei++; g.save(); busy = false;
    return key;
  }
  return { el: h('div', {}, box, res), toss, res };
}
export function openBwei(g, { title = '擲筊請示', onResult } = {}) {
  const w = bweiWidget(g);
  g.ui.modal({ title, lead: '筊杯一正一反為「聖筊」，代表神明應允。', body: w.el,
    actions: [{ label: '🌙 擲筊', primary: true, keep: true, fn: () => { w.toss().then((k) => k && onResult?.(k)); return false; } }, { label: '完成' }] });
}

// ───────── 求籤 ─────────
export function openLot(g, temple) {
  const body = h('div', {}), m = g.ui.modal({ title: '求籤', body });
  const step1 = () => {
    const tube = h('div', { class: 'tube' });
    body.replaceChildren(h('p', { class: 'lead' }, '請在心中默念自己的姓名、生日、住址，以及想請示的一件事（不需要輸入，放在心裡就好）。'), tube,
      h('div', { class: 'actions' }, h('button', { class: 'btn primary', on: { click: async (e) => { e.target.disabled = true; tube.classList.add('shake'); g.sound.noise(0.9, { vol: 0.2, freq: 2400 }); await wait(1050); step2(1 + Math.floor(Math.random() * 100)); } } }, '🎋 搖籤筒抽籤')));
  };
  const step2 = (n) => {
    const w = bweiWidget(g); g.sound.tick();
    const btn = h('button', { class: 'btn primary', on: { click: async () => {
      btn.disabled = true; const k = await w.toss(); if (!k) return;
      await wait(900);
      if (k === 'sheng') step3(n);
      else { btn.disabled = false; btn.textContent = '🎋 重新抽籤'; btn.onclick = step1; w.res.append(h('span', {}, '　不是這支籤，請重新抽。')); }
    } } }, '🌙 擲筊確認');
    body.replaceChildren(h('p', { class: 'lead center' }, '抽到了 ', h('b', {}, `第 ${n} 籤`), '，擲出聖筊才算數。'), w.el, h('div', { class: 'actions' }, btn));
  };
  const step3 = (n) => {
    const lot = LOTS[n % LOTS.length]; g.sound.chime();
    g.profile.lots.unshift({ n, level: lot.level, title: lot.title, temple: temple.id, ts: Date.now() }); g.profile.lots.length = Math.min(30, g.profile.lots.length); g.addMerit(5, false);
    body.replaceChildren(
      h('div', { class: 'lot' }, h('div', { class: 'no' }, `${temple.name}｜第 ${n} 籤`), h('div', { class: 'lv' }, lot.level), h('h3', {}, lot.title), h('p', { class: 'poem' }, lot.poem), h('p', { class: 'adv' }, '解曰：' + lot.advice)),
      h('p', { class: 'note' }, '※ 示範籤詩為原創示意文字，非廟方正式籤文；正式上線需取得廟方授權的籤詩與解籤內容。'),
      h('div', { class: 'actions' }, h('button', { class: 'btn primary', on: { click: m.close } }, '感謝指引')));
  };
  step1();
}

// ───────── 參拜面板 ─────────
export function openWorship(g, s, { onBow, onClose }) {
  const el = document.getElementById('worship'); let n = 0, lock = false;
  const dots = [0, 1, 2].map(() => h('i')), said = h('p', { class: 'said' });
  const labels = ['🙏 一拜', '🙏 再拜', '🙏 三拜'];
  const bowBtn = h('button', { class: 'btn primary', on: { click: async () => {
    if (lock || n >= 3) return; lock = true; n++; dots[n - 1].classList.add('on'); onBow(n);
    if (n < 3) bowBtn.textContent = labels[n]; else { bowBtn.textContent = '✅ 參拜圓滿'; bowBtn.disabled = true; said.textContent = `參拜圓滿，功德 +10。${wish ? '已向' + s.title + '祈求「' + wish + '」。' : ''}`; g.ui.refreshMe(); g.save(); }
    await wait(950); lock = false;
  } } }, labels[0]);
  let wish = '';
  const chips = h('div', { class: 'chips' }, WISHES.map((w) => h('button', { class: 'cp', on: { click: (e) => { wish = wish === w ? '' : w; chips.querySelectorAll('.cp').forEach((c) => c.classList.toggle('on', c === e.target && !!wish)); said.textContent = wish ? `心中默禱：祈求${wish}` : ''; g.sound.tick(); } } }, w)));
  const close = () => { el.classList.add('hidden'); el.replaceChildren(); document.body.classList.remove('worshiping'); g.input.enabled = true; onClose(); };
  const extra = [];
  if (s.extras?.includes('bwei')) extra.push(h('button', { class: 'btn', on: { click: () => openBwei(g, { title: `向${s.title}擲筊請示` }) } }, '🌙 擲筊'));
  if (s.extras?.includes('lot')) extra.push(h('button', { class: 'btn', on: { click: () => openLot(g, g.scene.temple) } }, '🎋 求籤'));
  if (s.extras?.includes('thread')) extra.push(h('button', { class: 'btn', on: { click: () => openThread(g, s) } }, '🧵 求紅線'));
  el.replaceChildren(
    h('div', { class: 'w-top' }, h('h2', {}, s.title), h('p', {}, s.sub)),
    h('div', { class: 'w-bot' }, h('div', { class: 'w-in' }, h('p', { class: 'info' }, s.info), chips, said, h('div', { class: 'bows' }, dots),
      h('div', { class: 'actions' }, bowBtn, extra, h('button', { class: 'btn ghost', on: { click: close } }, '離開')))));
  el.classList.remove('hidden'); document.body.classList.add('worshiping'); g.input.enabled = false;
}
function openThread(g, s) {
  if (g.profile.thread) return g.ui.toast('你已經求得紅線了，記得隨身攜帶 🧵');
  openBwei(g, { title: '向月老請求紅線', onResult: (k) => { if (k === 'sheng' && !g.profile.thread) { g.profile.thread = true; g.addMerit(10, false); g.sound.chime(); g.ui.toast('🧵 得到聖筊！月老賜你一條紅線（已收進朝聖護照）'); } } });
}

// ───────── 念佛（木魚計數） ─────────
export function openChant(g, onClose) {
  let n = 0;
  const cnt = h('div', { class: 'count' }, '0 ', h('small', {}, '/ 108 聲')), fish = h('button', { class: 'muyu', 'aria-label': '敲木魚' }, h('span', {}, '🪵'));
  const hit = () => {
    n++; g.sound.muyu(); g.profile.stats.chant++; fish.style.setProperty('--p', Math.min(100, (n / 108) * 100));
    cnt.firstChild.textContent = n + ' '; fish.classList.add('hit'); setTimeout(() => fish.classList.remove('hit'), 90);
    if (n % 12 === 0) g.addMerit(1, false);
    if (n === 108) { g.sound.qing(); g.addMerit(20, false); g.ui.toast('📿 念滿 108 聲，功德圓滿 +20'); }
  };
  fish.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(); });
  const key = (e) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) hit(); } };
  addEventListener('keydown', key);
  g.ui.modal({ title: '念佛', lead: '跟著木魚的節奏，一聲一聲念誦聖號。點木魚（或按空白鍵）計數。', body: h('div', {}, h('p', { class: 'mantra' }, '南無觀世音菩薩'), fish, cnt),
    actions: [{ label: '回向・結束', primary: true }], onClose: () => { removeEventListener('keydown', key); g.save(); g.ui.refreshMe(); if (n) g.ui.toast(`本次念佛 ${n} 聲，願以此功德回向一切眾生`); onClose(n); } });
}

// ───────── 誦心經 ─────────
export function openSutra(g, onClose) {
  let i = -1, finished = false;
  const view = h('div', { class: 'sutra' }), fish = h('button', { class: 'muyu', 'aria-label': '敲木魚' }, h('span', {}, '🪵'));
  const render = () => {
    view.replaceChildren(...[i - 2, i - 1].filter((k) => k >= 0).map((k) => h('div', {}, HEART_SUTRA[k])), h('div', { class: 'cur' }, i < 0 ? '敲一下木魚，開始誦讀' : HEART_SUTRA[i]));
    fish.style.setProperty('--p', ((i + 1) / HEART_SUTRA.length) * 100);
  };
  const hit = () => {
    if (finished) return; g.sound.muyu(); fish.classList.add('hit'); setTimeout(() => fish.classList.remove('hit'), 90);
    if (i < HEART_SUTRA.length - 1) { i++; render(); }
    else { finished = true; g.sound.bell(); g.profile.stats.sutra++; g.addMerit(30, false); view.replaceChildren(h('div', { class: 'cur' }, '🙏 誦經圓滿'), h('div', {}, '《般若波羅蜜多心經》一部，功德 +30')); }
  };
  fish.addEventListener('pointerdown', (e) => { e.preventDefault(); hit(); });
  const key = (e) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) hit(); } };
  addEventListener('keydown', key); render();
  g.ui.modal({ title: '誦讀《心經》', lead: '每敲一下木魚，誦讀一句。', body: h('div', {}, view, fish), actions: [{ label: '結束', primary: true }],
    onClose: () => { removeEventListener('keydown', key); g.save(); g.ui.refreshMe(); onClose(); } });
}

// ───────── 點燈 ─────────
export function openLamp(g, temple, onDone) {
  let kind = LAMPS[0].id;
  const list = h('div', { class: 'list' }, LAMPS.map((l) => h('button', { class: 'item' + (l.id === kind ? ' on' : ''), on: { click: (e) => { kind = l.id; list.querySelectorAll('.item').forEach((x) => x.classList.remove('on')); e.currentTarget.classList.add('on'); g.sound.tick(); } } },
    h('span', { class: 'ic', style: `filter:drop-shadow(0 0 6px ${l.color})` }, '🪔'), h('span', { class: 'col' }, h('b', {}, l.name), h('small', {}, l.wish)))));
  const name = h('input', { class: 'inp', maxLength: 10, value: g.profile.name, placeholder: '祈福對象（暱稱或稱謂）' });
  g.ui.modal({ title: `在${temple.name}點燈`, lead: '選一盞燈，寫上祈福對象。', body: h('div', {}, list, h('div', { style: 'margin-top:12px' }, name),
    h('p', { class: 'note' }, '※ 祈福名會公開顯示在燈牆上，建議填暱稱或稱謂（如「媽媽」），不要填完整姓名。示範版免費體驗，尚未串接金流與廟方實體點燈登記。')),
  actions: [{ label: '🪔 點燈', primary: true, fn: () => {
    const v = name.value.trim().slice(0, 10); if (!v) { g.ui.toast('請填寫祈福對象'); return false; }
    g.net.lamp(temple.id, v, kind); g.profile.lamps.push({ temple: temple.id, name: v, kind, ts: Date.now() }); g.profile.stats.lamps++; g.addMerit(30, false); g.sound.chime(); onDone?.();
  } }, { label: '取消' }] });
}
export function openLampWall(g, temple) {
  const lamps = [...g.net.lamps(temple.id)].reverse().slice(0, 60);
  g.ui.modal({ title: `${temple.name}・燈牆`, lead: lamps.length ? `目前亮著 ${g.net.lamps(temple.id).length} 盞燈` : '還沒有人點燈，來點第一盞吧。',
    body: h('div', { class: 'list' }, lamps.map((l) => { const k = LAMPS.find((x) => x.id === l.kind) || LAMPS[0]; return h('div', { class: 'item' }, h('span', { class: 'ic', style: `filter:drop-shadow(0 0 6px ${k.color})` }, '🪔'), h('span', { class: 'col' }, h('b', {}, l.name), h('small', {}, `${k.name}｜${k.wish}`)), h('span', { class: 'r' }, fmtDate(l.ts))); })),
    actions: [{ label: '關閉', primary: true }] });
}

// ───────── 對話、集章、解鎖 ─────────
export function openTalk(g, name, line, onNext) {
  g.ui.modal({ title: name, body: h('p', { style: 'font-size:16px;margin:8px 0 4px' }, line), actions: [{ label: '知道了，謝謝', primary: true }], onClose: onNext });
}
export function openStamp(g, temple, count) {
  g.sound.bell(); setTimeout(() => g.sound.chime(), 500); g.ui.refreshMe(); g.save();
  g.ui.modal({ title: '參拜動線圓滿', body: h('div', { class: 'center' }, h('div', { class: 'stamp got huge' }, h('span', {}, temple.name, h('br'), '朝聖紀念')),
    h('p', {}, `這是你第 ${count} 次在${temple.name}完成參拜動線。`), h('p', { class: 'lead' }, '功德 +100｜紀念章已蓋進朝聖護照')),
  actions: [{ label: '📖 看朝聖護照', fn: () => { setTimeout(() => openPassport(g), 50); } }, { label: '繼續逛逛', primary: true }] });
}
export function openUnlocked(g, t) {
  g.sound.bell(); setTimeout(() => g.sound.chime(), 400);
  g.ui.modal({ title: '🎉 集氣達標，宮廟啟動！', body: h('div', { class: 'center' }, h('div', { class: 'stamp got huge' }, h('span', {}, t.name, h('br'), '正式啟動')), h('p', {}, `眾人的心意匯聚，${t.city}的${t.name}亮起來了。`),
    h('p', { class: 'note' }, '廟方正式進駐、依實景建造之前，先開放「臨時行宮」供信眾參拜。')), actions: [{ label: '太好了！', primary: true }] });
}

// ───────── 交通選擇 ─────────
export function openTravel(g, from, to, options, onPick) {
  const fmt = (m) => (m >= 60 ? `${Math.floor(m / 60)} 小時 ${m % 60} 分` : `${m} 分鐘`);
  g.ui.modal({ title: `前往 ${to.name}`, lead: `${from.city} → ${to.city}，選擇交通方式：`,
    body: h('div', { class: 'list' }, options.map((o) => h('button', { class: 'item', on: { click: () => { g.sound.tick(); m.close(); onPick(o.mode); } } },
      h('span', { class: 'ic' }, o.icon), h('span', { class: 'col' }, h('b', {}, o.name), h('small', {}, `約 ${o.km < 10 ? o.km.toFixed(1) : Math.round(o.km)} 公里｜現實約 ${fmt(o.min)}`)), h('span', { class: 'r' }, '出發 ▸')))) });
  const m = g.ui.modals[g.ui.modals.length - 1];
}

// ───────── 宮廟列表 ─────────
export function openTempleList(g) {
  const net = g.net;
  g.ui.modal({ title: '全臺宮廟', lead: '已啟動的宮廟可以進入參拜；其餘宮廟等待信眾集氣解鎖。', wide: true,
    body: h('div', { class: 'list' }, TEMPLES.map((t) => { const open = net.isUnlocked(t); return h('button', { class: 'item', on: { click: () => { m.close(); g.scene.select?.(t); } } },
      h('span', { class: 'ic' }, open ? '⛩️' : '🔒'), h('span', { class: 'col' }, h('b', {}, t.name), h('small', {}, `${t.city}｜主祀 ${t.deity}`)),
      h('span', { class: 'r' }, open ? (g.profile.at === t.id ? '你在這裡' : '已啟動') : `${net.supportCount(t)}/${t.need}`)); })) });
  const m = g.ui.modals[g.ui.modals.length - 1];
}

// ───────── 朝聖護照 ─────────
export function openPassport(g) {
  const p = g.profile, s = p.stats, stat = (v, l) => h('div', { class: 'stat' }, h('b', {}, v), h('small', {}, l));
  g.ui.modal({ title: `${p.name || '信眾'} 的朝聖護照`, lead: `累積功德 ${p.merit}`, wide: true, body: h('div', {},
    h('div', { class: 'stats' }, stat(s.pray, '參拜（次）'), stat(s.chant, '念佛（聲）'), stat(s.sutra, '誦經（部）'), stat(s.lamps, '點燈（盞）'), stat(Math.round(s.km), '朝聖里程（公里）'), stat(s.bwei, '擲筊（次）')),
    h('h4', {}, '朝聖紀念章'),
    h('div', { class: 'stamps' }, TEMPLES.map((t) => { const st = p.stamps[t.id]; return h('div', { class: 'stamp' + (st ? ' got' : '') }, h('span', {}, t.name, st ? h('small', { style: 'display:block;font-size:10px' }, `×${st.count}`) : null)); })),
    p.thread ? h('h4', {}, '隨身信物') : null, p.thread ? h('div', { class: 'item' }, h('span', { class: 'ic' }, '🧵'), h('span', { class: 'col' }, h('b', {}, '月老紅線'), h('small', {}, '於艋舺龍山寺月老神君前求得'))) : null,
    p.lots.length ? h('h4', {}, '籤詩紀錄') : null,
    h('div', { class: 'list' }, p.lots.slice(0, 8).map((l) => h('div', { class: 'item' }, h('span', { class: 'ic' }, '🎋'), h('span', { class: 'col' }, h('b', {}, `第 ${l.n} 籤｜${l.title}`), h('small', {}, `${TEMPLES.find((t) => t.id === l.temple)?.name || ''}｜${l.level}`)), h('span', { class: 'r' }, fmtDate(l.ts))))),
    h('p', { class: 'note' }, '※ 原型示範版：紀錄只存在這台裝置的瀏覽器裡，尚未綁定帳號，換裝置不會同步。')),
  actions: [{ label: '👤 修改角色', fn: () => { setTimeout(() => g.openCreator(), 50); } }, { label: '關閉', primary: true }] });
}

// ───────── 角色建立 ─────────
export function setupCreator(g, onChange, onDone) {
  const p = g.profile, root = document.getElementById('cr-opts'), name = document.getElementById('cr-name');
  name.value = p.name; root.replaceChildren();
  const row = (label, key, items, swatch) => {
    const r = h('div', { class: 'row' }, items.map((v, i) => h('button', { class: (swatch ? 'sw' : 'pill') + (p.look[key] === i ? ' on' : ''), style: swatch ? `background:${v}` : '', 'aria-label': swatch ? `${label} ${i + 1}` : v,
      on: { click: (e) => { p.look[key] = i; r.querySelectorAll('button').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); g.sound.tick(); onChange(); } } }, swatch ? '' : v)));
    root.append(h('div', { class: 'opt' }, h('span', {}, label), r));
  };
  row('膚色', 'skin', LOOKS.skin, true); row('髮型', 'hair', LOOKS.hair, false); row('髮色', 'hairColor', LOOKS.hairColor, true); row('衣服', 'top', LOOKS.top, true); row('帽子', 'hat', LOOKS.hat, false);
  document.getElementById('cr-ok').onclick = () => { p.name = name.value.replace(/[<>]/g, '').trim().slice(0, 12) || '信眾' + (100 + Math.floor(Math.random() * 900)); g.sound.chime(); onDone(); };
}
