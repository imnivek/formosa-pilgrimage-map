// 寶島神民｜與神對談（神明分身直球對談系統）
// 兩種回應來源：
//   1. 即時對談：經由中繼站（worker/，金鑰存在 Cloudflare）問 Gemini。DEFAULT_PROXY_URL 有填，所有玩家打開就能用，不必貼金鑰。
//   2. 本機備援：中繼站沒設定或暫時連不上時，改用 deity_personas.js 內建的回應，對談不會中斷。
import { h } from './ui.js';
import { DEITY_PERSONAS, PERSONA_ORDER, hasDeityPersona, getDeityPersona, generateLocalDeityReply } from './deity_personas.js';

export { hasDeityPersona };

const LS_KEY = 'formosa_deity_llm_v1';
// 中繼站網址（部署方式見 worker/README.md）。填了之後全體玩家免貼金鑰；留空則只在本機開發時走 server.js 的 /api/deity-chat。
const DEFAULT_PROXY_URL = 'https://formosa-deity-chat.imnivek.workers.dev';
const AUTO_LOCAL_API = (location.hostname === 'localhost' || location.hostname === '127.0.0.1') ? '/api/deity-chat' : '';
function loadLLMConfig() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
    if (!raw.apiKey && !raw.proxyUrl && (DEFAULT_PROXY_URL || AUTO_LOCAL_API)) {
      return { ...raw, proxyUrl: DEFAULT_PROXY_URL || AUTO_LOCAL_API, autoProxy: true };
    }
    return raw;
  } catch { return {}; }
}
function saveLLMConfig(cfg) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(cfg)); } catch {}
}

function getChatLog(g, kind) {
  g.profile.deityChats ||= {};
  g.profile.deityChats[kind] ||= [];
  return g.profile.deityChats[kind];
}

// 呼叫 Gemini 真靈即時對談 API（若有設定 API Key 或自訂 Proxy）
async function callLiveDeityLLM(persona, history, userText, cfg) {
  const recent = history.slice(-12).map((m) => ({
    role: m.role === 'user' ? 'user' : 'model',
    parts: [{ text: m.text }],
  }));
  recent.push({ role: 'user', parts: [{ text: userText }] });

  if (cfg.proxyUrl) {
    const res = await fetch(cfg.proxyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: persona.kind, systemPrompt: persona.systemPrompt, contents: recent }),
    });
    if (!res.ok) throw new Error('proxy_' + res.status);
    const data = await res.json();
    const out = data?.text || data?.reply || data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (out) return out.trim();
    throw new Error('empty_proxy_reply');
  }

  const model = cfg.model || 'gemini-2.5-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(cfg.apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: persona.systemPrompt }] },
      contents: recent,
      generationConfig: { temperature: 0.88, maxOutputTokens: 480 },
    }),
  });
  if (!res.ok) throw new Error('gemini_' + res.status);
  const data = await res.json();
  const out = data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
  if (!out) throw new Error('empty_reply');
  return out;
}

