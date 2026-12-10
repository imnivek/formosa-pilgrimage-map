// 朝聖技能：第一次做某件事之前，先上一堂小課（示範動畫＋步驟＋為什麼＋小測驗），學會了才能做。
// - 之後要加新技能：在 SKILLS 加一筆，並在該動作的入口包一層 needSkill(g, 'id', () => 原本要做的事)。
// - 有實拍示範影片時，在該筆加 video: 'video/skills/xxx.mp4'，課程上方就會改播影片（沒有就用角色示範動畫）。
// - needs：先修技能（例如求籤要先會擲筊），會自動先帶去上那一堂。
// - 內容沿用 deities.js 科儀小卡已查證的說法；各廟做法可能不同，一律以廟方現場說明為準。
import * as THREE from 'three';
import { h } from './ui.js';
import { makePilgrim, prop, applyEnv } from './models.js';
import { buildClearBwei } from './perform.js';

export const SKILLS = [
  {
    id: 'pray', icon: '🙏', name: '合十參拜', sub: '拜拜的基本功：怎麼向神明問候、說出心裡的話',
    why: '拜拜不是交換條件，而是向神明問候、說說心裡的話，也讓自己靜下來。誠心比供品多寡、姿勢標不標準都重要。',
    steps: [
      { t: '站定靜心', d: '在神明面前站好，放下手上的東西，先讓呼吸慢下來。', clip: 'idle' },
      { t: '雙手合十', d: '掌心相合、十指併攏放在胸前，眼睛平視或微微下垂。', clip: 'pray' },
      { t: '先報上自己', d: '心裡先說自己的姓名、從哪裡來，再說想祈求或想感謝的事。', clip: 'pray' },
      { t: '鞠躬禮拜', d: '身體向前彎，鞠躬一次或三次即可。膝蓋方便的人，也可以在拜墊上跪拜。', clip: 'bow' },
      { t: '說聲謝謝', d: '拜完向神明道謝再離開。日後心願實現，記得回來還願。', clip: 'nod' },
    ],
    tip: '先報姓名與來處，再說心願。',
    quiz: { q: '合十參拜時，心裡要先說什麼？', opts: ['先報上自己的姓名與來處', '直接說出願望就好', '什麼都不用想'], a: 0, ok: '答對了！先讓神明知道你是誰，再說心願。', no: '再想想看，提示在第 3 步。' },
  },
  {
    id: 'bwei', icon: '🌙', name: '擲筊', sub: '向神明請示的方法（台語叫「跋杯」）',
    why: '筊是一對半月形的木片，一面平、一面凸。想請神明拿主意，或確認抽到的籤是不是自己的，就用擲筊來問；神明用筊落地的樣子回答你。',
    steps: [
      { t: '稟告問題', d: '雙手合十，先說姓名、生日、住址，再把問題說清楚。一次只問一件事，問法要能用「是」或「不是」回答。', clip: 'pray' },
      { t: '合捧雙筊', d: '把一對筊合捧在胸前，向神明拜一下。', clip: 'pray', props: 'bwei' },
      { t: '輕輕擲出', d: '往前輕輕擲到地上，不要用力丟。', clip: 'throw', props: 'bwei', toss: true },
      { t: '看筊怎麼落', d: '一平一凸是「聖筊」，神明同意；兩面平的朝上是「笑筊」，問題還不清楚；兩面凸的朝上是「陰筊」，神明不同意。', clip: 'nod', show: 'bwei' },
      { t: '道謝歸位', d: '得到答案後，把筊撿起來放回原位，向神明道謝。', clip: 'bow' },
    ],
    tip: '一次只問一件事，問題要說清楚。',
    quiz: { q: '兩片筊落地後「一平一凸」，代表什麼？', opts: ['聖筊：神明同意', '笑筊：問題還不清楚', '陰筊：神明不同意'], a: 0, ok: '答對了！一平一凸就是聖筊。', no: '再想想看，提示在第 4 步。' },
  },
  {
    id: 'lot', icon: '🎋', name: '求籤', sub: '請神明給一首籤詩當指引', needs: ['bwei'],
    why: '遇到拿不定主意的事，可以向神明求一支籤。籤詩不是算命，而是神明給的提醒，幫你換個角度想事情。',
    steps: [
      { t: '稟告想問的事', d: '向神明說姓名、生日、住址，還有想問的那一件事。', clip: 'pray' },
      { t: '先請示能不能求', d: '擲筊請示神明能不能求籤，得到聖筊再抽。', clip: 'throw', props: 'bwei', toss: true },
      { t: '抽出一支籤', d: '捧起籤筒搖一搖，抽出一支，記住上面的號碼。', clip: 'shake', props: 'tube', repeat: 3 },
      { t: '擲筊確認', d: '再擲筊問「是不是這一支」。聖筊才算數；不是的話放回去重抽。', clip: 'throw', props: 'bwei', toss: true },
      { t: '領取籤詩', d: '依號碼領取籤詩。各廟需要的聖筊次數不同，照現場說明即可。', clip: 'nod' },
    ],
    tip: '先請示、再抽籤、最後擲筊確認。',
    quiz: { q: '抽出一支籤之後，下一步要做什麼？', opts: ['擲筊確認是不是這一支', '直接去領籤詩', '多抽幾支再挑一支'], a: 0, ok: '答對了！要先擲筊確認，聖筊才算數。', no: '再想想看，提示在第 4 步。' },
  },
  {
    id: 'reading', icon: '📜', name: '解籤', sub: '讀懂籤詩在提醒你什麼',
    why: '籤詩多是古典詩句加上典故，要對照自己問的事來理解，不能只看「吉」「凶」兩個字。',
    steps: [
      { t: '記得自己問的事', d: '同一首籤，問事業和問感情的解讀並不一樣。先確定自己問的是哪一件事。', clip: 'idle' },
      { t: '讀籤詩', d: '先看籤的等級與詩句，再看解說。讀不懂很正常。', clip: 'nod' },
      { t: '請教解籤人員', d: '讀不懂可以拿著籤詩，請教廟裡的解籤人員。', clip: 'wave' },
      { t: '當作提醒', d: '好籤別鬆懈，壞籤也別灰心。籤詩是提醒與參考，最後怎麼做仍然由自己決定。', clip: 'pray' },
      { t: '道謝', d: '向神明道謝再離開。', clip: 'bow' },
    ],
    tip: '籤詩是提醒，路還是自己走。',
    quiz: { q: '抽到不好的籤，該怎麼看待？', opts: ['當作提醒，調整做法，路還是自己走', '代表事情一定會失敗', '一直重抽，抽到好籤為止'], a: 0, ok: '答對了！籤詩是提醒與參考。', no: '再想想看，提示在第 4 步。' },
  },
];

