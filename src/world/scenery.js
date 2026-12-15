// Distant land, port cities with landmarks, canal banks and passing ships. Rebuilt when the region changes.
import * as THREE from 'three';
import { canvas, tex, rnd, rr } from './tex.js';

const std = (o) => new THREE.MeshStandardMaterial(o);
let WIN_TEX = null;
function windowsTex() {
  if (WIN_TEX) return WIN_TEX;
  const c = canvas(128, 256, (g, w, h) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
    for (let y = 4; y < h; y += 10) for (let x = 4; x < w; x += 9) if (rnd() < .42) { g.fillStyle = `rgba(255,${200 + rr(0, 40) | 0},${120 + rr(0, 80) | 0},${rr(.5, 1)})`; g.fillRect(x, y, 5, 6); }
  });
  WIN_TEX = tex(c, 1, 1); return WIN_TEX;
}

export class Scenery {
  constructor(scene, tier) {
    this.scene = scene; this.tier = tier;
    this.root = new THREE.Group(); scene.add(this.root);
    this.ships = new THREE.Group(); scene.add(this.ships);
    this.region = null; this.lights = []; this.beams = [];
    this.cityMat = std({ color: 0x8a8f96, roughness: .9, emissive: new THREE.Color(0xffd08a), emissiveMap: windowsTex(), emissiveIntensity: 0 });
    this.hillMat = std({ color: 0x4a5a3e, roughness: 1, flatShading: true, side: THREE.DoubleSide });
    this.rockMat = std({ color: 0x8b8478, roughness: 1, flatShading: true });
    this.whiteMat = std({ color: 0xe8e6e0, roughness: .7 });
    this.craneMat = std({ color: 0xc0392b, roughness: .6 });
    this.blueMat = std({ color: 0x3a6ea5, roughness: .6 });
    this.lampMat = new THREE.MeshBasicMaterial({ color: 0xffe0a0, toneMapped: false });
    this.makeTraffic();
  }
  setRegion(id, R) {
    if (this.region === id) return;
    this.region = id;
    this.root.clear(); this.beams = [];
    if (!R || R.land === 'none') return;
    if (R.land === 'canal') { this.canal(); return; }
    const sides = R.land === 'both' ? [1, -1] : R.land === 'left' ? [-1] : R.land === 'right' ? [1] : [rnd() < .5 ? 1 : -1];
    for (const s of sides) this.coast(s, R.dist, R.land === 'far', R);
    if (R.landmark) this.landmark(R.landmark, sides[0], R.dist);
  }
  coast(s, dist, far, R) {
    // hills: a long strip with noisy ridge
    const segs = 80, len = 2400, depth = 260, g = new THREE.PlaneGeometry(len, depth, segs, 6);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), t = (y + depth / 2) / depth;
      const ridge = (Math.sin(x * .004 + s) * .5 + .5) * 60 + (Math.sin(x * .013) * .5 + .5) * 30 + Math.sin(x * .05) * 6;
      p.setZ(i, t * ridge * (far ? 1.6 : 1));
    }
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, this.hillMat);
    m.rotation.x = -Math.PI / 2; m.position.set(0, -2, s * (dist + depth / 2));
    if (s > 0) m.scale.y = -1;
    this.root.add(m);
    if (far) return;
    // city blocks (instanced)
    const N = this.tier === 0 ? 140 : 320;
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), this.cityMat, N);
    const o = new THREE.Object3D();
    for (let i = 0; i < N; i++) {
      const x = rr(-500, 500), zz = rr(10, 140), h = rr(6, 34) * (Math.abs(x) < 150 ? 1.5 : 1);
      o.position.set(x, h / 2 - 1, s * (dist + zz)); o.scale.set(rr(8, 22), h, rr(8, 20)); o.rotation.y = rr(-.2, .2); o.updateMatrix();
      im.setMatrixAt(i, o.matrix);
    }
    this.root.add(im);
    // quay + container cranes for ports
    if (R.port) {
      const quay = new THREE.Mesh(new THREE.BoxGeometry(900, 4, 30), std({ color: 0x77736c, roughness: .9 }));
      quay.position.set(0, 0, s * (dist - 10)); this.root.add(quay);
      for (let i = 0; i < 6; i++) this.portCrane(-260 + i * 95, s * (dist - 18), s);
      const stacks = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 2.6, 2.4), std({ color: 0xffffff, roughness: .7 }), 160);
      const cols = [0xb03a2e, 0x1f618d, 0x117a65, 0xd4ac0d, 0x7d3c98, 0xa04000, 0x5d6d7e];
      for (let i = 0; i < 160; i++) {
        o.position.set(rr(-420, 420), 3.3 + Math.floor(rr(0, 4)) * 2.6, s * (dist + rr(0, 20))); o.scale.set(1, 1, 1); o.rotation.y = 0; o.updateMatrix();
        stacks.setMatrixAt(i, o.matrix); stacks.setColorAt(i, new THREE.Color(cols[i % cols.length]));
      }
      this.root.add(stacks);
    }
    if (R.port && !R.speed) this.berth(s, R);
    // lighthouse with sweeping beam
    const lh = new THREE.Group(); lh.position.set(rr(-300, 300), 0, s * (dist - 6));
    const tw = new THREE.Mesh(new THREE.CylinderGeometry(2, 3, 22, 12), this.whiteMat); tw.position.y = 11; lh.add(tw);
    const band = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.5, 4, 12), this.craneMat); band.position.y = 14; lh.add(band);
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.4, 10, 8), this.lampMat); lamp.position.y = 23; lh.add(lamp);
    const beam = new THREE.Mesh(new THREE.ConeGeometry(6, 90, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xfff0c0, transparent: true, opacity: .08, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    beam.geometry.translate(0, -45, 0); beam.rotation.z = Math.PI / 2;
    const piv = new THREE.Group(); piv.position.y = 23; piv.add(beam); lh.add(piv);
    this.beams.push(piv); this.root.add(lh);
  }
  // the quay we are moored to: right alongside the port side
  berth(s, R) {
    const concrete = std({ color: 0x8a867d, roughness: .95 }), edge = std({ color: 0xd8c25a, roughness: .7 });
    const rubber = std({ color: 0x1b1b1b, roughness: .9 }), steel = std({ color: 0x3a3f45, roughness: .6, metalness: .5 });
    const z0 = s * 12.6, add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.receiveShadow = true; m.castShadow = this.tier > 0; this.root.add(m); return m; };
    add(new THREE.BoxGeometry(700, 10, 60), concrete, 0, -1.5, z0 + s * 30);
    add(new THREE.BoxGeometry(700, .25, .5), edge, 0, 3.6, z0 + s * .6);
    // fenders + bollards
    for (let x = -90; x <= 90; x += 12) add(new THREE.CylinderGeometry(.9, .9, 2.4, 10), rubber, x, 1.2, z0 - s * .2).rotation.z = Math.PI / 2;
    for (const x of [-78, -55, 40, 66]) { add(new THREE.CylinderGeometry(.35, .45, .9, 10), steel, x, 3.95, z0 + s * 1.6); add(new THREE.CylinderGeometry(.55, .55, .14, 10), steel, x, 4.45, z0 + s * 1.6); }
    // mooring lines from the ship to the bollards
    const rope = new THREE.LineBasicMaterial({ color: 0x2a2418 });
    for (const [sx, bx] of [[-66, -78], [-60, -55], [52, 40], [60, 66]]) {
      const gl = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(sx, 7.6, s * 10.6), new THREE.Vector3((sx + bx) / 2, 4.6, s * 11.8), new THREE.Vector3(bx, 4.3, z0 + s * 1.6)]);
      this.root.add(new THREE.Line(gl, rope));
    }
    // container stacks, a reach stacker, lamp masts, a warehouse
    const cols = [0xb03a2e, 0x1f618d, 0x117a65, 0xd4ac0d, 0x7d3c98, 0xa04000, 0x5d6d7e];
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(6, 2.6, 2.4), std({ color: 0xffffff, roughness: .7 }), 90), o = new THREE.Object3D();
    for (let i = 0; i < 90; i++) {
      const bay = Math.floor(i / 15), slot = i % 15;
      o.position.set(-70 + bay * 26 + (slot % 3) * 6.2, 4.8 + Math.floor(slot / 3) % 3 * 2.6, z0 + s * (16 + Math.floor(slot / 9) * 2.5)); o.updateMatrix();
      im.setMatrixAt(i, o.matrix); im.setColorAt(i, new THREE.Color(cols[(i * 7 + bay) % cols.length]));
    }
    im.castShadow = this.tier > 0; im.receiveShadow = true; this.root.add(im);
    const shed = std({ color: 0x5e6f7d, roughness: .8 });
    add(new THREE.BoxGeometry(80, 12, 22), shed, -20, 9.5, z0 + s * 38);
    add(new THREE.BoxGeometry(82, 1, 24), steel, -20, 16, z0 + s * 38);
    for (const x of [-95, -30, 35, 95]) {
      add(new THREE.CylinderGeometry(.25, .35, 22, 8), steel, x, 14.5, z0 + s * 8);
      const lamp = add(new THREE.BoxGeometry(2.4, .6, 1), this.lampMat, x, 25.6, z0 + s * 8); lamp.castShadow = false;
    }
    this.portCrane(-20, z0 + s * 9, s);
    this.portCrane(30, z0 + s * 9, s);
  }
  portCrane(x, z, s) {
    const g = new THREE.Group(); g.position.set(x, 2, z);
    for (const dx of [-6, 6]) for (const dz of [-5, 5]) { const l = new THREE.Mesh(new THREE.BoxGeometry(1.2, 34, 1.2), this.craneMat); l.position.set(dx, 17, dz); g.add(l); }
    const top = new THREE.Mesh(new THREE.BoxGeometry(14, 4, 12), this.craneMat); top.position.y = 34; g.add(top);
    const boom = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.4, 70), this.craneMat); boom.position.set(0, 38, -s * 22); g.add(boom);
    const l = new THREE.Mesh(new THREE.SphereGeometry(.6, 6, 4), this.lampMat); l.position.set(0, 40, -s * 55); g.add(l);
    this.root.add(g);
  }
  canal() {
    for (const s of [1, -1]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(3000, 6, 200), std({ color: 0x4f7a3a, roughness: 1 }));
      bank.position.set(0, -1.5, s * 130); this.root.add(bank);
      const trees = new THREE.InstancedMesh(new THREE.ConeGeometry(3, 12, 7), std({ color: 0x2f5a2a, roughness: 1, flatShading: true }), 220);
      const o = new THREE.Object3D();
      for (let i = 0; i < 220; i++) { o.position.set(rr(-1400, 1400), 7, s * rr(40, 120)); const k = rr(.7, 1.4); o.scale.set(k, k, k); o.updateMatrix(); trees.setMatrixAt(i, o.matrix); }
      this.root.add(trees);
    }
    // Rendsburg-ish high bridge
    const br = new THREE.Group(); br.position.set(350, 0, 0);
    const deck = new THREE.Mesh(new THREE.BoxGeometry(14, 3, 300), this.blueMat); deck.position.y = 42; br.add(deck);
    for (const z of [-60, 60]) { const p = new THREE.Mesh(new THREE.BoxGeometry(8, 42, 8), this.blueMat); p.position.set(0, 21, z); br.add(p); }
    this.root.add(br);
  }
  landmark(id, s, dist) {
    const g = new THREE.Group(); const z = s * (dist + 30); g.position.set(-80, 0, z);
    const W = this.whiteMat;
    const add = (geo, mat, x, y, zz, sx = 1, sy = 1, sz = 1) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, zz); m.scale.set(sx, sy, sz); g.add(m); return m; };
    switch (id) {
      case 'istanbul': // mosque silhouette
        add(new THREE.SphereGeometry(18, 18, 10, 0, 6.3, 0, Math.PI / 2), std({ color: 0x8a8f96, roughness: .8 }), 0, 24, 0);
        add(new THREE.BoxGeometry(44, 24, 40), std({ color: 0xb8b0a0, roughness: .9 }), 0, 12, 0);
        for (const x of [-30, 30]) for (const zz of [-26, 26]) { add(new THREE.CylinderGeometry(1.6, 1.9, 62, 8), W, x, 31, zz); add(new THREE.ConeGeometry(2, 8, 8), std({ color: 0x5a6068 }), x, 66, zz); }
        break;
      case 'canakkale': { // 1915 bridge spans the strait (along z) + monument on shore
        const red = std({ color: 0xc0392b, roughness: .6 }), cz = -z;
        for (const dz of [-230, 230]) { add(new THREE.BoxGeometry(9, 170, 9), red, 300, 85, cz + dz); add(new THREE.BoxGeometry(9, 4, 30), red, 300, 150, cz + dz); }
        add(new THREE.BoxGeometry(12, 4, 1100), red, 300, 72, cz);
        const pts = [-560, -230, 0, 230, 560].map((zz, i) => new THREE.Vector3(300, [72, 168, 84, 168, 72][i], cz + zz));
        for (const off of [-5, 5]) { const c = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, .8, 4), red); c.position.x = off; g.add(c); }
        add(new THREE.BoxGeometry(14, 40, 14), std({ color: 0x9a9690 }), 120, 20, 20);
        add(new THREE.BoxGeometry(28, 4, 28), std({ color: 0x9a9690 }), 120, 42, 20);
        break; }
      case 'piraeus': add(new THREE.CylinderGeometry(50, 70, 40, 10), this.rockMat, 60, 18, 120); add(new THREE.BoxGeometry(40, 10, 18), W, 60, 44, 120);
        for (let i = 0; i < 8; i++) add(new THREE.CylinderGeometry(1.6, 1.6, 14, 8), W, 44 + i * 4.5, 44, 112);
        break;
      case 'genoa': add(new THREE.BoxGeometry(8, 70, 8), std({ color: 0xd9d2c0 }), 40, 35, -20); add(new THREE.BoxGeometry(11, 10, 11), std({ color: 0xd9d2c0 }), 40, 75, -20);
        add(new THREE.SphereGeometry(3, 10, 8), this.lampMat, 40, 82, -20); break;
      case 'barcelona': for (let i = 0; i < 4; i++) add(new THREE.ConeGeometry(4, 90 + i * 8, 10), std({ color: 0xc9b08a, roughness: .9 }), i * 9, 45 + i * 4, 60); break;
      case 'gibraltar': add(new THREE.ConeGeometry(200, 420, 6), this.rockMat, 200, 160, s * 40).rotation.z = .5; break;
      case 'dover': add(new THREE.BoxGeometry(1400, 70, 60), std({ color: 0xf0ede4, roughness: 1 }), 0, 30, 0); break;
      case 'rotterdam': { // white harp bridge
        add(new THREE.BoxGeometry(8, 140, 8), W, 0, 70, 0).rotation.z = -.15;
        add(new THREE.BoxGeometry(260, 4, 18), std({ color: 0x9aa4ac }), 40, 14, 0);
        for (let i = 0; i < 9; i++) { const k = add(new THREE.BoxGeometry(.6, 1, .6), W, 0, 0, 0); const a = new THREE.Vector3(-10 + 0, 130 - i * 10, 0), b = new THREE.Vector3(20 + i * 14, 16, 0); k.position.copy(a).add(b).multiplyScalar(.5); k.scale.y = a.distanceTo(b); k.lookAt(b); k.rotateX(Math.PI / 2); }
        for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(24, 80 + i * 22, 24), this.cityMat, -120 - i * 36, 40 + i * 11, 40);
        break; }
      case 'hamburg': { const hall = add(new THREE.BoxGeometry(110, 36, 40), std({ color: 0x6b4a3a }), 0, 18, 0);
        const glass = add(new THREE.CylinderGeometry(40, 55, 40, 6, 1), std({ color: 0x9fc4dd, roughness: .1, metalness: .6 }), 0, 56, 0); glass.scale.set(1.4, 1, .7);
        for (let i = 0; i < 5; i++) add(new THREE.ConeGeometry(14, 22, 6), std({ color: 0xdfe8ee, roughness: .3 }), -40 + i * 20, 82 + Math.sin(i) * 6, 0);
        void hall; break; }
      case 'antwerp': add(new THREE.BoxGeometry(30, 60, 50), std({ color: 0xb8a890 }), 0, 30, 0); add(new THREE.BoxGeometry(16, 60, 16), std({ color: 0xb8a890 }), 0, 90, 10);
        add(new THREE.ConeGeometry(9, 50, 8), std({ color: 0xb8a890 }), 0, 145, 10); break;
    }
    this.root.add(g);
  }
  makeTraffic() {
    this.traffic = [];
    const hullM = std({ color: 0x2a2f36, roughness: .7 }), boxM = std({ color: 0xd8d4c8, roughness: .7 });
    const cols = [0xb03a2e, 0x1f618d, 0x117a65, 0xd4ac0d];
    for (let i = 0; i < 3; i++) {
      const g = new THREE.Group();
      const h = new THREE.Mesh(new THREE.BoxGeometry(160, 12, 28), hullM); h.position.y = 2; g.add(h);
      const bow = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, 12, 3), hullM); bow.position.set(80, 2, 0); bow.rotation.y = Math.PI / 6; bow.scale.set(1.3, 1, 1); g.add(bow);
      const house = new THREE.Mesh(new THREE.BoxGeometry(16, 22, 24), boxM); house.position.set(-62, 19, 0); g.add(house);
      if (i !== 1) for (let k = 0; k < 7; k++) { const c = new THREE.Mesh(new THREE.BoxGeometry(14, 8 + (k % 3) * 2.6, 26), std({ color: cols[(k + i) % 4], roughness: .7 })); c.position.set(-40 + k * 16, 12, 0); g.add(c); }
      for (const [x, y, z, col] of [[-62, 32, 0, 0xffffff], [70, 12, 14, 0x2aff5a], [70, 12, -14, 0xff2a2a]]) {
        const l = new THREE.Mesh(new THREE.SphereGeometry(1.1, 6, 4), new THREE.MeshBasicMaterial({ color: col, toneMapped: false })); l.position.set(x, y, z); g.add(l);
      }
      g.userData = { lane: [-260, 300, -420][i], v: [9, -7, 11][i], x: rr(-800, 800) };
      g.visible = false; this.ships.add(g); this.traffic.push(g);
    }
  }
  update(dt, t, ctx) {
    const { night, speed, sea, traffic, waveH } = ctx;
    this.cityMat.emissiveIntensity = night * 1.6;
    for (const b of this.beams) b.rotation.y = t * .9;
    // land appears to slide astern as we steam ahead
    this.root.position.x -= speed * dt;
    if (this.root.position.x < -900) this.root.position.x += 1800;
    for (const s of this.traffic) {
      const u = s.userData; s.visible = traffic;
      if (!traffic) continue;
      u.x += (u.v - speed) * dt;
      if (u.x < -1300) u.x = 1300; if (u.x > 1300) u.x = -1300;
      s.position.set(u.x, waveH(u.x, u.lane) - 4, u.lane);
      s.rotation.y = u.v < 0 ? Math.PI : 0;
      s.rotation.z = Math.sin(t * .4 + u.lane) * .01 * (1 + sea * 3);
    }
  }
}
