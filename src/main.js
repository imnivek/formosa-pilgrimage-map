// 寶島神明朝聖地圖 — 主程式
import * as THREE from 'three';
import { loadProfile, saveProfile, Input, Sound, Labels, Net } from './core.js';
import { UI } from './ui.js';
import { bend, mat, cyl, add } from './gfx.js';
import { buildCharacter } from './character.js';
import { MapScene } from './scenes/map.js';
import { TempleScene } from './scenes/temple.js';
import { templeById } from './data.js';
import * as act from './activities.js';
import * as models from './models.js';
import { openJournal, checkReminder } from './practice.js';
import { createFx } from './fx.js';
import * as world from './world.js';
import { playIntro } from './intro.js';
import { SoundscapeEngine, openSoundscape } from './soundscape.js';
import { initLang, setLang, openLangPicker } from './i18n.js';
import { openTempleGuide } from './temples_o2o.js';
import { openDeityChat } from './deity_chat.js';

const canvas = document.getElementById('game');
const mobile = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 560;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, mobile ? 1.75 : 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.NeutralToneMapping;   // 高光柔和收尾，不會整片過曝
const fx = createFx(renderer, { mobile });
models.initEnv(renderer);
await models.preload(['pilgrim', 'props', 'kit']);   // 角色與道具模型先載入，場景才能同步建立（神像與羅漢各自非同步載入）

const fade = document.getElementById('fade');
const game = {
  canvas, renderer, fx, mobile, world, profile: loadProfile(), scene: null, entered: false, labelsHidden: false, temples: new Map(),
  save() { saveProfile(this.profile); },
  addMerit(n, toast = true) { this.profile.merit += n; this.save(); this.ui.refreshMe(); if (toast) this.ui.toast(`功德 +${n}`); },
  setScene(s) { if (this.scene && this.entered) this.scene.exit(); this.scene = s; this.entered = true; resize(); s.enter(); },
  async transition(fn) { fade.classList.add('on'); await new Promise((r) => setTimeout(r, 380)); await fn(); await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))); fade.classList.remove('on'); },
  // 個人禪修空間：wake = 播放醒來的動作；rebuild = 換了本尊，重建房間
  toHome(wake = false, rebuild = false) {
    if (this.scene === this.home && this.entered && !rebuild) return;
    this.sound.whoosh();
    this.transition(async () => {
      if (!this.home || rebuild || this.home.def.owner !== this.profile.name) {
        const def = (await import('./temples/room.js')).buildRoom(this); def.owner = this.profile.name;
        this.home = new TempleScene(this, def, { id: 'home', name: def.name });
      }
      this.home.setLook(); this.home.wakeNext = wake; this.setScene(this.home);
      setTimeout(() => { if (this.scene === this.home) world.remind(this); }, 5200);
    });
  },
  openJournal() { openJournal(this); },
  toMap() { if (this.scene === this.map && this.entered) return; this.sound.whoosh(); this.transition(() => { this.map.setLook(); this.setScene(this.map); this.quest.on('map'); }); },
  enterTemple(id) {
    const t = templeById(id); if (!t || !this.net.isUnlocked(t)) return;
    this.sound.bell();
    this.transition(async () => {
      let sc = this.temples.get(id);
      if (!sc) {
        const def = t.scene === 'longshan' ? (await import('./temples/longshan.js')).buildLongshan() : (await import('./temples/generic.js')).buildGeneric(t);
        sc = new TempleScene(this, def, t); this.temples.set(id, sc);
      }
      sc.setLook(); this.setScene(sc); this.quest.on('temple'); playIntro(this, sc);
    });
  },
  // 進廟的開場介紹（每間廟每次開啟只自動播一次；布告欄可以重看）
  intro(sc, force = false) { playIntro(this, sc, force); },
  openPassport() { act.openPassport(this); },
  openTempleList() { act.openTempleList(this); },
  openCreator(first = false) {
    const back = this.scene, was = this.entered;
    this.transition(() => {
      if (back && was) back.exit(); this.scene = creator; this.entered = false; this.ui.show(false); resize();
      creator.setLook(this.profile.look); document.getElementById('creator').classList.remove('hidden');
      act.setupCreator(this, () => creator.setLook(this.profile.look), () => {
        this.save(); this.net.hello(); document.getElementById('creator').classList.add('hidden');
        if (first || !back || back === creator) return this.toHome(true);
        this.transition(() => { back.setLook?.(); this.setScene(back); });
      });
    });
  },
};
window.__game = game; // 方便除錯

