// Motor sıcaklığı: turn the cooling-water valve to keep the jacket temperature in the green band.
import { C, clamp, lerp, rr, panel, text, circle, steelBg, vignette, fx, flash, finish, wrapCtx, pill, gauge, valveWheel } from './_kit.js';

const DUR = 25;

export default {
  id: 'engineTemp',
  title: 'Motor sıcaklığı',
  help: 'Vanayı çevir, ibreyi yeşilde tut. (klavye: ← →)',
  duration: DUR,
  cat: 'engine',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const need = P.hold || lerp(11, 13, D);
    const gLo = lerp(0.38, 0.43, D), gHi = lerp(0.66, 0.6, D);
    const RED = 0.82;
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let temp = 0.5, valve = 0.45, flow = 0.45, load = 0.45, nextLoad = 0.45;
    let evT = 3.5, warnT = 0, warnTxt = '', inGreen = 0, redT = 0, fl = 0, flCol = C.red;
    let btnL = false, btnR = false, drag = null, steamT = 0, lastBeep = 0, wasGreen = false;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, onButton,
      buttons: [{ name: 'L', label: '⟲ KIS', key: 'ArrowLeft' }, { name: 'R', label: 'AÇ ⟳', key: 'ArrowRight' }] };

    function layout() {
      const land = W > H * 1.15;
      if (land) return { land, gx: W * 0.3, gy: H * 0.5, gr: Math.min(H * 0.36, W * 0.2), wx: W * 0.72, wy: H * 0.56, wr: Math.min(H * 0.3, W * 0.15) };
      return { land, gx: W * 0.5, gy: H * 0.3, gr: Math.min(W * 0.3, H * 0.2), wx: W * 0.5, wy: H * 0.74, wr: Math.min(W * 0.26, H * 0.16) };
    }

    function update(dt) {
      if (game.done) { F.update(dt); return; }
      t += dt; fl = Math.max(0, fl - dt * 2);
      if (btnL) valve -= dt * 0.55;
      if (btnR) valve += dt * 0.55;
      valve = clamp(valve, 0, 1);
      flow += (valve - flow) * Math.min(1, dt * 1.4);
      // telegraphed load changes
      evT -= dt;
      if (warnT > 0) { warnT -= dt; if (warnT <= 0) load = nextLoad; }
      else if (evT <= 0) {
        { // always pushes away from the current valve setting so the player must react
          const mag = ctx.rand(0.24, 0.32 + D * 0.12); let dir = ctx.pick([-1, 1]);
          if (flow + dir * mag > 0.95 || flow + dir * mag < 0.08) dir = -dir;
          nextLoad = clamp(flow + dir * mag, 0.08, 0.95);
        }
        warnTxt = nextLoad > load ? 'YÜK ARTIYOR!' : 'YÜK DÜŞÜYOR';
        warnT = lerp(1.6, 1.0, D); evT = lerp(5.5, 3.2, D) + warnT;
        ctx.sfx('beep'); ctx.haptic(20);
      }
      const noise = Math.sin(t * 1.7) * 0.03 + Math.sin(t * 4.3) * 0.015 * (1 + D);
      const eq = 0.52 + (load - flow) * 1.25 + noise;
      temp += (eq - temp) * Math.min(1, dt * lerp(0.7, 1.0, D));
      temp = clamp(temp, 0, 1);
      const green = temp >= gLo && temp <= gHi;
      if (green) { inGreen += dt; if (!wasGreen) ctx.sfx('tick'); }
      wasGreen = green;
      game.progress = clamp(inGreen / need, 0, 1);
      if (temp > RED) {
        redT += dt; ctx.shake(1.5);
        if (t - lastBeep > 0.5) { lastBeep = t; ctx.sfx('alarm'); ctx.haptic(30); }
        if (redT > 2.5) { fl = 1; flCol = C.red; ctx.shake(10); ctx.say('Motor kaynadı! Başmühendis beni denize atacak!'); finish(game, ctx, false, game.progress * 0.5, 'Motor aşırı ısındı'); }
      } else redT = Math.max(0, redT - dt * 2);
      const L = layout();
      steamT -= dt;
      if (steamT <= 0) {
        steamT = temp > 0.7 ? 0.04 : 0.18;
        const ex = L.land ? W * 0.08 : W * 0.15, ey = L.land ? H * 0.2 : H * 0.55;
        F.add({ x: ex + ctx.rand(-6, 6), y: ey, vx: ctx.rand(-10, 25), vy: ctx.rand(-60, -30) * (0.5 + temp), g: -10, life: 1.2, r: ctx.rand(6, 12) * (0.5 + temp), col: 'rgba(230,235,240,.35)', drag: 0.5 });
      }
      if (game.progress >= 1) finish(game, ctx, true, clamp(1 - t / DUR * 0.4 - (redT > 0 ? 0.1 : 0), 0.4, 1), 'Motor soğuk, Başmühendis memnun');
      F.update(dt);
    }

    function drawEngine(g, L) {
      // engine block + pipes along the bottom/left
      const by = L.land ? H * 0.12 : H * 0.48, bh = L.land ? H * 0.8 : H * 0.18;
      const bx = L.land ? W * 0.02 : W * 0.04, bw = L.land ? W * 0.1 : W * 0.25;
      panel(g, bx, by, bw, bh, { r: 8, top: '#4a5a4c', bot: '#2a352c', stroke: 'rgba(0,0,0,.5)' });
      for (let i = 0; i < 4; i++) {
        const cy = by + 10 + i * (bh - 20) / 4;
        g.fillStyle = 'rgba(0,0,0,.25)'; rr(g, bx + 6, cy, bw - 12, (bh - 20) / 4 - 6, 4); g.fill();
        circle(g, bx + bw / 2, cy + (bh - 20) / 8, 3, '#9aa5a0');
      }
      // cooling pipe from block to wheel
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      const pc = temp > 0.7 ? '#a8563a' : '#3d6f8e';
      g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 20;
      g.beginPath(); g.moveTo(bx + bw, by + bh * 0.3); g.lineTo(L.wx, by + bh * 0.3); g.lineTo(L.wx, L.wy); g.stroke();
      g.strokeStyle = pc; g.lineWidth = 15; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.18)'; g.lineWidth = 4; g.stroke();
      // flowing water dashes
      g.setLineDash([10, 14]); g.lineDashOffset = -t * 120 * (0.2 + flow);
      g.strokeStyle = 'rgba(190,230,255,.5)'; g.lineWidth = 3; g.stroke(); g.setLineDash([]);
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      steelBg(g, W, H, { colors: ['#28384c', '#1b2738', '#0f1622'], plate: 120 });
      const L = layout();
      drawEngine(g, L);
      // gauge
      const shake = temp > RED ? Math.sin(t * 60) * 2 : 0;
      gauge(g, L.gx + shake, L.gy, L.gr, temp, { zones: [[0, 0.2, '#5c8fd6'], [gLo, gHi, C.green], [RED, 1, C.red]], label: '°C SOĞUTMA' });
      text(g, `${Math.round(40 + temp * 60)}°`, L.gx, L.gy + L.gr * 0.68, { size: Math.max(14, L.gr * 0.18), color: temp > RED ? C.red : C.ink, shadow: false });
      // alarm lamp
      const lx = L.gx + L.gr * 0.95, ly = L.gy - L.gr * 0.95;
      const on = temp > RED && Math.sin(t * 14) > 0;
      if (on) { const gr = g.createRadialGradient(lx, ly, 2, lx, ly, 40); gr.addColorStop(0, 'rgba(255,60,40,.7)'); gr.addColorStop(1, 'rgba(255,60,40,0)'); g.fillStyle = gr; g.fillRect(lx - 40, ly - 40, 80, 80); }
      circle(g, lx, ly, 13, on ? '#ff5a45' : '#5a1f1a', '#222', 3);
      circle(g, lx - 4, ly - 4, 4, 'rgba(255,255,255,.35)');
      // valve wheel and opening indicator
      valveWheel(g, L.wx, L.wy, L.wr, valve * Math.PI * 3, '#c23a2e');
      const iw = L.wr * 1.8, ix = L.wx - iw / 2, iy = L.wy + L.wr + 14;
      panel(g, ix, iy, iw, 14, { r: 7, top: '#0c1522', bot: '#16263a', blur: 4, dy: 1 });
      g.fillStyle = '#4fb6e0'; rr(g, ix + 2, iy + 2, (iw - 4) * flow, 10, 5); g.fill();
      g.fillStyle = C.brass2; g.fillRect(ix + 2 + (iw - 4) * valve - 1.5, iy - 3, 3, 20);
      text(g, 'SOĞUTMA SUYU', L.wx, iy + 28, { size: 12, color: C.cream });
      // load telegraph
      const loadTxt = warnT > 0 ? warnTxt : `YÜK %${Math.round(load * 100)}`;
      if (warnT > 0 && Math.sin(t * 16) > -0.3) panel(g, W / 2 - 90, H - 44, 180, 34, { r: 17, top: '#8e2a1c', bot: '#4f130c', stroke: C.amber });
      text(g, loadTxt, W / 2, H - 27, { size: 16, color: warnT > 0 ? '#ffe2a0' : C.cream });
      F.draw(g);
      pill(g, 12, 8, `Yeşilde ${Math.floor(inGreen)}/${Math.round(need)} sn`);
      if (redT > 0) pill(g, W - 12, 8, `KIRMIZI ${redT.toFixed(1)}`, { align: 'right', color: '#ffb3a8' });
      vignette(g, W, H, 0.45);
      flash(g, W, H, flCol, fl * 0.4 + (temp > RED ? 0.08 + 0.08 * Math.sin(t * 14) : 0));
    }

    function onPointer(type, x, y, id) {
      const L = layout();
      if (type === 'down') {
        if (Math.hypot(x - L.wx, y - L.wy) < L.wr * 1.4) { drag = { id, a: Math.atan2(y - L.wy, x - L.wx) }; ctx.sfx('ratchet'); }
        else if (x < W / 2) btnL = true; else btnR = true;
      } else if (type === 'move' && drag && drag.id === id) {
        const a = Math.atan2(y - L.wy, x - L.wx); let da = a - drag.a;
        if (da > Math.PI) da -= Math.PI * 2; if (da < -Math.PI) da += Math.PI * 2;
        drag.a = a; const before = valve; valve = clamp(valve + da / (Math.PI * 3), 0, 1);
        if (Math.floor(before * 12) !== Math.floor(valve * 12)) ctx.sfx('ratchet');
      } else if (type === 'up') { if (drag && drag.id === id) drag = null; btnL = btnR = false; }
    }
    function onButton(name, down) { if (name === 'L') btnL = down; if (name === 'R') btnR = down; if (down) ctx.sfx('ratchet'); }
    function onKey(code, down) { if (code === 'ArrowLeft') onButton('L', down); if (code === 'ArrowRight') onButton('R', down); }
    return game;
  },
};
