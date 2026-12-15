// Procedural stylised characters: every character is ONE skinned mesh (vertex colours, rigid skinning)
// so the whole crew costs a handful of draw calls on phones.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'lidL', 'lidR', 'jaw',
  'shL', 'elL', 'haL', 'shR', 'elR', 'haR', 'hipL', 'knL', 'ftL', 'hipR', 'knR', 'ftR'];
const BI = Object.fromEntries(BONES.map((b, i) => [b, i]));
const PARENT = { spine: 'hips', chest: 'spine', neck: 'chest', head: 'neck', lidL: 'head', lidR: 'head', jaw: 'head',
  shL: 'chest', elL: 'shL', haL: 'elL', shR: 'chest', elR: 'shR', haR: 'elR', hipL: 'hips', knL: 'hipL', ftL: 'knL', hipR: 'hips', knR: 'hipR', ftR: 'knR' };

export const LOOKS = {
  hero: { skin: '#e7b58f', shirt: '#eef0f2', pants: '#1f2733', shoes: '#141414', hair: '#2b211b', hat: null, stripes: 1, sleeves: 'short',
    lid: .42, bags: .9, mouth: 'frown', brows: 'sad', stubble: true, belly: .2, height: 1, eyeSize: 1.15, lips: true },
  intern: { skin: '#f0c9a5', shirt: '#ffffff', pants: '#253a5e', shoes: '#22252b', hair: '#3a2416', hat: 'cadet', stripes: 0, sleeves: 'short',
    lid: 1, bags: 0, mouth: 'smile', brows: 'up', belly: 0, height: .97, eyeSize: 1.1, cheeks: true },
  captain: { skin: '#d9a07a', shirt: '#f4f4f4', pants: '#14213a', shoes: '#0d0d0d', hair: '#bdbdbd', hat: 'officer', stripes: 4, sleeves: 'long', jacket: '#14213a',
    lid: .75, bags: .4, mouth: 'flat', brows: 'angry', beard: '#cfcfcf', belly: .55, height: 1.03 },
  mate: { skin: '#e0ad86', shirt: '#f4f4f4', pants: '#1b2538', shoes: '#0d0d0d', hair: '#1a1a1a', hat: null, stripes: 3, sleeves: 'short',
    lid: .8, bags: .3, mouth: 'flat', brows: 'angry', mustache: '#1a1a1a', glasses: true, belly: .1, height: 1.06 },
  chief: { skin: '#cf9a74', shirt: '#2f4e7a', pants: '#2f4e7a', shoes: '#191919', hair: '#8a8a8a', hat: null, stripes: 0, sleeves: 'long', coverall: true,
    lid: .7, bags: .5, mouth: 'flat', brows: 'flat', mustache: '#9a9a9a', belly: .45, height: .98, dirt: true },
  cook: { skin: '#e3b48c', shirt: '#f7f7f2', pants: '#3a3a3a', shoes: '#222', hair: '#2a1d14', hat: 'chef', stripes: 0, sleeves: 'short', apron: '#e9e4da',
    lid: .8, bags: .2, mouth: 'smirk', brows: 'flat', mustache: '#2a1d14', belly: .9, height: .95 },
  bosun: { skin: '#c48a62', shirt: '#ff7a1f', pants: '#ff7a1f', shoes: '#2a2a2a', hair: '#1a1a1a', hat: 'helmet', stripes: 0, sleeves: 'long', coverall: true,
    lid: .85, bags: .2, mouth: 'smile', brows: 'flat', beard: '#1a1a1a', belly: .35, height: 1.04 },
  pilot: { skin: '#dcae8a', shirt: '#ffffff', pants: '#1b2538', shoes: '#0d0d0d', hair: '#6a6a6a', hat: null, stripes: 4, sleeves: 'long', jacket: '#ff5a1f',
    lid: .85, bags: .3, mouth: 'flat', brows: 'flat', belly: .2, height: 1.0, glasses: true },
  inspector: { skin: '#f2d2b8', shirt: '#dfe7ef', pants: '#2b2f38', shoes: '#111', hair: '#d8c08a', hat: null, stripes: 0, sleeves: 'long', jacket: '#2b2f38',
    lid: .9, bags: 0, mouth: 'flat', brows: 'angry', belly: 0, height: 1.08, glasses: true },
  stowaway: { skin: '#b98260', shirt: '#6b5a4a', pants: '#3b3430', shoes: '#2a2018', hair: '#1a1a1a', hat: null, stripes: 0, sleeves: 'long',
    lid: .8, bags: .8, mouth: 'flat', brows: 'sad', belly: 0, height: .92, beard: '#1a1a1a' },
};

