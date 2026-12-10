// 各項信仰體驗：參拜、擲筊、求籤、念佛、誦經、點燈、朝聖護照、交通選擇…
import { h } from './ui.js';
import { LOTS, LAMPS, WISHES, TEMPLES, LOOKS } from './data.js';
import { outfits } from './models.js';
import { LOT_TOPICS, LOT_READINGS } from './deities.js';
import { OFFERINGS } from './offerings.js';
import * as world from './world.js';
import { t } from './i18n.js';
import { hasSkill, needSkill } from './skills.js';
import { REGIONS, O2O_DATA, templeName, templeCity, templeDeity } from './temples_o2o.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const fmtDate = (ts) => { const d = new Date(ts); return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`; };

// ───────── 擲筊、求籤（實際的拋擲與搖籤由場景內的 3D 角色演出，見 perform.js） ─────────
export const BWEI = {
  sheng: { name: '聖筊', desc: '一正一反：神明應允、表示同意。' },
  xiao: { name: '笑筊', desc: '兩平面朝上：神明微笑，問題不夠清楚或時機未到，可再請示一次。' },
  yin: { name: '陰筊', desc: '兩凸面朝上：神明不同意，或請再多想一想。' },
};
const LUCK_SCORE = { 上上籤: [96, 92, 95, 90], 上籤: [86, 82, 85, 80], 中吉: [76, 74, 78, 72], 中平: [64, 66, 70, 62], 下籤: [48, 52, 60, 45] };
function luckMeters(level) {
  const sc = LUCK_SCORE[level] || [75, 75, 78, 72];
  const labs = [['💼 事業', sc[0]], ['❤️ 感情', sc[1]], ['🌿 健康', sc[2]], ['💰 財運', sc[3]]];
  return h('div', { class: 'luck-bars' }, labs.map(([l, v]) => h('div', { class: 'lb-row' }, h('span', {}, l), h('div', { class: 'lb-track' }, h('i', { style: `width:${v}%` })), h('b', {}, `${v}`))));
}
export function showLot(g, temple, n) {
  const lot = LOTS[n % LOTS.length]; g.sound.chime(); g.sound.bless?.();
  g.profile.lots.unshift({ n, level: lot.level, title: lot.title, temple: temple.id, ts: Date.now() }); g.profile.lots.length = Math.min(30, g.profile.lots.length); g.addMerit(5, false);
  const lines = lot.poem.split(/[，。！？\n]/).filter(Boolean);
  g.ui.modal({ title: '求得靈籤', wide: true, body: h('div', {},
    h('div', { class: 'scroll-wrap' },
      h('div', { class: 'scroll-rod' }),
      h('div', { class: 'scroll-paper' },
        h('div', { class: 'scroll-head' },
          h('span', { class: 'sc-no' }, `${temple.name}・第 ${n} 籤`),
          h('span', { class: 'scroll-seal' }, lot.level),
        ),
        h('h3', { class: 'sc-title' }, lot.title),
        h('div', { class: 'sc-poem', 'data-notr': '' }, lines.map((ln) => h('span', {}, ln))),   // 籤詩保留原文
        h('p', { class: 'sc-poem-tr' }, lot.poem),                                              // 外語介面才顯示的譯文
        h('div', { class: 'sc-adv' }, h('b', {}, '【神明解曰】'), h('span', {}, lot.advice)),
        luckMeters(lot.level),
      ),
      h('div', { class: 'scroll-rod' }),
    ),
    h('p', { class: 'note' }, '※ 示範籤詩為原創示意文字，非廟方正式籤文；正式上線將串接各宮廟授權籤詩。')),
  actions: [{ label: '🏮 找廟公解籤', primary: true, fn: () => { setTimeout(() => openReading(g, { n, level: lot.level, title: lot.title, temple: temple.id }), 40); } }, { label: '收進護照' }] });
}
// 視覺化解籤：立體籤詩卡＋廟公伯對話指引＋圖像化主題運勢格
export function openReading(g, rec) {
  if (!hasSkill(g, 'reading')) return needSkill(g, 'reading', () => openReading(g, rec));   // 第一次解籤前先學怎麼看籤詩
  const lot = LOTS.find((l) => l.title === rec.title) || LOTS[rec.n % LOTS.length], table = LOT_READINGS[rec.level] || {};
  const bubble = h('div', { class: 'keeper-talk' },
    h('div', { class: 'kt-ava' }, '👴'),
    h('div', { class: 'kt-bub' }, h('b', {}, '廟公伯為你解籤'), h('p', {}, '來來來，點下面你最掛心的一件事，阿伯幫你看看這支籤給你的提點！')),
  );
  const grid = h('div', { class: 'topic-grid' }, LOT_TOPICS.map((t) => h('button', { class: 'topic-card', on: { click: (e) => {
    g.sound.tick(); grid.querySelectorAll('.topic-card').forEach((c) => c.classList.toggle('on', c === e.currentTarget));
    bubble.querySelector('b').textContent = `廟公伯看「${t.icon} ${t.name}」`;
    bubble.querySelector('p').textContent = table[t.id] || '這支籤在這件事上沒有特別的波折，照著平常心踏實去做就好。';
    world.rite(g, 'reading');
  } } }, h('span', { class: 'tc-ic' }, t.icon), h('b', {}, t.name))));
  g.ui.modal({ title: `視覺解籤｜第 ${rec.n} 籤`, lead: `${rec.level}・${rec.title}`, wide: true,
    body: h('div', {},
      h('div', { class: 'scroll-paper mini' },
        h('div', { class: 'scroll-head' }, h('span', { class: 'sc-no' }, `第 ${rec.n} 籤・${rec.title}`), h('span', { class: 'scroll-seal sm' }, rec.level)),
        h('p', { class: 'poem', 'data-notr': '' }, lot.poem), h('p', { class: 'sc-poem-tr' }, lot.poem),
        h('p', { class: 'adv' }, '解曰：' + lot.advice),
      ),
      bubble,
      grid,
      h('p', { class: 'note' }, '※ 示範解籤為原創通則指引，籤詩是提醒與陪伴，路還是自己踏實走。')),
    actions: [{ label: '謝謝廟公伯', primary: true }] });
}

