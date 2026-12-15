// Sky dome, sun/moon lights, time-of-day palette and weather blending.
import * as THREE from 'three';

const C = (h) => new THREE.Color(h);
// hour, zenith, horizon, sun colour, sun intensity, hemi sky, hemi ground, hemi intensity
const KEYS = [
  [0, '#02040b', '#0b1426', '#9fb4ff', .16, '#24324f', '#06080c', .28],
  [4.6, '#050a1a', '#18223e', '#9fb4ff', .12, '#26345a', '#07090e', .26],
  [5.6, '#1a2350', '#c26a4a', '#ff9a5c', .55, '#5a5a86', '#1a1614', .4],
  [6.6, '#3c6fb8', '#f0b07c', '#ffc890', 1.6, '#9fb8e0', '#3a3026', .6],
  [8.5, '#2f74c8', '#a8d0ee', '#fff1dc', 2.6, '#b8d4f2', '#3e3a30', .75],
  [12, '#1f68c4', '#9fcbef', '#ffffff', 3.0, '#c4dcf6', '#45413a', .8],
  [16, '#2a70c6', '#aed2ef', '#fff0d6', 2.7, '#bcd6f2', '#423c32', .75],
  [18, '#3b62a6', '#f2a066', '#ffb070', 1.7, '#a8a8c8', '#3a2c22', .6],
  [19.2, '#22305e', '#d4604a', '#ff7a4a', .6, '#5a4a6e', '#1c1412', .42],
  [20.3, '#0a1230', '#2a2c50', '#a0b0ff', .18, '#2c3456', '#08090d', .3],
  [24, '#02040b', '#0b1426', '#9fb4ff', .16, '#24324f', '#06080c', .28],
].map(k => ({ h: k[0], zen: C(k[1]), hor: C(k[2]), sun: C(k[3]), si: k[4], hs: C(k[5]), hg: C(k[6]), hi: k[7] }));

export const WEATHER = {
  clear: { cloud: .18, dark: 0, fog: 0, rain: 0, sea: .35, wind: .3 },
  cloudy: { cloud: .62, dark: .22, fog: .12, rain: 0, sea: .5, wind: .5 },
  fog: { cloud: .5, dark: .25, fog: 1, rain: 0, sea: .25, wind: .15 },
  rain: { cloud: .85, dark: .45, fog: .35, rain: .7, sea: .65, wind: .65 },
  storm: { cloud: 1, dark: .7, fog: .4, rain: 1, sea: 1, wind: 1 },
};