const _c = new THREE.Color();
function part(geo, boneOrFn, color, m) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (m) g.applyMatrix4(m);
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const n = g.attributes.position.count;
  const col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
  _c.set(color).convertSRGBToLinear();
  for (let i = 0; i < n; i++) {
    col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b;
    const b = typeof boneOrFn === 'function' ? boneOrFn(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) : boneOrFn;
    si[i * 4] = BI[b]; sw[i * 4] = 1;
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  return g;
}
const mt = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) =>
  new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));

const SHARED = {};
const G = {
  sph: (w = 16, h = 12) => SHARED['s' + w + h] || (SHARED['s' + w + h] = new THREE.SphereGeometry(1, w, h)),
  cap: () => SHARED.cap || (SHARED.cap = new THREE.CapsuleGeometry(1, 1, 4, 10)),
  cyl: (s = 12) => SHARED['c' + s] || (SHARED['c' + s] = new THREE.CylinderGeometry(1, 1, 1, s)),
  box: () => SHARED.box || (SHARED.box = new THREE.BoxGeometry(1, 1, 1)),
};

let MAT = null;
export function makeCharacter(look) {
  const L = typeof look === 'string' ? LOOKS[look] : look;
  const hs = L.height || 1;
  // bind positions
  const P = {
    hips: [0, .92, 0], spine: [0, 1.0, 0], chest: [0, 1.22, 0], neck: [0, 1.44, 0], head: [0, 1.5, 0],
    lidL: [.085, 1.71, .165], lidR: [-.085, 1.71, .165], jaw: [0, 1.6, .1],
    shL: [.22, 1.4, 0], elL: [.25, 1.13, 0], haL: [.26, .9, .02], shR: [-.22, 1.4, 0], elR: [-.25, 1.13, 0], haR: [-.26, .9, .02],
    hipL: [.1, .9, 0], knL: [.1, .5, .01], ftL: [.1, .09, 0], hipR: [-.1, .9, 0], knR: [-.1, .5, .01], ftR: [-.1, .09, 0],
  };
  const parts = [];
  const add = (g, b, c, m) => parts.push(part(g, b, c, m));
  const bel = L.belly || 0;
  const torsoBone = (x, y) => y < 1.12 ? 'spine' : 'chest';
  // torso (lathe)
  const prof = [[.0, .86], [.165, .87], [.18 + bel * .05, 1.0], [.19 + bel * .07, 1.12], [.2 + bel * .02, 1.28], [.2, 1.38], [.15, 1.45], [.06, 1.48], [0, 1.48]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  const torso = new THREE.LatheGeometry(prof, 16);
  add(torso, torsoBone, L.coverall ? L.shirt : L.shirt, mt(0, 0, 0, 0, 0, 0, 1, 1, .74 + bel * .12));
  if (L.jacket) add(torso, torsoBone, L.jacket, mt(0, -.01, 0, 0, 0, 0, 1.06, 1.0, .8 + bel * .12));
  if (L.jacket) add(G.box(), 'chest', L.shirt, mt(0, 1.36, .145 + bel * .02, .25, 0, 0, .1, .16, .02));
  if (L.apron) add(G.box(), torsoBone, L.apron, mt(0, 1.02, .16 + bel * .1, -.08, 0, 0, .3, .5, .03));
  // belt + hips (pants)
  add(G.cyl(14), 'hips', L.pants, mt(0, .88, 0, 0, 0, 0, .175, .14, .14));
  if (!L.coverall) add(G.cyl(14), 'spine', '#1a1a1a', mt(0, .95, 0, 0, 0, 0, .182, .04, .145 + bel * .03));
  // buttons
  if (!L.coverall && !L.jacket) for (let i = 0; i < 4; i++) add(G.sph(6, 4), torsoBone, '#cfcfcf', mt(0, 1.0 + i * .1, .145 + bel * .06 * (i < 2 ? 1 : .5), 0, 0, 0, .012, .012, .008));
  // epaulettes
  if (L.stripes) for (const s of [1, -1]) {
    add(G.box(), 'chest', '#151c2b', mt(s * .14, 1.43, 0, 0, 0, s * -.15, .12, .025, .09));
    for (let i = 0; i < L.stripes; i++) add(G.box(), 'chest', '#e4b84a', mt(s * (.1 + i * .027), 1.447 - s * i * .004, 0, 0, 0, s * -.15, .012, .012, .092));
  }
  // neck + head
  add(G.cyl(10), 'neck', L.skin, mt(0, 1.47, 0, 0, 0, 0, .065, .1, .065));
  const headC = [0, 1.66, .01];
  add(G.sph(20, 16), 'head', L.skin, mt(headC[0], headC[1], headC[2], 0, 0, 0, .205, .2, .19));
  add(G.sph(16, 10), 'head', L.skin, mt(0, 1.57, .05, 0, 0, 0, .17, .1, .15)); // jaw/cheeks volume
  if (L.stubble) add(G.sph(16, 10), 'head', '#8f7a6a', mt(0, 1.56, .055, 0, 0, 0, .168, .095, .15));
  if (L.cheeks) for (const s of [1, -1]) add(G.sph(8, 6), 'head', '#f2a08a', mt(s * .12, 1.62, .15, 0, 0, 0, .035, .022, .01));
  // ears + nose
  for (const s of [1, -1]) add(G.sph(8, 6), 'head', L.skin, mt(s * .2, 1.66, 0, 0, 0, 0, .03, .05, .035));
  add(G.sph(10, 8), 'head', L.skin, mt(0, 1.64, .19, 0, 0, 0, .035, .04, .04));
  // eyes
  const es = L.eyeSize || 1;
  for (const s of [1, -1]) {
    const lid = s > 0 ? 'lidL' : 'lidR';
    add(G.sph(14, 10), 'head', '#f8f8f4', mt(s * .085, 1.71, .155, 0, 0, 0, .058 * es, .05 * es, .035));
    add(G.sph(10, 8), 'head', L.eyeCol || '#5a3e26', mt(s * .082, 1.705, .186, 0, 0, 0, .028 * es, .028 * es, .01));
    add(G.sph(8, 6), 'head', '#0a0a0a', mt(s * .082, 1.705, .193, 0, 0, 0, .014 * es, .014 * es, .006));
    add(G.sph(6, 4), 'head', '#ffffff', mt(s * .074, 1.715, .198, 0, 0, 0, .006 * es, .006 * es, .003));
    // eyelid: upper half sphere slightly bigger than the eye, pivoting at lid bone (scaled in y)
    add(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), lid, L.skin, mt(s * .085, 1.71, .157, 0, 0, 0, .064 * es, .06 * es, .042));
    if (L.bags) add(new THREE.TorusGeometry(1, .22, 4, 12, Math.PI), 'head', '#7a4a52', mt(s * .085, 1.677, .17, 0, 0, Math.PI, .05 * es, .02, .02));
    // brows
    const br = L.brows === 'sad' ? -s * .35 : L.brows === 'angry' ? s * .35 : L.brows === 'up' ? -s * .1 : 0;
    add(G.box(), 'head', L.hair, mt(s * .088, 1.775 + (L.brows === 'up' ? .012 : 0), .182, 0, 0, br, .07, .016, .02));
  }
  if (L.glasses) for (const s of [1, -1]) add(new THREE.TorusGeometry(1, .12, 4, 14), 'head', '#202020', mt(s * .085, 1.71, .2, 0, 0, 0, .055, .05, .05));
  // mouth
  const mouthCol = L.lips ? '#a8545a' : '#5a2a2a';
  if (L.mouth === 'smile') add(new THREE.TorusGeometry(1, .18, 5, 12, Math.PI), 'jaw', mouthCol, mt(0, 1.6, .175, 0, 0, Math.PI, .06, .035, .03));
  else if (L.mouth === 'frown') { add(new THREE.TorusGeometry(1, .2, 5, 12, Math.PI), 'jaw', mouthCol, mt(0, 1.565, .178, 0, 0, 0, .07, .022, .03)); }
  else if (L.mouth === 'smirk') add(new THREE.TorusGeometry(1, .18, 5, 12, Math.PI * .8), 'jaw', mouthCol, mt(.01, 1.6, .175, 0, 0, Math.PI * 1.1, .06, .03, .03));
  else add(G.box(), 'jaw', mouthCol, mt(0, 1.585, .182, 0, 0, 0, .07, .012, .02));
  if (L.mustache) add(G.sph(10, 6), 'head', L.mustache, mt(0, 1.608, .188, 0, 0, 0, .075, .02, .025));
  if (L.beard) add(G.sph(14, 10), 'head', L.beard, mt(0, 1.55, .07, 0, 0, 0, .175, .11, .155));
  // hair
  add(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * .55), 'head', L.hair, mt(0, 1.68, -.005, -.2, 0, 0, .214, .2, .2));
  // hats
  if (L.hat === 'officer' || L.hat === 'cadet') {
    add(G.cyl(18), 'head', '#14213a', mt(0, 1.83, 0, -.1, 0, 0, .2, .06, .2));
    add(G.cyl(18), 'head', L.hat === 'cadet' ? '#ffffff' : '#f4f4f4', mt(0, 1.88, -.01, -.1, 0, 0, .24, .05, .24));
    add(G.cyl(14), 'head', '#0b0b0b', mt(0, 1.81, .15, -.45, 0, 0, .14, .012, .09));
    add(G.box(), 'head', '#e4b84a', mt(0, 1.84, .19, -.1, 0, 0, .07, .03, .01));
  } else if (L.hat === 'chef') {
    add(G.cyl(14), 'head', '#ffffff', mt(0, 1.86, 0, 0, 0, 0, .19, .14, .19));
    add(G.sph(14, 10), 'head', '#ffffff', mt(0, 1.97, 0, 0, 0, 0, .24, .12, .24));
  } else if (L.hat === 'helmet') {
    add(new THREE.SphereGeometry(1, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), 'head', '#ffffff', mt(0, 1.76, 0, 0, 0, 0, .23, .17, .24));
    add(G.cyl(16), 'head', '#ffffff', mt(0, 1.76, .02, 0, 0, 0, .25, .015, .27));
  }
  // arms
  for (const s of [1, -1]) {
    const sh = s > 0 ? 'shL' : 'shR', el = s > 0 ? 'elL' : 'elR', ha = s > 0 ? 'haL' : 'haR';
    const x = s * .245;
    add(G.cap(), sh, L.jacket || L.shirt, mt(x, 1.27, 0, 0, 0, 0, .062, .13, .062));
    add(G.cap(), el, L.sleeves === 'long' ? (L.jacket || L.shirt) : L.skin, mt(x + s * .008, 1.01, .01, 0, 0, 0, .052, .11, .052));
    if (L.sleeves === 'long' && L.jacket && L.stripes) for (let i = 0; i < L.stripes; i++) add(G.cyl(10), el, '#e4b84a', mt(x + s * .008, .93 + i * .02, .01, 0, 0, 0, .056, .008, .056));
    add(G.sph(10, 8), ha, L.skin, mt(x + s * .01, .86, .02, 0, 0, 0, .05, .06, .04));
  }
  // legs
  for (const s of [1, -1]) {
    const hp = s > 0 ? 'hipL' : 'hipR', kn = s > 0 ? 'knL' : 'knR', ft = s > 0 ? 'ftL' : 'ftR';
    add(G.cap(), hp, L.pants, mt(s * .1, .7, 0, 0, 0, 0, .085, .24, .088));
    add(G.cap(), kn, L.pants, mt(s * .1, .3, 0, 0, 0, 0, .07, .24, .075));
    add(G.sph(10, 8), ft, L.shoes, mt(s * .1, .05, .05, 0, 0, 0, .075, .055, .13));
  }
  if (L.dirt) add(G.sph(6, 4), 'chest', '#1a1a1a', mt(.08, 1.2, .15, 0, 0, 0, .04, .03, .01));

  const geo = mergeGeometries(parts, false);
  geo.scale(1, hs, 1);
  geo.computeVertexNormals();
  if (!MAT) MAT = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .62, metalness: 0 });

  // skeleton
  const bones = BONES.map(n => { const b = new THREE.Bone(); b.name = n; return b; });
  BONES.forEach((n, i) => {
    const p = P[n], par = PARENT[n];
    if (par) { const pp = P[par]; bones[i].position.set(p[0] - pp[0], (p[1] - pp[1]) * hs, p[2] - pp[2]); bones[BI[par]].add(bones[i]); }
    else bones[i].position.set(p[0], p[1] * hs, p[2]);
  });
  const mesh = new THREE.SkinnedMesh(geo, MAT);
  mesh.add(bones[0]);
  mesh.bind(new THREE.Skeleton(bones));
  mesh.castShadow = true; mesh.receiveShadow = true; mesh.frustumCulled = false;
  const root = new THREE.Group(); root.add(mesh);
  const B = Object.fromEntries(BONES.map((n, i) => [n, bones[i]]));
  return new Character(root, B, L, hs);
}

