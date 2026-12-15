// M/V ÇİLE: old dry-cargo ship. Procedural, batched geometry + navigation data.
import * as THREE from 'three';
import { Builder, BOX } from './builder.js';
import { HULL, halfBeam } from './hull.js';
import * as T from './tex.js';

const std = (o) => new THREE.MeshStandardMaterial(o);

export function buildShip(tier) {
  const ship = new THREE.Group(); ship.name = 'ship';
  const groups = {};
  for (const n of ['main', 'aftDeck', 'accomMain', 'mainWalls', 'accomUpper', 'bridge', 'bridgeWalls', 'bridgeRoof', 'engine', 'fcsle', 'intern']) {
    groups[n] = new THREE.Group(); groups[n].name = n; ship.add(groups[n]);
  }
  const B = new Builder();
  const M = makeMaterials();

  // ---------------- hull ----------------
  const L = HULL.bowX - HULL.sternX;
  const hullTex = T.hullTex(L, 4, HULL.keelY, HULL.waterY, HULL.sternX, 'ÇİLE');
  const hullMat = std({ map: hullTex, roughness: .72, metalness: .18, side: THREE.DoubleSide });
  const sheer = x => x > 52 ? THREE.MathUtils.smoothstep(x, 52, 57) * HULL.fcsleY : 0;
  const bulw = x => (x > 50 || x < -60) ? 1.15 : .35;
  const keel = x => {
    let k = HULL.keelY;
    if (x > 58) k = THREE.MathUtils.lerp(HULL.keelY, -2.5, Math.pow((x - 58) / (HULL.bowX - 58), 1.6));
    if (x < -60) k = THREE.MathUtils.lerp(HULL.keelY, -4.2, Math.pow((-60 - x) / (-60 - HULL.sternX), 1.3));
    return k;
  };
  const nExp = x => { const e = x > 40 ? (x - 40) / 32 : x < -56 ? (-56 - x) / 14 : 0; return THREE.MathUtils.lerp(9, 2.2, Math.min(1, e)); };
  const NS = 90, NP = 16;
  for (const side of [1, -1]) {
    const pos = [], uv = [], idx = [];
    for (let i = 0; i <= NS; i++) {
      const t = i / NS, x = HULL.sternX + L * (t < .5 ? .5 * Math.pow(t * 2, 1.25) : 1 - .5 * Math.pow((1 - t) * 2, 1.4));
      const top = sheer(x) + bulw(x), k = keel(x), b = halfBeam(x), n = nExp(x);
      for (let j = 0; j <= NP; j++) {
        const th = j / NP * Math.PI / 2;
        const z = b * Math.pow(Math.cos(th), 2 / n), y = top - (top - k) * Math.pow(Math.sin(th), 2 / n);
        pos.push(x, y, z * side);
        uv.push(side > 0 ? (x - HULL.sternX) / L : 1 - (x - HULL.sternX) / L, (side > 0 ? .5 : 0) + .5 * (y - HULL.keelY) / (4 - HULL.keelY));
      }
    }
    for (let i = 0; i < NS; i++) for (let j = 0; j < NP; j++) {
      const a = i * (NP + 1) + j, b = a + NP + 1;
      if (side > 0) idx.push(a, a + 1, b, b, a + 1, b + 1); else idx.push(a, b, a + 1, b, b + 1, a + 1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    const m = new THREE.Mesh(g, hullMat); m.castShadow = true; m.receiveShadow = true;
    groups.main.add(m);
  }
  // transom
  {
    const x = HULL.sternX, top = bulw(x), k = keel(x), b = halfBeam(x), n = nExp(x);
    const s = new THREE.Shape();
    for (let j = 0; j <= NP; j++) { const th = j / NP * Math.PI / 2; s.lineTo(b * Math.pow(Math.cos(th), 2 / n), top - (top - k) * Math.pow(Math.sin(th), 2 / n)); }
    for (let j = NP; j >= 0; j--) { const th = j / NP * Math.PI / 2; s.lineTo(-b * Math.pow(Math.cos(th), 2 / n), top - (top - k) * Math.pow(Math.sin(th), 2 / n)); }
    const g = new THREE.ShapeGeometry(s); g.rotateY(-Math.PI / 2);
    const st = T.sternTex('ÇİLE');
    const uvs = g.attributes.uv, p = g.attributes.position;
    for (let i = 0; i < p.count; i++) uvs.setXY(i, .5 - p.getZ(i) / (2 * b) * -1, (p.getY(i) - k) / (top - k));
    const m = new THREE.Mesh(g, std({ map: st, roughness: .7, metalness: .2, side: THREE.DoubleSide }));
    m.position.x = x; m.castShadow = true; groups.main.add(m);
  }
  // bulbous bow + rudder
  B.add(new THREE.SphereGeometry(1, 16, 10), M.anti, 70.5, -7.6, 0, 0, 0, 0, 3.2, 1.6, 1.5);
  B.box(4, 6, .5, M.anti, -70.5, -7, 0);

  // ---------------- decks ----------------
  const deckShape = (x0, x1) => {
    const s = new THREE.Shape(), N = 40;
    for (let i = 0; i <= N; i++) { const x = x0 + (x1 - x0) * i / N; s.lineTo(x, -halfBeam(x) + .05); }
    for (let i = N; i >= 0; i--) { const x = x0 + (x1 - x0) * i / N; s.lineTo(x, halfBeam(x) - .05); }
    const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2); return g;
  };
  B.addM(deckShape(-40, HULL.fcsleX), M.deck, new THREE.Matrix4(), { worldUV: 16 });
  B.addM(deckShape(HULL.sternX + .3, -40), M.deck, new THREE.Matrix4(), { worldUV: 16, group: 'aftDeck' });
  B.addM(deckShape(HULL.fcsleX, HULL.bowX - .3), M.deck, new THREE.Matrix4().makeTranslation(0, HULL.fcsleY, 0), { worldUV: 16 });
  // forecastle front bulkhead + stairs
  B.box(.3, HULL.fcsleY, 2 * halfBeam(HULL.fcsleX) - .2, M.white, HULL.fcsleX, HULL.fcsleY / 2, 0, 0, { worldUV: 6 });
  for (let i = 0; i < 7; i++) B.box(.5, .12, 3, M.steel, HULL.fcsleX - 3.3 + i * .5, (i + 1) * HULL.fcsleY / 7.5, 0);
  B.box(3.6, .1, .1, M.yellow, HULL.fcsleX - 1.6, 1.9, 1.55, 0); B.box(3.6, .1, .1, M.yellow, HULL.fcsleX - 1.6, 1.9, -1.55, 0);
  // walkway stripes on the side passages
  B.box(94, .02, 2.1, M.walk, 6, .015, 9, 0, { noShadow: true, worldUV: 4 });
  B.box(94, .02, 2.1, M.walk, 6, .015, -9, 0, { noShadow: true, worldUV: 4 });

  // railings (midship) + stanchions
  const railPts = (sgn, x0, x1, y) => { const a = []; for (let x = x0; x <= x1; x += 2) a.push(new THREE.Vector3(x, y + sheer(x), sgn * (halfBeam(x) - .15))); return a; };
  for (const sgn of [1, -1]) {
    for (const y of [.65, 1.1]) {
      const c = new THREE.CatmullRomCurve3(railPts(sgn, -60, 52, y));
      B.addM(new THREE.TubeGeometry(c, 80, .035, 5), M.rail, new THREE.Matrix4(), {});
    }
    for (let x = -60; x <= 52; x += 1.6) B.box(.06, 1.1, .06, M.rail, x, .55, sgn * (halfBeam(x) - .15));
    // forecastle rail on top of bulwark
    const c2 = new THREE.CatmullRomCurve3(railPts(sgn, 56, 70, HULL.fcsleY + 1.15 + .2 - HULL.fcsleY).map(v => v.setY(HULL.fcsleY + 1.35)));
    B.addM(new THREE.TubeGeometry(c2, 30, .04, 5), M.rail, new THREE.Matrix4(), {});
  }

  // ---------------- cargo hatches ----------------
  const HATCH = [-32, -12, 8, 28];
  HATCH.forEach((hx, i) => {
    B.box(16, 1.6, 15, M.coaming, hx, .8, 0, 0, { worldUV: 6 });
    // folding cover panels with ribs
    for (let p = 0; p < 4; p++) {
      const px = hx - 6 + p * 4;
      B.box(3.9, .34, 14.6, M.hatch, px, 1.77, 0, 0, { worldUV: 5 });
      B.box(3.7, .12, 14.2, M.hatch, px, 2.0, 0, 0, { worldUV: 5 });
      for (let r = 0; r < 6; r++) B.box(3.8, .1, .14, M.hatchDark, px, 1.98, -6 + r * 2.4);
      B.box(.1, .5, 14.6, M.hatchDark, px + 1.95, 1.8, 0);
    }
    for (const s of [1, -1]) {
      for (let c = 0; c < 6; c++) B.box(.25, .35, .25, M.darkMetal, hx - 7 + c * 2.8, 1.4, s * 7.55);
      B.box(15.6, .18, .25, M.hatchDark, hx, 1.62, s * 7.3);
    }
    // number painted on coaming
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.1), std({ map: T.signTex(String(i + 1), '#7a3526', '#f1e9d8', 128, 128, '900 100px system-ui'), roughness: .8 }));
    sign.position.set(hx, .85, 7.51); groups.main.add(sign);
    const s2 = sign.clone(); s2.position.z = -7.51; s2.rotation.y = Math.PI; groups.main.add(s2);
  });
  // ventilators (mushroom & gooseneck) and bollards
  for (const x of [-22, -2, 18, 40]) for (const s of [1, -1]) {
    B.cyl(.28, 1.6, M.white, x + 2.2, .8, s * 8.1, { seg: 10 });
    B.add(new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), M.white, x + 2.2, 1.6, s * 8.1, 0, 0, 0, .5, .35, .5);
  }
  const bollard = (x, z, y = 0) => { B.cyl(.28, .7, M.darkMetal, x - .35, y + .35, z, { seg: 10 }); B.cyl(.28, .7, M.darkMetal, x + .35, y + .35, z, { seg: 10 }); B.box(1.4, .12, .8, M.darkMetal, x, y + .06, z); B.cyl(.34, .06, M.darkMetal, x - .35, y + .73, z, { seg: 10 }); B.cyl(.34, .06, M.darkMetal, x + .35, y + .73, z, { seg: 10 }); };
  for (const x of [-66, -50, 30, 46]) for (const s of [1, -1]) bollard(x, s * (halfBeam(x) - 1.1));
  for (const x of [60, 66]) for (const s of [1, -1]) bollard(x, s * (halfBeam(x) - 1.3), HULL.fcsleY);

  // ---------------- cranes ----------------
  const cranes = [];
  for (const cx of [-22, -2, 18]) {
    B.cyl(1.15, 5, M.yellow, cx, 2.5, 0, { seg: 18, worldUV: 3 });
    B.cyl(1.4, .3, M.yellow, cx, 5.1, 0, { seg: 18 });
    const crane = new THREE.Group(); crane.position.set(cx, 5.2, 0); groups.main.add(crane);
    const cb = new Builder();
    cb.box(4.2, 3, 3.4, M.yellow, -.4, 1.5, 0, 0, { worldUV: 3 });
    cb.box(1.4, 1.3, .05, M.glass, 1.75, 2.1, .9, Math.PI / 2);
    cb.box(.05, 1.2, 1.5, M.glass, 1.71, 2.1, .2);
    cb.box(4.6, .2, 3.6, M.darkMetal, -.4, 3.05, 0);
    // jib (lattice), resting forward at low angle
    const jib = new THREE.Group(); jib.position.set(1.4, .8, 0); jib.rotation.z = .16; crane.add(jib);
    const jb = new Builder();
    for (const s of [1, -1]) { jb.box(22, .32, .32, M.yellow, 11, 0, s * .55); jb.box(22, .32, .32, M.yellow, 11, .9, s * .4); }
    for (let i = 0; i < 11; i++) { jb.box(.12, 1.1, 1.2, M.yellow, i * 2 + 1, .45, 0, 0); jb.box(.1, .1, 1.1, M.yellow, i * 2 + 1, .9, 0); jb.add(BOX, M.yellow, i * 2 + 2, .45, 0, 0, 0, .6, .09, 1.25, .09); }
    jb.box(.8, .8, .9, M.darkMetal, 22.2, .4, 0);
    jb.build({ main: jib });
    cb.build({ main: crane });
    // hook & wire
    const wire = new THREE.Mesh(new THREE.CylinderGeometry(.03, .03, 1, 4), M.darkMetal); wire.position.set(22.2, -2, 0); jib.add(wire);
    wire.scale.y = 4;
    const hook = new THREE.Mesh(new THREE.TorusGeometry(.25, .07, 6, 10, Math.PI * 1.4), M.darkMetal); hook.position.set(22.2, -4.1, 0); jib.add(hook);
    crane.userData = { jib, hook, wire };
    cranes.push(crane);
  }
  // crane rests
  for (const cx of [-22, -2, 18]) { B.box(.4, 4.4, .4, M.yellow, cx + 20, 2.2 + 1.6, 0); }

  // ---------------- forecastle gear ----------------
  B.setGroup('fcsle');
  const fy = HULL.fcsleY;
  for (const s of [1, -1]) {
    B.cyl(.9, 1.6, M.darkMetal, 62, fy + .9, s * 2.4, { rx: Math.PI / 2, seg: 16 });
    B.cyl(.55, .3, M.red, 62, fy + .9, s * 3.4, { rx: Math.PI / 2, seg: 16 });
    // anchor chain to hawse
    for (let i = 0; i < 14; i++) B.add(new THREE.TorusGeometry(.16, .05, 4, 8), M.darkMetal, 62.6 + i * .45, fy + .12, s * 2.4 + i * s * .1, Math.PI / 2, 0, i % 2 ? Math.PI / 2 : 0);
    B.box(2.4, 1.2, 1.6, M.green, 60, fy + .6, s * 4.8);
    B.cyl(.5, 1.8, M.steel, 60, fy + 1.1, s * 4.8, { rx: Math.PI / 2, seg: 12 });
    // rope coils
    for (let r = 0; r < 3; r++) B.add(new THREE.TorusGeometry(.55 - r * .08, .1, 6, 18), M.rope, 66, fy + .1 + r * .16, s * 1.4, Math.PI / 2, 0, 0);
  }
  B.box(.5, 6, .5, M.white, 64, fy + 3, 0);
  B.box(1.3, .1, .9, M.darkMetal, 64, fy + 5.2, 0);
  B.setGroup('main');
  // stern mooring deck gear
  for (const s of [1, -1]) {
    B.box(2.4, 1.2, 1.6, M.green, -66.5, .6, s * 3.2);
    B.cyl(.55, 1.8, M.steel, -66.5, 1.1, s * 3.2, { rx: Math.PI / 2, seg: 12 });
    for (let r = 0; r < 3; r++) B.add(new THREE.TorusGeometry(.6 - r * .08, .11, 6, 18), M.rope, -68, .1 + r * .17, s * 5.8, Math.PI / 2, 0, 0);
  }
  // flag pole at stern
  B.cyl(.06, 4.5, M.white, -69.2, 3.4, 0, { seg: 6 });
  const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2, 12, 4), std({ map: T.flagTex(), roughness: .9, side: THREE.DoubleSide }));
  flag.position.set(-70.1, 5, 0); groups.main.add(flag);
  flag.userData.base = flag.geometry.attributes.position.array.slice();

  // ---------------- accommodation ----------------
  const lamps = [], windows = [];
  // main level: exterior walls with door gaps (front door at x=-43, z in [-1,1]), side doors
  B.setGroup('mainWalls');
  const H0 = 3;
  const wall = (x0, z0, x1, z1, h = H0, mat = M.white, y0 = 0) => {
    const dx = x1 - x0, dz = z1 - z0, l = Math.hypot(dx, dz);
    B.box(l, h, .22, mat, (x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2, -Math.atan2(dz, dx), { worldUV: 6 });
  };
  // exterior
  wall(-43, -9, -43, -1.1); wall(-43, 1.1, -43, 9);
  B.box(.25, .7, 2.2, M.white, -43, 2.65, 0);
  wall(-63, -9, -63, -1); wall(-63, 1, -63, 9);
  wall(-63, 9, -43, 9); wall(-63, -9, -43, -9);
  // interior partitions (corridor z in [-1,1])
  B.setGroup('mainWalls');
  const IW = M.wallIn;
  const roomDoor = (xa, xb, z, gap) => { wall(xa, z, gap - .55, z, H0, IW); wall(gap + .55, z, xb, z, H0, IW); };
  roomDoor(-63, -57, 1.1, -60); roomDoor(-57, -51, 1.1, -54); roomDoor(-51, -43, 1.1, -47);
  roomDoor(-63, -55, -1.1, -58.5); roomDoor(-55, -47, -1.1, -51); roomDoor(-47, -43, -1.1, -45);
  wall(-57, 1.1, -57, 9, H0, IW); wall(-51, 1.1, -51, 9, H0, IW);
  wall(-55, -1.1, -55, -9, H0, IW); wall(-47, -1.1, -47, -9, H0, IW);
  // floors (lino) and ceiling strip
  B.setGroup('accomMain');
  B.box(20, .06, 18, M.lino, -53, .03, 0, 0, { worldUV: 4, noShadow: true });
  B.box(20, .06, 2.2, M.linoDark, -53, .065, 0, 0, { worldUV: 4, noShadow: true });

  // --- hero cabin (x -63..-57, z 1.1..9)
  B.box(2.1, .5, 1.0, M.wood, -61.4, .45, 6.6); B.box(2.0, .22, .92, M.blanket, -61.4, .8, 6.6); B.box(.5, .18, .7, M.pillow, -62.2, .98, 6.6);
  B.box(2.1, .9, .06, M.wood, -61.4, 1.0, 7.12);
  B.box(1.4, .08, .7, M.wood, -58.4, .78, 8.4); B.box(.08, .78, .6, M.wood, -59.05, .39, 8.4); B.box(.08, .78, .6, M.wood, -57.75, .39, 8.4);
  B.box(.9, 2.1, .6, M.locker, -62.4, 1.05, 2.0);
  B.box(.5, .45, .5, M.wood, -58.4, .23, 7.6);
  B.box(.03, .3, .22, M.dark, -58.6, .94, 8.5); // phone
  const poster = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.5), std({ map: posterTex(), roughness: .9 }));
  poster.position.set(-62.88, 1.7, 5.0); poster.rotation.y = Math.PI / 2; groups.accomMain.add(poster);
  porthole(B, M, -60, 8.89, 0, windows); porthole(B, M, -63, 0, 4.5, windows, true);
  lamps.push({ x: -60, y: 2.8, z: 5, c: 0xffd9a0, i: 1 });
  // --- intern cabin (x -57..-51)
  B.box(2.1, .5, 1.0, M.wood, -53.0, .45, 7.4); B.box(2.0, .22, .92, M.blanketB, -53.0, .8, 7.4);
  B.box(.9, 2.1, .6, M.locker, -56.4, 1.05, 2.0); B.box(1.2, .08, .6, M.wood, -55.6, .78, 8.4);
  porthole(B, M, -54, 8.89, 0, windows);
  lamps.push({ x: -54, y: 2.8, z: 5, c: 0xffe2b0, i: .9 });
  // --- office (x -51..-43)
  B.box(3, .08, 1.1, M.wood, -47.5, .8, 7.9); B.box(.08, .8, 1, M.wood, -48.95, .4, 7.9); B.box(.08, .8, 1, M.wood, -46.05, .4, 7.9);
  B.box(.7, .45, .05, M.dark, -47.6, 1.12, 8.3); B.box(.75, .05, .3, M.dark, -47.6, .86, 7.95);
  for (let i = 0; i < 5; i++) B.box(.32, .02, .44, M.paper, -48.6 + i * .08, .85 + i * .02, 7.7 + (i % 2) * .05);
  for (let i = 0; i < 3; i++) B.box(.8, 1.4, .6, M.locker, -50.4, .7, 3 + i * .85);
  B.box(1.6, .9, .5, M.wood, -44.0, .45, 4.0);
  B.box(.55, .5, .55, M.chair, -47.5, .4, 7.0);
  const board = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.2), std({ map: T.signTex('PSC LİSTESİ', '#f4efe2', '#203040', 512, 256, 'bold 44px system-ui'), roughness: .9 }));
  board.position.set(-47.5, 1.9, 8.87); board.rotation.y = Math.PI; groups.accomMain.add(board);
  porthole(B, M, -45, 8.89, 0, windows);
  lamps.push({ x: -47, y: 2.8, z: 5, c: 0xf2f6ff, i: 1.1 });
  // --- galley (x -63..-55, z -9..-1.1)
  B.box(6.6, .9, .8, M.steelLight, -59.0, .45, -8.4); B.box(6.6, .05, .85, M.steel, -59.0, .92, -8.4);
  B.box(1.4, .95, .8, M.dark, -61.2, .48, -8.4); for (let i = 0; i < 4; i++) B.cyl(.2, .05, M.dark, -61.5 + (i % 2) * .6, .97, -8.2 - Math.floor(i / 2) * .4, { seg: 10 });
  B.cyl(.3, .4, M.steelLight, -61.0, 1.2, -8.3, { seg: 14 });
  B.box(.9, 2, .8, M.steelLight, -62.4, 1, -2.2); // fridge
  B.box(1.6, .9, 1.0, M.steelLight, -58.5, .45, -4.6); // island
  for (let i = 0; i < 5; i++) B.add(new THREE.SphereGeometry(1, 8, 6), M.fish, -60 + i * .7, 2.2, -6.5, 0, 0, Math.PI / 2, .1, .32, .06);
  B.box(4, .04, .04, M.steel, -58.6, 2.45, -6.5);
  for (let i = 0; i < 3; i++) B.box(.6, .4, .4, M.crate, -56.0, .2 + i * .41, -7.8);
  porthole(B, M, -59, -8.89, Math.PI, windows);
  lamps.push({ x: -59, y: 2.8, z: -5, c: 0xfff2d0, i: 1.2 });
  // --- mess (x -55..-47)
  for (const tx of [-53.2, -49.2]) {
    B.box(2.6, .08, 1.2, M.table, tx, .78, -5.2); B.box(.1, .75, .1, M.steel, tx, .38, -5.2);
    for (const s of [1, -1]) B.box(2.6, .45, .45, M.bench, tx, .23, -5.2 + s * .95);
  }
  const menu = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.1), std({ map: T.signTex('MENÜ: BALIK', '#1d2a24', '#e8e4da', 512, 320, 'bold 52px system-ui'), roughness: .9 }));
  menu.position.set(-51, 1.8, -8.87); groups.accomMain.add(menu);
  B.box(1.3, .8, .1, M.dark, -48.0, 2.1, -8.8);
  porthole(B, M, -53, -8.89, Math.PI, windows); porthole(B, M, -49, -8.89, Math.PI, windows);
  lamps.push({ x: -51, y: 2.8, z: -5, c: 0xffe6b8, i: 1.2 });
  // --- stair room (x -47..-43, z -9..-1.1): ladder up + engine hatch
  for (let i = 0; i < 8; i++) B.box(1.2, .08, .5, M.steel, -44.0, .35 + i * .36, -7.9 + i * .3 - 2 + 2);
  B.box(.05, 3, .05, M.yellow, -44.65, 1.5, -6); B.box(.05, 3, .05, M.yellow, -43.35, 1.5, -6);
  B.box(1.4, .1, 1.4, M.yellow, -45.6, .06, -3.0); B.box(1.2, .12, 1.2, M.dark, -45.6, .08, -3.0);
  lamps.push({ x: -45, y: 2.8, z: -5, c: 0xf2f6ff, i: .9 });
  // corridor lamps
  for (const x of [-60, -53, -46]) lamps.push({ x, y: 2.9, z: 0, c: 0xfff0d0, i: .7, dim: true });
  // lamp fixtures (visible)
  B.setGroup('accomMain');
  for (const l of lamps) B.box(.6, .06, .25, M.lampOn, l.x, 2.95, l.z, 0, { noShadow: true });
  // ceiling (hidden in cutaway with upper)
  B.setGroup('accomUpper');
  B.box(20.4, .25, 18.4, M.white, -53, H0 + .12, 0, 0, { worldUV: 6 });

  // upper decks (A, B, C) exterior blocks with windows
  const decks = [
    { y: 3, h: 2.8, x0: -63, x1: -44, z: 8.6 },
    { y: 5.8, h: 2.8, x0: -62.5, x1: -45, z: 8.2 },
    { y: 8.6, h: 2.6, x0: -62, x1: -46, z: 7.8 },
  ];
  for (const d of decks) {
    B.box(d.x1 - d.x0, d.h, 2 * d.z, M.white, (d.x0 + d.x1) / 2, d.y + d.h / 2, 0, 0, { worldUV: 6 });
    B.box(d.x1 - d.x0 + .6, .18, 2 * d.z + .6, M.whiteDark, (d.x0 + d.x1) / 2, d.y + d.h + .09, 0);
    for (let x = d.x0 + 1.6; x < d.x1 - 1; x += 2.6) for (const s of [1, -1]) windows.push(addWindow(B, M, x, d.y + d.h * .55, s * (d.z + .02), s > 0 ? 0 : Math.PI, 1.1, .8));
    for (let z = -d.z + 1.8; z < d.z - 1; z += 2.4) windows.push(addWindow(B, M, d.x1 + .02, d.y + d.h * .55, z, Math.PI / 2, 1.1, .8));
    // deck railings
    for (const s of [1, -1]) B.box(d.x1 - d.x0, .06, .06, M.rail, (d.x0 + d.x1) / 2, d.y + d.h + 1.1, s * (d.z + .25));
  }
  // external stairs
  for (const s of [1, -1]) for (let i = 0; i < 10; i++) B.box(.5, .08, 1.2, M.steel, -46.2 + i * -.4 + 4, .3 + i * .3, s * 9.6);
  // lifeboats on davits (B deck level)
  for (const s of [1, -1]) {
    const lb = new THREE.Group(); lb.position.set(-55, 7.4, s * 10.2); groups.accomUpper.add(lb);
    const lbB = new Builder();
    lbB.add(new THREE.CapsuleGeometry(1.15, 5.2, 6, 14), M.orange, 0, 0, 0, 0, 0, Math.PI / 2, 1, 1, .95);
    lbB.add(new THREE.CapsuleGeometry(1.05, 4.2, 6, 14), M.orange, -.3, .55, 0, 0, 0, Math.PI / 2, .9, .9, .8);
    lbB.box(1.2, .7, 1.4, M.orange, -1.8, 1.1, 0);
    for (let i = 0; i < 4; i++) lbB.box(.3, .25, .02, M.glass, -2.4 + i * .5, 1.35, s * .7);
    lbB.box(6.8, .14, .14, M.dark, 0, -.6, s * .95);
    lbB.build({ main: lb });
    for (const dx of [-3, 3]) { B.box(.3, 4, .3, M.white, -55 + dx, 7.6, s * 9.0); B.box(.3, .3, 1.8, M.white, -55 + dx, 9.5, s * 9.8); }
  }
  // funnel
  const fun = (y0, y1, r0, r1) => B.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, 20), M.funnel, -60, (y0 + y1) / 2, 0, 0, 0, 0, 1.3, 1, .75);
  fun(11.2, 16.5, 2.2, 2.05);
  B.add(new THREE.CylinderGeometry(2.08, 2.05, 1.4, 20), M.funnelBand, -60, 15.4, 0, 0, 0, 0, 1.31, 1, .76);
  B.add(new THREE.CylinderGeometry(2.0, 2.08, 2.2, 20), M.dark, -60, 17.6, 0, 0, 0, 0, 1.3, 1, .75);
  for (const s of [-.5, .5]) B.cyl(.4, 1.2, M.dark, -60.4, 19, s, { seg: 10 });
  const logo = new THREE.Mesh(new THREE.CircleGeometry(.55, 20), std({ map: T.signTex('Ç', '#d43b2c', '#fff', 128, 128, '900 96px system-ui'), roughness: .7 }));
  for (const s of [1, -1]) { const l = logo.clone(); l.position.set(-60, 15.4, s * 1.57); l.rotation.y = s > 0 ? 0 : Math.PI; groups.accomUpper.add(l); }

  // ---------------- bridge (y = 11.2) ----------------
  const BY = 11.2;
  B.setGroup('bridge');
  B.box(9.8, .2, 15.4, M.white, -51.3, BY - .1, 0);
  B.box(4.6, .2, 24.4, M.white, -49.3, BY - .1, 0);   // wings floor
  B.box(9.8, .05, 15, M.linoDark, -51.3, BY + .03, 0, 0, { worldUV: 4, noShadow: true });
  // consoles
  B.box(1.1, 1.0, 12, M.console, -47.4, BY + .5, 0);
  B.box(1.1, .1, 12, M.dark, -47.4, BY + 1.05, 0);
  for (let i = -5; i <= 5; i += 1.4) { B.box(.08, .42, .72, M.screen, -47.15, BY + 1.32, i, 0, { noShadow: true }); B.box(.14, .5, .8, M.dark, -47.05, BY + 1.32, i); }
  B.cyl(.12, 1.0, M.dark, -48.4, BY + .5, 0, { seg: 8 });
  B.add(new THREE.TorusGeometry(.4, .045, 6, 18), M.brass, -48.55, BY + 1.15, 0, 0, Math.PI / 2, 0);
  for (let i = 0; i < 4; i++) B.add(BOX, M.brass, -48.55, BY + 1.15, 0, i * Math.PI / 4, 0, 0, .04, .8, .04, { noShadow: true });
  B.box(.9, 1.3, .9, M.console, -48.8, BY + .65, -3.2); B.box(.75, .6, .05, M.radarScreen, -48.8, BY + 1.45, -3.2, Math.PI / 2, { noShadow: true });
  B.box(1.6, 1, 1.1, M.wood, -55, BY + .5, 4.6); B.box(1.5, .02, 1.0, M.chart, -55, BY + 1.02, 4.6, 0, { noShadow: true });
  B.box(.6, 1.1, .6, M.chair, -49.2, BY + .55, 1.6);
  for (const s of [1, -1]) { B.box(.8, 1, .8, M.console, -48.4, BY + .5, s * 11.2); B.box(4.6, 1.1, .08, M.white, -49.3, BY + .55, s * 12.2); }
  B.setGroup('bridgeWalls');
  const BH = 2.9;
  wall(-56, -7.5, -56, 7.5, BH, M.white, BY); wall(-56, 7.5, -50, 7.5, BH, M.white, BY); wall(-56, -7.5, -50, -7.5, BH, M.white, BY);
  // front windows: low wall + glass band
  B.box(.25, 1.0, 15, M.white, -46.6, BY + .5, 0);
  B.box(.08, 1.6, 15, M.glassBridge, -46.6, BY + 1.85, 0, 0, { noShadow: true });
  for (let z = -7.5; z <= 7.5; z += 1.5) B.box(.15, 1.7, .12, M.white, -46.6, BY + 1.85, z);
  for (const s of [1, -1]) { B.box(3.5, 1.0, .25, M.white, -48.3, BY + .5, s * 7.5); B.box(3.5, 1.6, .08, M.glassBridge, -48.3, BY + 1.85, s * 7.5, 0, { noShadow: true }); }
  B.setGroup('bridgeRoof');
  B.box(10.6, .3, 16.2, M.whiteDark, -51.3, BY + BH + .15, 0);
  B.box(1.2, .2, 25, M.whiteDark, -47.2, BY + BH + .1, 0);
  // mast + radars + horn
  B.box(.35, 4.5, .35, M.white, -52, BY + BH + 2.4, 0);
  B.box(.2, .2, 3, M.white, -52, BY + BH + 3.6, 0);
  B.box(.8, .5, .5, M.brass, -51.5, BY + BH + 1.4, 1.2);
  const radars = [];
  for (const [rx, ry] of [[-50.4, BY + BH + .9], [-53.5, BY + BH + 2.2]]) {
    B.cyl(.25, .6, M.dark, rx, ry - .3, 0, { seg: 8, group: 'bridgeRoof' });
    const r = new THREE.Mesh(new THREE.BoxGeometry(.25, .22, 4.2), M.whiteDark); r.position.set(rx, ry + .1, 0); r.castShadow = true;
    groups.bridgeRoof.add(r); radars.push(r);
  }
  // nav lights
  const navLights = [];
  const nav = (x, y, z, c) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.16, 10, 6), new THREE.MeshBasicMaterial({ color: c, toneMapped: false }));
    m.position.set(x, y, z); groups.bridgeRoof.add(m); navLights.push(m); return m;
  };
  nav(-52, BY + BH + 4.8, 0, 0xffffff); nav(-47.2, BY + 1.2, -12.25, 0xff2a2a); nav(-47.2, BY + 1.2, 12.25, 0x2aff5a);
  nav(64, HULL.fcsleY + 6.2, 0, 0xffffff); nav(-69.2, 5.8, 0, 0xffffff);
  lamps.push({ x: -51, y: BY + 2.6, z: 0, c: 0xb8d0ff, i: .7 }, { x: -48.5, y: BY + 2.2, z: -3, c: 0x88ff88, i: .35, dim: true });

  // ---------------- engine room (y = -8) ----------------
  B.setGroup('engine');
  const EY = -8;
  B.box(23, .2, 14.6, M.grating, -51.5, EY - .1, 0, 0, { worldUV: 2 });
  for (const s of [1, -1]) B.box(23, 8, .2, M.engineWall, -51.5, EY + 4, s * 7.35, 0, { worldUV: 6 });
  B.box(.2, 8, 14.6, M.engineWall, -63, EY + 4, 0, 0, { worldUV: 6 }); B.box(.2, 8, 14.6, M.engineWall, -40, EY + 4, 0, 0, { worldUV: 6 });
  // main engine
  B.box(12, 3.2, 3.6, M.engine, -52, EY + 1.6, 0, 0, { worldUV: 4 });
  B.box(12.4, .4, 4.0, M.engineDark, -52, EY + 3.3, 0);
  for (let i = 0; i < 6; i++) {
    const x = -57 + i * 2;
    B.cyl(.7, 1.2, M.engine, x, EY + 4.0, 0, { seg: 14 });
    B.cyl(.75, .18, M.engineDark, x, EY + 4.65, 0, { seg: 14 });
    for (const s of [1, -1]) B.cyl(.12, 1, M.pipeRed, x, EY + 4.3, s * .9, { rx: Math.PI / 2 * .6 * s, seg: 6 });
  }
  B.cyl(.45, 11.5, M.pipeSilver, -52, EY + 4.9, -1.4, { rz: Math.PI / 2, seg: 10 });
  // generators
  for (const z of [-5.2, 5.2]) for (const x of [-58, -52.5]) {
    B.box(3.6, 1.6, 1.8, M.genGreen, x, EY + .8, z); B.box(1.4, 1.4, 1.6, M.engine, x + 2.3, EY + .7, z);
    B.cyl(.15, 2, M.pipeSilver, x, EY + 2.6, z, { seg: 6 });
  }
  // switchboard + control room
  B.box(.6, 2.2, 6, M.switchboard, -40.5, EY + 1.1, -3.5);
  for (let i = 0; i < 8; i++) B.box(.05, .3, .5, M.gauge, -40.18, EY + 1.6, -6 + i * .7, 0, { noShadow: true });
  B.box(3.8, 2.8, .15, M.white, -43, EY + 1.4, 1.5); B.box(3.6, 1.1, .06, M.glass, -43, EY + 1.9, 1.5, 0, { noShadow: true });
  B.box(2, .9, .8, M.console, -42.4, EY + .45, 4.5);
  // pipes along walls
  for (const [y, z, m] of [[EY + 6, 6.8, M.pipeRed], [EY + 6.5, 6.5, M.pipeSilver], [EY + 5.6, -6.8, M.pipeYellow], [EY + 6.2, -6.5, M.pipeGreen]])
    B.cyl(.18, 22, m, -51.5, y, z, { rz: Math.PI / 2, seg: 8 });
  // bilge pump, tanks, workbench
  B.cyl(.5, 1.2, M.pipeGreen, -45.5, EY + .6, 5.6, { seg: 12 }); B.box(1.2, .8, .8, M.engine, -46.8, EY + .4, 5.6);
  B.cyl(1.0, 2.6, M.engineDark, -61.5, EY + 1.3, -5.4, { seg: 14 }); B.cyl(1.0, 2.6, M.engineDark, -61.5, EY + 1.3, -3.2, { seg: 14 });
  B.box(2.4, .9, .8, M.wood, -45, EY + .45, -6.4);
  // ladder up
  for (let i = 0; i < 12; i++) B.box(1.0, .06, .3, M.steel, -42.0, EY + .3 + i * .62, -5.4 + i * .18);
  lamps.push({ x: -56, y: EY + 7.2, z: 0, c: 0xfff1c8, i: 1.4 }, { x: -46, y: EY + 7.2, z: 0, c: 0xfff1c8, i: 1.4 }, { x: -52, y: EY + 7.2, z: -5, c: 0xe8f0ff, i: 1 });
  for (const l of lamps.filter(l => l.y < -1)) B.box(1.2, .1, .3, M.lampOn, l.x, l.y + .1, l.z, 0, { noShadow: true });

  B.build(groups);
  groups.engine.visible = false;

  return {
    ship, groups, cranes, radars, flag, navLights, lamps, windows, M,
    funnelTop: new THREE.Vector3(-60.2, 19.6, 0),
  };
}