// ───────── 角色建立場景 ─────────
const creator = (() => {
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0xfbe9c8);
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  models.applyEnv(scene, 0.55);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xd9b58a, 1.8)); const sun = new THREE.DirectionalLight(0xfff3dd, 1.6); sun.position.set(3, 6, 5); sun.castShadow = true; scene.add(sun);
  const ped = new THREE.Group(); add(ped, cyl(1.5, 1.7, 0.3, mat(0xb5302a), 0, -0.15, 0, 32), cyl(1.3, 1.3, 0.04, mat(0xf0c040, { emissive: 0x5a3d00 }), 0, 0.01, 0, 32)); ped.children.forEach((m) => { m.receiveShadow = true; }); scene.add(ped);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(30, 40), mat(0xf6d9a8)); floor.rotation.x = -Math.PI / 2; floor.position.y = -0.3; scene.add(floor);
  let ch = null, t = 0, portrait = true;
  return {
    scene, camera,
    setLook(look) { if (ch) scene.remove(ch.group); ch = buildCharacter(look); scene.add(ch.group); },
    resize(w, h) { portrait = h > w; camera.aspect = w / h; camera.updateProjectionMatrix(); },
    update(dt) {
      t += dt; bend.value = 0;
      if (ch) { ch.group.rotation.y = Math.sin(t * 0.7) * 0.7; ch.update(dt, Math.sin(t * 0.5) > 0.6, Math.sin(t * 0.5) < -0.75); }
      if (portrait) { camera.position.set(0, 1.3, 7.2); camera.lookAt(0, -0.7, 0); } else { camera.position.set(1.7, 1.6, 7.4); camera.lookAt(1.7, 0.6, 0); }
    },
    enter() {}, exit() {},
  };
})();

// ───────── 啟動 ─────────
game.sound = new Sound(); game.sound.on = game.profile.sound !== false;
game.soundscape = new SoundscapeEngine(game);
game.openSoundscape = () => openSoundscape(game);
game.openLangPicker = () => openLangPicker(game);
game.openTempleGuide = (tp, tab) => openTempleGuide(game, tp, tab);
game.openDeityChat = (kind) => openDeityChat(game, kind);
game.input = new Input(document.getElementById('joy'));
game.labels = new Labels(document.getElementById('labels'));
game.net = new Net(game.profile);
game.ui = new UI(game);
initLang(game.profile);
game.quest = world.makeQuest(game);
game.map = new MapScene(game);
game.scene = game.map; // 首頁以臺灣朝聖地圖當最外層背景
game.net.connect();
game.net.on('state', () => { game.profile.supported = [...new Set([...game.profile.supported, ...game.net.state.mine])]; });

document.querySelectorAll('#title-langs button').forEach((b) => {
  b.onclick = () => { game.sound.ensure(); game.sound.tick(); setLang(game, b.dataset.lang); };
});

let W = 0, H = 0;
function resize() {
  if (!innerWidth || !innerHeight) return; // 視窗隱藏時尺寸為 0，略過
  W = innerWidth; H = innerHeight; renderer.setSize(W, H, false); fx.setSize(W, H);
  game.scene?.resize?.(W, H);
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

document.getElementById('btn-start').onclick = () => {
  game.sound.ensure(); game.sound.bell(); game.sound.startMusic();
  if (game.soundscape.mode !== 'auto') game.soundscape.setMode(game.soundscape.mode);
  document.getElementById('title').classList.add('hidden');
  if (!game.profile.name) game.openCreator(true);
  else game.toHome(true); // 進遊戲起始點回到個人禪房，頂部可一鍵切換臺灣地圖
};
addEventListener('pointerdown', () => game.sound.ensure(), { once: true });

const clock = new THREE.Clock(), labelsRoot = document.getElementById('labels');
function frame() {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, clock.getDelta()), s = game.scene; if (!s) return;
  game.viewer?.render(dt);   // 圖鑑裡的 3D 神像：先畫在角落、貼到卡片上，接著才畫主畫面蓋過去
  s.update(dt); models.tickDeities(dt, s.scene); fx.render(s.scene, s.camera, s.lens);
  labelsRoot.style.visibility = game.labelsHidden ? 'hidden' : '';
  game.labels.update(s.camera, W, H);
}
frame();
setInterval(() => { if (game.entered && game.profile.name) checkReminder(game); }, 30000);
document.getElementById('boot').classList.add('done');

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) navigator.serviceWorker.register('sw.js').catch(() => {});