// ── 選擇要對談的神明分身（3 位旗艦示範）──
export function openDeityChat(g, kind = null) {
  if (kind && hasDeityPersona(kind)) return openDeityRoom(g, kind);

  const cards = PERSONA_ORDER.map((k) => {
    const p = DEITY_PERSONAS[k];
    const turns = getChatLog(g, k).filter((m) => m.role === 'user').length;
    return h('button', {
      class: `dpick-card dtheme-${p.theme}`,
      on: { click: () => { g.sound[p.sound]?.() || g.sound.tick(); m.close(); setTimeout(() => openDeityRoom(g, k), 30); } },
    },
      h('div', { class: 'dpick-top' },
        h('span', { class: 'dpick-seal' }, p.seal),
        h('div', { class: 'dpick-head' },
          h('b', {}, p.name),
          h('small', {}, p.epithet),
        ),
        turns ? h('span', { class: 'dpick-badge' }, `已對談 ${turns} 輪`) : h('span', { class: 'dpick-badge new' }, '直球對談'),
      ),
      h('p', { class: 'dpick-quote' }, `「${p.coreValues[0]}」`),
      h('div', { class: 'dpick-tags' }, p.impressionSpectrum.map((s) => h('span', {}, `${s.label} ${s.value}%`))),
    );
  });

  const m = g.ui.modal({
    title: '🪷 與神對談・請益解惑',
    lead: '不只是抽一支籤詩。選擇一位神明分身，把你心裡最真實的卡關、猶豫或委屈直接說出來——祂會用自己的思維與性格回你。',
    wide: true,
    body: h('div', { class: 'dpick-wrap' },
      h('div', { class: 'dpick-grid' }, cards),
      h('p', { class: 'note', style: 'margin-top:10px' }, DEFAULT_PROXY_URL
        ? '※ 回應由 AI 依神明的典故與性格即時生成，是陪你想事情的參考，不代表神明或廟方的指示。'
        : '※ 內建深度神明思維推演引擎，零設定即刻開聊；進入對談後也可於右上角「⚡ 真靈連線」綁定 Gemini API Key 啟用無上限即時對話。'),
    ),
    actions: [{ label: '先逛逛', primary: true }],
  });
}

// ── 拆解神明思維模型檢視窗（方便體驗與提案展示）──
function openPersonaMind(g, p) {
  g.ui.modal({
    title: `📜 ${p.name}・神明人格與思維模型`,
    lead: p.lineage,
    wide: true,
    body: h('div', { class: `dmind dtheme-${p.theme}` },
      h('h4', {}, '信眾印象光譜'),
      h('div', { class: 'dmind-bars' }, p.impressionSpectrum.map((s) => h('div', { class: 'dmind-bar' },
        h('div', { class: 'dmind-bl' }, h('b', {}, s.label), h('span', {}, `${s.value}%`)),
        h('div', { class: 'dmind-track' }, h('i', { style: `width:${s.value}%` })),
        h('small', {}, s.desc),
      ))),
      h('h4', {}, '三步驟思維與引導架構'),
      h('div', { class: 'dmind-steps' }, p.thinkingModel.map((st) => h('div', { class: 'dmind-step' }, h('b', {}, st.step), h('p', {}, st.desc)))),
      h('h4', {}, '核心價值觀'),
      h('ul', { class: 'dmind-ul' }, p.coreValues.map((v) => h('li', {}, v))),
      h('h4', {}, '表達習慣與去 AI 腔規範'),
      h('p', { class: 'dex-text' }, p.voiceRules),
      h('div', { class: 'dmind-taboo' }, p.taboos.map((tb) => h('span', {}, `🚫 ${tb}`))),
    ),
    actions: [{ label: '回到對談', primary: true }],
  });
}

// ── 真靈即時連線設定（選配 Gemini API Key 或後端 Proxy）──
function openLLMSettings(g, onUpdated) {
  const cfg = loadLLMConfig();
  const keyIn = h('input', { type: 'password', class: 'dchat-cfg-in', placeholder: '貼上 Gemini API Key（AIza...，留空則使用本機引擎）', value: cfg.apiKey || '' });
  const proxyIn = h('input', { type: 'url', class: 'dchat-cfg-in', placeholder: '或填入自訂後端對談端點 URL（選填）', value: cfg.proxyUrl || '' });
  const modelSel = h('select', { class: 'dchat-cfg-in' },
    ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-2.0-flash'].map((mv) => h('option', { value: mv, selected: (cfg.model || 'gemini-2.5-flash') === mv }, mv)),
  );
  g.ui.modal({
    title: '⚡ 真靈即時連線設定',
    lead: '預設已內建零延遲的「本機神明思維引擎」。若填入 Gemini API Key，對談將升級為無腳本限制的即時深度對談（金鑰僅儲存在你的瀏覽器本機，不會上傳）。',
    body: h('div', { class: 'dchat-cfg' },
      h('label', {}, 'Gemini API Key'), keyIn,
      h('label', {}, '模型選擇'), modelSel,
      h('label', {}, '進階：自訂後端 Proxy（選填，優先於 API Key）'), proxyIn,
    ),
    actions: [
      { label: '清除並切回本機引擎', fn: () => { saveLLMConfig({}); g.ui.toast('已切回本機深度推演引擎'); onUpdated?.(); } },
      { label: '儲存設定', primary: true, fn: () => {
        saveLLMConfig({ apiKey: keyIn.value.trim(), proxyUrl: proxyIn.value.trim(), model: modelSel.value });
        const live = !!(keyIn.value.trim() || proxyIn.value.trim());
        g.ui.toast(live ? '⚡ 已啟用 Gemini 真靈即時對談！' : '已切換為本機深度推演引擎');
        onUpdated?.();
      } },
    ],
  });
}