const ST = (g) => (g.profile.skills ||= {});
export const skillById = (id) => SKILLS.find((s) => s.id === id);
export const hasSkill = (g, id) => !!ST(g)[id];
export const skillCount = (g) => SKILLS.filter((s) => ST(g)[s.id]).length;

// 做某件事之前呼叫：學過就直接做；沒學過先上課（含先修），學會了才做。中途關掉就不做。
export function needSkill(g, id, then) {
  const s = skillById(id); if (!s || hasSkill(g, id)) return then?.();
  const pre = (s.needs || []).find((n) => !hasSkill(g, n));
  if (pre) return needSkill(g, pre, () => setTimeout(() => needSkill(g, id, then), 320));
  openLesson(g, s, then);
}

// ───────── 示範動畫：用玩家自己的角色，在課程卡片上實際做一次 ─────────
function demo(g, skill) {
  const cv = h('canvas', { class: 'sk-view', width: 520, height: 520 }), ctx = cv.getContext('2d');
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xf7e8cc); applyEnv(scene, 0.6);
  scene.add(new THREE.HemisphereLight(0xfff6e6, 0xa08a70, 1.5)); const key = new THREE.DirectionalLight(0xfff1dc, 2.2); key.position.set(2.5, 4, 5); scene.add(key);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.5, 40), new THREE.MeshStandardMaterial({ color: 0xead6b2, roughness: 1 })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const me = makePilgrim(g.profile.look); me.group.rotation.y = 0.55; scene.add(me.group);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.1, 60), box = new THREE.Box3(), c = new THREE.Vector3(), sz = new THREE.Vector3(), full = new THREE.Vector2();
  let ready = false, step = null, praying = false, wait = 0, t = 0, held = [], flying = [], tube = null;
  const drop = () => { for (const o of [...held, ...flying.map((f) => f.o)]) o.parent?.remove(o); held = []; flying = []; if (tube) { tube.parent?.remove(tube); tube = null; } };
  const fire = () => {
    t = 0;
    for (const f of flying) f.o.parent?.remove(f.o); flying = [];
    if (step.props === 'bwei' && !held.length) held = ['L', 'R'].map((side) => { const b = buildClearBwei(1.45); me.hold(side, b, 0, -0.06, 0.05); b.rotation.z = Math.PI / 2; return b; });
    if (step.clip !== 'idle' && step.clip !== 'pray' && me.has(step.clip)) me.play(step.clip, { repeat: step.repeat || 1, then: () => { wait = 1.3; } });
  };
  const v = {
    el: cv,
    setStep(s) {
      me.release(); drop(); step = s; praying = s.clip === 'pray'; wait = 0;
      if (s.props === 'tube') { tube = prop('lot_tube', 1.15); me.hold('R', tube, 0.1, -0.16, 0.12); }
      fire();
      if (s.show === 'bwei') {   // 把一對聖筊擺在地上給人看：一片平面朝上、一片凸面朝上
        [0.42, 0.86].forEach((x, i) => { const b = buildClearBwei(1.9); b.position.set(x, i ? 0.16 : 0.05, 0.42); b.rotation.set(i ? Math.PI + 0.75 : 0.35, i ? -0.25 : 0.3, 0); scene.add(b); flying.push({ o: b, done: true }); });
      }
    },
    render(dt) {
      if (!cv.isConnected) { if (ready) v.close(); return; }
      if (step) {
        t += dt;
        if (wait > 0) { wait -= dt; if (wait <= 0 && !flying.some((f) => f.done && step.show)) fire(); }
        if (step.toss && held.length && t > 1.08) {   // 鬆手：兩片筊往前落到地上，一平一凸
          const w = new THREE.Vector3();
          held.forEach((b, i) => { b.getWorldPosition(w); b.parent.remove(b); scene.add(b); b.position.copy(w); flying.push({ o: b, from: w.clone(), to: new THREE.Vector3(0.66 + (i ? 0.16 : -0.14), i ? 0.1 : 0.02, 0.28 + i * 0.1), k: 0, flat: !!i }); });
          held = [];
        }
        for (const f of flying) {
          if (f.done) continue;
          f.k = Math.min(1, f.k + dt / 0.55); const k = f.k;
          f.o.position.lerpVectors(f.from, f.to, k); f.o.position.y += Math.sin(k * Math.PI) * 0.35;
          f.o.rotation.set(k * Math.PI * (f.flat ? 3 : 2), k * 2.4, (1 - k) * Math.PI / 2);
          if (k >= 1) f.done = true;
        }
      }
      me.update(dt, false, praying);
      if (!ready) {
        box.setFromObject(me.group); if (box.isEmpty()) return;
        box.getCenter(c); box.getSize(sz);
        const dist = (sz.y * 0.66) / Math.tan((cam.fov * Math.PI) / 360);
        cam.position.set(c.x + 0.22, c.y + sz.y * 0.3, c.z + dist); cam.lookAt(c.x + 0.22, c.y - sz.y * 0.02, c.z); ready = true;
      }
      const R = g.renderer, el = R.domElement, pr = R.getPixelRatio(), px = Math.min(cv.width, el.width, el.height), s = px / pr;
      R.getSize(full); R.setRenderTarget(null); R.setViewport(0, 0, s, s); R.setScissor(0, 0, s, s); R.setScissorTest(true);
      R.render(scene, cam);
      R.setScissorTest(false); R.setViewport(0, 0, full.x, full.y);
      ctx.drawImage(el, 0, el.height - px, px, px, 0, 0, cv.width, cv.height);
    },
    close() { if (g.viewer === v) g.viewer = null; drop(); floor.geometry.dispose(); floor.material.dispose(); },
  };
  g.viewer = v; return v;
}