// 古蹟細節特寫賞析卡（美術館實景寫真框＋3D 實拍回退＋趣味互動小考）
export function openHeritage(g, s, { got, total, photoUrl, onClose }) {
  const realSrc = `images/heritage/${s.art}.jpg`;
  const badge = h('span', { class: 'hp-badge' }, '🏛️ 龍山寺實景典藏');
  const img = h('img', { class: 'hp-img', src: realSrc, alt: s.title });
  img.onerror = () => {
    img.onerror = null;
    if (photoUrl) {
      img.src = photoUrl;
      badge.textContent = '📸 現場 3D 實景特寫';
    }
  };
  const artBox = h('div', { class: 'h-photo-frame' },
    img,
    h('div', { class: 'hp-cap' }, badge, h('span', { class: 'hp-sub' }, s.sub)),
  );
  const qz = s.quiz;
  const qOut = h('div', { class: 'h-qres hidden' });
  const qBox = qz ? h('div', { class: 'h-quiz' },
    h('div', { class: 'hq-tag' }, '🎯 趣味冷知識小考（答對功德 +15）'),
    h('p', { class: 'hq-q' }, qz.q),
    h('div', { class: 'hq-opts' }, qz.opts.map((opt, idx) => h('button', { class: 'btn', on: { click: (e) => {
      if (qBox.classList.contains('done')) return;
      const ok = idx === qz.ans;
      if (ok) { qBox.classList.add('done'); e.currentTarget.classList.add('primary'); g.sound.chime(); g.addMerit(15, false); qOut.textContent = '✨ ' + qz.ok; }
      else { g.sound.tick(); e.currentTarget.disabled = true; qOut.textContent = '再猜猜看喔！答案藏在上面的介紹裡～'; }
      qOut.classList.remove('hidden');
    } } }, opt))),
    qOut,
  ) : null;
  g.ui.modal({ title: `${s.icon || '🏛️'} ${s.title}`, lead: `${s.sub}｜龍山寺古蹟探索 ${got}/${total}`, wide: true, onClose,
    body: h('div', { class: 'h-card' },
      artBox,
      h('p', { class: 'dex-intro' }, s.story),
      h('div', { class: 'h-fact' }, h('b', {}, '💡 建築小秘密'), h('p', {}, s.fact)),
      qBox,
    ),
    actions: [{ label: '收進記憶・繼續逛廟', primary: true }] });
}

