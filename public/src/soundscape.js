// 情境音景、療癒白噪音（細雨／溪水／頌缽）與佛經／佛號語音伴誦引擎
import { h } from './ui.js';
import { MOODS, MOOD_ORDER } from './atmosphere.js';

export const SOUNDSCAPES = [
  { id: 'auto', icon: '✨', name: '隨場景自動', desc: '依廟宇、禪房、地圖自動切換配樂' },
  { id: 'temple', icon: '⛩️', name: '廟宇絲竹', desc: '古箏、二胡與悠遠廟鐘' },
  { id: 'home', icon: '🍵', name: '禪房古琴', desc: '古琴與洞簫，溫潤沉靜' },
  { id: 'practice', icon: '🧘', name: '靜心禪定音', desc: '無節拍持續長音，適合靜坐專注' },
  { id: 'rain', icon: '🌧️', name: '簷前細雨白噪音', desc: '溫柔落雨與屋簷水滴，舒緩安眠' },
  { id: 'stream', icon: '🌊', name: '山林溪水微風', desc: '潺潺溪流與清脆風鈴聲' },
  { id: 'bowl', icon: '🔔', name: '西藏頌缽共振', desc: '深沉純淨的頌缽泛音，冥想放鬆' },
  { id: 'mute', icon: '🔇', name: '靜音', desc: '暫停所有背景音樂與環境音' },
];

export const CHANTS = [
  { id: 'off', icon: '⏹', name: '關閉伴誦', desc: '只聽背景音樂或白噪音' },
  { id: 'xinjing', icon: '📖', name: '《般若波羅蜜多心經》', desc: '慢速莊嚴逐句念誦＋柔和木魚' },
  { id: 'guanyin', icon: '🪷', name: '南無觀世音菩薩', desc: '規律木魚伴隨聖號循環念誦' },
  { id: 'amituo', icon: '🙏', name: '南無阿彌陀佛', desc: '平穩慢拍佛號循環念誦' },
];

const XINJING_LINES = [
  '觀自在菩薩，行深般若波羅蜜多時，照見五蘊皆空，度一切苦厄。',
  '舍利子，色不異空，空不異色，色即是空，空即是色，受想行識，亦復如是。',
  '舍利子，是諸法空相，不生不滅，不垢不淨，不增不減。',
  '是故空中無色，無受想行識，無眼耳鼻舌身意，無色聲香味觸法。',
  '無眼界，乃至無意識界，無無明，亦無無明盡，乃至無老死，亦無老死盡。',
  '無苦集滅道，無智亦無得，以無所得故。',
  '菩提薩埵，依般若波羅蜜多故，心無罣礙，無罣礙故，無有恐怖，遠離顛倒夢想，究竟涅槃。',
  '三世諸佛，依般若波羅蜜多故，得阿耨多羅三藐三菩提。',
  '故知般若波羅蜜多，是大神咒，是大明咒，是無上咒，是無等等咒，能除一切苦，真實不虛。',
  '故說般若波羅蜜多咒，即說咒曰：揭諦揭諦，波羅揭諦，波羅僧揭諦，菩提薩婆訶。',
];

export class SoundscapeEngine {
  constructor(game) {
    this.game = game;
    this.mode = game.profile.soundscape || 'auto';
    this.chantId = 'off';
    this.nodes = [];
    this.timers = [];
    this.chantTimer = 0;
    this.chantIdx = 0;
  }

  stopSynth() {
    for (const n of this.nodes) { try { n.stop?.(); n.disconnect?.(); } catch {} }
    this.nodes = [];
    for (const id of this.timers) clearInterval(id);
    this.timers = [];
  }

  setMode(id) {
    const g = this.game, snd = g.sound;
    this.mode = id;
    g.profile.soundscape = id;
    g.save();
    this.stopSynth();

    if (id === 'mute') {
      snd.on = false;
      g.profile.sound = false;
      g.save();
      snd.mixTick?.();
      g.ui.refreshAudio?.(this.mode, this.chantId);
      return;
    }

    snd.on = true;
    g.profile.sound = true;
    g.save();
    snd.ensure();
    snd.startMusic?.();

    if (id === 'auto') {
      if (g.scene?.sceneMusic) g.scene.sceneMusic();
      else snd.setMusic('map', null);
    } else if (id === 'temple') {
      snd.setMusic('temple', 'amb_temple');
    } else if (id === 'home') {
      snd.setMusic('home', 'amb_home');
    } else if (id === 'practice') {
      snd.setMusic('practice', null);
    } else {
      // 白噪音／頌缽模式：淡出原配樂，啟用 WebAudio 療癒合成音景
      snd.setMusic(null, null);
      if (id === 'rain') this.startRain(snd.ctx);
      else if (id === 'stream') this.startStream(snd.ctx);
      else if (id === 'bowl') this.startBowl(snd.ctx);
    }
    g.ui.refreshAudio?.(this.mode, this.chantId);
  }

