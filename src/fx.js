// 後製：景深（特寫時背景柔焦）＋泛光（金屬、燈火、聖光的光暈）＋電影感暖色暗角與調色
// 場景先畫進一張高動態範圍的畫布，再依序做景深 → 泛光 → 電影感調色輸出。
// 等級：2 = 泛光＋景深＋調色、1 = 泛光＋調色、0 = 直接畫到螢幕（不經後製）。幀率撐不住時自動降級。
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

const TAPS = 22;
const LENS = {
  uniforms: {
    tColor: { value: null }, tDepth: { value: null }, uPx: { value: new THREE.Vector2() },
    uNear: { value: 0.5 }, uFar: { value: 400 }, uFocus: { value: 8 }, uRange: { value: 3 }, uAmount: { value: 0 }, uMax: { value: 8 },
    uVignette: { value: 0.22 }, uWarmth: { value: 0.04 }, uPulse: { value: 0 },
  },
  vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4( position.xy, 0.0, 1.0 ); }',
  fragmentShader: `
    uniform sampler2D tColor; uniform sampler2D tDepth; uniform vec2 uPx;
    uniform float uNear, uFar, uFocus, uRange, uAmount, uMax, uVignette, uWarmth, uPulse; varying vec2 vUv;
    float dist( vec2 uv ) { float d = texture2D( tDepth, uv ).x; return uNear * uFar / ( uFar - d * ( uFar - uNear ) ); }
    float coc( float z ) { return clamp( ( abs( z - uFocus ) - uRange ) / max( 1.2, uFocus * 0.45 ), 0.0, 1.0 ) * uAmount * uMax; }
    void main() {
      vec4 c = texture2D( tColor, vUv );
      vec3 rgb = c.rgb;
      if ( uAmount >= 0.01 ) {
        float z = dist( vUv ), r = coc( z );
        if ( r >= 0.6 ) {
          vec3 acc = rgb; float w = 1.0;
          for ( int i = 1; i <= ${TAPS}; i ++ ) {
            float f = float( i ), a = f * 2.39996, rr = sqrt( f / ${TAPS}.0 ) * r;
            vec2 uv = vUv + vec2( cos( a ), sin( a ) ) * rr * uPx;
            float k = clamp( coc( dist( uv ) ) / max( rr, 0.5 ), 0.0, 1.0 );
            acc += texture2D( tColor, uv ).rgb * k; w += k;
          }
          rgb = acc / w;
        }
      }
      // 柔和電影感暖金調色與微妙暗角（襯托建築與神像的立體層次）
      vec2 q = vUv - 0.5;
      float vig = 1.0 - dot( q, q ) * uVignette;
      rgb *= clamp( vig, 0.72, 1.0 );
      rgb.r *= 1.0 + uWarmth + uPulse * 0.12;
      rgb.g *= 1.0 + uWarmth * 0.45 + uPulse * 0.08;
      rgb.b *= 1.0 - uWarmth * 0.45;
      // 賜福瞬間的柔和中心聖光微暈
      if ( uPulse > 0.005 ) {
        float halo = exp( -dot( q, q ) * 5.2 ) * uPulse * 0.28;
        rgb += vec3( 1.0, 0.88, 0.62 ) * halo;
      }
      gl_FragColor = vec4( rgb, c.a );
    }`,
};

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
  const lens = new LensPass(rt), bloom = new UnrealBloomPass(new THREE.Vector2(2, 2), 0.28, 0.48, 1.35), out = new OutputPass();
  composer.addPass(lens); composer.addPass(bloom); composer.addPass(out);
  const u = lens.material.uniforms;
  let amount = 0, checked = false, last = 0, acc = 0, n = 0, slow = 0, grace = 90, probing = false, settled = false, base = 0, saved = 0;
  let pulseT = 0, baseBloomStr = 0.28, baseBloomThresh = 1.35;

  const fx = {
    level: mobile ? 1 : 2, lock: false, bloom,
    setMood({ bloomStr = 0.28, bloomThresh = 1.35, vignette = 0.24, warmth = 0.04, exposure = 1.0 } = {}) {
      baseBloomStr = bloomStr; baseBloomThresh = bloomThresh;
      bloom.threshold = bloomThresh;
      u.uVignette.value = vignette; u.uWarmth.value = warmth;
      renderer.toneMappingExposure = exposure;
    },
    pulseBlessing() { pulseT = 1.0; },
    setSize(w, h) {
      const pr = renderer.getPixelRatio(), pw = Math.max(2, Math.round(w * pr)), ph = Math.max(2, Math.round(h * pr));
      rt.setSize(pw, ph); composer.setPixelRatio(pr); composer.setSize(w, h); u.uPx.value.set(1 / pw, 1 / ph); u.uMax.value = 5.5 * pr; grace = 90;
    },
    render(scene, camera, lensIn) {
      const now = performance.now(), dt = (now - last) / 1000; last = now;
      if (!fx.lock && !settled && dt < 0.25 && !document.hidden) {
        if (grace > 0) grace--;
        else if (probing) { acc += dt; if (++n >= 60) { const faster = acc / n < base * 0.8; fx.level = faster ? saved - 1 : saved; settled = !faster || fx.level === 0; probing = false; acc = n = slow = 0; grace = 120; } }
        else if (fx.level > 0) { acc += dt; if (++n >= 90) { const avg = acc / n; slow = avg > 1 / 45 ? slow + 1 : 0; acc = n = 0; if (slow >= 2) { base = avg; saved = fx.level; fx.level = 0; probing = true; grace = 30; } } }
      }
      if (pulseT > 0) {
        pulseT = Math.max(0, pulseT - Math.min(0.05, Math.max(dt, 1 / 60)) * 0.42);
        const p = Math.sin(pulseT * Math.PI);
        u.uPulse.value = p;
        bloom.strength = baseBloomStr + p * 0.34;
        bloom.threshold = Math.max(0.85, baseBloomThresh - p * 0.35);
      } else {
        u.uPulse.value = 0;
        bloom.strength = baseBloomStr;
        bloom.threshold = baseBloomThresh;
      }
      if (fx.level === 0) { renderer.setRenderTarget(null); renderer.render(scene, camera); return; }
      renderer.setRenderTarget(rt); renderer.render(scene, camera);
      if (!checked) {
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
