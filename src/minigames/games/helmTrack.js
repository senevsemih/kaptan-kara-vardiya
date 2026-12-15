// Dümen: hold the ordered course against gusts; the ship turns with inertia, so steer early.
import { C, clamp, lerp, rr, panel, text, circle, seaBg, vignette, fx, flash, finish, wrapCtx, pill, gauge } from './_kit.js';

const DUR = 25;
const wrap180 = (a) => ((a + 540) % 360) - 180;
const fmt = (a) => String(Math.round(((a % 360) + 360) % 360)).padStart(3, '0');

export default {
  id: 'helmTrack',
  title: 'Dümen tut',
  help: 'Dümeni çevir, pruvayı rota bandında tut. Gemi geç döner, erken kır! (klavye: ◄ ►)',
  duration: DUR,
  cat: 'helm',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const storm = ctx.weather === 'storm' ? 1.6 : ctx.weather === 'rain' || ctx.weather === 'fog' ? 1.3 : 1;
    const tol = lerp(7, 4, D);
    const needT = lerp(10, 12, D);
    let course = P.course != null ? +P.course : Math.round(ctx.rand(0, 35)) * 10;
    let head = course + ctx.rand(-12, 12) * (0.5 + D), rate = 0, rudder = 0, wheelA = 0;
    let W = ctx.W, H = ctx.H, t = 0, fl = 0, inBand = false, inT = 0, changes = 0, banner = 2.2, bannerTxt = `ROTA ${fmt(course)}`;
    let steer = 0, drag = null, tickT = 0;
    const gust = { p1: Math.random() * 9, p2: Math.random() * 9, kick: 0 };
    const F = fx();
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, onButton,
      buttons: [{ name: 'L', label: '◄ İSKELE', key: 'ArrowLeft' }, { name: 'R', label: 'SANCAK ►', key: 'ArrowRight' }] };

    function newCourse() {
      changes++;
      course = (course + (Math.random() < 0.5 ? -1 : 1) * Math.round(ctx.rand(2, 4)) * 5 + 360) % 360;
      bannerTxt = `YENİ ROTA ${fmt(course)}`; banner = 2.2;
      ctx.sfx('beep'); ctx.say(`Rota ${fmt(course)}, efendi kaptan!`);
    }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2); banner -= dt;
      F.update(dt);
      if (game.done) return;
      if (!drag) {
        if (steer) rudder = clamp(rudder + steer * 55 * dt, -35, 35);
        else rudder -= rudder * Math.min(1, dt * 0.7);
      }
      const amp = (0.35 + D * 0.6) * storm;
      let push = (Math.sin(t * 0.7 + gust.p1) + 0.6 * Math.sin(t * 1.9 + gust.p2)) * amp;
      gust.kick -= dt;
      if (gust.kick <= 0) { gust.kick = ctx.rand(3, 6) / storm; const k = ctx.pick([-1, 1]) * amp * 2; rate += k; ctx.shake(3 * storm); ctx.sfx('whoosh'); F.pop(W / 2 + (k > 0 ? 60 : -60), H * 0.25, 'RÜZGAR!', C.foam, 16); }
      rate += ((rudder * 0.18 - rate) * 0.8 + push) * dt;
      head += rate * dt;
      wheelA += (rudder / 35 * 2.6 - wheelA) * Math.min(1, dt * 10);
      const err = wrap180(head - course);
      const was = inBand; inBand = Math.abs(err) < tol;
      if (inBand) {
        inT += dt; game.progress = clamp(inT / needT, 0, 1);
        tickT -= dt; if (tickT <= 0) { ctx.sfx('tick'); tickT = 1; }
        if (!was) { F.ring(W / 2, H * 0.12, C.green, 24); ctx.haptic(10); }
      } else if (was) { ctx.sfx('bad'); fl = 0.25; }
      if (changes === 0 && game.progress > 0.35) newCourse();
      else if (changes === 1 && game.progress > 0.7) newCourse();
      if (inT >= needT) finish(game, ctx, true, clamp(0.5 + 0.5 * (needT / Math.max(needT, t)), 0.4, 1), 'Rota tutuldu');
    }
    game.timeout = () => { const ok = game.progress > 0.85; finish(game, ctx, ok, game.progress * 0.8, ok ? 'Rota idare edildi' : 'Rotadan çıktın'); };

    function drawTape(g, x, y, w, h) {
      panel(g, x, y, w, h, { r: 8, top: '#0e1d33', bot: '#06101e', stroke: 'rgba(240,211,138,.6)' });
      g.save(); rr(g, x, y, w, h, 8); g.clip();
      const ppd = w / 60;
      const bx = x + w / 2 + wrap180(course - head) * ppd;
      g.fillStyle = inBand ? 'rgba(82,196,122,.35)' : 'rgba(82,196,122,.18)'; g.fillRect(bx - tol * ppd, y, tol * 2 * ppd, h);
      g.strokeStyle = C.cream; g.lineWidth = 1.5;
      const base = Math.floor(head / 5) * 5;
      for (let a = base - 35; a <= base + 35; a += 5) {
        const xx = x + w / 2 + (a - head) * ppd; const big = a % 10 === 0;
        g.beginPath(); g.moveTo(xx, y + h); g.lineTo(xx, y + h - (big ? 14 : 7)); g.stroke();
        if (big) text(g, fmt(a), xx, y + h * 0.38, { size: 12, color: C.cream, shadow: false });
      }
      g.fillStyle = C.brass2; g.beginPath(); g.moveTo(bx, y + h - 2); g.lineTo(bx - 8, y + h - 14); g.lineTo(bx + 8, y + h - 14); g.closePath(); g.fill();
      g.restore();
      g.fillStyle = C.red; g.beginPath(); g.moveTo(x + w / 2, y + 2); g.lineTo(x + w / 2 - 9, y - 10); g.lineTo(x + w / 2 + 9, y - 10); g.closePath(); g.fill();
      g.fillStyle = C.red; g.fillRect(x + w / 2 - 1.5, y, 3, h);
    }

    function drawWheel(g, cx, cy, r) {
      g.save(); g.translate(cx, cy);
      g.save(); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 18; g.shadowOffsetY = 8;
      g.rotate(wheelA);
      g.lineCap = 'round';
      for (let i = 0; i < 8; i++) {
        const a = i * Math.PI / 4;
        g.strokeStyle = C.wood; g.lineWidth = r * 0.09;
        g.beginPath(); g.moveTo(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2); g.lineTo(Math.cos(a) * r * 1.22, Math.sin(a) * r * 1.22); g.stroke();
        g.strokeStyle = C.wood2; g.lineWidth = r * 0.13;
        g.beginPath(); g.moveTo(Math.cos(a) * r * 1.02, Math.sin(a) * r * 1.02); g.lineTo(Math.cos(a) * r * 1.24, Math.sin(a) * r * 1.24); g.stroke();
      }
      g.restore();
      g.rotate(wheelA);
      g.strokeStyle = C.wood; g.lineWidth = r * 0.16; g.beginPath(); g.arc(0, 0, r * 0.92, 0, 6.3); g.stroke();
      g.strokeStyle = 'rgba(255,220,160,.25)'; g.lineWidth = r * 0.05; g.beginPath(); g.arc(0, 0, r * 0.95, -2.5, -1); g.stroke();
      g.strokeStyle = C.brass; g.lineWidth = r * 0.05; g.beginPath(); g.arc(0, 0, r * 0.82, 0, 6.3); g.stroke();
      const hub = g.createRadialGradient(-r * 0.05, -r * 0.08, 2, 0, 0, r * 0.24);
      hub.addColorStop(0, C.brass2); hub.addColorStop(1, C.brassD);
      circle(g, 0, 0, r * 0.24, hub, C.brassD, 2);
      g.strokeStyle = C.red; g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(0, -r * 1.02); g.lineTo(0, -r * 0.84); g.stroke();
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      const hy = H * 0.42;
      g.save();
      g.translate(W / 2, hy); g.rotate(Math.sin(t * 0.8) * 0.03 * storm - rate * 0.004); g.translate(-W / 2, -hy);
      g.translate(-70, 0); seaBg(g, W + 140, H + 40, hy, t, ctx.night); g.translate(70, 0);
      // distant cape drifts across as the bow swings
      const lx = W / 2 + wrap180(course + 25 - head) * (W / 60);
      g.fillStyle = ctx.night ? 'rgba(20,30,45,.9)' : 'rgba(70,90,100,.8)';
      g.beginPath(); g.moveTo(lx - 90, hy); g.quadraticCurveTo(lx - 30, hy - 26, lx + 10, hy - 14); g.quadraticCurveTo(lx + 50, hy - 6, lx + 110, hy); g.closePath(); g.fill();
      if (ctx.night) circle(g, lx + 4, hy - 18, 3 + Math.max(0, Math.sin(t * 3)) * 2, C.amber);
      // bow
      g.fillStyle = '#20262e'; g.beginPath(); g.moveTo(W / 2 - W * 0.4, H); g.lineTo(W / 2 - 14, hy + 30); g.lineTo(W / 2 + 14, hy + 30); g.lineTo(W / 2 + W * 0.4, H); g.closePath(); g.fill();
      g.fillStyle = C.rust; g.fillRect(W / 2 - 2, hy + 24, 4, 26);
      g.restore();
      // window frame
      g.save(); g.strokeStyle = '#1b2430'; g.lineWidth = 14; g.strokeRect(0, 0, W, H * 0.62);
      for (const fx2 of [W / 3, (W * 2) / 3]) { g.fillStyle = '#1b2430'; g.fillRect(fx2 - 5, 0, 10, H * 0.62); }
      g.restore();
      // console
      const cy = H * 0.62;
      const cg = g.createLinearGradient(0, cy, 0, H); cg.addColorStop(0, '#2c3b4f'); cg.addColorStop(1, '#121b27');
      g.fillStyle = cg; g.fillRect(0, cy, W, H - cy);
      g.fillStyle = 'rgba(240,211,138,.4)'; g.fillRect(0, cy, W, 2);
      const tw = Math.min(W * 0.86, 520);
      drawTape(g, (W - tw) / 2, 18, tw, 46);
      text(g, `PRUVA ${fmt(head)}°`, W / 2 - tw / 2 + 6, 78, { size: 15, color: C.cream, align: 'left' });
      text(g, `ROTA ${fmt(course)}°`, W / 2 + tw / 2 - 6, 78, { size: 15, color: C.brass2, align: 'right' });
      const r = Math.min(W * 0.2, H * 0.2, 110);
      drawWheel(g, W / 2, H - r * 0.85, r);
      const gr = Math.min(42, W * 0.1);
      gauge(g, gr + 14, cy + gr + 16, gr, (rudder + 35) / 70, { zones: [[0.45, 0.55, C.green]], label: 'DÜMEN', needle: C.red });
      text(g, `${Math.abs(Math.round(rudder))}° ${rudder < -1 ? 'İ' : rudder > 1 ? 'S' : ''}`, gr + 14, cy + gr * 2 + 26, { size: 13 });
      g.save(); g.translate(W - gr - 14, cy + gr + 16); circle(g, 0, 0, gr, '#0b1626', C.brass, 3);
      g.rotate(clamp(rate * 0.15, -1.4, 1.4)); g.strokeStyle = C.amber; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 6); g.lineTo(0, -gr * 0.8); g.stroke(); g.restore();
      text(g, 'DÖNÜŞ', W - gr - 14, cy + gr * 2 + 26, { size: 11, color: C.cream });
      if (banner > 0) { g.save(); g.globalAlpha = clamp(banner, 0, 1); text(g, bannerTxt, W / 2, H * 0.3, { size: 28, color: C.brass2, stroke: 'rgba(0,0,0,.6)', lw: 5, weight: 900 }); g.restore(); }
      F.draw(g);
      pill(g, 12, H * 0.62 - 40, inBand ? 'BANTTA ✓' : 'ROTA DIŞI', { color: inBand ? C.green : '#ffb3a8', size: 14 });
      vignette(g, W, H, 0.45);
      flash(g, W, H, C.red, fl * 0.3);
    }

    function onPointer(type, x) {
      if (type === 'down') drag = { x0: x, r0: rudder };
      else if (type === 'move' && drag) { const nr = clamp(drag.r0 + (x - drag.x0) / Math.max(200, W) * 110, -35, 35); if (Math.abs(nr - rudder) > 4) ctx.sfx('ratchet'); rudder = nr; }
      else if (type === 'up') drag = null;
    }
    function onButton(name, down) { if (down) steer = name === 'L' ? -1 : 1; else if ((name === 'L' && steer < 0) || (name === 'R' && steer > 0)) steer = 0; }
    function onKey(code, down) { if (code === 'KeyA') onButton('L', down); else if (code === 'KeyD') onButton('R', down); }
    return game;
  },
};