// ───────── 參拜面板 ─────────
// api：{ bow(n), kneel(on), bwei(), lot(), close() }，前四個回傳 Promise，動作演完才解鎖按鈕
// 版面（手機優先）：上緣一列是「離開｜這一站｜認識」，位置固定不會跳；下緣只留一句提示、一列可橫滑的祈願、
// 一顆大的參拜鈕和一列次要動作，盡量不蓋住畫面中間的自己與神像。站點說明收進「認識」裡。
export function openWorship(g, s, api) {
  const el = document.getElementById('worship'); let n = 0, busy = false, kneeling = false, wish = '', customText = '', canLeave = false, blessTimer = 0;
  const dots = [0, 1, 2].map(() => h('i')), said = h('p', { class: 'said' }, '合十，在心裡報上姓名，說出想說的話');
  const blessBox = h('div', { class: 'w-blessing hidden' });
  const showBlessing = (res) => {
    if (!res) return;
    clearTimeout(blessTimer);
    blessBox.replaceChildren(
      h('div', { class: 'wb-tag' }, `✨ ${res.speaker}・心語賜福`),
      h('p', { class: 'wb-txt' }, res.text),
    );
    blessBox.classList.remove('hidden', 'out');
    blessTimer = setTimeout(() => { blessBox.classList.add('out'); setTimeout(() => blessBox.classList.add('hidden'), 500); }, 7200);
  };
  const say = (...kids) => said.replaceChildren(...kids);
  const lock = async (fn) => { if (busy) return; busy = true; el.classList.add('busy'); try { await fn(); } finally { busy = false; el.classList.remove('busy'); } };
  const bowText = h('span', {}), bowLabel = () => (n >= 3 ? '✅ 參拜圓滿' : (kneeling ? ['🙇 一叩首', '🙇 再叩首', '🙇 三叩首'] : ['🙏 一拜', '🙏 再拜', '🙏 三拜'])[n]);
  const paint = () => { bowText.textContent = bowLabel(); };
  const bowBtn = h('button', { class: 'btn primary w-bow', on: { click: () => { if (n >= 3) { if (canLeave) close(); return; } lock(async () => {
    n++; dots[n - 1].classList.add('on');
    await api.bow(n, wish, customText); paint();
    if (n === 3) {
      bowBtn.classList.add('done');
      say(`參拜圓滿，功德 +10。${wish ? '已向' + s.title + '祈求「' + wish + '」。' : ''}`);
      g.ui.refreshMe(); g.save();
      if (api.blessingFor) setTimeout(() => showBlessing(api.blessingFor(wish, customText)), 850);
      setTimeout(() => { canLeave = true; bowText.textContent = '✅ 參拜圓滿・離開'; }, 3400);
    }
  }); } } }, bowText, h('span', { class: 'bows' }, dots));
  paint();
  const kneelBtn = h('button', { class: 'btn', on: { click: () => lock(async () => {
    kneeling = !kneeling; await api.kneel(kneeling); kneelBtn.textContent = kneeling ? '🧍 起身' : '🧎 跪拜'; if (n < 3) paint();
  }) } }, '🧎 跪拜');
  // 心語祈願：直接向神明訴說心裡的話，化作金光飛向神龕並獲得神明感應回音
  const talkInp = h('input', { class: 'w-inp', maxLength: 36, placeholder: `向${s.title}訴說心願…` });
  const sendTalk = () => {
    if (busy) return;
    const txt = talkInp.value.trim();
    if (!txt && !wish) { g.ui.toast('寫一句心裡的話，或先選一項祈願'); talkInp.focus(); return; }
    customText = txt; talkInp.value = ''; talkRow.classList.add('hidden');
    say(txt ? `心願化作微光升起：「${txt}」` : `心願化作微光升起：祈求${wish}`);
    const res = api.whisper?.(wish, txt);
    if (res) setTimeout(() => showBlessing(res), 1350);
  };
  talkInp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); sendTalk(); } });
  const talkRow = h('div', { class: 'w-talk hidden' }, talkInp, h('button', { class: 'btn gold', on: { click: sendTalk } }, '✨ 送上'));
  const talkBtn = h('button', { class: 'btn', on: { click: () => { if (busy) return; g.sound.tick(); talkRow.classList.toggle('hidden'); if (!talkRow.classList.contains('hidden')) talkInp.focus(); } } }, '🕯️ 訴說心願');
  const toss = async () => { say('筊杯擲出……'); const k = await api.bwei(); say(h('b', {}, BWEI[k].name + '　'), BWEI[k].desc); return k; };
  const chips = h('div', { class: 'w-wish' }, h('span', { class: 'lab' }, '祈求'), WISHES.map((w) => h('button', { class: 'cp', on: { click: (e) => { wish = wish === w ? '' : w; chips.querySelectorAll('.cp').forEach((c) => c.classList.toggle('on', c === e.currentTarget && !!wish)); say(wish ? `心中默禱：祈求${wish}` : '合十，在心裡報上姓名，說出想說的話'); g.sound.tick(); } } }, w)));
  const close = () => { if (busy) return; clearTimeout(blessTimer); el.classList.add('hidden'); el.replaceChildren(); el.className = 'worship hidden'; document.body.classList.remove('worshiping'); g.input.enabled = true; api.close(); };
  const openOfferPicker = () => {
    if (busy || !api.offer) return;
    g.sound.tick();
    const dk = api.deityKey || s.id;
    const m = g.ui.modal({ title: `獻供品給 ${s.title}`, lead: '挑選一份供品，親手捧起並擺上 3D 供桌：', wide: true,
      body: h('div', { class: 'offer-grid' }, OFFERINGS.map((it) => {
        const fav = it.likes.includes(dk) || it.likes.includes(s.id);
        return h('button', { class: 'offer-card' + (fav ? ' fav' : ''), on: { click: () => {
          m.close();
          lock(async () => {
            say(`雙手捧起「${it.name}」虔誠敬獻……`);
            const res = await api.offer(it);
            say(res.liked ? `✨ ${s.title}特別喜歡${it.name}！（功德 +15）` : `已將${it.name}擺上供桌（功德 +8）`);
            g.ui.refreshMe(); g.save();
            showBlessing({ speaker: res.speaker, text: res.text });
          });
        } } },
          fav ? h('span', { class: 'of-fav' }, '✨ 神明最喜') : null,
          h('span', { class: 'of-ic' }, it.icon),
          h('b', {}, it.name),
          h('span', { class: 'of-tag' }, it.tag),
          h('small', {}, it.desc),
        );
      })),
      actions: [{ label: '先等等' }] });
  };
  const offerBtn = api.offer ? h('button', { class: 'btn', on: { click: openOfferPicker } }, '🍊 獻供品') : null;
  const extra = [offerBtn, talkBtn].filter(Boolean);
  if (s.extras?.includes('bwei')) extra.push(h('button', { class: 'btn', on: { click: () => needSkill(g, 'bwei', () => lock(toss)) } }, '🌙 擲筊'));
  if (s.extras?.includes('lot')) extra.unshift(h('button', { class: 'btn gold', on: { click: () => needSkill(g, 'lot', () => lock(async () => {
    say('在心中默念姓名、生日、住址，以及想請示的一件事……');
    const no = await api.lot(); say(`抽到第 ${no} 籤，擲筊請示是不是這一支……`); await wait(900);
    const k = await api.bwei();
    if (k === 'sheng') { say(h('b', {}, '聖筊　'), `就是第 ${no} 籤。`); await wait(700); showLot(g, g.scene.temple, no); }
    else say(h('b', {}, BWEI[k].name + '　'), '不是這支籤，請重新抽一次。');
  })) } }, '🎋 求籤'));
  if (s.extras?.includes('thread')) extra.push(h('button', { class: 'btn', on: { click: () => needSkill(g, 'bwei', () => lock(async () => {
    if (g.profile.thread) return g.ui.toast('你已經求得紅線了，記得隨身攜帶 🧵');
    const k = await toss();
    if (k === 'sheng') { g.profile.thread = true; g.addMerit(10, false); g.sound.chime(); g.ui.toast('🧵 得到聖筊！月老賜你一條紅線（已收進朝聖護照）'); }
  })) } }, '🧵 求紅線'));
  el.className = 'worship';
  el.replaceChildren(
    h('div', { class: 'w-top' }, h('div', { class: 'p-nav' },
      h('button', { class: 'p-navb', on: { click: close } }, '‹ 離開'),
      h('div', { class: 'w-title' }, h('b', {}, s.title), h('small', {}, s.sub)),
      h('button', { class: 'p-navb', 'aria-label': '認識這一站', on: { click: () => { if (!busy) { g.sound.tick(); world.openShrine(g, g.scene.temple, s); } } } }, '📖 認識'))),
    blessBox,
    h('div', { class: 'w-bot' }, h('div', { class: 'w-in' }, said, talkRow, chips, bowBtn, h('div', { class: 'w-more' }, kneelBtn, extra))));
  document.body.classList.add('worshiping'); g.input.enabled = false;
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

