// 後製：泛光（金屬、燈火的光暈）＋景深（特寫時背景柔焦）
// 場景先畫進一張高動態範圍的畫布，再依序做景深 → 泛光 → 色調對應輸出。
// 等級：2 = 泛光＋景深、1 = 只有泛光、0 = 直接畫到螢幕（不經後製）。幀率撐不住時自動降級。
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const TAPS = 22;
const LENS = {
  uniforms: { tColor: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() }, uNear: { value: 0.5 }, uFar: { value: 400 }, uFocus: { value: 8 }, uRange: { value: 3 }, uAmount: { value: 0 }, uMax: { value: 8 } },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
  fragmentShader: `
    uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uPx;
    uniform float uNear, uFar, uFocus, uRange, uAmount, uMax; varying vec2 vUv;
    float dist( vec2 uv ) { float d = texture2D( tDepth, uv ).x; return uNear * uFar / ( uFar - d * ( uFar - uNear ) ); }
    float coc( float z ) { return clamp( ( abs( z - uFocus ) - uRange ) / max( 1.2, uFocus * 0.45 ), 0.0, 1.0 ) * uAmount * uMax; }
    void main() {
      vec4 c = texture2D( tColor, vUv );
      if ( uAmount < 0.01 ) { gl_FragColor = c; return; }
      float z = dist( vUv ), r = coc( z );
      if ( r < 0.6 ) { gl_FragColor = c; return; }
      vec3 acc = c.rgb; float w = 1.0;
      for ( int i = 1; i <= ${TAPS}; i ++ ) {
        float f = float( i ), a = f * 2.39996, rr = sqrt( f / ${TAPS}.0 ) * r;
        vec2 uv = vUv + vec2( cos( a ), sin( a ) ) * rr * uPx;
        float k = clamp( coc( dist( uv ) ) / max( rr, 0.5 ), 0.0, 1.0 );   // 清楚的東西不往模糊的背景暈開
        acc += texture2D( tColor, uv ).rgb * k; w += k;
      }
      gl_FragColor = vec4( acc / w, c.a );
    }`,
};

// 把場景畫布搬進後製鏈，順便做景深
class LensPass extends Pass {
  constructor(rt) {
    super();
    this.material = new THREE.ShaderMaterial({ uniforms: THREE.UniformsUtils.clone(LENS.uniforms), vertexShader: LENS.vertexShader, fragmentShader: LENS.fragmentShader, depthTest: false, depthWrite: false });
    this.material.uniforms.tColor.value = rt.texture; this.material.uniforms.tDepth.value = rt.depthTexture;
    this.quad = new FullScreenQuad(this.material);
  }
  render(renderer, writeBuffer) { renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer); this.quad.render(renderer); }
  dispose() { this.material.dispose(); this.quad.dispose(); }
}

export function createFx(renderer, { mobile = false } = {}) {
  const depth = new THREE.DepthTexture(2, 2); depth.format = THREE.DepthStencilFormat; depth.type = THREE.UnsignedInt248Type;
  const rt = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4, stencilBuffer: true, depthTexture: depth });
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, depthBuffer: false }));
  const lens = new LensPass(rt), bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.22, 0.4, 1.7), out = new OutputPass();
  composer.addPass(lens); composer.addPass(bloom); composer.addPass(out);
  const u = lens.material.uniforms;
  let amount = 0, checked = false, last = 0, acc = 0, n = 0, slow = 0, grace = 90, probing = false, settled = false, base = 0, saved = 0;

  const fx = {
    level: mobile ? 1 : 2, lock: false, bloom,
    setSize(w, h) {
      const pr = renderer.getPixelRatio(), pw = Math.max(2, Math.round(w * pr)), ph = Math.max(2, Math.round(h * pr));
      rt.setSize(pw, ph); composer.setPixelRatio(pr); composer.setSize(w, h); u.uPx.value.set(1 / pw, 1 / ph); u.uMax.value = 5.5 * pr; grace = 90;
    },
    // lens：{ focus 對焦距離, range 清楚範圍（前後各幾公尺）, amount 0–1 }，沒有就不做景深
    render(scene, camera, lensIn) {
      const now = performance.now(), dt = (now - last) / 1000; last = now;
      if (!fx.lock && !settled && dt < 0.25 && !document.hidden) {
        // 量實際幀時間。連續兩段都偏慢時，先關掉後製試跑一段：真的變快才降一級；
        // 沒變快代表慢的原因不是後製（例如省電模式把畫面鎖在 30 幀），就恢復原狀不再測。
        if (grace > 0) grace--;
        else if (probing) { acc += dt; if (++n >= 60) { const faster = acc / n < base * 0.8; fx.level = faster ? saved - 1 : saved; settled = !faster || fx.level === 0; probing = false; acc = n = slow = 0; grace = 120; } }
        else if (fx.level > 0) { acc += dt; if (++n >= 90) { const avg = acc / n; slow = avg > 1 / 45 ? slow + 1 : 0; acc = n = 0; if (slow >= 2) { base = avg; saved = fx.level; fx.level = 0; probing = true; grace = 30; } } }
      }
      if (fx.level === 0) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      if (!checked) {   // 這台裝置建不出這種畫布，就退回直接繪製
        checked = true; const gl = renderer.getContext();
        if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { fx.level = 0; renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      }
      const want = fx.level >= 2 && lensIn ? lensIn.amount : 0;
      amount += (want - amount) * Math.min(1, Math.max(dt, 1 / 60) * 4);
      if (lensIn && want > 0) { u.uFocus.value += (lensIn.focus - u.uFocus.value) * 0.2; u.uRange.value += (lensIn.range - u.uRange.value) * 0.2; }
      u.uAmount.value = amount < 0.01 ? 0 : amount; u.uNear.value = camera.near; u.uFar.value = camera.far;
      composer.render();
    },
  };
  return fx;
}
