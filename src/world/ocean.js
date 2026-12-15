// Gerstner ocean with fresnel sky reflection, subsurface tint, crest + wake foam, hull cut-out.
import * as THREE from 'three';
import { HULL } from './hull.js';

// dirX, dirZ, steepness, wavelength
const WAVES = [
  [1, .25, .16, 62], [.8, .6, .14, 38], [.95, -.35, .12, 27], [.3, .95, .1, 17], [-.5, .85, .08, 11], [.9, .1, .07, 7.3],
];

export class Ocean {
  constructor(scene, tier) {
    this.tier = tier;
    const n = [110, 170, 230][tier];
    const g = new THREE.BufferGeometry();
    const pos = new Float32Array((n + 1) * (n + 1) * 3);
    const map = u => Math.sign(u) * (120 * Math.abs(u) + 1380 * Math.pow(Math.abs(u), 5));
    let k = 0;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
      pos[k++] = map(i / n * 2 - 1); pos[k++] = 0; pos[k++] = map(j / n * 2 - 1);
    }
    const idx = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const a = j * (n + 1) + i, b = a + 1, c = a + n + 1, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 3000);

    this.nWaves = tier === 0 ? 4 : 6;
    this.waves = WAVES.slice(0, this.nWaves).map(w => {
      const l = Math.hypot(w[0], w[1]);
      return new THREE.Vector4(w[0] / l, w[1] / l, w[2], w[3]);
    });
    this.u = {
      uTime: { value: 0 }, uOff: { value: 0 }, uSea: { value: .4 }, uWaves: { value: this.waves },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) }, uSunCol: { value: new THREE.Color(1, 1, 1) }, uSunI: { value: 1 },
      uZen: { value: new THREE.Color() }, uHor: { value: new THREE.Color() }, uAmb: { value: new THREE.Color(.5, .55, .6) },
      uFogCol: { value: new THREE.Color() }, uFogD: { value: .003 }, uNight: { value: 0 }, uFlash: { value: 0 },
      uShipInv: { value: new THREE.Matrix4() }, uSpeed: { value: 1 }, uNormal: { value: makeNormalTex() }, uPortLight: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.u, defines: { NW: this.nWaves, HQ: tier >= 1 ? 1 : 0 },
      vertexShader: VS, fragmentShader: FS, fog: false,
    });
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = -5;
    scene.add(this.mesh);
    this.time = 0; this.off = 0; this.sea = .4;
  }
  // CPU height sample (ignores horizontal displacement; fine for buoyancy)
  height(x, z) {
    let y = 0;
    const px = x + this.off, pz = z, t = this.time;
    for (let i = 0; i < this.nWaves; i++) {
      const w = this.waves[i], k = 2 * Math.PI / w.w, c = Math.sqrt(9.8 / k), a = w.z / k * this.ampScale(i);
      y += a * Math.sin(k * (w.x * px + w.y * pz - c * t));
    }
    return y;
  }
  ampScale(i) { return this.sea * (i < 2 ? 1 + this.sea * .9 : 1); }
  update(dt, travelSpeed, sky, shipMatrixWorld, sea) {
    this.time += dt;
    this.off += travelSpeed * dt;
    this.sea += (sea - this.sea) * Math.min(1, dt * .2);
    const u = this.u, s = sky.state;
    u.uTime.value = this.time; u.uOff.value = this.off; u.uSea.value = this.sea; u.uSpeed.value = travelSpeed;
    u.uSunDir.value.copy(s.sunDir.y > -.05 ? s.sunDir : sky.u.uMoonDir.value); u.uSunCol.value.copy(s.sunCol); u.uSunI.value = s.sunI;
    u.uZen.value.copy(s.zen); u.uHor.value.copy(s.hor); u.uFogCol.value.copy(s.fogCol); u.uFogD.value = sky.scene.fog.density;
    u.uAmb.value.copy(sky.hemi.color).multiplyScalar(sky.hemi.intensity);
    u.uNight.value = s.night; u.uFlash.value = sky.flash;
    u.uShipInv.value.copy(shipMatrixWorld).invert();
  }
}