function porthole(B, M, x, z, ry, windows, onX) {
  const g = new THREE.TorusGeometry(.32, .06, 6, 16);
  if (onX) { B.add(g, M.brass, x, 1.7, z, 0, Math.PI / 2, 0); windows.push(addWindow(B, M, x - .01, 1.7, z, Math.PI / 2, .55, .55, true)); }
  else { B.add(g, M.brass, x, 1.7, z, 0, 0, 0); windows.push(addWindow(B, M, x, 1.7, z + (z > 0 ? .01 : -.01), ry, .55, .55, true)); }
}
function addWindow(B, M, x, y, z, ry, w, h, round) {
  B.add(round ? new THREE.CircleGeometry(.5, 14) : new THREE.PlaneGeometry(1, 1), M.window, x, y, z, 0, ry, 0, w, h, 1, { noShadow: true });
  return { x, y, z };
}

function posterTex() {
  const c = T.canvas(256, 360, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f6b26b'); gr.addColorStop(.6, '#e06666'); gr.addColorStop(1, '#3d2c5a');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    g.fillStyle = '#2b1d3d';
    const houses = [[10, 50], [50, 40], [85, 55], [125, 45], [165, 60], [205, 48]];
    for (const [x, hh] of houses) { g.fillRect(x, 230 - hh * 1.6, 38, hh * 1.6 + 30); g.beginPath(); g.moveTo(x, 230 - hh * 1.6); g.lineTo(x + 19, 230 - hh * 1.6 - 22); g.lineTo(x + 38, 230 - hh * 1.6); g.fill(); }
    g.fillStyle = '#ffd966'; for (const [x, hh] of houses) for (let i = 0; i < 3; i++) g.fillRect(x + 6 + i * 11, 240 - hh, 6, 9);
    g.fillStyle = '#3c78d8'; g.fillRect(0, 262, w, 40);
    g.fillStyle = '#fff'; g.font = '900 34px system-ui'; g.textAlign = 'center'; g.fillText('AMSTERDAM', w / 2, 340);
    g.font = '700 14px system-ui'; g.fillText('bir gün…', w / 2, 40);
  });
  return T.tex(c, 1, 1);
}