// 三種筊的圖解
function bweiChart() {
  const NS = 'http://www.w3.org/2000/svg';
  const pic = (a, b) => {
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 120 60'); svg.setAttribute('class', 'sk-bw-pic');
    [a, b].forEach((flat, i) => {
      const p = document.createElementNS(NS, 'path'), x = 8 + i * 56;
      // 平面朝上：畫成淺色的新月平面；凸面朝上：畫成紅色鼓起的弧背
      p.setAttribute('d', `M${x} 34 Q${x + 24} ${flat ? 10 : 2} ${x + 48} 34 Q${x + 24} ${flat ? 30 : 50} ${x} 34 Z`);
      p.setAttribute('fill', flat ? '#f3dfb8' : '#a11b13'); p.setAttribute('stroke', flat ? '#a11b13' : '#6d0f0a'); p.setAttribute('stroke-width', flat ? 3 : 2);
      svg.append(p);
    });
    return svg;
  };
  const card = (a, b, name, mean, cls) => h('div', { class: 'sk-bw ' + cls }, pic(a, b), h('b', {}, name), h('small', {}, mean));
  return h('div', { class: 'sk-bwei' },
    card(true, false, '聖筊', '一平一凸｜同意', 'ok'),
    card(true, true, '笑筊', '兩面平朝上｜問題還不清楚', 'mid'),
    card(false, false, '陰筊', '兩面凸朝上｜不同意', 'no'));
}

