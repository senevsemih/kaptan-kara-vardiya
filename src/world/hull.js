// Shared hull dimensions (ship-local metres: +x bow, +z starboard... we treat +z as port side visually, y up, y=0 main deck).
export const HULL = {
  sternX: -70, bowX: 72, bowStart: 44, sternStart: -60, halfBeam: 11,
  keelY: -9.6, waterY: -6.4, fcsleY: 2.6, fcsleX: 55,
};
export function halfBeam(x) {
  const H = HULL, b = H.halfBeam;
  if (x > H.bowStart) { const t = (x - H.bowStart) / (H.bowX - H.bowStart); return b * Math.sqrt(Math.max(0, 1 - t * t)); }
  if (x < H.sternStart) { const t = (H.sternStart - x) / (H.sternStart - H.sternX); return b * (1 - .18 * t * t); }
  return b;
}
