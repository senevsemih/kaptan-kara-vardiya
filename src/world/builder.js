// Static mesh batcher: collects transformed geometries per (group, material) and merges them,
// so the whole ship is a few dozen draw calls instead of thousands (crucial on phones).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(), _p = new THREE.Vector3();

export class Builder {
  constructor() { this.buckets = new Map(); this.group = 'main'; }
  setGroup(g) { this.group = g; }
  add(geo, mat, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1, opts = {}) {
    _e.set(rx, ry, rz); _q.setFromEuler(_e); _p.set(x, y, z); _s.set(sx, sy, sz);
    _m.compose(_p, _q, _s);
    return this.addM(geo, mat, _m, opts);
  }
  addM(geo, mat, matrix, opts = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo.clone();
    g.applyMatrix4(matrix);
    for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (opts.worldUV) worldUV(g, opts.worldUV);
    const group = opts.group || this.group;
    const key = group + '|' + mat.uuid + (opts.noShadow ? '|ns' : '');
    if (!this.buckets.has(key)) this.buckets.set(key, { group, mat, geos: [], noShadow: !!opts.noShadow });
    this.buckets.get(key).geos.push(g);
    return g;
  }
  box(w, h, d, mat, x, y, z, ry = 0, opts) { return this.add(BOX, mat, x, y, z, 0, ry, 0, w, h, d, opts); }
  cyl(r, h, mat, x, y, z, opts = {}) {
    const geo = opts.seg ? new THREE.CylinderGeometry(1, 1, 1, opts.seg) : CYL;
    return this.add(geo, mat, x, y, z, opts.rx || 0, opts.ry || 0, opts.rz || 0, r, h, opts.r2 ?? r, opts);
  }
  // build merged meshes into groups map {name: THREE.Group}
  build(groups) {
    for (const b of this.buckets.values()) {
      const merged = mergeGeometries(b.geos, false);
      if (!merged) continue;
      merged.computeBoundingSphere();
      const m = new THREE.Mesh(merged, b.mat);
      m.castShadow = !b.noShadow && !b.mat.transparent; m.receiveShadow = true;
      m.matrixAutoUpdate = false; m.updateMatrix();
      (groups[b.group] || groups.main).add(m);
      for (const g of b.geos) g.dispose();
    }
    this.buckets.clear();
  }
}
export const BOX = new THREE.BoxGeometry(1, 1, 1);
export const CYL = new THREE.CylinderGeometry(1, 1, 1, 16);

// Box-projected UVs in metres (scale = metres per texture repeat), so textures stay consistent across merged parts.
function worldUV(g, scale) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    let u, v;
    if (ay >= ax && ay >= az) { u = p.getX(i); v = p.getZ(i); }
    else if (ax >= az) { u = p.getZ(i); v = p.getY(i); }
    else { u = p.getX(i); v = p.getY(i); }
    uv.setXY(i, u / scale, v / scale);
  }
  uv.needsUpdate = true;
}