function makeNormalTex() {
  const S = 128, h = new Float32Array(S * S);
  const rnd = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
  for (let o = 0, amp = 1, f = 4; o < 4; o++, amp *= .5, f *= 2) {
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const fx = x / S * f, fy = y / S * f, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy;
      const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
      const w = (a, b) => rnd(((a % f) + f) % f + o * 17, ((b % f) + f) % f);
      h[y * S + x] += amp * ((w(ix, iy) * (1 - sx) + w(ix + 1, iy) * sx) * (1 - sy) + (w(ix, iy + 1) * (1 - sx) + w(ix + 1, iy + 1) * sx) * sy);
    }
  }
  const d = new Uint8Array(S * S * 4);
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const l = h[y * S + (x - 1 + S) % S], r = h[y * S + (x + 1) % S], u = h[((y - 1 + S) % S) * S + x], b = h[((y + 1) % S) * S + x];
    const nx = (l - r) * 3, ny = (u - b) * 3, nz = 1, len = Math.hypot(nx, ny, nz), i = (y * S + x) * 4;
    d[i] = (nx / len * .5 + .5) * 255; d[i + 1] = (ny / len * .5 + .5) * 255; d[i + 2] = (nz / len * .5 + .5) * 255; d[i + 3] = h[y * S + x] / 1.9 * 255;
  }
  const t = new THREE.DataTexture(d, S, S, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

const VS = `
uniform float uTime,uOff,uSea; uniform vec4 uWaves[NW];
varying vec3 vW; varying vec3 vN; varying float vH; varying float vJ;
void main(){
  vec3 p=position; vec2 q=p.xz+vec2(uOff,0.);
  float dist=length(p.xz); float fade=1.-smoothstep(350.,900.,dist);
  vec3 d=vec3(0.); vec3 T=vec3(1.,0.,0.), B=vec3(0.,0.,1.); float jac=1.;
  for(int i=0;i<NW;i++){
    vec4 w=uWaves[i]; float k=6.2831853/w.w; float c=sqrt(9.8/k);
    float amp=uSea*(i<2?1.+uSea*.9:1.);
    float st=w.z*amp*fade; float a=st/k;
    float f=k*(dot(w.xy,q)-c*uTime);
    float cf=cos(f), sf=sin(f);
    d.x+=w.x*a*cf; d.z+=w.y*a*cf; d.y+=a*sf;
    T+=vec3(-w.x*w.x*st*sf, w.x*st*cf, -w.x*w.y*st*sf);
    B+=vec3(-w.x*w.y*st*sf, w.y*st*cf, -w.y*w.y*st*sf);
    jac-=st*sf;
  }
  p+=d;
  vN=normalize(cross(B,T)); vH=d.y; vJ=jac;
  vec4 wp=modelMatrix*vec4(p,1.); vW=wp.xyz;
  gl_Position=projectionMatrix*viewMatrix*wp;
}`;

const FS = `
uniform float uTime,uOff,uSea,uSunI,uFogD,uNight,uFlash,uSpeed,uPortLight;
uniform vec3 uSunDir,uSunCol,uZen,uHor,uAmb,uFogCol; uniform mat4 uShipInv; uniform sampler2D uNormal;
varying vec3 vW; varying vec3 vN; varying float vH; varying float vJ;
float hash(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
float halfBeam(float x){
  float b=(${HULL.halfBeam.toFixed(2)});
  if(x>(${HULL.bowStart.toFixed(1)})){ float t=(x-(${HULL.bowStart.toFixed(1)}))/((${HULL.bowX.toFixed(1)})-(${HULL.bowStart.toFixed(1)})); return b*sqrt(max(0.,1.-t*t)); }
  if(x<(${HULL.sternStart.toFixed(1)})){ float t=((${HULL.sternStart.toFixed(1)})-x)/((${HULL.sternStart.toFixed(1)})-(${HULL.sternX.toFixed(1)})); return b*(1.-.18*t*t); }
  return b;
}
void main(){
  vec3 L=(uShipInv*vec4(vW,1.)).xyz;
  if(L.x>(${HULL.sternX.toFixed(1)}) && L.x<(${HULL.bowX.toFixed(1)}) && abs(L.z)<halfBeam(L.x)-.15) discard;
  vec2 q=vW.xz+vec2(uOff,0.);
  vec3 n=vN;
#if HQ
  vec3 n1=texture2D(uNormal,q*.045+vec2(uTime*.02,0.)).xzy*2.-1.;
  vec3 n2=texture2D(uNormal,q*.11-vec2(0.,uTime*.03)).xzy*2.-1.;
  n=normalize(n+vec3(n1.x+n2.x,0.,n1.z+n2.z)*(.18+uSea*.25));
#else
  vec3 n1=texture2D(uNormal,q*.06+vec2(uTime*.02,0.)).xzy*2.-1.;
  n=normalize(n+vec3(n1.x,0.,n1.z)*(.2+uSea*.2));
#endif
  vec3 V=normalize(cameraPosition-vW);
  float ndv=max(dot(n,V),0.);
  float fres=.02+.98*pow(1.-ndv,5.);
  vec3 R=reflect(-V,n); R.y=abs(R.y);
  vec3 sky=mix(uHor,uZen,pow(R.y,.5));
  float shin=mix(900.,180.,uSea);
  vec3 spec=uSunCol*pow(max(dot(R,uSunDir),0.),shin)*uSunI*(3.+shin*.004)*step(0.,uSunDir.y+.05);
  spec+=uSunCol*pow(max(dot(R,uSunDir),0.),40.)*uSunI*.12;
  vec3 deep=vec3(.012,.07,.11)*(uAmb*1.2+uSunI*.25);
  vec3 sss=vec3(.05,.32,.3)*max(vH+.6,0.)*.35*pow(max(dot(V,-uSunDir)*.5+.5,0.),2.)*(uSunI*.6+.1);
  vec3 col=mix(deep+sss,sky*.95,fres)+spec;

  // foam: crests (jacobian) + wake
  float tex=texture2D(uNormal,q*.07).a;
  float crest=smoothstep(.55,.15,vJ+tex*.25)*smoothstep(.3,1.,uSea+.25);
  float wake=0.;
  float sx=(${HULL.sternX.toFixed(1)});
  if(L.x<sx+4.){
    float dx=sx+4.-L.x;
    float arm=abs(abs(L.z)-dx*.36);
    float kel=smoothstep(2.2+dx*.02,0.,arm)*exp(-dx*.012);
    float prop=smoothstep(4.+dx*.07,0.,abs(L.z))*exp(-dx*.008);
    wake=max(kel*.8,prop)*(.6+.4*tex);
  }
  float hb=halfBeam(L.x);
  float side=smoothstep(3.5,0.,abs(abs(L.z)-hb))*step(sx,L.x)*step(L.x,(${HULL.bowX.toFixed(1)})+3.);
  float bow=smoothstep(10.,0.,length(vec2(L.x-(${HULL.bowX.toFixed(1)}),L.z)))*.9;
  wake=max(wake,max(side*.55,bow)*(.5+.5*tex));
  wake*=clamp(uSpeed*.25,0.,1.);
  float foam=clamp(max(crest,wake)*(.6+.8*tex),0.,1.);
  vec3 lightCol=uAmb*.9+uSunCol*uSunI*max(dot(n,uSunDir),0.)*.6;
  col=mix(col,lightCol*1.05,foam*.85);
  col+=vec3(.7,.75,1.)*uFlash*.3;

  float dist=length(vW-cameraPosition);
  float fog=1.-exp(-uFogD*uFogD*dist*dist);
  col=mix(col,uFogCol,clamp(fog,0.,1.));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;