// ───────── 一堂課 ─────────
// then：學會後要接著做的事（從技能簿複習時不傳，就只是看）
export function openLesson(g, s, then) {
  const learned = hasSkill(g, s.id), review = !then;
  let i = 0, auto = true, timer = null, passed = learned;
  const view = s.video ? null : demo(g, s);
  const video = s.video ? h('video', { class: 'sk-view', src: s.video, controls: true, playsInline: true, preload: 'metadata' }) : null;
  const no = h('small', { class: 'sk-no' }), title = h('b', {}), desc = h('p', {});
  const dots = h('div', { class: 'sk-dots' }, s.steps.map((_, k) => h('button', { 'aria-label': `第 ${k + 1} 步`, on: { click: () => go(k, true) } })));
  const play = h('button', { class: 'sk-play', 'aria-label': '自動播放', on: { click: () => { auto = !auto; tick(); paint(); } } });
  const paint = () => {
    const st = s.steps[i];
    no.textContent = `步驟 ${i + 1}／${s.steps.length}`; title.textContent = st.t; desc.textContent = st.d;
    [...dots.children].forEach((d, k) => d.classList.toggle('on', k === i));
    play.textContent = auto ? '⏸' : '▶';
  };
  const tick = () => { clearTimeout(timer); if (auto) timer = setTimeout(() => go((i + 1) % s.steps.length), 5200); };
  const go = (k, manual = false) => { i = (k + s.steps.length) % s.steps.length; if (manual) auto = false; view?.setStep(s.steps[i]); paint(); tick(); };

  // 小測驗：答對才算學會
  const out = h('p', { class: 'sk-out' }, passed && !review ? '' : '');
  const opts = s.quiz.opts.map((txt, k) => h('button', { class: 'btn sk-opt', on: { click: (e) => {
    const ok = k === s.quiz.a;
    for (const b of opts) b.classList.remove('bad');
    if (ok) { passed = true; for (const b of opts) b.classList.remove('good'); e.currentTarget.classList.add('good'); out.textContent = s.quiz.ok; out.className = 'sk-out ok'; g.sound.chime?.(); }
    else { e.currentTarget.classList.add('bad'); out.textContent = s.quiz.no; out.className = 'sk-out no'; g.sound.tick?.(); }
  } } }, txt));

  const body = h('div', { class: 'sk' },
    h('div', { class: 'sk-demo' },
      h('div', { class: 'sk-stage' }, video || view.el, h('span', { class: 'sk-tag' }, video ? '🎬 示範影片' : '🎬 示範動畫')),
      h('div', { class: 'sk-step' }, no, title, desc,
        h('div', { class: 'sk-nav' }, h('button', { class: 'sk-arrow', 'aria-label': '上一步', on: { click: () => go(i - 1, true) } }, '‹'), dots, h('button', { class: 'sk-arrow', 'aria-label': '下一步', on: { click: () => go(i + 1, true) } }, '›'), play))),
    s.id === 'bwei' ? bweiChart() : null,
    h('div', { class: 'sk-why' }, h('h4', {}, '為什麼要這樣做'), h('p', {}, s.why), h('p', { class: 'sk-tip' }, h('span', {}, '💡 '), s.tip)),
    h('div', { class: 'sk-quiz' }, h('h4', {}, learned ? '小測驗（複習）' : '小測驗：答對就學會'), h('p', { class: 'sk-q' }, s.quiz.q), h('div', { class: 'sk-opts' }, opts), out),
    h('p', { class: 'fine' }, '※ 各廟的做法可能略有不同，到了現場請以廟方的說明為準。'));

  const finish = (m) => {
    if (!passed) { g.ui.toast('先回答上面的小測驗，答對就學會了'); body.querySelector('.sk-quiz').scrollIntoView({ block: 'center' }); return false; }
    if (!learned) { ST(g)[s.id] = Date.now(); g.addMerit(5, false); g.sound.chime?.(); g.ui.toast(`🎓 學會新技能「${s.name}」（功德 +5）`); }
    setTimeout(() => then?.(), 260);
  };
  const m = g.ui.modal({
    title: learned ? `${s.icon} ${s.name}` : `🎓 新技能｜${s.icon} ${s.name}`, lead: s.sub, wide: true, body,
    onClose: () => { clearTimeout(timer); view?.close(); },
    actions: review ? [{ label: '關閉', primary: true }]
      : [{ label: '之後再學' }, { label: learned ? '開始' : '🎓 學會了，開始', primary: true, fn: finish }],
  });
  go(0);
  return m;
}

// ───────── 技能簿 ─────────
export function openSkillBook(g) {
  const list = h('div', { class: 'list' }, SKILLS.map((s) => {
    const ok = hasSkill(g, s.id), pre = (s.needs || []).map((n) => skillById(n)?.name).filter(Boolean);
    return h('button', { class: 'item', on: { click: () => { g.sound.tick(); m.close(); setTimeout(() => (ok ? openLesson(g, s) : needSkill(g, s.id, () => g.ui.toast(`可以去廟裡試試「${s.name}」了`))), 40); } } },
      h('span', { class: 'ic' }, s.icon),
      h('span', { class: 'col' }, h('b', {}, s.name), h('small', {}, s.sub), pre.length && !ok ? h('small', {}, `先修：${pre.join('、')}`) : null),
      h('span', { class: 'r' }, ok ? '已學會 ✓' : '去學 ▸'));
  }));
  const m = g.ui.modal({
    title: '🎓 朝聖技能', lead: `第一次做之前，先花一分鐘學會怎麼做、為什麼這樣做。已學會 ${skillCount(g)}／${SKILLS.length}`, wide: true, body: list,
    actions: [{ label: '關閉', primary: true }],
  });
}
