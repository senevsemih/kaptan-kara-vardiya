// Boya: roll fresh paint over a rusty bulkhead; dip the roller in the tray when it runs dry.
import { C, clamp, lerp, rr, panel, text, circle, steelBg, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse } from './_kit.js';

const DUR = 28;
const COLS = 12, ROWS = 9;

export default {
  id: 'paint',
  title: 'Boya',
  help: 'Rulo ile perdeyi boya. Boya bitince tepsiye daldır.',
  duration: DUR,
  cat: 'paint',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const target = clamp(P.target || 0.85, 0.5, 0.98);
    const rollW = lerp(0.2, 0.13, D);           // fraction of wall width
    const drain = lerp(0.045, 0.075, D);        // load per cell painted
    const rainy = ctx.weather === 'rain' || ctx.weather === 'storm';
    let W = ctx.W, H = ctx.H, t = 0, fl = 0;
    const F = fx();
    const cells = Array.from({ length: COLS * ROWS }, (_, i) => ({ p: 0, seed: (i * 9301 + 49297) % 233 }));
    let load = 1, dip = 0, rx = -1, ry = -1, down = false, rainT = 3, dripT = 0, emptyWarn = 0, rollAng = 0;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer };

    function L() {
      const landscape = W > H;
      const m = 12;
      const tray = landscape ? { x: W - 118, y: H - 96, w: 106, h: 84 } : { x: W / 2 - 60, y: H - 92, w: 120, h: 80 };
      const wall = landscape ? { x: m, y: 40, w: W - 140 - m, h: H - 52 } : { x: m, y: 40, w: W - m * 2, h: H - 150 };
      return { wall, tray };
    }
    const coverage = () => cells.filter((c) => c.p >= 0.8).length / cells.length;
    const inTray = (x, y) => { const { tray } = L(); return x > tray.x - 10 && x < tray.x + tray.w + 10 && y > tray.y - 14 && y < tray.y + tray.h + 10; };

    function paintAt(x, y, dx) {
      const { wall } = L();
      if (load <= 0) { if (emptyWarn <= 0 && Math.abs(dx) > 0.5) { ctx.sfx('tick'); F.pop(x, y - 30, 'BOYA BİTTİ!', C.amber, 18); emptyWarn = 1.2; } return; }
      const half = (rollW * wall.w) / 2, cw = wall.w / COLS, ch = wall.h / ROWS;
      let gained = 0;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const cx = wall.x + (c + 0.5) * cw, cy = wall.y + (r + 0.5) * ch;
        if (Math.abs(cx - x) < half + cw * 0.3 && Math.abs(cy - y) < ch * 0.55) {
          const cell = cells[r * COLS + c];
          if (cell.p < 1) { const add = Math.min(1 - cell.p, 0.55 * load + 0.25); cell.p += add; gained += add; }
        }
      }
      if (gained > 0) {
        load = Math.max(0, load - gained * drain);
        dripT -= gained;
        if (dripT <= 0) { dripT = 1.5; F.add({ x: x + ctx.rand(-half, half), y: y + 10, vy: 30, g: 260, life: 0.9, r: 3.5, col: '#e8eef2' }); }
        if (Math.random() < 0.15) ctx.sfx('pour');
      }
    }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2); dip = Math.max(0, dip - dt * 2); emptyWarn -= dt;
      F.update(dt);
      if (game.done) return;
      if (rainy) {
        rainT -= dt;
        if (rainT <= 0) {
          rainT = ctx.rand(2.5, 4);
          const painted = cells.map((c, i) => [c, i]).filter(([c]) => c.p > 0.8);
          if (painted.length > 6) {
            const [c, i] = ctx.pick(painted); c.p = 0.35;
            const { wall } = L(); const x = wall.x + ((i % COLS) + 0.5) * wall.w / COLS, y = wall.y + (((i / COLS) | 0) + 0.5) * wall.h / ROWS;
            F.burst(x, y, 6, { cols: ['#9cc7e0', '#e8eef2'], speed: 60, g: 300, r: 2 }); F.pop(x, y, 'yağmur!', '#9cc7e0', 14);
          }
        }
      }
      const cov = coverage();
      game.progress = clamp(cov / target, 0, 1);
      if (cov >= target) finish(game, ctx, true, clamp(0.55 + 0.45 * (1 - t / DUR), 0.4, 1), 'Perde boyandı');
    }

    function draw(g, w, h) {
      W = w; H = h;
      steelBg(g, W, H, { colors: ['#26364b', '#1b293a', '#101a27'] });
      const { wall, tray } = L();
      panel(g, wall.x - 4, wall.y - 4, wall.w + 8, wall.h + 8, { r: 8, top: '#3b4a5a', bot: '#26323f', stroke: 'rgba(0,0,0,.5)' });
      const cw = wall.w / COLS, ch = wall.h / ROWS;
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
        const cell = cells[r * COLS + c], x = wall.x + c * cw, y = wall.y + r * ch;
        const s = cell.seed / 233;
        g.fillStyle = `rgb(${130 + s * 40},${62 + s * 20},${34 + s * 10})`; g.fillRect(x, y, cw + 0.5, ch + 0.5);
        if (s > 0.6) { g.fillStyle = 'rgba(60,20,5,.35)'; g.beginPath(); g.arc(x + cw * s, y + ch * (1 - s), cw * 0.18, 0, 6.3); g.fill(); }
        if (cell.p > 0) {
          g.globalAlpha = clamp(cell.p, 0, 1);
          const gr = g.createLinearGradient(x, y, x, y + ch); gr.addColorStop(0, '#f2f6f7'); gr.addColorStop(1, '#cdd8de');
          g.fillStyle = gr; g.fillRect(x, y, cw + 0.5, ch + 0.5);
          g.globalAlpha = 1;
        }
      }
      g.save(); g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 1;
      for (let i = 1; i < 4; i++) { g.beginPath(); g.moveTo(wall.x, wall.y + wall.h * i / 4); g.lineTo(wall.x + wall.w, wall.y + wall.h * i / 4); g.stroke(); }
      g.restore();
      // tray
      shadowEllipse(g, tray.x + tray.w / 2, tray.y + tray.h, tray.w * 0.55, 8, 0.4);
      const tg = g.createLinearGradient(0, tray.y, 0, tray.y + tray.h); tg.addColorStop(0, '#8fa0b0'); tg.addColorStop(1, '#4b5868');
      g.fillStyle = tg; g.beginPath(); g.moveTo(tray.x, tray.y + 10); g.lineTo(tray.x + tray.w, tray.y + 10); g.lineTo(tray.x + tray.w - 10, tray.y + tray.h); g.lineTo(tray.x + 10, tray.y + tray.h); g.closePath(); g.fill();
      g.fillStyle = '#eef3f5'; g.beginPath(); g.ellipse(tray.x + tray.w / 2, tray.y + 18, tray.w * 0.42, 9 + dip * 3, 0, 0, 6.3); g.fill();
      text(g, 'TEPSİ', tray.x + tray.w / 2, tray.y + tray.h * 0.62, { size: 14, color: '#1d2733', shadow: false });
      if (load < 0.2) { const a = 0.5 + 0.5 * Math.sin(t * 10); g.save(); g.globalAlpha = a; g.strokeStyle = C.amber; g.lineWidth = 3; rr(g, tray.x - 6, tray.y - 4, tray.w + 12, tray.h + 10, 10); g.stroke(); g.restore(); }
      F.draw(g);
      // roller
      const x = rx < 0 ? tray.x + tray.w / 2 : rx, y = ry < 0 ? tray.y + 6 : ry;
      const rw = rollW * wall.w;
      g.save(); g.translate(x, y + dip * 8);
      shadowEllipse(g, 6, 18, rw / 2, 6, 0.3);
      g.strokeStyle = '#c8ccd0'; g.lineWidth = 4; g.beginPath(); g.moveTo(rw / 2 + 4, 0); g.lineTo(rw / 2 + 12, 14); g.lineTo(10, 34); g.stroke();
      const hg = g.createLinearGradient(0, 34, 0, 80); hg.addColorStop(0, '#e2b04a'); hg.addColorStop(1, '#8a5d1d');
      g.fillStyle = hg; rr(g, 4, 34, 12, 46, 5); g.fill();
      const lg = g.createLinearGradient(0, -12, 0, 12);
      const k = load; lg.addColorStop(0, `rgb(${200 + 50 * k},${190 + 60 * k},${170 + 80 * k})`); lg.addColorStop(1, `rgb(${120 + 60 * k},${110 + 80 * k},${95 + 100 * k})`);
      g.fillStyle = lg; rr(g, -rw / 2, -11, rw, 22, 9); g.fill();
      g.strokeStyle = 'rgba(0,0,0,.15)'; g.lineWidth = 1;
      for (let i = 0; i < 6; i++) { const xx = -rw / 2 + ((i * rw / 6 + rollAng * 10) % rw + rw) % rw; g.beginPath(); g.moveTo(xx, -10); g.lineTo(xx, 10); g.stroke(); }
      g.restore();
      // load meter
      const mw = Math.min(160, W * 0.35);
      panel(g, W - mw - 12, 8, mw, 26, { r: 13, top: 'rgba(20,41,74,.92)', bot: 'rgba(7,17,31,.92)', blur: 6, dy: 2 });
      g.fillStyle = load < 0.2 ? C.red : '#e9f1f4'; rr(g, W - mw - 6, 14, (mw - 12) * load, 14, 7); g.fill();
      text(g, 'BOYA', W - mw / 2 - 12, 21, { size: 12, color: '#1d2733', shadow: false });
      pill(g, 12, 8, `%${Math.round(coverage() * 100)} / %${Math.round(target * 100)}`);
      if (t < 2.5) text(g, 'Sürükle → boya!', wall.x + wall.w / 2, wall.y + wall.h / 2, { size: 20, color: C.brass2 });
      vignette(g, W, H, 0.4);
      flash(g, W, H, '#fff', fl * 0.3);
    }

    function onPointer(type, x, y) {
      if (game.done) return;
      if (type === 'down') down = true;
      if (type === 'up') { down = false; return; }
      if (type === 'move' && !down) { return; }
      const dx = rx < 0 ? 0 : x - rx; rollAng += dx * 0.05;
      rx = x; ry = y;
      if (inTray(x, y)) {
        if (load < 0.98) { load = 1; dip = 1; ctx.sfx('splash'); ctx.haptic(20); fl = 0.4; F.burst(x, y, 10, { cols: ['#f4f8fa', '#cdd8de'], speed: 120, r: 3 }); F.pop(x, y - 30, 'DOLU!', C.foam, 18); }
        return;
      }
      if (down) paintAt(x, y, dx + (type === 'down' ? 1 : 0));
    }
    return game;
  },
};
