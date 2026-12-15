// Yangın söndür: hold to spray the hose at spreading fires before the blaze gets out of hand.
import { C, clamp, lerp, rr, panel, text, circle, steelBg, vignette, fx, flash, finish, wrapCtx, pill } from './_kit.js';

const DUR = 25;

export default {
  id: 'firefight',
  title: 'Yangın söndür',
  help: 'Ateşe parmağını basılı tut, hortumla söndür. Yayılmadan yetiş! (klavye: oklar + Boşluk)',
  duration: DUR,
  cat: 'drill',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    const slots = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) slots.push({ nx: 0.14 + c * 0.24 + (r % 2) * 0.06 + (Math.random() - 0.5) * 0.05, ny: 0.2 + r * 0.22 + (Math.random() - 0.5) * 0.04, hp: 0, spread: 0, seed: Math.random() * 9 });
    const startN = P.fires || Math.round(3 + D * 3);
    const growth = lerp(0.035, 0.09, D), spreadEvery = lerp(4.5, 2.6, D);
    const limit = P.limit || 6.5;
    const order = slots.map((_, i) => i).sort(() => Math.random() - 0.5);
    for (let i = 0; i < Math.min(startN, slots.length); i++) slots[order[i]].hp = ctx.rand(0.35, 0.6);
    let aimX = -1, aimY = -1, spraying = false, ptr = null, keyAim = null, keySpray = false, fl = 0, flCol = '#fff', out = 0, peak = 0;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, timeout };

    const nozzle = () => ({ x: W / 2, y: H - 18 });
    const scale = () => Math.min(1.25, Math.max(0.7, Math.min(W, H) / 400));
    const pos = (s) => ({ x: s.nx * W, y: 34 + s.ny * (H - 120) });
    const total = () => slots.reduce((a, s) => a + s.hp, 0);

    function update(dt) {
      F.update(dt); fl = Math.max(0, fl - dt * 2);
      if (keyAim) { aimX = clamp(aimX + keyAim[0] * dt * 300, 0, W); aimY = clamp(aimY + keyAim[1] * dt * 300, 0, H); }
      const on = (spraying || keySpray) && aimX >= 0 && !game.done;
      if (on) {
        const n = nozzle(), dx = aimX - n.x, dy = aimY - n.y, L = Math.hypot(dx, dy) || 1;
        for (let i = 0; i < 3; i++) {
          const sp = L * 1.9;
          F.add({ x: n.x, y: n.y, vx: (dx / L) * sp + (Math.random() - 0.5) * 40, vy: (dy / L) * sp - 40 + (Math.random() - 0.5) * 40, g: 80, drag: 0, life: 0.5, r: 4 + Math.random() * 3, col: 'rgba(170,215,240,.85)' });
        }
        if (Math.random() < dt * 8) ctx.sfx('pour');
        ctx.haptic(3);
      }
      if (game.done) return;
      t += dt;
      const sc = scale();
      for (const s of slots) {
        if (s.hp <= 0) continue;
        const p = pos(s);
        s.hp = Math.min(1.2, s.hp + growth * dt);
        if (on) {
          const d = Math.hypot(p.x - aimX, p.y - aimY), R = 55 * sc + s.hp * 25 * sc;
          if (d < R) {
            s.hp -= dt * (1.15 - 0.3 * D) * (1 - d / R * 0.5);
            if (Math.random() < dt * 14) F.add({ x: p.x + (Math.random() - 0.5) * 30, y: p.y - 10, vx: (Math.random() - 0.5) * 30, vy: -60, g: -20, drag: 0.5, life: 0.9, r: 9, col: 'rgba(230,235,240,.5)' });
            if (Math.random() < dt * 6) ctx.sfx('spark');
            if (s.hp <= 0) {
              s.hp = 0; out++; ctx.sfx('ok'); ctx.haptic(25);
              F.burst(p.x, p.y, 14, { cols: ['rgba(235,240,245,.7)', 'rgba(200,210,220,.6)'], speed: 120, g: -80, r: 9, life: 1 });
              F.pop(p.x, p.y - 30, 'SÖNDÜ!', C.foam, 20);
            }
          }
        }
        if (s.hp > 0.8) {
          s.spread += dt;
          if (s.spread > spreadEvery) {
            s.spread = 0;
            let best = null, bd = 1e9;
            for (const o of slots) if (o.hp <= 0) { const q = pos(o), d = Math.hypot(q.x - p.x, q.y - p.y); if (d < bd) { bd = d; best = o; } }
            if (best) { best.hp = 0.3; const q = pos(best); F.pop(q.x, q.y - 26, 'YAYILDI!', '#ffb07a', 18); ctx.sfx('whoosh'); ctx.shake(3); }
          }
        }
        if (Math.random() < dt * (4 + s.hp * 8)) F.add({ x: p.x + (Math.random() - 0.5) * 20, y: p.y - 10, vx: (Math.random() - 0.5) * 40, vy: -90 - Math.random() * 80, g: -30, drag: 0.4, life: 0.8, r: 2, col: Math.random() < 0.5 ? '#ffd27a' : '#ff8a3a' });
        if (Math.random() < dt * 3 * s.hp) F.add({ x: p.x, y: p.y - 30, vx: (Math.random() - 0.5) * 20, vy: -50, g: -10, drag: 0.3, life: 1.6, r: 12, col: 'rgba(30,25,25,.35)' });
      }
      const tot = total(); peak = Math.max(peak, tot);
      const lit = slots.filter((s) => s.hp > 0).length;
      game.progress = clamp(1 - tot / Math.max(peak, 0.01), 0, 1);
      if (tot >= limit) {
        fl = 1; flCol = '#ff7a2a'; ctx.sfx('alarm'); ctx.shake(10);
        finish(game, ctx, false, clamp(out * 0.05, 0, 0.4), 'Yangın kontrolden çıktı');
      } else if (lit === 0) {
        F.pop(W / 2, H / 2, 'YANGIN SÖNDÜ!', C.brass2, 30);
        finish(game, ctx, true, clamp(0.5 + 0.5 * (1 - t / DUR), 0.3, 1), 'Tatbikat başarılı');
      }
    }
    function timeout() { finish(game, ctx, false, clamp(game.progress * 0.5, 0, 1), 'Yangın sürüyor'); }

    function drawFire(g, s) {
      const p = pos(s), sc = scale() * (0.6 + s.hp * 0.7);
      const glow = g.createRadialGradient(p.x, p.y, 4, p.x, p.y, 90 * sc);
      glow.addColorStop(0, 'rgba(255,150,50,.55)'); glow.addColorStop(1, 'rgba(255,90,20,0)');
      g.fillStyle = glow; g.fillRect(p.x - 90 * sc, p.y - 90 * sc, 180 * sc, 180 * sc);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(p.x, p.y + 6, 34 * sc, 8 * sc, 0, 0, 7); g.fill();
      const layers = [['#c22a10', 1], ['#ff7a1a', 0.75], ['#ffd25a', 0.45], ['#fff3c4', 0.2]];
      for (const [col, k] of layers) {
        g.fillStyle = col; g.beginPath(); g.moveTo(p.x - 30 * sc * k - 6, p.y + 4);
        for (let i = 0; i <= 4; i++) {
          const fx0 = p.x + (-30 + i * 15) * sc * k, fl0 = Math.sin(t * 11 + i * 2.1 + s.seed) * 8;
          g.quadraticCurveTo(fx0 - 6, p.y - (40 + (i % 2) * 20) * sc * k * 1.4 + fl0, fx0 + 7.5 * sc * k, p.y - (i === 2 ? 70 : 30) * sc * k * 1.3 + fl0);
        }
        g.lineTo(p.x + 30 * sc * k + 6, p.y + 4); g.closePath(); g.fill();
      }
    }

    function draw(g, w, h) {
      W = w; H = h;
      steelBg(g, W, H, { colors: ['#30302e', '#252a30', '#151a20'], plate: 130 });
      g.save();
      for (let i = 0; i < 3; i++) {
        const y = H * (0.12 + i * 0.27);
        const pg = g.createLinearGradient(0, y - 8, 0, y + 8); pg.addColorStop(0, '#8a8f7a'); pg.addColorStop(1, '#3d4236');
        g.fillStyle = pg; g.fillRect(0, y - 7, W, 14);
        for (let x = 40; x < W; x += 140) { g.fillStyle = '#2a2e26'; g.fillRect(x, y - 10, 10, 20); }
      }
      g.fillStyle = '#c0392b'; rr(g, W - 64, H * 0.06, 26, 54, 10); g.fill();
      g.restore();
      const tot = total(), heat = clamp(tot / limit, 0, 1);
      g.fillStyle = `rgba(255,80,20,${heat * 0.22 + Math.sin(t * 7) * 0.03 * heat})`; g.fillRect(0, 0, W, H);
      for (const s of slots) if (s.hp > 0) drawFire(g, s);
      F.draw(g);
      // hose and nozzle
      const n = nozzle(), ax = aimX < 0 ? W / 2 : aimX, ay = aimY < 0 ? H / 2 : aimY, ang = Math.atan2(ay - n.y, ax - n.x);
      g.strokeStyle = '#7a1f14'; g.lineWidth = 14; g.lineCap = 'round';
      g.beginPath(); g.moveTo(-10, H + 10); g.quadraticCurveTo(W * 0.25, H - 10, n.x, n.y + 6); g.stroke();
      g.save(); g.translate(n.x, n.y); g.rotate(ang);
      const ng = g.createLinearGradient(0, -8, 0, 8); ng.addColorStop(0, C.brass2); ng.addColorStop(1, C.brassD);
      g.fillStyle = ng; rr(g, -8, -9, 44, 18, 5); g.fill(); g.fillStyle = '#333'; g.fillRect(30, -6, 8, 12);
      g.restore();
      if (aimX >= 0) { circle(g, aimX, aimY, 20, null, 'rgba(214,238,244,.6)', 2); circle(g, aimX, aimY, 3, C.foam); }
      // blaze meter
      const bw = Math.min(W * 0.5, 240), bx = W - bw - 14, by = 12;
      panel(g, bx - 6, by - 4, bw + 12, 22, { r: 10, top: 'rgba(20,41,74,.92)', bot: 'rgba(7,17,31,.92)' });
      const mg = g.createLinearGradient(bx, 0, bx + bw, 0); mg.addColorStop(0, C.amber); mg.addColorStop(1, C.red);
      g.fillStyle = mg; rr(g, bx, by, bw * heat, 14, 6); g.fill();
      text(g, 'YANGIN', bx + bw / 2, by + 7, { size: 11, color: C.white });
      pill(g, 12, 6, `Sönen ${out}`);
      if (t < 2.5) text(g, 'Ateşin üstüne bas, tut!', W / 2, H * 0.55, { size: 19, color: C.brass2 });
      vignette(g, W, H, 0.5);
      flash(g, W, H, flCol, fl * 0.4);
    }

    function onPointer(type, x, y, id) {
      if (type === 'down') { ptr = id; spraying = true; aimX = x; aimY = y; ctx.sfx('whoosh'); }
      else if (type === 'move' && (ptr === id || !spraying)) { aimX = x; aimY = y; }
      else if (type === 'up' && ptr === id) { spraying = false; ptr = null; }
    }
    function onKey(code, down) {
      if (code === 'Space') { keySpray = down; if (aimX < 0) { aimX = W / 2; aimY = H / 2; } return; }
      const dir = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[code];
      if (!dir) return;
      if (aimX < 0) { aimX = W / 2; aimY = H / 2; }
      keyAim = down ? dir : null;
    }
    return game;
  },
};
