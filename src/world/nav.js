// Walkable areas, floor heights, named locations and level transitions (ship-local coordinates).
export const LEVEL_Y = { main: 0, bridge: 11.2, engine: -8 };

const R = (x0, x1, z0, z1) => ({ x0, x1, z0, z1 });
const WALK = {
  main: [
    R(-69.2, -63.4, -8.4, 8.4), R(-63.4, -42.6, 9.35, 10.4), R(-63.4, -42.6, -10.4, -9.35),
    R(-42.6, -40.2, -10.4, 10.4), R(-40.2, 51.9, 7.85, 10.4), R(-40.2, 51.9, -10.4, -7.85),
    R(-24, -20, -10.4, 10.4), R(-4, 0, -10.4, 10.4), R(16, 20, -10.4, 10.4), R(36, 51.9, -10.2, 10.2),
    R(51.5, 55.4, -1.35, 1.35), R(55.2, 62, -8.8, 8.8), R(62, 67, -6.8, 6.8), R(67, 70.2, -3.6, 3.6),
    // interior
    R(-43.4, -42.4, -.85, .85), R(-62.8, -43.2, -.85, .85),
    R(-60.6, -59.4, .5, 1.45), R(-54.6, -53.4, .5, 1.45), R(-47.6, -46.4, .5, 1.45),
    R(-59.1, -57.9, -1.45, -.5), R(-51.6, -50.4, -1.45, -.5), R(-45.6, -44.4, -1.45, -.5),
    R(-62.8, -57.25, 1.3, 8.8), R(-56.75, -51.25, 1.3, 8.8), R(-50.75, -43.25, 1.3, 8.8),
    R(-62.8, -55.25, -8.8, -1.3), R(-54.75, -47.25, -8.8, -1.3), R(-46.75, -43.25, -8.8, -1.3),
  ],
  bridge: [R(-55.7, -47.95, -7.2, 7.2), R(-51.3, -47.4, -12, 12)],
  engine: [R(-62.6, -40.7, -6.9, 6.9)],
};
const BLOCK = {
  main: [
    { c: [-22, 0, 1.55] }, { c: [-2, 0, 1.55] }, { c: [18, 0, 1.55] },
    R(-67.8, -65.2, 2.3, 4.1), R(-67.8, -65.2, -4.1, -2.3),
    { c: [42.2, 8.1, .45] }, { c: [42.2, -8.1, .45] }, { c: [-19.8, 8.1, .45] }, { c: [-19.8, -8.1, .45] }, { c: [.2, 8.1, .45] }, { c: [.2, -8.1, .45] }, { c: [20.2, 8.1, .45] }, { c: [20.2, -8.1, .45] },
    R(29.2, 30.8, 9.3, 10.4), R(29.2, 30.8, -10.4, -9.3), R(45.2, 46.8, 9.3, 10.4), R(45.2, 46.8, -10.4, -9.3),
    R(60.5, 63.5, 1.4, 3.6), R(60.5, 63.5, -3.6, -1.4), R(58.7, 61.3, 3.9, 5.7), R(58.7, 61.3, -5.7, -3.9), { c: [64, 0, .5] },
    // cabin furniture
    R(-62.8, -60.3, 6.0, 8.8), R(-59.2, -57.6, 7.9, 8.8), R(-62.8, -61.9, 1.6, 2.4),
    R(-54.1, -51.9, 6.8, 8.8), R(-56.8, -55.9, 1.6, 2.4),
    R(-49.1, -45.9, 7.3, 8.8), R(-50.8, -50.0, 2.6, 5.3), R(-44.8, -43.2, 3.7, 4.3),
    R(-62.8, -55.6, -8.8, -7.9), R(-62.8, -61.9, -2.7, -1.7), R(-59.4, -57.6, -5.2, -4.0),
    R(-54.6, -47.8, -6.3, -4.1), R(-44.8, -43.3, -8.8, -6.2),
  ],
  bridge: [R(-55.9, -54.1, 4.0, 5.3), R(-49.3, -48.2, -3.7, -2.7), { c: [-48.4, 0, .45] }, R(-48.8, -47.4, 10.7, 12), R(-48.8, -47.4, -12, -10.7)],
  engine: [R(-58.3, -45.7, -2.1, 2.1), R(-60, -49.4, 4.2, 6.9), R(-60, -49.4, -6.9, -4.2), { c: [-61.5, -5.4, 1.15] }, { c: [-61.5, -3.2, 1.15] },
    R(-45, -41, 1.35, 1.65), R(-41.2, -40.7, -6.6, -.4), R(-46.3, -43.7, -6.9, -6.0), R(-43.4, -41.4, 4.0, 5.0), { c: [-45.5, 5.6, .6] }],
};

const inR = (r, x, z) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
export function free(level, x, z, rad = .28) {
  const W = WALK[level], Bk = BLOCK[level];
  for (const [px, pz] of [[x - rad, z - rad], [x + rad, z - rad], [x - rad, z + rad], [x + rad, z + rad], [x, z]]) {
    let ok = false;
    for (const r of W) if (inR(r, px, pz)) { ok = true; break; }
    if (!ok) return false;
  }
  for (const b of Bk) {
    if (b.c) { if (Math.hypot(x - b.c[0], z - b.c[1]) < b.c[2] + rad) return false; }
    else if (x > b.x0 - rad && x < b.x1 + rad && z > b.z0 - rad && z < b.z1 + rad) return false;
  }
  return true;
}
export function floorY(level, x, z) {
  if (level !== 'main') return LEVEL_Y[level];
  if (x > 55.2) return 2.6;
  if (x > 51.5 && Math.abs(z) < 1.5) return Math.min(2.6, Math.max(0, (x - 51.7) / 3.1 * 2.6));
  return 0;
}
// which "room" the point is in (for cutaway + labels)
export function zoneOf(level, x, z) {
  if (level === 'bridge') return 'bridge';
  if (level === 'engine') return 'engine';
  if (x > -63.2 && x < -42.8 && z > -9 && z < 9) return 'interior';
  return 'deck';
}