const skyVS = `varying vec3 vDir; void main(){ vDir=normalize(position); vec4 p=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*p; gl_Position.z=gl_Position.w; }`;
const skyFS = `
uniform vec3 uZen,uHor,uSunDir,uSunCol,uMoonDir,uFogCol; uniform float uTime,uCloud,uDark,uStars,uFog,uFlash,uTravel,uHQ;
varying vec3 vDir;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ if(float(i)>=3.+uHQ*2.) break; s+=a*noise(p); p=p*2.03+vec2(1.7,9.2); a*=.5; } return s; }
void main(){
  vec3 d=normalize(vDir);
  float y=max(d.y,0.);
  vec3 col=mix(uHor,uZen,pow(y,.45));
  // below horizon: darker sea haze
  col=mix(col,uHor*.55,smoothstep(0.,-.12,d.y));
  float sd=max(dot(d,uSunDir),0.);
  col+=uSunCol*(pow(sd,8.)*.25+pow(sd,64.)*.6)*(1.-uDark*.8);
  col+=uSunCol*smoothstep(.9994,.9997,sd)*8.*(1.-uCloud*.85)*step(-.02,uSunDir.y);
  // stars and moon
  if(uStars>0.01){
    vec2 g=vec2(atan(d.z,d.x)*90.,d.y*160.);
    float st=step(.993,hash(floor(g)))*smoothstep(.0,.3,y)*(.6+.4*sin(uTime*3.+hash(floor(g))*40.));
    col+=vec3(st)*uStars*(1.-uCloud);
    float md=max(dot(d,uMoonDir),0.);
    col+=vec3(.9,.92,1.)*(smoothstep(.9990,.9993,md)*2.5+pow(md,200.)*.25)*uStars*(1.-uCloud*.7);
  }
  // clouds on a virtual plane
  if(d.y>0.){
    vec2 p=d.xz/(d.y+.12)*1.6+vec2(uTime*.01+uTravel*.0025,uTime*.004);
    float n=fbm(p);
    float cov=mix(.62,.28,uCloud);
    float c=smoothstep(cov,cov+.25,n)*smoothstep(0.,.18,d.y);
    float shade=fbm(p+uSunDir.xz*.12);
    vec3 lit=mix(uSunCol*.9+uZen*.3,uHor,.35);
    vec3 cc=mix(lit,lit*.45,clamp((shade-n)*3.+.4,0.,1.));
    cc=mix(cc,vec3(.16,.18,.22)*(uZen+.3),uDark);
    cc+=vec3(.8,.85,1.)*uFlash*c;
    col=mix(col,cc,c*(.75+uCloud*.25));
  }
  col=mix(col,uFogCol,clamp(uFog*(1.-y*.6),0.,1.));
  col+=vec3(.7,.75,1.)*uFlash*.35;
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export class Sky {
  constructor(scene, renderer, tier) {
    this.scene = scene; this.renderer = renderer; this.tier = tier;
    this.u = {
      uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunCol: { value: new THREE.Color() }, uMoonDir: { value: new THREE.Vector3(0, 1, 0) }, uFogCol: { value: new THREE.Color() },
      uTime: { value: 0 }, uCloud: { value: .2 }, uDark: { value: 0 }, uStars: { value: 0 }, uFog: { value: 0 }, uFlash: { value: 0 },
      uTravel: { value: 0 }, uHQ: { value: tier >= 1 ? 1 : 0 },
    };
    const mat = new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: skyVS, fragmentShader: skyFS, side: THREE.BackSide, depthWrite: false, fog: false });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), mat);
    this.dome.renderOrder = -10; this.dome.frustumCulled = false;
    scene.add(this.dome);

    this.sun = new THREE.DirectionalLight(0xffffff, 2);
    this.sun.castShadow = true;
    const sm = [1024, 1536, 2048][tier];
    this.sun.shadow.mapSize.set(sm, sm);
    const sc = this.sun.shadow.camera; sc.left = -24; sc.right = 24; sc.top = 24; sc.bottom = -24; sc.near = 1; sc.far = 160;
    this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .04; this.sun.shadow.radius = 3;
    scene.add(this.sun, this.sun.target);
    this.hemi = new THREE.HemisphereLight(0xffffff, 0x333333, .6);
    scene.add(this.hemi);
    scene.fog = new THREE.FogExp2(0x9fcbef, .004);

    // Environment map for PBR reflections: render the dome alone into a PMREM.
    this.pmrem = new THREE.PMREMGenerator(renderer);
    this.envScene = new THREE.Scene();
    this.envDome = new THREE.Mesh(new THREE.SphereGeometry(100, 24, 12), mat);
    this.envScene.add(this.envDome);
    this.envRT = null; this.envT = 1e9;

    this.state = { hor: new THREE.Color(), zen: new THREE.Color(), sunCol: new THREE.Color(), sunDir: new THREE.Vector3(), night: 0, fogCol: new THREE.Color(), sunI: 1 };
    this.w = { ...WEATHER.clear }; this.wTarget = WEATHER.clear; this.flash = 0; this.flashT = 4;
  }
  setWeather(id, instant) {
    this.wTarget = WEATHER[id] || WEATHER.clear;
    if (instant) this.w = { ...this.wTarget };
  }
  // hour: 0..24 float, center: world position to follow (camera target)
  update(dt, hour, time, travel, center, camera, envEvery) {
    for (const k in this.w) this.w[k] += (this.wTarget[k] - this.w[k]) * Math.min(1, dt * .25);
    const w = this.w;
    // palette interpolation
    let a = KEYS[0], b = KEYS[1];
    for (let i = 0; i < KEYS.length - 1; i++) if (hour >= KEYS[i].h && hour <= KEYS[i + 1].h) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    const t = (hour - a.h) / Math.max(.001, b.h - a.h);
    const s = this.state, u = this.u;
    s.zen.copy(a.zen).lerp(b.zen, t); s.hor.copy(a.hor).lerp(b.hor, t); s.sunCol.copy(a.sun).lerp(b.sun, t);
    let si = a.si + (b.si - a.si) * t;
    const grey = new THREE.Color(.42, .46, .5).multiplyScalar(.35 + si * .2);
    s.zen.lerp(grey, w.dark * .8); s.hor.lerp(grey.clone().multiplyScalar(1.25), w.dark * .7);
    si *= 1 - w.dark * .75;
    // sun path: rises east (+x bow side looks nice), arcs south
    const ang = (hour - 6) / 12 * Math.PI;
    s.sunDir.set(Math.cos(ang) * .8, Math.sin(ang), -.45).normalize();
    const moonDir = new THREE.Vector3(-Math.cos(ang) * .7, Math.max(.25, -Math.sin(ang)), .4).normalize();
    s.night = THREE.MathUtils.smoothstep(-s.sunDir.y, -.05, .25);
    const lightDir = s.sunDir.y > -.05 ? s.sunDir : moonDir;

    // fog colour sits between horizon and grey; density from weather
    s.fogCol.copy(s.hor).lerp(new THREE.Color(.6, .64, .68).multiplyScalar(.25 + si * .25), Math.min(1, w.fog * .9 + w.dark * .3));
    this.scene.fog.color.copy(s.fogCol);
    this.scene.fog.density = .0014 + w.fog * .028 + w.rain * .003 + w.dark * .0015;

    // lightning
    this.flash = Math.max(0, this.flash - dt * 4);
    if (w.rain > .85) { this.flashT -= dt; if (this.flashT <= 0) { this.flashT = 3 + Math.random() * 9; this.flash = 1; this.onThunder && this.onThunder(); } }

    u.uZen.value.copy(s.zen); u.uHor.value.copy(s.hor); u.uSunDir.value.copy(s.sunDir); u.uSunCol.value.copy(s.sunCol);
    u.uMoonDir.value.copy(moonDir); u.uFogCol.value.copy(s.fogCol); u.uTime.value = time; u.uCloud.value = w.cloud;
    u.uDark.value = w.dark; u.uStars.value = s.night; u.uFog.value = w.fog * .85; u.uFlash.value = this.flash; u.uTravel.value = travel;

    this.dome.position.copy(camera.position);
    s.sunI = si;
    this.sun.color.copy(s.sunCol);
    this.sun.intensity = si + this.flash * 2;
    this.sun.position.copy(center).addScaledVector(lightDir, 70);
    this.sun.target.position.copy(center);
    this.hemi.color.copy(a.hs).lerp(b.hs, t).lerp(grey, w.dark * .5);
    this.hemi.groundColor.copy(a.hg).lerp(b.hg, t);
    this.hemi.intensity = (a.hi + (b.hi - a.hi) * t) * (1 - w.dark * .3) + this.flash * .8;

    // refresh environment reflections now and then (game-minutes based)
    this.envT += dt;
    if (this.envT > envEvery) {
      this.envT = 0;
      const prevFlash = u.uFlash.value; u.uFlash.value = 0;
      const rt = this.pmrem.fromScene(this.envScene, 0, .1, 200);
      u.uFlash.value = prevFlash;
      if (this.envRT) this.envRT.dispose();
      this.envRT = rt; this.scene.environment = rt.texture;
      this.scene.environmentIntensity = .25 + si * .22;
    }
  }
  forceEnv() { this.envT = 1e9; }
}
