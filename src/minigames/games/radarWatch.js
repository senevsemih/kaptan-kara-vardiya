// Radar gözcülüğü: tap real ship echoes to acquire them before they close in; ignore sea clutter.
import { C, clamp, lerp, rr, panel, text, circle, vignette, fx, flash, finish, wrapCtx, pill } from './_kit.js';

const DUR = 28;
const TAU = Math.PI * 2;

export default {
  id: 'radarWatch',
  title: 'Radar gözcülüğü',
  help: 'Gerçek gemi ekolarına dokun, işaretle. Deniz parazitine dokunma!',
  duration: DUR,
  cat: 'helm',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const need = P.count || Math.round(6 + D * 2);
    const maxSlips = 3;
    const fog = ctx.weather === 'fog' || ctx.weather === 'rain' || ctx.weather === 'storm';
    let W = ctx.W, H = ctx.H, t = 0, fl = 0, flCol = '#fff';
    let sweep = 0, acq = 0, slips = 0, wrongs = 0, spawnT = 0.5, clutT = 0;
    const ships = [], clutter = [];
    const F = fx();
    const game = { progress: 0, done: false, result: null, update, draw, onPointer };

    const L = () => { const R = Math.min(W * 0.46, H * 0.43); return { cx: W / 2, cy: H / 2 + 12, R }; };
    const XY = (c) => { const l = L(); return { x: l.cx + Math.cos(c.b) * c.r * l.R, y: l.cy + Math.sin(c.b) * c.r * l.R }; };

    function spawnShip() {
      const b = Math.random() * TAU;
      ships.push({ b, r: ctx.rand(0.82, 0.95), v: lerp(0.032, 0.055, D) * ctx.rand(0.85, 1.2), drift: ctx.rand(-0.05, 0.05),
        glow: 0, acq: false, gone: 0, id: String.fromCharCode(65 + ((Math.random() * 26) | 0)) + ((Math.random() * 90 + 10) | 0) });
    }
    function spawnClutter() {
      clutter.push({ b: Math.random() * TAU, r: ctx.rand(0.12, 0.55), life: ctx.rand(1, 2.2), glow: 0, seed: Math.random() * 9 });
    }
    spawnShip();

    function angDiff(a, b) { return Math.abs(((a - b) % TAU + TAU * 1.5) % TAU - Math.PI); }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2);
      F.update(dt);
      const prev = sweep; sweep = (sweep + dt * TAU / 2.4) % TAU;
      const passed = (b) => { const a = ((b - prev) % TAU + TAU) % TAU; return a < ((sweep - prev) % TAU + TAU) % TAU; };
      for (const s of ships) { if (passed(s.b)) { s.glow = 1; if (!s.acq && Math.random() < 0.3) ctx.sfx('tick'); } s.glow = Math.max(0.22, s.glow - dt * 0.45); }
      for (const c of clutter) { if (passed(c.b)) c.glow = 1; c.glow = Math.max(0, c.glow - dt * 0.9); c.life -= dt; }
      if (game.done) return;
      for (let i = clutter.length - 1; i >= 0; i--) if (clutter[i].life <= 0) clutter.splice(i, 1);
      clutT -= dt;
      if (clutT <= 0) { clutT = lerp(0.6, 0.22, D) / (fog ? 1.5 : 1); spawnClutter(); }
      for (let i = ships.length - 1; i >= 0; i--) {
        const s = ships[i];
        s.r -= s.v * dt; s.b += s.drift * dt;
        if (s.acq) { s.gone += dt; if (s.r < 0.24 || s.gone > 6) { ships.splice(i, 1); } continue; }
        if (s.r <= 0.22) {
          ships.splice(i, 1); slips++;
          const p = XY(s); ctx.sfx('alarm'); ctx.haptic(150); ctx.shake(8); fl = 0.6; flCol = C.red;
          F.pop(p.x, p.y - 20, 'ÇATIŞMA RİSKİ!', C.red, 20);
          ctx.say(slips === 1 ? 'Siktir, bu nereden çıktı?!' : 'Kaptan beni asacak...');
          if (slips >= maxSlips) finish(game, ctx, false, clamp(acq / need * 0.6, 0, 1), 'Kontaklar kaçtı');
        }
      }
      spawnT -= dt;
      const live = ships.filter((s) => !s.acq).length;
      if ((spawnT <= 0 && live < 2 + Math.round(D)) || live === 0) { spawnShip(); spawnT = lerp(2.6, 1.6, D); }
    }

    function onPointer(type, x, y) {
      if (type !== 'down' || game.done) return;
      const l = L(), rad = Math.max(30, l.R * 0.11);
      let best = null, bd = 1e9, kind = '';
      for (const s of ships) { if (s.acq) continue; const p = XY(s), d = Math.hypot(p.x - x, p.y - y); if (d < rad && d < bd) { bd = d; best = s; kind = 'ship'; } }
      if (!best) for (const c of clutter) { if (c.glow < 0.15) continue; const p = XY(c), d = Math.hypot(p.x - x, p.y - y); if (d < rad * 0.6 && d < bd) { bd = d; best = c; kind = 'clut'; } }
      if (kind === 'ship') {
        best.acq = true; acq++; const p = XY(best);
        ctx.sfx('beep'); ctx.haptic(20); F.ring(p.x, p.y, '#7dffa8', 26); F.pop(p.x, p.y - 26, `HEDEF ${best.id}`, '#9dffb8', 16);
        game.progress = clamp(acq / need, 0, 1);
        if (acq >= need) finish(game, ctx, true, clamp(1 - slips * 0.15 - wrongs * 0.06, 0.3, 1), 'Vardiya temiz');
      } else if (kind === 'clut') {
        wrongs++; ctx.sfx('bad'); ctx.shake(3); const p = XY(best); F.pop(p.x, p.y - 20, 'PARAZİT', '#ffb3a8', 16);
        clutter.splice(clutter.indexOf(best), 1);
      } else { ctx.sfx('click'); F.ring(x, y, 'rgba(125,255,168,.5)', 12); }
    }

    function draw(g, w, h) {
      W = w; H = h;
      const { cx, cy, R } = L();
      g.fillStyle = '#05080d'; g.fillRect(0, 0, W, H);
      panel(g, cx - R - 18, cy - R - 18, R * 2 + 36, R * 2 + 36, { r: 22, top: '#2b3442', bot: '#10151d', stroke: 'rgba(240,211,138,.35)' });
      const sc = g.createRadialGradient(cx, cy, 0, cx, cy, R);
      sc.addColorStop(0, '#08281a'); sc.addColorStop(1, '#03130c');
      circle(g, cx, cy, R, sc);
      g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
      g.strokeStyle = 'rgba(90,230,140,.22)'; g.lineWidth = 1;
      for (let i = 1; i <= 4; i++) circle(g, cx, cy, R * i / 4, null, 'rgba(90,230,140,.22)', 1);
      circle(g, cx, cy, R * 0.22, null, 'rgba(255,170,80,.55)', 2);
      for (let i = 0; i < 12; i++) { const a = i * TAU / 12; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); g.stroke(); }
      g.strokeStyle = 'rgba(200,255,220,.5)'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - R); g.stroke();
      // sweep wedge with afterglow
      for (let i = 0; i < 18; i++) {
        const a = sweep - i * 0.045;
        g.fillStyle = `rgba(90,255,150,${0.16 * (1 - i / 18)})`;
        g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, R, a - 0.046, a); g.closePath(); g.fill();
      }
      g.strokeStyle = 'rgba(160,255,200,.9)'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(sweep) * R, cy + Math.sin(sweep) * R); g.stroke();
      for (const c of clutter) {
        if (c.glow <= 0.02) continue; const p = XY(c);
        g.fillStyle = `rgba(120,255,160,${c.glow * (0.5 + 0.5 * Math.sin(t * 30 + c.seed))})`;
        for (let k = 0; k < 4; k++) g.fillRect(p.x + Math.sin(c.seed + k * 2) * 6, p.y + Math.cos(c.seed * 2 + k) * 5, 3, 2);
      }
      for (const s of ships) {
        const p = XY(s), a = s.acq ? Math.max(0, 1 - s.gone / 6) : 1;
        g.save(); g.globalAlpha = a;
        g.shadowColor = '#6dff9c'; g.shadowBlur = 12 * s.glow;
        g.fillStyle = `rgba(150,255,190,${0.35 + 0.65 * s.glow})`;
        g.beginPath(); g.ellipse(p.x, p.y, 7, 4.5, s.b + Math.PI / 2, 0, TAU); g.fill();
        g.restore();
        if (s.acq) {
          g.save(); g.globalAlpha = a; g.strokeStyle = '#ffd36b'; g.lineWidth = 2;
          rr(g, p.x - 13, p.y - 13, 26, 26, 3); g.stroke();
          g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - Math.cos(s.b) * R * 0.22, p.y - Math.sin(s.b) * R * 0.22); g.stroke();
          text(g, s.id, p.x + 16, p.y - 14, { size: 11, color: '#ffd36b', align: 'left', shadow: false });
          g.restore();
        } else if (s.r < 0.4) {
          circle(g, p.x, p.y, 16 + Math.sin(t * 12) * 3, null, `rgba(255,90,70,${0.5 + 0.4 * Math.sin(t * 12)})`, 2);
        }
      }
      g.restore();
      // own ship
      g.fillStyle = '#e8fff0'; g.beginPath(); g.moveTo(cx, cy - 8); g.lineTo(cx - 5, cy + 6); g.lineTo(cx + 5, cy + 6); g.closePath(); g.fill();
      g.save(); g.strokeStyle = 'rgba(240,211,138,.6)'; g.lineWidth = 1;
      for (let i = 0; i < 36; i++) { const a = i * TAU / 36, l = i % 3 === 0 ? 10 : 5; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R + 2), cy + Math.sin(a) * (R + 2)); g.lineTo(cx + Math.cos(a) * (R + 2 + l), cy + Math.sin(a) * (R + 2 + l)); g.stroke(); }
      g.restore();
      F.draw(g);
      pill(g, 12, 8, `Hedef ${acq}/${need}`, { color: '#9dffb8' });
      pill(g, W - 12, 8, `Kaçan ${slips}/${maxSlips}`, { align: 'right', color: slips ? '#ffb3a8' : C.cream });
      if (t < 3) text(g, 'Kalıcı ekolar gemi, titreşenler parazit', W / 2, H - 14, { size: 13, color: '#9dffb8' });
      g.save(); g.globalAlpha = 0.06; g.fillStyle = '#9dffb8'; for (let y = (t * 40) % 4; y < H; y += 4) g.fillRect(0, y, W, 1); g.restore();
      vignette(g, W, H, 0.5);
      flash(g, W, H, flCol, fl * 0.35);
    }
    return game;
  },
};
