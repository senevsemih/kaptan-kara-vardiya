// Renderer, quality tiers and post-processing chain.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';

export const IS_TOUCH = matchMedia('(pointer:coarse)').matches || ('ontouchstart' in window && navigator.maxTouchPoints > 0);

// Tier 0 = low (old phones), 1 = medium (most phones), 2 = high (desktop / flagship).
export function detectTier(setting) {
  if (setting === 'low') return 0;
  if (setting === 'med') return 1;
  if (setting === 'high') return 2;
  let score = 2;
  const cores = navigator.hardwareConcurrency || 8, mem = navigator.deviceMemory || 8;
  if (IS_TOUCH) score = 1;
  if (cores <= 4 || mem <= 3) score = Math.min(score, 0);
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    const ext = gl && gl.getExtension('WEBGL_debug_renderer_info');
    const r = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (/Apple GPU|Apple M\d|RTX|Radeon RX|Adreno \(TM\) (7[3-9]\d|8\d\d)|Mali-G7[1-9]/i.test(r) && !IS_TOUCH) score = 2;
    if (/Adreno \(TM\) [3-5]\d\d|Mali-[T4]|PowerVR|SwiftShader|llvmpipe/i.test(r)) score = 0;
    if (!gl) score = 0;
  } catch (e) { /* ignore */ }
  return score;
}

export const TIER = {
  0: { name: 'DÜŞÜK', pr: 1.0, maxPr: 1.25, shadow: 1024, post: false, bloom: false, oceanRes: 90, msaa: 0, envEvery: 180, particles: .45, lights: 2 },
  1: { name: 'ORTA', pr: 1.0, maxPr: 1.75, shadow: 1536, post: true, bloom: true, oceanRes: 150, msaa: 2, envEvery: 90, particles: .75, lights: 3 },
  2: { name: 'YÜKSEK', pr: 1.0, maxPr: 2.0, shadow: 2048, post: true, bloom: true, oceanRes: 220, msaa: 4, envEvery: 45, particles: 1, lights: 4 },
};

// Final screen pass: colour grade, vignette, sleep-deprivation blur and tunnel, hit flash, grain.
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uTime: { value: 0 },
    uSleep: { value: 0 }, uVig: { value: .35 }, uHit: { value: 0 }, uTint: { value: new THREE.Vector3(1, 1, 1) },
    uSat: { value: 1 }, uBlink: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uRes; uniform float uTime,uSleep,uVig,uHit,uSat,uBlink; uniform vec3 uTint;
    varying vec2 vUv;
    float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){
      vec2 uv=vUv; vec2 c=uv-.5;
      // sleep: slow drunken sway + double vision
      float s=uSleep;
      uv += s*.004*vec2(sin(uTime*.7+uv.y*3.), cos(uTime*.53+uv.x*2.));
      vec3 col=texture2D(tDiffuse,uv).rgb;
      if(s>.01){
        vec2 o=s*.006*vec2(sin(uTime*.4),cos(uTime*.31));
        vec3 g=texture2D(tDiffuse,uv+o).rgb*.5+texture2D(tDiffuse,uv-o).rgb*.5;
        float r=length(c);
        vec3 b=(texture2D(tDiffuse,uv+c*.012*s).rgb+texture2D(tDiffuse,uv-c*.012*s).rgb+texture2D(tDiffuse,uv+vec2(.004,-.003)*s).rgb)/3.;
        col=mix(col,mix(g,b,smoothstep(.2,.6,r)),clamp(s*1.2,0.,.85));
      }
      // chromatic hit
      if(uHit>0.){ col.r=mix(col.r,texture2D(tDiffuse,uv+c*.02*uHit).r,uHit); col=mix(col,vec3(1.,.2,.15),uHit*.25*smoothstep(.2,.75,length(c))); }
      float l=dot(col,vec3(.299,.587,.114));
      col=mix(vec3(l),col,uSat - s*.35);
      col*=uTint;
      float v=smoothstep(.85,.2+(1.-s)*.15,length(c*vec2(1.,.85))*(1.+s*.6));
      col*=mix(1.,v,uVig+s*.5);
      col*=1.-uBlink;
      col+=(h(uv*uRes+fract(uTime))-.5)*.025;
      gl_FragColor=vec4(col,1.);
    }`,
};

export class Renderer {
  constructor(canvas, tier) {
    this.tier = tier; this.cfg = TIER[tier];
    const r = this.r = new THREE.WebGLRenderer({ canvas, antialias: !this.cfg.post, powerPreference: 'high-performance', stencil: false });
    r.outputColorSpace = THREE.SRGBColorSpace;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 1.0;
    r.shadowMap.enabled = true;
    r.shadowMap.type = tier === 0 ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    this.resScale = 1; this.fpsAcc = 0; this.fpsN = 0; this.adaptT = 0;
    this.scene = null; this.camera = null; this.composer = null;
  }
  setup(scene, camera) {
    this.scene = scene; this.camera = camera;
    if (this.cfg.post) {
      const size = new THREE.Vector2(); this.r.getSize(size);
      const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: this.cfg.msaa });
      this.composer = new EffectComposer(this.r, rt);
      this.composer.addPass(new RenderPass(scene, camera));
      if (this.cfg.bloom) {
        this.bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), .32, .55, .92);
        this.composer.addPass(this.bloom);
      }
      this.composer.addPass(new OutputPass());
      this.grade = new ShaderPass(GradeShader);
      this.composer.addPass(this.grade);
    }
    this.resize();
    addEventListener('resize', () => this.resize());
  }
  get pixelRatio() { return Math.min(devicePixelRatio || 1, this.cfg.maxPr) * this.resScale; }
  resize() {
    const w = innerWidth, h = innerHeight;
    this.r.setPixelRatio(this.pixelRatio);
    this.r.setSize(w, h, false);
    if (this.composer) {
      this.composer.setPixelRatio(this.pixelRatio);
      this.composer.setSize(w, h);
      if (this.bloom) this.bloom.resolution.set(w * .5, h * .5);
      this.grade.uniforms.uRes.value.set(w, h);
    }
    if (this.camera) {
      this.camera.aspect = w / h;
      this.camera.fov = w < h ? 40 + (1 - w / h) * 34 : 40;
      this.camera.updateProjectionMatrix();
    }
  }
  // Dynamic resolution: keep ~50+ fps on phones.
  adapt(dt) {
    this.fpsAcc += dt; this.fpsN++; this.adaptT += dt;
    if (this.adaptT < 2.5) return;
    const fps = this.fpsN / this.fpsAcc; this.fpsAcc = 0; this.fpsN = 0; this.adaptT = 0;
    const prev = this.resScale;
    if (fps < 42) this.resScale = Math.max(.6, this.resScale - .1);
    else if (fps > 57 && this.resScale < 1) this.resScale = Math.min(1, this.resScale + .05);
    if (prev !== this.resScale) this.resize();
  }
  render(fx) {
    if (this.composer) {
      const u = this.grade.uniforms;
      u.uTime.value = fx.time; u.uSleep.value = fx.sleep; u.uHit.value = fx.hit; u.uBlink.value = fx.blink;
      u.uVig.value = fx.vig; u.uSat.value = fx.sat; u.uTint.value.copy(fx.tint);
      if (this.bloom) this.bloom.strength = fx.bloom;
      this.composer.render();
    } else {
      this.r.render(this.scene, this.camera);
    }
  }
}