export class Character {
  constructor(root, B, L, hs) {
    this.root = root; this.b = B; this.look = L; this.hs = hs;
    this.t = Math.random() * 10; this.walk = 0; this.phase = 0; this.blinkT = 2; this.blink = 0;
    this.lid = L.lid; this.lidTarget = L.lid; this.talk = 0; this.anim = 'idle'; this.animT = 0;
    this.headLook = 0; this.bob = 0; this.held = null;
    this.basePos = {}; for (const k in B) this.basePos[k] = B[k].position.clone();
  }
  hold(obj) { if (this.held) this.b.haR.remove(this.held); this.held = obj; if (obj) this.b.haR.add(obj); }
  headTop(v) { return this.root.localToWorld(v.set(0, 2.05 * this.hs, 0)); }
  play(anim) { if (this.anim !== anim) { this.anim = anim; this.animT = 0; } }
  // speed: 0..1 walking, >1 running
  update(dt, speed = 0) {
    const B = this.b; this.t += dt; this.animT += dt;
    this.walk += (Math.min(speed, 1.6) - this.walk) * Math.min(1, dt * 10);
    const w = this.walk; this.phase += dt * (5 + w * 4.5) * (w > .05 ? 1 : 0);
    const s = Math.sin(this.phase), c = Math.cos(this.phase);
    // reset
    for (const k of ['spine', 'chest', 'neck', 'head', 'shL', 'elL', 'shR', 'elR', 'hipL', 'knL', 'hipR', 'knR', 'ftL', 'ftR', 'haL', 'haR', 'jaw', 'hips'])
      B[k].rotation.set(0, 0, 0);
    B.hips.position.copy(this.basePos.hips);
    const breath = Math.sin(this.t * 1.6) * .02;
    B.chest.rotation.x = breath; B.shL.rotation.z = .08; B.shR.rotation.z = -.08;
    // walk cycle
    if (w > .02) {
      const a = .55 * Math.min(w, 1.2);
      B.hipL.rotation.x = s * a; B.hipR.rotation.x = -s * a;
      B.knL.rotation.x = Math.max(0, -c) * a * 1.4; B.knR.rotation.x = Math.max(0, c) * a * 1.4;
      B.ftL.rotation.x = -s * a * .3; B.ftR.rotation.x = s * a * .3;
      B.shL.rotation.x = -s * a * .8; B.shR.rotation.x = s * a * .8;
      B.elL.rotation.x = -.3 - Math.max(0, s) * .4 * w; B.elR.rotation.x = -.3 - Math.max(0, -s) * .4 * w;
      B.hips.position.y = this.basePos.hips.y + Math.abs(c) * .035 * w - .02 * w;
      B.hips.rotation.y = s * .08 * w; B.chest.rotation.y = -s * .12 * w;
      B.spine.rotation.x = .06 * w + (w > 1.1 ? .12 : 0);
    }
    // tired slouch for low-lid characters
    if (this.look.lid < .6) { B.spine.rotation.x += .1; B.neck.rotation.x += .14; B.shL.rotation.z += .04; B.shR.rotation.z -= .04; }
    // action animations
    const at = this.animT, k = Math.sin(at * 9), k2 = Math.sin(at * 5);
    switch (this.anim) {
      case 'hammer': B.shR.rotation.x = -2.2 + Math.max(0, k) * 1.6; B.elR.rotation.x = -.6; B.spine.rotation.x += .25; break;
      case 'scrub': B.shR.rotation.x = -.9; B.shL.rotation.x = -.9; B.elR.rotation.x = -.6; B.elL.rotation.x = -.6; B.chest.rotation.y = k2 * .35; B.spine.rotation.x += .45; break;
      case 'write': B.shR.rotation.x = -.8; B.elR.rotation.x = -1.2; B.haR.rotation.z = k * .3; B.neck.rotation.x += .4; B.shL.rotation.x = -.5; B.elL.rotation.x = -1.1; break;
      case 'helm': B.shR.rotation.x = -1.2; B.shL.rotation.x = -1.2; B.elR.rotation.x = -.4; B.elL.rotation.x = -.4; B.chest.rotation.y = Math.sin(at * 1.3) * .2; break;
      case 'pull': B.shR.rotation.x = -1.4 + Math.max(0, k2) * .8; B.shL.rotation.x = -1.4 + Math.max(0, k2) * .8; B.spine.rotation.x -= .15 * k2; break;
      case 'talk': B.shR.rotation.x = -.5 + Math.sin(at * 3) * .25; B.elR.rotation.x = -.9; B.shR.rotation.z = -.3; B.head.rotation.z = Math.sin(at * 2) * .06; break;
      case 'yawn': { const y = Math.sin(Math.min(1, at / 2.4) * Math.PI); B.shR.rotation.x = -2.6 * y; B.shL.rotation.x = -2.6 * y; B.elR.rotation.x = -.6 * y; B.elL.rotation.x = -.6 * y; B.head.rotation.x = -.35 * y; B.jaw.rotation.x = .4 * y; B.spine.rotation.x -= .15 * y; if (at > 2.4) this.play('idle'); break; }
      case 'cheer': B.shR.rotation.x = -2.8 + Math.sin(at * 8) * .2; B.shL.rotation.x = -2.8 - Math.sin(at * 8) * .2; B.hips.position.y += Math.abs(Math.sin(at * 6)) * .06; break;
      case 'facepalm': B.shR.rotation.x = -1.9; B.elR.rotation.x = -1.7; B.shR.rotation.z = .4; B.head.rotation.x = .3; break;
      case 'lie': B.hips.rotation.x = -Math.PI / 2; B.hips.position.y = 1.0; B.shL.rotation.z = .2; B.shR.rotation.z = -.2; B.head.rotation.x = .1; break;
      case 'sit': B.hipL.rotation.x = -1.5; B.hipR.rotation.x = -1.5; B.knL.rotation.x = 1.5; B.knR.rotation.x = 1.5; B.hips.position.y = this.basePos.hips.y - .42; break;
      case 'salute': B.shR.rotation.x = -2.2; B.shR.rotation.z = -.8; B.elR.rotation.x = -1.9; break;
      case 'point': B.shR.rotation.x = -1.5; B.elR.rotation.x = -.1; break;
      case 'swim': B.hips.rotation.x = -1.1; B.shR.rotation.x = -2.6 + Math.sin(at * 6) * .8; B.shL.rotation.x = -2.6 - Math.sin(at * 6) * .8; B.hipL.rotation.x = Math.sin(at * 9) * .3; B.hipR.rotation.x = -Math.sin(at * 9) * .3; break;
    }
    // talking jaw
    if (this.talk > 0) { this.talk -= dt; B.jaw.rotation.x = Math.max(0, Math.sin(this.t * 18)) * .25; }
    // blinking + lids
    this.blinkT -= dt;
    if (this.blinkT < 0) { this.blink = .14; this.blinkT = 2 + Math.random() * 4 * (this.look.lid < .6 ? .6 : 1); }
    if (this.blink > 0) this.blink -= dt;
    this.lid += (this.lidTarget - this.lid) * Math.min(1, dt * 6);
    const open = this.blink > 0 ? 0.05 : this.lid;
    // lid = upper hemisphere around the eye: rotated back it hides behind, rotated forward it covers the eye.
    const th = THREE.MathUtils.lerp(1.45, -1.1, open);
    B.lidL.rotation.x = th; B.lidR.rotation.x = th;
    B.head.rotation.y += this.headLook;
  }
}