export const LOC = {
  cabin: { level: 'main', x: -59.6, z: 4.6, yaw: Math.PI / 2, name: 'Kamaran' },
  bunk: { level: 'main', x: -61.0, z: 6.6, yaw: Math.PI / 2, name: 'Ranza' },
  intern_cabin: { level: 'main', x: -54, z: 4.8, yaw: Math.PI / 2, name: 'Stajyer kamarası' },
  corridor: { level: 'main', x: -52, z: 0, yaw: 0, name: 'Koridor' },
  office: { level: 'main', x: -47.5, z: 6.4, yaw: Math.PI / 2, name: 'Zabit ofisi' },
  mess: { level: 'main', x: -51.2, z: -3.4, yaw: -Math.PI / 2, name: 'Yemekhane' },
  galley: { level: 'main', x: -59, z: -7.2, yaw: -Math.PI / 2, name: 'Mutfak' },
  bridge: { level: 'bridge', x: -49.1, z: 0, yaw: 0, name: 'Köprüüstü · dümen' },
  bridge_radar: { level: 'bridge', x: -49.8, z: -3.2, yaw: 0, name: 'Köprüüstü · radar' },
  bridge_chart: { level: 'bridge', x: -55, z: 3.5, yaw: Math.PI / 2, name: 'Köprüüstü · harita masası' },
  bridge_wing: { level: 'bridge', x: -49.3, z: -10.6, yaw: -Math.PI / 2, name: 'Köprüüstü kanadı' },
  engine: { level: 'engine', x: -50, z: 3.2, yaw: Math.PI / 2, name: 'Makine dairesi' },
  engine_control: { level: 'engine', x: -42.6, z: 3.0, yaw: Math.PI / 2, name: 'Makine kontrol odası' },
  engine_gen: { level: 'engine', x: -55, z: -3.4, yaw: -Math.PI / 2, name: 'Jeneratörler' },
  deck_aft: { level: 'main', x: -66, z: 0, yaw: Math.PI, name: 'Kıç güverte' },
  deck_mid: { level: 'main', x: -12, z: 9, yaw: 0, name: 'Ana güverte' },
  hatch1: { level: 'main', x: -32, z: 8.4, yaw: -Math.PI / 2, name: '1 no.lu ambar' },
  hatch2: { level: 'main', x: -12, z: 8.4, yaw: -Math.PI / 2, name: '2 no.lu ambar' },
  hatch3: { level: 'main', x: 8, z: 8.4, yaw: -Math.PI / 2, name: '3 no.lu ambar' },
  hatch4: { level: 'main', x: 28, z: 8.4, yaw: -Math.PI / 2, name: '4 no.lu ambar' },
  crane1: { level: 'main', x: -22, z: 2.4, yaw: -Math.PI / 2, name: '1 no.lu vinç' },
  crane2: { level: 'main', x: -2, z: 2.4, yaw: -Math.PI / 2, name: '2 no.lu vinç' },
  crane3: { level: 'main', x: 18, z: 2.4, yaw: -Math.PI / 2, name: '3 no.lu vinç' },
  bow: { level: 'main', x: 64.5, z: 2.0, yaw: 0, name: 'Baş kasara' },
  pilot_ladder: { level: 'main', x: -2, z: 9.9, yaw: Math.PI / 2, name: 'Pilot merdiveni' },
  lifeboat: { level: 'main', x: -55, z: 9.9, yaw: Math.PI / 2, name: 'Filika' },
  muster: { level: 'main', x: -41.4, z: 5, yaw: 0, name: 'Toplanma yeri' },
  rail: { level: 'main', x: 30, z: -9.9, yaw: -Math.PI / 2, name: 'Korkuluk' },
  store: { level: 'main', x: 58, z: -2.5, yaw: 0, name: 'Baş depo' },
  gangway: { level: 'main', x: -30, z: -9.9, yaw: -Math.PI / 2, name: 'Iskele çıkışı' },
};

export const PORTALS = [
  { level: 'main', x: -44.0, z: -5.7, r: 1.2, label: 'Köprüüstü\'ne çık', to: { level: 'bridge', x: -54.6, z: -6.2, yaw: 0 } },
  { level: 'main', x: -45.6, z: -3.0, r: .9, label: 'Makine dairesine in', to: { level: 'engine', x: -42.3, z: -3.9, yaw: Math.PI } },
  { level: 'bridge', x: -54.8, z: -6.6, r: 1.1, label: 'Aşağı in', to: { level: 'main', x: -45.2, z: -5.4, yaw: Math.PI / 2 } },
  { level: 'engine', x: -42.2, z: -5.2, r: 1.1, label: 'Yukarı çık', to: { level: 'main', x: -45.4, z: -4.3, yaw: Math.PI / 2 } },
];
