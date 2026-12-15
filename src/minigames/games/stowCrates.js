// Kasa istifi: drag crate polyominoes into the hold until it is completely full (always solvable).
import { C, clamp, lerp, rr, panel, text, circle, steelBg, vignette, fx, flash, finish, wrapCtx, pill } from './_kit.js';

const DUR = 30;
const WOODS = [['#c99556', '#8a5a2c'], ['#b98a4e', '#7a4e26'], ['#d6a866', '#946234'], ['#a97a44', '#6c4520'], ['#c08a5a', '#7e4f2e']];
const LABELS = ['ÇİLE', '↑↑', 'KIRILIR', 'GENOVA', 'FRAGILE', 'NO.7', 'ANVERS', '☂'];
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function normalize(cells) {
  const mx = Math.min(...cells.map((c) => c[0])), my = Math.min(...cells.map((c) => c[1]));
  return cells.map(([x, y]) => [x - mx, y - my]);
}
const rotate = (cells) => normalize(cells.map(([x, y]) => [-y, x]));
const dims = (cells) => [Math.max(...cells.map((c) => c[0])) + 1, Math.max(...cells.map((c) => c[1])) + 1];

export default {
  id: 'stowCrates',
  title: 'Kasa istifi',
  help: 'Kasaları ambara sürükle, ambarı tam doldur. Döndürmek için kasaya dokun.',
  duration: DUR,
  cat: 'general',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const cols = P.cols || (D < 0.4 ? 4 : D < 0.8 ? 5 : 6);
    const rows = P.rows || (D < 0.4 ? 4 : 5);
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let fl = 0, flCol = '#fff';
    // --- partition the grid into pieces (guarantees an exact solution)
    const owner = Array.from({ length: rows }, () => Array(cols).fill(-1));
    const pieces = [];
    const cellsFree = () => { const out = []; for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) if (owner[y][x] < 0) out.push([x, y]); return out; };
    for (let free = cellsFree(); free.length; free = cellsFree()) {
      const start = free[(Math.random() * free.length) | 0];
      const target = [2, 3, 3, 4, 4, 4, 4][(Math.random() * 7) | 0];
      const id = pieces.length, reg = [start]; owner[start[1]][start[0]] = id;
      while (reg.length < target) {
        const opts = [];
        for (const [x, y] of reg) for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < cols && ny < rows && owner[ny][nx] < 0) opts.push([nx, ny]); }
        if (!opts.length) break;
        const c = opts[(Math.random() * opts.length) | 0]; owner[c[1]][c[0]] = id; reg.push(c);
      }
      let cells = normalize(reg);
      for (let r = (Math.random() * 4) | 0; r > 0; r--) cells = rotate(cells);
      pieces.push({ cells, at: null, wood: WOODS[id % WOODS.length], label: LABELS[id % LABELS.length], bounce: 0 });
    }
    const grid = Array.from({ length: rows }, () => Array(cols).fill(-1));
    const total = rows * cols;
    let drag = null;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, timeout };

    function layout() {
      const land = W > H * 1.1, pad = 12, top = 40;
      let gx, gy, gw, gh, tx, ty, tw, th;
      if (land) { gw = W * 0.5 - pad * 2; gh = H - top - pad; gx = pad; gy = top; tx = W * 0.5; ty = top; tw = W * 0.5 - pad; th = H - top - pad; }
      else { gw = W - pad * 2; gh = (H - top) * 0.52; gx = pad; gy = top; tx = pad; ty = gy + gh + 10; tw = W - pad * 2; th = H - ty - pad; }
      const cell = Math.floor(Math.min(gw / cols, gh / rows, 72));
      const ox = gx + (gw - cell * cols) / 2, oy = gy + (gh - cell * rows) / 2;
      const n = pieces.length; let best = 0, bc = 1;
      for (let c = 1; c <= n; c++) { const s = Math.min(tw / c, th / Math.ceil(n / c)); if (s > best) { best = s; bc = c; } }
      const tc = Math.min(cell * 0.85, best / 4.6);
      return { cell, ox, oy, tx, ty, tw, th, slot: best, sc: bc, tc };
    }
    function slotRect(i, l) { const c = i % l.sc, r = Math.floor(i / l.sc); return { x: l.tx + c * l.slot, y: l.ty + r * l.slot, s: l.slot }; }
    function trayOrigin(p, i, l) { const s = slotRect(i, l); const [w, h] = dims(p.cells); return { x: s.x + (s.s - w * l.tc) / 2, y: s.y + (s.s - h * l.tc) / 2 }; }

    function fits(p, gx, gy, self) {
      for (const [x, y] of p.cells) { const X = gx + x, Y = gy + y; if (X < 0 || Y < 0 || X >= cols || Y >= rows) return false; if (grid[Y][X] >= 0 && grid[Y][X] !== self) return false; }
      return true;
    }
    function setCells(p, i, v) { if (!p.at) return; for (const [x, y] of p.cells) grid[p.at.y + y][p.at.x + x] = v; }
    function dragTarget(l) {
      const px = drag.x - drag.ox * l.cell, py = drag.y - drag.oy * l.cell - drag.lift;
      return { gx: Math.round((px - l.ox) / l.cell), gy: Math.round((py - l.oy) / l.cell), px, py };
    }

    function update(dt) {
      F.update(dt); fl = Math.max(0, fl - dt * 2);
      for (const p of pieces) p.bounce = Math.max(0, p.bounce - dt * 4);
      if (drag) drag.lift = Math.min(36, drag.lift + dt * 300);
      if (game.done) return;
      t += dt;
    }
    function timeout() { finish(game, ctx, false, clamp(game.progress * 0.6, 0, 1), 'Ambar yarım kaldı'); }

    function drawCrate(g, p, x0, y0, cs, alpha, tint) {
      const set = new Set(p.cells.map(([x, y]) => x + ',' + y));
      g.save(); g.globalAlpha = alpha;
      for (const [x, y] of p.cells) {
        const x1 = x0 + x * cs, y1 = y0 + y * cs;
        const gr = g.createLinearGradient(x1, y1, x1, y1 + cs); gr.addColorStop(0, tint || p.wood[0]); gr.addColorStop(1, tint ? tint : p.wood[1]);
        g.fillStyle = gr; g.fillRect(x1, y1, cs + 0.5, cs + 0.5);
        g.strokeStyle = 'rgba(60,30,10,.35)'; g.lineWidth = 1;
        for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(x1, y1 + (cs * k) / 3); g.lineTo(x1 + cs, y1 + (cs * k) / 3); g.stroke(); }
        g.fillStyle = 'rgba(40,20,5,.5)'; for (const [dx, dy] of [[0.14, 0.14], [0.86, 0.14], [0.14, 0.86], [0.86, 0.86]]) { g.beginPath(); g.arc(x1 + cs * dx, y1 + cs * dy, Math.max(1, cs * 0.04), 0, 7); g.fill(); }
      }
      g.strokeStyle = 'rgba(40,18,4,.95)'; g.lineWidth = Math.max(2, cs * 0.08); g.lineCap = 'round';
      for (const [x, y] of p.cells) {
        const x1 = x0 + x * cs, y1 = y0 + y * cs;
        if (!set.has(x + ',' + (y - 1))) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1 + cs, y1); g.stroke(); }
        if (!set.has(x + ',' + (y + 1))) { g.beginPath(); g.moveTo(x1, y1 + cs); g.lineTo(x1 + cs, y1 + cs); g.stroke(); }
        if (!set.has(x - 1 + ',' + y)) { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x1, y1 + cs); g.stroke(); }
        if (!set.has(x + 1 + ',' + y)) { g.beginPath(); g.moveTo(x1 + cs, y1); g.lineTo(x1 + cs, y1 + cs); g.stroke(); }
      }
      if (!tint && cs > 22) { const [x, y] = p.cells[0]; text(g, p.label, x0 + (x + 0.5) * cs, y0 + (y + 0.5) * cs, { size: Math.max(8, cs * 0.2), color: 'rgba(60,20,10,.75)', shadow: false, weight: 800 }); }
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      const l = layout();
      steelBg(g, W, H, { colors: ['#25364c', '#1a283a', '#0e1724'], plate: 120 });
      // hold
      panel(g, l.ox - 10, l.oy - 10, l.cell * cols + 20, l.cell * rows + 20, { r: 8, top: '#4a5d72', bot: '#2c3b4e' });
      for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) {
        const X = l.ox + x * l.cell, Y = l.oy + y * l.cell;
        g.fillStyle = (x + y) % 2 ? '#1b2736' : '#1f2d3e'; g.fillRect(X, Y, l.cell, l.cell);
        g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1; g.strokeRect(X + 0.5, Y + 0.5, l.cell - 1, l.cell - 1);
      }
      g.strokeStyle = 'rgba(242,169,59,.6)'; g.lineWidth = 3; g.setLineDash([10, 8]); g.strokeRect(l.ox - 4, l.oy - 4, l.cell * cols + 8, l.cell * rows + 8); g.setLineDash([]);
      // tray
      panel(g, l.tx + 2, l.ty, l.tw - 4, l.th, { r: 12, top: 'rgba(30,58,99,.55)', bot: 'rgba(7,17,31,.65)', stroke: 'rgba(240,211,138,.25)' });
      pieces.forEach((p, i) => {
        if (drag && drag.p === p) return;
        if (p.at) { const b = p.bounce * 4; drawCrate(g, p, l.ox + p.at.x * l.cell, l.oy + p.at.y * l.cell - b, l.cell, 1); }
        else { const o = trayOrigin(p, i, l); drawCrate(g, p, o.x, o.y - p.bounce * 6, l.tc, 1); }
      });
      if (drag && drag.moved) {
        const tg = dragTarget(l), ok = fits(drag.p, tg.gx, tg.gy, drag.i);
        const inside = tg.gx > -2 && tg.gy > -2 && tg.gx < cols + 1 && tg.gy < rows + 1;
        if (inside) drawCrate(g, drag.p, l.ox + tg.gx * l.cell, l.oy + tg.gy * l.cell, l.cell, 0.45, ok ? 'rgba(82,196,122,.75)' : 'rgba(224,71,60,.75)');
        const [pw] = dims(drag.p.cells);
        g.strokeStyle = '#1a1a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(tg.px + (pw * l.cell) / 2, 0); g.lineTo(tg.px + (pw * l.cell) / 2, tg.py - 12); g.stroke();
        g.strokeStyle = C.amber; g.lineWidth = 4; g.beginPath(); g.arc(tg.px + (pw * l.cell) / 2, tg.py - 6, 7, Math.PI, Math.PI * 2.6); g.stroke();
        g.save(); g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 16; g.shadowOffsetY = 10;
        drawCrate(g, drag.p, tg.px, tg.py, l.cell, 0.96); g.restore();
      }
      F.draw(g);
      pill(g, 12, 6, `Dolu ${Math.round(game.progress * 100)}%`);
      if (t < 3) text(g, 'Sürükle: yerleştir · Dokun: döndür', W / 2, H - 16, { size: 14, color: C.brass2 });
      vignette(g, W, H, 0.4);
      flash(g, W, H, flCol, fl * 0.3);
    }

    function pickAt(x, y, l) {
      const gx = Math.floor((x - l.ox) / l.cell), gy = Math.floor((y - l.oy) / l.cell);
      if (gx >= 0 && gy >= 0 && gx < cols && gy < rows && grid[gy][gx] >= 0) {
        const i = grid[gy][gx], p = pieces[i]; return { i, p, ox: gx - p.at.x + 0.5, oy: gy - p.at.y + 0.5, fromGrid: true };
      }
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i]; if (p.at) continue;
        const s = slotRect(i, l); if (x < s.x || y < s.y || x > s.x + s.s || y > s.y + s.s) continue;
        const o = trayOrigin(p, i, l); const [w, h] = dims(p.cells);
        return { i, p, ox: clamp((x - o.x) / l.tc, 0, w), oy: clamp((y - o.y) / l.tc, 0, h), fromGrid: false };
      }
      return null;
    }

    function onPointer(type, x, y, id) {
      if (game.done) return;
      const l = layout();
      if (type === 'down' && !drag) {
        const h = pickAt(x, y, l); if (!h) return;
        drag = Object.assign(h, { x, y, sx: x, sy: y, moved: false, lift: 0, id, t0: t });
        ctx.sfx('tap');
      } else if (type === 'move' && drag && drag.id === id) {
        drag.x = x; drag.y = y;
        if (!drag.moved && Math.hypot(x - drag.sx, y - drag.sy) > 10) {
          drag.moved = true; ctx.sfx('rope');
          if (drag.fromGrid) { setCells(drag.p, drag.i, -1); drag.p.at = null; }
        }
      } else if (type === 'up' && drag && drag.id === id) {
        const p = drag.p;
        if (!drag.moved) {
          if (drag.fromGrid) { setCells(p, drag.i, -1); p.at = null; ctx.sfx('whoosh'); }
          else { p.cells = rotate(p.cells); ctx.sfx('click'); }
          p.bounce = 1;
        } else {
          const tg = dragTarget(l);
          if (fits(p, tg.gx, tg.gy, drag.i)) {
            p.at = { x: tg.gx, y: tg.gy }; setCells(p, drag.i, drag.i); p.bounce = 1;
            ctx.sfx('metal'); ctx.haptic(25); ctx.shake(2);
            for (const [cx, cy] of p.cells) F.burst(l.ox + (tg.gx + cx + 0.5) * l.cell, l.oy + (tg.gy + cy + 1) * l.cell, 3, { cols: ['#c9b08a', '#8a7a60'], speed: 90, g: 120, r: 2.5 });
          } else { ctx.sfx('bad'); p.bounce = 1; fl = 0.2; flCol = C.red; }
        }
        drag = null;
        const filled = grid.reduce((a, r) => a + r.filter((v) => v >= 0).length, 0);
        game.progress = clamp(filled / total, 0, 1);
        if (filled === total) {
          F.pop(W / 2, H / 2, 'AMBAR TAMAM!', C.brass2, 30);
          for (let k = 0; k < 4; k++) F.burst(l.ox + Math.random() * l.cell * cols, l.oy + Math.random() * l.cell * rows, 10, { cols: [C.brass2, C.amber, '#fff'], speed: 220, g: 200 });
          finish(game, ctx, true, clamp(0.55 + 0.45 * (1 - t / DUR), 0.3, 1), 'İstif tamam');
        }
      }
    }
    return game;
  },
};