  // 合成長循環粉紅噪聲 Buffer（溫潤不刺耳）
  makePinkNoise(ctx, sec = 4) {
    const n = Math.floor(ctx.sampleRate * sec), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + w * 0.0555179;
      b1 = 0.99332 * b1 + w * 0.0750759;
      b2 = 0.96900 * b2 + w * 0.1538520;
      b3 = 0.86650 * b3 + w * 0.3104856;
      b4 = 0.55000 * b4 + w * 0.5329522;
      b5 = -0.7616 * b5 - w * 0.0168980;
      d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.06;
      b6 = w * 0.115926;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    return src;
  }

  startRain(ctx) {
    if (!ctx) return;
    const src = this.makePinkNoise(ctx, 5);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1450;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 180;
    const gain = ctx.createGain(); gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.55, ctx.currentTime + 1.2);
    src.connect(hp).connect(lp).connect(gain).connect(ctx.destination);
    src.start();
    this.nodes.push(src, hp, lp, gain);
    // 偶爾落下清脆屋簷水滴聲
    const id = setInterval(() => {
      if (this.mode !== 'rain' || !this.game.sound.on || document.hidden) return;
      if (Math.random() < 0.65) this.game.sound.tone(900 + Math.random() * 900, 0.09, { vol: 0.035, slide: 1.45 });
    }, 950);
    this.timers.push(id);
  }

  startStream(ctx) {
    if (!ctx) return;
    const src = this.makePinkNoise(ctx, 5);
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 620; bp.Q.value = 0.75;
    const lfo = ctx.createOscillator(), lfoG = ctx.createGain();
    lfo.frequency.value = 0.18; lfoG.gain.value = 220;
    lfo.connect(lfoG).connect(bp.frequency);
    const gain = ctx.createGain(); gain.gain.setValueAtTime(0.001, ctx.currentTime);
    gain.gain.linearRampToValueAtTime(0.6, ctx.currentTime + 1.2);
    src.connect(bp).connect(gain).connect(ctx.destination);
    src.start(); lfo.start();
    this.nodes.push(src, bp, lfo, lfoG, gain);
    // 偶爾清風拂過銅風鈴
    const id = setInterval(() => {
      if (this.mode !== 'stream' || !this.game.sound.on || document.hidden) return;
      if (Math.random() < 0.35) {
        const notes = [1046.5, 1174.7, 1318.5, 1568, 1760];
        const f = notes[Math.floor(Math.random() * notes.length)];
        this.game.sound.tone(f, 1.8, { vol: 0.045 });
      }
    }, 2600);
    this.timers.push(id);
  }

  startBowl(ctx) {
    if (!ctx) return;
    const master = ctx.createGain(); master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.22, ctx.currentTime + 1.8);
    master.connect(ctx.destination);
    this.nodes.push(master);
    const freqs = [[174, 0.35], [261.6, 0.22], [523.2, 0.12], [525.5, 0.09]];
    for (const [f, v] of freqs) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f; g.gain.value = v;
      o.connect(g).connect(master); o.start();
      this.nodes.push(o, g);
    }
    const id = setInterval(() => {
      if (this.mode !== 'bowl' || !this.game.sound.on || document.hidden) return;
      this.game.sound.tone(392, 4.2, { vol: 0.07 });
      this.game.sound.tone(784, 3.0, { vol: 0.03, delay: 0.08 });
    }, 7500);
    this.timers.push(id);
  }

  // ───────── 佛經／佛號語音伴誦（使用瀏覽器繁中語音＋柔和木魚，離線可用） ─────────
  setChant(id) {
    this.chantId = id;
    clearTimeout(this.chantTimer);
    try { window.speechSynthesis?.cancel(); } catch {}
    this.chantIdx = 0;
    this.game.ui.refreshAudio?.(this.mode, this.chantId);
    if (id === 'off') return;
    if (!('speechSynthesis' in window)) {
      this.game.ui.toast('此瀏覽器不支援語音朗誦，改以柔和木魚節奏伴修');
    }
    this.game.sound.qing();
    this.stepChant();
  }

  stepChant() {
    if (this.chantId === 'off') return;
    const g = this.game;
    const text = this.chantId === 'xinjing'
      ? XINJING_LINES[this.chantIdx % XINJING_LINES.length]
      : this.chantId === 'guanyin' ? '南無觀世音菩薩' : '南無阿彌陀佛';
    this.chantIdx++;

    if (g.sound.on && !document.hidden) g.sound.tone(540, 0.11, { type: 'triangle', vol: 0.14, slide: 0.72 });

    if ('speechSynthesis' in window && !document.hidden) {
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = 'zh-TW';
        u.rate = this.chantId === 'xinjing' ? 0.76 : 0.72;
        u.pitch = 0.92;
        u.volume = 0.85;
        const voices = window.speechSynthesis.getVoices?.() || [];
        const zh = voices.find((v) => /zh[-_]?TW/i.test(v.lang)) || voices.find((v) => /zh/i.test(v.lang));
        if (zh) u.voice = zh;
        u.onend = () => {
          if (this.chantId !== 'off') this.chantTimer = setTimeout(() => this.stepChant(), this.chantId === 'xinjing' ? 1100 : 1400);
        };
        u.onerror = () => {
          if (this.chantId !== 'off') this.chantTimer = setTimeout(() => this.stepChant(), 2400);
        };
        window.speechSynthesis.speak(u);
        return;
      } catch {}
    }
    this.chantTimer = setTimeout(() => this.stepChant(), 2200);
  }
}