function makeMaterials() {
  const p = (base, rust, opts) => T.paintTex(base, rust, 512, opts);
  const M = {
    anti: std({ map: p('#6e2a1f', .4), roughness: .8, metalness: .1 }),
    deck: std({ map: T.deckTex(), roughness: .86, metalness: .1 }),
    walk: std({ map: T.walkwayTex(), roughness: .95 }),
    white: std({ map: p('#d8d4c8', .45, { streaks: 14 }), roughness: .62, metalness: .12 }),
    whiteDark: std({ map: p('#b9b5aa', .5), roughness: .7, metalness: .12 }),
    coaming: std({ map: p('#5c2a20', .7, { streaks: 10 }), roughness: .75, metalness: .2 }),
    hatch: std({ map: T.hatchTex(), roughness: .7, metalness: .25 }),
    hatchDark: std({ color: 0x4a1f17, roughness: .7, metalness: .3 }),
    yellow: std({ map: p('#d8a22c', .55, { streaks: 8 }), roughness: .6, metalness: .2 }),
    green: std({ map: p('#3d6b4c', .5), roughness: .65, metalness: .2 }),
    red: std({ color: 0xa8321f, roughness: .6, metalness: .2 }),
    rail: std({ color: 0xd9d6cd, roughness: .55, metalness: .3 }),
    steel: std({ color: 0x8a9096, roughness: .45, metalness: .7 }),
    steelLight: std({ color: 0xc3c8cc, roughness: .3, metalness: .8 }),
    darkMetal: std({ color: 0x24272a, roughness: .55, metalness: .6 }),
    dark: std({ color: 0x15181b, roughness: .5, metalness: .3 }),
    rope: std({ color: 0xb09466, roughness: 1 }),
    orange: std({ color: 0xff6a1a, roughness: .45, metalness: .05 }),
    glass: std({ color: 0x1b2a38, roughness: .08, metalness: .6, envMapIntensity: 1.6 }),
    glassBridge: std({ color: 0x2a4a60, roughness: .05, metalness: .2, transparent: true, opacity: .35, depthWrite: false, envMapIntensity: 1.8 }),
    window: std({ color: 0x223344, roughness: .1, metalness: .5, emissive: new THREE.Color(0xffc977), emissiveIntensity: 0 }),
    funnel: std({ map: p('#1d2c4a', .3), roughness: .55, metalness: .25 }),
    funnelBand: std({ color: 0xd43b2c, roughness: .5, metalness: .2 }),
    brass: std({ color: 0xc9a046, roughness: .3, metalness: .9 }),
    wood: std({ map: T.woodTex(), roughness: .7 }),
    lino: std({ map: T.linoTex('#8f8470'), roughness: .65 }),
    linoDark: std({ map: T.linoTex('#5b6a6c'), roughness: .6 }),
    wallIn: std({ map: T.wallTex('#e2dccb'), roughness: .8 }),
    blanket: std({ color: 0x3b4f7a, roughness: 1 }),
    blanketB: std({ color: 0x7a3b3b, roughness: 1 }),
    pillow: std({ color: 0xe8e4da, roughness: 1 }),
    locker: std({ map: p('#8a96a0', .15), roughness: .5, metalness: .5 }),
    paper: std({ color: 0xf3efe6, roughness: 1 }),
    chair: std({ color: 0x2c3e55, roughness: .8 }),
    table: std({ color: 0xb8a989, roughness: .5 }),
    bench: std({ color: 0x5a3f2a, roughness: .7 }),
    fish: std({ color: 0x9fb0b8, roughness: .35, metalness: .4 }),
    crate: std({ color: 0x6d8fa8, roughness: .7 }),
    lampOn: new THREE.MeshStandardMaterial({ color: 0xfff6e0, emissive: new THREE.Color(0xfff0d0), emissiveIntensity: 2.2 }),
    console: std({ color: 0x3a4652, roughness: .6, metalness: .4 }),
    screen: new THREE.MeshStandardMaterial({ color: 0x0a1a12, emissive: new THREE.Color(0x2bd47a), emissiveIntensity: .35, roughness: .3 }),
    radarScreen: new THREE.MeshStandardMaterial({ color: 0x06140c, emissive: new THREE.Color(0x30ff80), emissiveIntensity: 1.1, roughness: .3 }),
    chart: std({ map: chartTex(), roughness: .95 }),
    grating: std({ map: gratingTex(), roughness: .6, metalness: .7 }),
    engineWall: std({ map: p('#a9b4ad', .35, { streaks: 12 }), roughness: .7, metalness: .3 }),
    engine: std({ map: p('#5c7f73', .25), roughness: .45, metalness: .55 }),
    engineDark: std({ color: 0x2c3a36, roughness: .45, metalness: .6 }),
    genGreen: std({ map: p('#6f8f52', .3), roughness: .5, metalness: .4 }),
    pipeRed: std({ color: 0xb0332a, roughness: .5, metalness: .4 }),
    pipeSilver: std({ color: 0xbfc4c6, roughness: .35, metalness: .8 }),
    pipeYellow: std({ color: 0xd8a32a, roughness: .5, metalness: .3 }),
    pipeGreen: std({ color: 0x3f7a4a, roughness: .5, metalness: .3 }),
    switchboard: std({ color: 0x8c9aa6, roughness: .5, metalness: .5 }),
    gauge: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: new THREE.Color(0xffe2a0), emissiveIntensity: .6 }),
  };
  return M;
}
function chartTex() {
  const c = T.canvas(256, 192, (g, w, h) => {
    g.fillStyle = '#e9e2c9'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c8d8b0'; g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(60, 40, 80, 10, 140, 25); g.lineTo(140, 0); g.lineTo(0, 0); g.fill();
    g.strokeStyle = 'rgba(60,90,140,.35)'; for (let i = 0; i < w; i += 24) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, h); g.stroke(); }
    g.strokeStyle = '#c0392b'; g.lineWidth = 2; g.beginPath(); g.moveTo(20, 170); g.lineTo(120, 110); g.lineTo(230, 60); g.stroke();
  });
  return T.tex(c, 1, 1);
}
function gratingTex() {
  const c = T.canvas(128, 128, (g, w, h) => {
    g.fillStyle = '#3c4246'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5d666b'; for (let i = 0; i < w; i += 8) g.fillRect(i, 0, 3, h); for (let j = 0; j < h; j += 32) g.fillRect(0, j, w, 2);
  });
  return T.tex(c, 1, 1);
}
