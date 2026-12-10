// 介面層：HUD、資訊卡、彈窗、提示
import { EMOTES } from './data.js';

export function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'on') for (const [e, fn] of Object.entries(v)) el.addEventListener(e, fn);
    else if (k === 'style') el.style.cssText = v; else if (k in el) el[k] = v; else el.setAttribute(k, v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid);
  return el;
}
const $ = (id) => document.getElementById(id);

export class UI {
  constructor(game) {
    this.game = game; this.primary = null; this.modals = [];
    this.el = { hud: $('hud'), card: $('card'), guide: $('guide'), trip: $('trip'), toasts: $('toasts'), modal: $('modal'), emotes: $('emotes'), minimap: $('minimap'), autowalk: $('autowalk-pill') };
    const tap = (id, fn) => { const el = $(id); if (el) el.onclick = () => { game.sound.tick(); fn(); }; };
    tap('btn-me', () => game.openPassport()); tap('btn-list', () => game.openTempleList());
    tap('btn-lang', () => game.openLangPicker?.());
    tap('btn-audio', () => game.openSoundscape?.());
    tap('btn-home', () => game.toHome(false));
    tap('btn-backmap', () => game.toMap());
    tap('btn-mood', () => game.scene?.cycleMood?.());
    tap('btn-lantern', () => game.scene?.toggleLantern?.());
    tap('minimap-wrap', () => game.scene?.openMap?.());
    tap('aw-cancel', () => game.scene?.cancelAutoWalk?.(false));
    tap('btn-dex', () => game.world.openPantheon(game)); tap('btn-cal', () => game.world.openCalendar(game, game.world.soon(game).length > 0)); tap('btn-menu', () => game.world.openHub(game));
    const emBtn = $('btn-emote'); if (emBtn) emBtn.onclick = () => this.el.emotes.classList.toggle('hidden');
    for (const e of EMOTES) this.el.emotes.append(h('button', { on: { click: () => { game.scene?.emote?.(e); this.el.emotes.classList.add('hidden'); } } }, e));
    addEventListener('keydown', (e) => { if (e.key === 'Escape' && this.modals.length) this.modals[this.modals.length - 1].close(); });
  }
  refreshAutoWalk(info) {
    const el = this.el.autowalk; if (!el) return;
    el.classList.toggle('hidden', !info);
    if (!info) return;
    el.querySelector('.aw-txt').textContent = `前往「${info.title}」・剩餘 ${Math.max(1, Math.round(info.dist))} 公尺`;
  }
  show(on) { this.el.hud.classList.toggle('hidden', !on); }
  setMode(mode) { document.body.classList.remove('mode-map', 'mode-temple'); document.body.classList.add('mode-' + mode); this.show(true); this.refreshMe(); this.badge(); this.el.emotes.classList.add('hidden'); }
  refreshMood(m) {
    const b = $('btn-mood'); if (!b || !m) return;
    b.querySelector('.m-ic').textContent = m.icon;
    b.querySelector('.m-lb').textContent = m.label;
  }
  refreshLantern(on) {
    const b = $('btn-lantern'); if (!b) return;
    b.classList.toggle('lit', !!on);
    b.querySelector('.m-lb').textContent = on ? '收燈' : '提燈';
  }
  refreshAudio(mode, chantId) {
    const b = $('btn-audio'); if (!b) return;
    const ic = { auto: '🎵', temple: '⛩️', home: '🍵', practice: '🧘', rain: '🌧️', stream: '🌊', bowl: '🔔', mute: '🔇' };
    const lb = { auto: '音景', temple: '絲竹', home: '古琴', practice: '禪音', rain: '雨聲', stream: '溪水', bowl: '頌缽', mute: '靜音' };
    const active = (mode && mode !== 'auto' && mode !== 'mute') || (chantId && chantId !== 'off');
    b.classList.toggle('lit', !!active);
    b.querySelector('.m-ic').textContent = chantId && chantId !== 'off' ? '📿' : (ic[mode] || '🎵');
    b.querySelector('.m-lb').textContent = chantId && chantId !== 'off' ? '梵音' : (lb[mode] || '音景');
  }
  // 神明曆的紅點：追蹤的神明或宮廟七天內有日子
  badge() { const n = this.game.world?.soon(this.game).length || 0, b = $('cal-badge'); b.textContent = n; b.classList.toggle('hidden', !n); }
  refreshMe() { $('hud-name').textContent = this.game.profile.name || '信眾'; $('hud-merit').textContent = this.game.profile.merit; }
  hud({ place, people, online, global, solo }) {
    $('hud-place').textContent = place;
    $('hud-people').textContent = solo ? '🏠 個人空間（只有你自己）' : online ? (global ? `🟢 全臺 ${people} 位信眾在線` : `🟢 同場 ${people} 位信眾`) : '⚪ 單機模式（未連線）';
  }
  toast(text) {
    // 參拜／修行面板開著時，提示改貼在下方面板的上緣，不蓋住神像與自己的臉
    const wb = document.querySelector('#worship .w-bot'), st = this.el.toasts.style;
    if (wb) { st.top = 'auto'; st.bottom = Math.max(60, wb.offsetHeight - 12) + 'px'; } else st.top = st.bottom = '';
    const t = h('div', { class: 'toast' }, text); this.el.toasts.append(t);
    while (this.el.toasts.children.length > 3) this.el.toasts.firstChild.remove();
    setTimeout(() => t.classList.add('out'), 2600); setTimeout(() => t.remove(), 3100);
  }
  guide(text, dist = '', deg = null) {
    const g = this.el.guide; g.classList.toggle('hidden', !text); if (!text) return;
    if (this._g !== text) { this._g = text; g.querySelector('.txt').textContent = text; }
    g.querySelector('.dist').textContent = dist;
    const a = g.querySelector('.arrow'); a.style.display = deg == null ? 'none' : ''; if (deg != null) a.style.transform = `rotate(${deg - 90}deg)`;
  }