// ── 神前對談主室 ──
function openDeityRoom(g, kind) {
  const p = getDeityPersona(kind);
  if (!p) return;

  const log = getChatLog(g, kind);
  if (!log.length) {
    const openLine = p.openings[Math.floor(Math.random() * p.openings.length)];
    log.push({ role: 'deity', text: openLine, ts: Date.now() });
    g.save();
  }

  let busy = false, warned = false;
  const msgsEl = h('div', { class: 'dchat-msgs' });
  const chipsEl = h('div', { class: 'dchat-chips' });
  const statusEl = h('span', { class: 'dchat-engine-tag' });
  const inputEl = h('textarea', { class: 'dchat-input', rows: 1, placeholder: `直接向${p.shortName}說出你心裡的事⋯` });
  const sendBtn = h('button', { class: 'btn primary dchat-send', on: { click: () => submit() } }, '稟報');

  const refreshEngineTag = () => {
    const cfg = loadLLMConfig();
    const live = !!(cfg.apiKey || cfg.proxyUrl);
    statusEl.textContent = live ? '⚡ 真靈即時' : '🕯️ 本機思維';
    statusEl.className = 'dchat-engine-tag' + (live ? ' live' : '');
  };
  refreshEngineTag();

  const saveToJournal = (text) => {
    const pr = g.profile;
    pr.practice ||= { streak: 0, lastDay: '', days: {}, log: [] };
    pr.practice.log ||= [];
    pr.practice.log.unshift({
      ts: Date.now(),
      kind: 'deity',
      note: `【${p.name}叮嚀】${text.replace(/\n+/g, ' ')}`,
    });
    if (pr.practice.log.length > 120) pr.practice.log.length = 120;
    g.addMerit(3, false);
    g.save();
    g.sound.chime();
    g.ui.toast(`🔖 已將${p.shortName}的話收進修行日誌（功德 +3）`);
  };

  const renderMessages = (thinkingText = '') => {
    msgsEl.replaceChildren(
      ...[...log.map((msg) => {
        const isUser = msg.role === 'user';
        return h('div', { class: 'dchat-row ' + (isUser ? 'me' : 'deity') },
          !isUser ? h('span', { class: 'dchat-av' }, p.seal) : null,
          h('div', { class: 'dchat-bub' },
            h('div', { class: 'dchat-txt' }, msg.text),
            !isUser ? h('div', { class: 'dchat-meta' },
              h('span', {}, msg.live ? '⚡ 真靈回應' : p.shortName),
              h('button', { class: 'dchat-save', on: { click: () => saveToJournal(msg.text) } }, '🔖 收進日誌'),
            ) : null,
          ),
        );
      }),
      thinkingText ? h('div', { class: 'dchat-row deity thinking' },
        h('span', { class: 'dchat-av' }, p.seal),
        h('div', { class: 'dchat-bub' }, h('div', { class: 'dchat-think' }, thinkingText)),
      ) : null].filter(Boolean),
    );
    requestAnimationFrame(() => { msgsEl.scrollTop = msgsEl.scrollHeight; });
  };

  const renderQuickPrompts = () => {
    const userCount = log.filter((m) => m.role === 'user').length;
    chipsEl.style.display = userCount >= 2 ? 'none' : '';
    if (userCount >= 2) return;
    chipsEl.replaceChildren(
      ...p.quickPrompts.map((q) => h('button', {
        class: 'dchat-chip',
        on: { click: () => { if (busy) return; inputEl.value = q; submit(); } },
      }, q)),
    );
  };

  const submit = async () => {
    const text = inputEl.value.trim();
    if (!text || busy) return;
    busy = true;
    inputEl.value = '';
    inputEl.style.height = 'auto';
    sendBtn.disabled = true;

    const historyBefore = log.slice();
    log.push({ role: 'user', text, ts: Date.now() });
    g.save();
    renderQuickPrompts();

    const thinkLine = p.thinkingLines[Math.floor(Math.random() * p.thinkingLines.length)];
    renderMessages(thinkLine);
    g.sound.tick();

    const cfg = loadLLMConfig();
    let reply = '';
    let live = false;
    try {
      if (cfg.apiKey || cfg.proxyUrl) {
        reply = await callLiveDeityLLM(p, historyBefore, text, cfg);
        live = true;
      } else {
        await new Promise((r) => setTimeout(r, 780 + Math.random() * 480));
        reply = generateLocalDeityReply(p, text, historyBefore);
      }
    } catch {
      // 連不上就安靜地用內建回應接續；只有玩家自己填了金鑰或端點時才提示一次，方便他檢查設定
      reply = generateLocalDeityReply(p, text, historyBefore);
      if (!cfg.autoProxy && !warned) { warned = true; g.ui.toast('即時連線暫時不通，先以內建回應接續'); }
    }

    log.push({ role: 'deity', text: reply, ts: Date.now(), live });
    if (log.length > 40) log.splice(0, log.length - 40);
    g.save();
    g.sound[p.sound]?.() || g.sound.qing();
    busy = false;
    sendBtn.disabled = false;
    renderMessages();
  };

  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); submit(); }
  });
  inputEl.addEventListener('input', () => {
    inputEl.style.height = 'auto';
    inputEl.style.height = Math.min(104, inputEl.scrollHeight) + 'px';
  });

  renderMessages();
  renderQuickPrompts();

  // 頂部快速切換三位神明 + 思維拆解 + 真靈設定 + 重啟對談
  const switcher = h('div', { class: 'dchat-switch' },
    ...PERSONA_ORDER.map((k) => {
      const dp = DEITY_PERSONAS[k];
      return h('button', {
        class: 'dsw-btn' + (k === kind ? ' on' : ''),
        on: { click: () => { if (k === kind) return; g.sound[dp.sound]?.() || g.sound.tick(); m.close(); setTimeout(() => openDeityRoom(g, k), 30); } },
      }, `${dp.seal} ${dp.shortName}`);
    }),
  );

  const tools = h('div', { class: 'dchat-tools' },
    statusEl,
    h('button', { class: 'dtool-btn', on: { click: () => openPersonaMind(g, p) } }, '📜 思維拆解'),
    h('button', { class: 'dtool-btn', on: { click: () => openLLMSettings(g, refreshEngineTag) } }, '⚡ 真靈連線'),
    h('button', { class: 'dtool-btn', on: { click: () => {
      log.length = 0;
      log.push({ role: 'deity', text: p.openings[Math.floor(Math.random() * p.openings.length)], ts: Date.now() });
      g.save(); renderMessages(); renderQuickPrompts(); g.ui.toast(`已重新向${p.shortName}起香對談`);
    } } }, '🔄 重啟'),
  );

  const body = h('div', { class: `dchat-shell dtheme-${p.theme}` },
    h('div', { class: 'dchat-bar' }, switcher, tools),
    msgsEl,
    chipsEl,
    h('div', { class: 'dchat-composer' }, inputEl, sendBtn),
  );

  const m = g.ui.modal({
    title: `${p.seal} ${p.name}｜${p.epithet}`,
    wide: true,
    body,
  });
  m.sheet.classList.add('dchat-sheet');
}