// ───────── 音景與修行氛圍控制面板 ─────────
export function openSoundscape(game) {
  const eng = game.soundscape;
  game.sound.tick();

  const scGrid = h('div', { class: 'sc-grid' }, SOUNDSCAPES.map((s) => h('button', {
    class: 'sc-card' + (eng.mode === s.id ? ' on' : ''),
    on: {
      click: (e) => {
        game.sound.tick();
        eng.setMode(s.id);
        scGrid.querySelectorAll('.sc-card').forEach((c) => c.classList.toggle('on', c === e.currentTarget));
        game.ui.toast(`${s.icon} 音景已切換：${s.name}`);
      },
    },
  }, h('span', { class: 'sc-ic' }, s.icon), h('b', {}, s.name), h('small', {}, s.desc))));

  const chList = h('div', { class: 'list' }, CHANTS.map((c) => h('button', {
    class: 'item' + (eng.chantId === c.id ? ' on' : ''),
    on: {
      click: (e) => {
        game.sound.tick();
        eng.setChant(c.id);
        chList.querySelectorAll('.item').forEach((el) => el.classList.toggle('on', el === e.currentTarget));
        game.ui.toast(c.id === 'off' ? '⏹ 已停止佛經／佛號伴誦' : `${c.icon} 開始伴誦：${c.name}`);
      },
    },
  }, h('span', { class: 'ic' }, c.icon), h('span', { class: 'col' }, h('b', {}, c.name), h('small', {}, c.desc)))));

  // 若在廟內或個人禪房，同步提供四時光影氛圍快切，一鍵搭配出「夜雨禪房」等情境
  const moodRow = game.scene?.setMood ? h('div', { class: 'sc-moods' }, MOOD_ORDER.map((id) => {
    const m = MOODS[id];
    return h('button', {
      class: 'pill' + (game.scene.moodId === id ? ' on' : ''),
      on: {
        click: (e) => {
          game.sound.tick();
          game.scene.setMood(id, false);
          moodRow.querySelectorAll('.pill').forEach((p) => p.classList.toggle('on', p === e.currentTarget));
        },
      },
    }, `${m.icon} ${m.label}`);
  })) : null;

  game.ui.modal({
    title: '🎵 音景・白噪音與佛經伴誦',
    lead: '自由搭配背景音樂、療癒白噪音與佛經朗誦，打造最適合你的靜心空間。',
    wide: true,
    body: h('div', { class: 'sc-wrap' },
      h('h4', {}, '背景音樂與自然白噪音'),
      scGrid,
      h('h4', {}, '佛經／佛號語音伴誦（可與白噪音同時開啟）'),
      chList,
      moodRow ? h('h4', {}, '搭配光影氛圍') : null,
      moodRow,
    ),
    actions: [{ label: '完成', primary: true }],
  });
}
