// Particle effects: funnel smoke, bow spray, rain, seagulls, sparks.
import * as THREE from 'three';
import { smokeTex, softDot } from './tex.js';

const PVS = `
attribute float aSize; attribute float aAlpha; attribute float aSpin;
varying float vA; varying float vSpin;
uniform float uScale;
void main(){
  vA=aAlpha; vSpin=aSpin;
  vec4 mvPosition=modelViewMatrix*vec4(position,1.);
  gl_PointSize=aSize*uScale/max(.5,-mvPosition.z);
  gl_Position=projectionMatrix*mvPosition;
}`;
const PFS = `
uniform sampler2D uMap; uniform vec3 uColor; varying float vA; varying float vSpin;
void main(){
  vec2 p=gl_PointCoord-.5; float c=cos(vSpin), s=sin(vSpin); p=mat2(c,-s,s,c)*p+.5;
  vec4 t=texture2D(uMap,p);
  gl_FragColor=vec4(uColor*t.rgb,t.a*vA);
  #include <fog_fragment>
}`;

class Pool {
  constructor(parent, n, map, color, blending = THREE.NormalBlending) {
    this.n = n; this.i = 0;
    this.pos = new Float32Array(n * 3); this.vel = new Float32Array(n * 3);
    this.size = new Float32Array(n); this.alpha = new Float32Array(n); this.spin = new Float32Array(n);
    this.life = new Float32Array(n); this.max = new Float32Array(n); this.grow = new Float32Array(n); this.a0 = new Float32Array(n);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('aSpin', new THREE.BufferAttribute(this.spin, 1));
    this.mat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: map }, uColor: { value: new THREE.Color(color) }, uScale: { value: 300 } }]),
      vertexShader: PVS.replace('void main(){', '#include <fog_pars_vertex>\nvoid main(){').replace('gl_Position=projectionMatrix*mvPosition;', 'gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>'),
      fragmentShader: '#include <fog_pars_fragment>\n' + PFS,
      transparent: true, depthWrite: false, blending, fog: true,
    });
    this.pts = new THREE.Points(g, this.mat); this.pts.frustumCulled = false;
    parent.add(this.pts);
    for (let i = 0; i < n; i++) this.alpha[i] = 0;
  }
  emit(x, y, z, vx, vy, vz, size, life, grow = 0, alpha = 1) {
    const i = this.i; this.i = (this.i + 1) % this.n;
    this.pos.set([x, y, z], i * 3); this.vel.set([vx, vy, vz], i * 3);
    this.size[i] = size; this.life[i] = life; this.max[i] = life; this.grow[i] = grow; this.a0[i] = alpha; this.spin[i] = Math.random() * 6.28;
  }
  update(dt, drag = 0, gravity = 0, wind = 0) {
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) { this.alpha[i] = 0; continue; }
      this.life[i] -= dt;
      const t = 1 - this.life[i] / this.max[i];
      this.vel[i * 3 + 1] -= gravity * dt;
      this.vel[i * 3] += wind * dt;
      const d = 1 - drag * dt;
      this.vel[i * 3] *= d; this.vel[i * 3 + 1] *= d; this.vel[i * 3 + 2] *= d;
      this.pos[i * 3] += this.vel[i * 3] * dt; this.pos[i * 3 + 1] += this.vel[i * 3 + 1] * dt; this.pos[i * 3 + 2] += this.vel[i * 3 + 2] * dt;
      this.size[i] += this.grow[i] * dt;
      this.alpha[i] = this.a0[i] * Math.min(1, t * 6) * (1 - t);
    }
    const g = this.pts.geometry;
    g.attributes.position.needsUpdate = true; g.attributes.aSize.needsUpdate = true; g.attributes.aAlpha.needsUpdate = true;
  }
}