  // 右下資訊卡（地圖的宮廟卡、廟內的站點卡共用）
  card(c) {
    const el = this.el.card; this.primary = null;
    if (!c) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden'); el.replaceChildren();
    el.append(h('h3', {}, c.title, c.here && h('span', { class: 'badge here' }, '你在這裡'), c.badge && h('span', { class: 'badge ' + (c.badgeCls || '') }, c.badge)));
    if (c.sub) el.append(h('p', { class: 'sub' }, c.sub));
    if (c.body) el.append(h('p', { class: 'body' }, c.body));
    if (c.progress) {
      const pct = Math.min(100, (c.progress.now / c.progress.need) * 100);
      el.append(h('div', { class: 'progress' }, h('div', { class: 'bar' }, h('i', { style: `width:${pct}%` })), h('small', {}, `已有 ${c.progress.now} 位信眾集氣，滿 ${c.progress.need} 位即啟動（還差 ${Math.max(0, c.progress.need - c.progress.now)} 位）`)));
    }
    if (c.actions?.length) {
      el.append(h('div', { class: 'actions' }, c.actions.map((a) => {
        const b = h('button', { class: 'btn' + (a.primary ? ' primary' : ''), disabled: !!a.disabled, on: { click: () => a.fn?.() } }, a.label, a.primary && !a.disabled && h('span', { class: 'kbd' }, '空白鍵'));
        if (a.primary && !a.disabled && !this.primary) this.primary = a.fn; return b;
      })));
    }
  }
  showStation(s, actions = [], done = false) {
    if (!s) return this.card(null);
    this.card({ title: s.title, sub: s.sub, body: s.info, badge: done ? '已完成 ✓' : null, badgeCls: 'ok', actions });
  }
  primaryAction() { if (!this.modals.length && document.getElementById('worship').classList.contains('hidden')) this.primary?.(); }

  trip(t) {
    const el = this.el.trip; el.classList.toggle('hidden', !t); if (!t) return;
    el.querySelector('.icon').textContent = t.icon; el.querySelector('.title').textContent = t.title;
    el.querySelector('.meta').textContent = `${t.km < 10 ? t.km.toFixed(1) : Math.round(t.km)} 公里｜現實約 ${t.min >= 60 ? Math.floor(t.min / 60) + ' 小時 ' + (t.min % 60) + ' 分' : t.min + ' 分鐘'}`;
    el.querySelector('.skip').onclick = t.onSkip; el.querySelector('.bar i').style.transition = 'none';
  }
  tripProgress(k) { this.el.trip.querySelector('.bar i').style.width = (k * 100).toFixed(1) + '%'; }

  // 彈窗：回傳 { close, sheet }
  modal({ title, lead, body, actions = [], wide = false, onClose, closable = true }) {
    const wrap = this.el.modal, sheet = h('div', { class: 'sheet' + (wide ? ' wide' : '') }), scroll = h('div', { class: 'sheet-body' });
    const m = { sheet, close: () => { if (m.closed) return; m.closed = true; this.modals = this.modals.filter((x) => x !== m); sheet.remove(); this.restore(); onClose?.(); } };
    sheet.append(h('div', { class: 'sheet-head' }, title ? h('h2', {}, title) : null, closable ? h('button', { class: 'x', 'aria-label': '關閉', on: { click: m.close } }, '✕') : null));
    if (lead) scroll.append(h('p', { class: 'lead' }, lead));
    if (body) scroll.append(body);
    sheet.append(scroll);
    if (actions.length) sheet.append(h('div', { class: 'actions sheet-foot' }, actions.map((a) => h('button', { class: 'btn ' + (a.cls || (a.primary ? 'primary' : '')), on: { click: () => { if (a.fn?.(m) !== false && !a.keep) m.close(); } } }, a.label))));
    this.modals.push(m); wrap.replaceChildren(sheet); wrap.classList.remove('hidden');
    wrap.onclick = (e) => { if (e.target === wrap && closable) m.close(); };
    this.game.input.enabled = false;
    return m;
  }
  restore() {
    const wrap = this.el.modal, top = this.modals[this.modals.length - 1];
    if (top) wrap.replaceChildren(top.sheet); else { wrap.classList.add('hidden'); wrap.replaceChildren(); this.game.input.enabled = true; }
  }
}