// ───────── 臺灣前 20 大廟宇 O2O 分區目錄 ─────────
export function openTempleList(g) {
  const net = g.net;
  let curReg = 'all';
  const body = h('div', { class: 'tdir-wrap' });
  const render = () => {
    const pills = h('div', { class: 'tdir-regs' }, REGIONS.map((r) => h('button', {
      class: 'reg-pill' + (curReg === r.id ? ' on' : ''),
      on: { click: () => { g.sound.tick(); curReg = r.id; render(); } },
    }, t(r.key))));
    const rows = TEMPLES.filter((tp) => curReg === 'all' || O2O_DATA[tp.id]?.region === curReg).map((tp) => {
      const open = net.isUnlocked(tp);
      return h('div', { class: 'tdir-item' },
        h('button', { class: 'tdir-main', on: { click: () => {
          g.sound.tick(); m.close();
          if (g.scene !== g.map) g.toMap();
          setTimeout(() => g.map.select?.(tp), g.scene === g.map ? 0 : 450);
        } } },
          h('span', { class: 'ic' }, open ? '⛩️' : '📍'),
          h('span', { class: 'col' }, h('b', {}, templeName(tp)), h('small', {}, `${templeCity(tp)}｜${templeDeity(tp)}`)),
        ),
        h('button', { class: 'tdir-guide', on: { click: () => { g.sound.tick(); m.close(); setTimeout(() => g.openTempleGuide(tp, 'transit'), 30); } } }, '📖'),
      );
    });
    body.replaceChildren(pills, h('div', { class: 'list' }, rows));
  };
  render();
  const m = g.ui.modal({ title: `⛩️ ${t('hub_list')}`, lead: t('map_guide'), wide: true, body, actions: [{ label: t('close'), primary: true }] });
}