export class VFX {
  constructor(scene, ship, tier) {
    const q = [.45, .75, 1][tier];
    this.q = q;
    // smoke lives in world space (left behind as ship moves)
    this.smoke = new Pool(scene, Math.floor(160 * q), smokeTex(), 0x3a3a3c);
    this.spray = new Pool(scene, Math.floor(220 * q), softDot(64), 0xe8f2f8);
    this.sparks = new Pool(ship, 60, softDot(32, 'rgba(255,220,150,1)'), 0xffb060, THREE.AdditiveBlending);
    this.smokeT = 0; this.sprayT = 0;
    // rain: line segments around camera
    const RN = Math.floor(900 * q);
    this.rainN = RN;
    const rg = new THREE.BufferGeometry();
    this.rainPos = new Float32Array(RN * 6); this.rainSeed = new Float32Array(RN * 3);
    for (let i = 0; i < RN; i++) { this.rainSeed[i * 3] = Math.random() * 60 - 30; this.rainSeed[i * 3 + 1] = Math.random() * 30; this.rainSeed[i * 3 + 2] = Math.random() * 60 - 30; }
    rg.setAttribute('position', new THREE.BufferAttribute(this.rainPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xb8c8d8, transparent: true, opacity: .45, depthWrite: false }));
    this.rain.frustumCulled = false; this.rain.visible = false; scene.add(this.rain);
    // seagulls
    this.gulls = [];
    const gm = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: .8, side: THREE.DoubleSide });
    for (let i = 0; i < 7; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.CapsuleGeometry(.12, .4, 3, 6), gm); body.rotation.z = Math.PI / 2; g.add(body);
      const wl = new THREE.Mesh(new THREE.PlaneGeometry(.7, .22), gm); wl.position.set(0, 0, .35); g.add(wl);
      const wr = wl.clone(); wr.position.z = -.35; g.add(wr);
      g.userData = { wl, wr, r: 14 + Math.random() * 20, h: 14 + Math.random() * 10, s: .25 + Math.random() * .3, p: Math.random() * 6 };
      g.visible = false; scene.add(g); this.gulls.push(g);
    }
    this.gullsOn = 0;
  }
  burstSparks(x, y, z, n = 12) { for (let i = 0; i < n; i++) this.sparks.emit(x, y, z, (Math.random() - .5) * 4, Math.random() * 4, (Math.random() - .5) * 4, .25, .6, -.2, 1); }
  update(dt, t, ctx) {
    const { ship, funnelTop, camera, rain, wind, speed, sea, gulls, pitch } = ctx;
    // funnel smoke (emit in world space)
    this.smokeT -= dt;
    if (this.smokeT <= 0) {
      this.smokeT = .09 / this.q;
      const p = funnelTop.clone(); ship.localToWorld(p);
      this.smoke.emit(p.x + Math.random() * .6, p.y, p.z + Math.random() * .6, -speed * .2 - 1.5 - wind * 3, 2.2 + Math.random(), (Math.random() - .5) * .8 + wind, 3.5, 6.5, 2.6, .55);
    }
    this.smoke.update(dt, .15, -.05, -speed * .15);
    // bow spray when the bow digs in
    this.sprayT -= dt;
    if (pitch < -.012 * (1 + sea) && this.sprayT <= 0 && sea > .3) {
      this.sprayT = .05;
      const n = Math.floor((4 + sea * 10) * this.q);
      for (let i = 0; i < n; i++) {
        const s = Math.random() < .5 ? 1 : -1;
        const p = new THREE.Vector3(62 + Math.random() * 6, -2, s * (3 + Math.random() * 5)); ship.localToWorld(p);
        this.spray.emit(p.x, p.y, p.z, -2 - Math.random() * 3, 5 + Math.random() * 6 * sea, s * (2 + Math.random() * 3) + wind, 2 + Math.random() * 2, 1.4, 3, .8);
      }
    }
    this.spray.update(dt, .3, 9, -speed * .1);
    this.sparks.update(dt, 1, 9);
    // rain
    this.rain.visible = rain > .05;
    this.rain.material.opacity = .25 + rain * .35;
    if (this.rain.visible) {
      const cp = camera.position, rp = this.rainPos, sd = this.rainSeed, n = Math.floor(this.rainN * Math.min(1, rain + .1));
      const fall = 26, slant = 2 + wind * 6;
      for (let i = 0; i < this.rainN; i++) {
        const o = i * 6;
        if (i >= n) { rp[o] = rp[o + 3] = cp.x; rp[o + 1] = rp[o + 4] = -999; rp[o + 2] = rp[o + 5] = cp.z; continue; }
        const y = ((sd[i * 3 + 1] - t * fall) % 30 + 30) % 30;
        const x = cp.x + sd[i * 3] + slant * (y / 30), z = cp.z + sd[i * 3 + 2];
        rp[o] = x; rp[o + 1] = cp.y - 12 + y; rp[o + 2] = z;
        rp[o + 3] = x - slant * .04; rp[o + 4] = cp.y - 12 + y - .9; rp[o + 5] = z;
      }
      this.rain.geometry.attributes.position.needsUpdate = true;
    }
    // gulls circling the ship near land
    this.gullsOn += ((gulls ? 1 : 0) - this.gullsOn) * Math.min(1, dt * .3);
    for (const g of this.gulls) {
      const u = g.userData; g.visible = this.gullsOn > .1;
      if (!g.visible) continue;
      const a = t * u.s + u.p;
      g.position.set(Math.cos(a) * u.r - 20, u.h + Math.sin(t * .7 + u.p) * 2, Math.sin(a) * u.r);
      ship.localToWorld(g.position);
      g.rotation.y = -a; const f = Math.sin(t * 9 + u.p) * .5;
      u.wl.rotation.x = Math.PI / 2 - f; u.wr.rotation.x = Math.PI / 2 + f;
    }
  }
}