// ───────── 朝聖護照 ─────────
export function openPassport(g) {
  const p = g.profile, s = p.stats, stat = (v, l) => h('div', { class: 'stat' }, h('b', {}, v), h('small', {}, l));
  g.ui.modal({ title: `${p.name || '信眾'} 的朝聖護照`, lead: `累積功德 ${p.merit}`, wide: true, body: h('div', {},
    h('div', { class: 'stats' }, stat(s.pray, '參拜（次）'), stat(s.chant, '念佛（聲）'), stat(s.sutra, '誦經（部）'), stat(s.lamps, '點燈（盞）'), stat(Math.round(s.km), '朝聖里程（公里）'), stat(s.bwei, '擲筊（次）')),
    h('h4', {}, '朝聖紀念章'),
    h('div', { class: 'stamps' }, TEMPLES.map((t) => { const st = p.stamps[t.id]; return h('div', { class: 'stamp' + (st ? ' got' : '') }, h('span', {}, t.name, st ? h('small', { style: 'display:block;font-size:12px' }, `×${st.count}`) : null)); })),
    p.thread ? h('h4', {}, '隨身信物') : null, p.thread ? h('div', { class: 'item' }, h('span', { class: 'ic' }, '🧵'), h('span', { class: 'col' }, h('b', {}, '月老紅線'), h('small', {}, '於艋舺龍山寺月老神君前求得'))) : null,
    p.lots.length ? h('h4', {}, '籤詩紀錄') : null,
    h('div', { class: 'list' }, p.lots.slice(0, 8).map((l) => h('button', { class: 'item', on: { click: () => { g.sound.tick(); openReading(g, l); } } }, h('span', { class: 'ic' }, '🎋'), h('span', { class: 'col' }, h('b', {}, `第 ${l.n} 籤｜${l.title}`), h('small', {}, `${TEMPLES.find((t) => t.id === l.temple)?.name || ''}｜${l.level}`)), h('span', { class: 'r' }, '解籤 ▸')))),
    h('p', { class: 'note' }, '※ 原型示範版：紀錄只存在這台裝置的瀏覽器裡，尚未綁定帳號，換裝置不會同步。')),
  actions: [{ label: '📒 功課簿', fn: () => { setTimeout(() => g.openJournal(), 50); } }, { label: '👤 修改角色', fn: () => { setTimeout(() => g.openCreator(), 50); } }, { label: '關閉', primary: true }] });
}

// ───────── 角色建立 ─────────
export function setupCreator(g, onChange, onDone) {
  const p = g.profile, root = document.getElementById('cr-opts'), name = document.getElementById('cr-name');
  name.value = p.name; root.replaceChildren();
  const row = (label, key, items, swatch) => {
    const r = h('div', { class: 'row' }, items.map((v, i) => h('button', { class: (swatch ? 'sw' : 'pill') + (p.look[key] === i ? ' on' : ''), style: swatch ? `background:${v}` : '', 'aria-label': swatch ? `${label} ${i + 1}` : v,
      on: { click: (e) => { p.look[key] = i; r.querySelectorAll('button').forEach((b) => b.classList.remove('on')); e.currentTarget.classList.add('on'); g.sound.tick(); onChange(); } } }, swatch ? '' : v)));
    const el = h('div', { class: 'opt' }, h('span', {}, label), r); root.append(el); return el;
  };
  row('膚色', 'skin', LOOKS.skin, true); row('髮型', 'hair', LOOKS.hair, false); row('髮色', 'hairColor', LOOKS.hairColor, true);
  root.onclick = null;
  if (outfits() > 1) {
    row('服裝', 'outfit', LOOKS.outfit.slice(0, outfits()), false);
    // 只有朝聖帽T可以換顏色，選其他服裝時把這一列收起來
    const top = row('帽T顏色', 'top', LOOKS.top, true), sync = () => { top.style.display = p.look.outfit ? 'none' : ''; };
    sync(); root.onclick = sync;
  } else row('衣服', 'top', LOOKS.top, true);
  row('帽子', 'hat', LOOKS.hat, false);
  document.getElementById('cr-ok').onclick = () => { p.name = name.value.replace(/[<>]/g, '').trim().slice(0, 12) || '信眾' + (100 + Math.floor(Math.random() * 900)); g.sound.chime(); onDone(); };
}
