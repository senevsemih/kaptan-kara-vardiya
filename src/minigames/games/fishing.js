// Olta: wait for a real bite, tap to hook, then hold to reel without snapping the line.
import { C, clamp, lerp, rr, panel, text, circle, seaBg, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse } from './_kit.js';

const DUR = 30;
const CATCH = [
  { n: 'İstavrit', c1: '#cfe3ea', c2: '#5c88a0', s: 0.7, w: 4 },
  { n: 'Lüfer', c1: '#d7e6e0', c2: '#3f6f78', s: 1, w: 3 },
  { n: 'Palamut', c1: '#e4ecf0', c2: '#24465f', s: 1.05, w: 3 },
  { n: 'Çipura', c1: '#f0eee2', c2: '#8a9aa0', s: 0.9, w: 2 },
  { n: 'Eski çizme', boot: true, s: 0.9, w: 1 },
];

export default {
  id: 'fishing',
  title: 'Olta',
  help: 'Şamandıra dalınca dokun! Sonra basılı tut, sar; ip gerilince bırak. (klavye: Boşluk)',
  duration: DUR,
  cat: 'fish',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const need = P.count || 2;
    const window = lerp(0.95, 0.5, D);
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let state = 'wait', st = 0, biteAt = ctx.rand(1.6, 3.2), nibbleT = ctx.rand(0.6, 1.2), dip = 0, dipV = 0;
    let caught = 0, snaps = 0, holding = false, ptrs = new Set(), keyHeld = false;
    let dist = 1, tension = 0, power = 1, surge = 0, surgeT = 2, show = null, fl = 0, flCol = '#fff', boots = 0;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, timeout };

    const hy = () => H * 0.36;
    const rodTip = () => ({ x: W * 0.8, y: H * 0.2 });
    function floatPos() {
      const far = { x: W * 0.32, y: lerp(hy(), H, 0.35) };
      const k = state === 'reel' ? 1 - dist : 0;
      const x = lerp(far.x, W * 0.7, k) + (state === 'reel' ? Math.sin(t * 7) * 10 * (0.3 + surge) : 0);
      const y = lerp(far.y, H * 0.78, k) + Math.sin(t * 2.2) * 3 + dip * 14;
      return { x, y };
    }

    function pickCatch() {
      const tot = CATCH.reduce((a, c) => a + c.w, 0); let r = Math.random() * tot;
      for (const c of CATCH) { r -= c.w; if (r <= 0) return c; } return CATCH[0];
    }
    function toWait(delay) { state = 'wait'; st = 0; biteAt = ctx.rand(1.1, 2.4) + (delay || 0); nibbleT = ctx.rand(0.5, 1.1); }

    function press() {
      if (game.done) return;
      const p = floatPos();
      if (state === 'wait') {
        F.pop(p.x, p.y - 30, 'ERKEN!', '#ffb3a8', 18); ctx.sfx('bad'); biteAt += 1.2; dip = -0.4;
      } else if (state === 'bite') {
        state = 'reel'; dist = 1; tension = 0.25; power = lerp(0.75, 1.25, D) * ctx.rand(0.85, 1.15); surge = 0; surgeT = ctx.rand(1, 2.2);
        ctx.sfx('whoosh'); ctx.haptic(40); ctx.shake(4);
        F.burst(p.x, p.y, 18, { cols: [C.foam, '#fff', '#9fd0e0'], speed: 180, g: 500, r: 3 });
        F.pop(p.x, p.y - 34, 'TAKILDI!', C.brass2, 22);
      }
    }

    function land() {
      const c = pickCatch(); caught++; if (c.boot) boots++;
      show = { c, t: 0 }; state = 'show'; st = 0;
      const p = floatPos();
      F.burst(p.x, p.y, 26, { cols: [C.foam, '#fff', '#8fc6d8'], speed: 240, g: 500, r: 3.5 });
      ctx.sfx(c.boot ? 'bad' : 'splash'); ctx.haptic(50);
      F.pop(W / 2, H * 0.3, c.boot ? 'ESKİ ÇİZME?!' : c.n.toUpperCase() + '!', c.boot ? '#d9b38c' : C.brass2, 28);
      if (c.boot) ctx.say('Bir bu eksikti... Avrupa\'da balıkçı dükkanından alırsın balığı.');
      game.progress = clamp(caught / need, 0, 1);
    }

    function update(dt) {
      F.update(dt); fl = Math.max(0, fl - dt * 2);
      holding = ptrs.size > 0 || keyHeld;
      dipV += (-dip * 60 - dipV * 8) * dt; dip += dipV * dt;
      if (game.done) return;
      t += dt; st += dt;
      if (state === 'wait') {
        nibbleT -= dt;
        if (nibbleT <= 0) { nibbleT = ctx.rand(0.5, 1.3); dipV += 4 + D * 3; ctx.sfx('tick'); }
        if (st >= biteAt) { state = 'bite'; st = 0; dipV += 22; ctx.sfx('splash'); ctx.haptic(30);
          const p = floatPos(); F.burst(p.x, p.y, 14, { cols: [C.foam, '#fff'], speed: 150, g: 400, r: 3, spread: 2.2, angle: -Math.PI / 2 }); }
      } else if (state === 'bite') {
        dip = Math.max(dip, 0.8);
        if (st > window) { const p = floatPos(); F.pop(p.x, p.y - 30, 'KAÇTI', '#ff9d8f', 18); ctx.sfx('bad'); toWait(0); }
      } else if (state === 'reel') {
        surgeT -= dt;
        if (surgeT <= 0) { surge = 1; surgeT = ctx.rand(1.2, 2.6) * lerp(1.2, 0.7, D); ctx.sfx('rope'); ctx.haptic(20); }
        surge = Math.max(0, surge - dt * 0.9);
        if (holding) { dist -= dt * (0.3 - surge * 0.15); tension += dt * (0.22 * power + surge * 0.8 * power); ctx.haptic(4); }
        else { tension -= dt * 0.9; dist += dt * 0.04 * power * (1 + surge); }
        tension = clamp(tension, 0, 1.2); dist = clamp(dist, 0, 1);
        if (tension >= 1) {
          snaps++; state = 'snap'; st = 0; tension = 0; fl = 0.5; flCol = C.red;
          ctx.sfx('fail'); ctx.shake(8); ctx.haptic(120);
          F.pop(W / 2, H * 0.4, 'MİSİNA KOPTU!', C.red, 24);
          if (snaps === 1) ctx.say('Hassiktir, kopuverdi!');
        } else if (dist <= 0) land();
      } else if (state === 'snap') {
        if (st > 1) toWait(0.3);
      } else if (state === 'show') {
        show.t += dt;
        if (st > 1.1) {
          show = null;
          if (caught >= need) finish(game, ctx, true, clamp(0.55 + 0.45 * (1 - t / DUR) - snaps * 0.1 - boots * 0.1, 0.3, 1), `${caught} av`);
          else toWait(0);
        }
      }
    }

    function timeout() { finish(game, ctx, false, clamp((caught / need) * 0.6, 0, 1), `${caught}/${need} av`); }

    function drawFish(g, c, x, y, s, ang) {
      g.save(); g.translate(x, y); g.rotate(ang); g.scale(s, s);
      shadowEllipse(g, 4, 8, 44, 10, 0.25);
      if (c.boot) {
        g.fillStyle = '#5a3b22'; g.beginPath(); g.moveTo(-14, -40); g.lineTo(12, -40); g.lineTo(12, 6); g.lineTo(40, 12); g.lineTo(40, 26); g.lineTo(-14, 26); g.closePath(); g.fill();
        g.fillStyle = '#2e1d10'; g.fillRect(-14, 20, 54, 6); g.fillStyle = '#7a5530'; g.fillRect(-14, -40, 26, 6);
        circle(g, 30, 4, 3, '#94c66a'); g.restore(); return;
      }
      const gr = g.createLinearGradient(0, -16, 0, 16); gr.addColorStop(0, c.c2); gr.addColorStop(0.55, c.c1); gr.addColorStop(1, '#ffffff');
      g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 42, 15, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = c.c2; g.beginPath(); g.moveTo(36, 0); g.lineTo(58, -16); g.lineTo(54, 0); g.lineTo(58, 16); g.closePath(); g.fill();
      g.beginPath(); g.moveTo(-6, -14); g.lineTo(12, -24); g.lineTo(16, -12); g.fill();
      circle(g, -28, -4, 4.5, '#fff'); circle(g, -29, -4, 2.4, '#111');
      g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; g.beginPath(); g.arc(-18, 0, 10, -1, 1); g.stroke();
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      seaBg(g, W, H, hy(), t, ctx.night);
      if (ctx.night) circle(g, W * 0.15, H * 0.1, 14, '#f4efd6'); else circle(g, W * 0.15, H * 0.12, 20, 'rgba(255,245,210,.9)');
      g.fillStyle = 'rgba(20,30,45,.6)'; g.fillRect(W * 0.55, hy() - 8, 40, 8); g.fillRect(W * 0.57, hy() - 16, 10, 8);
      const p = floatPos(), tip = rodTip();
      // line
      const slack = state === 'reel' ? (1 - tension) * 30 : 40;
      g.strokeStyle = tension > 0.8 && state === 'reel' ? '#ffb0a0' : 'rgba(240,240,240,.8)'; g.lineWidth = 1.4;
      g.beginPath(); g.moveTo(tip.x, tip.y); g.quadraticCurveTo((tip.x + p.x) / 2, Math.max(tip.y, p.y) + slack, p.x, p.y); g.stroke();
      // float
      if (state !== 'show' && state !== 'snap') {
        g.save(); g.translate(p.x, p.y); g.rotate(Math.sin(t * 2) * 0.15 + dip * 0.3);
        g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.ellipse(0, 6, 16, 4, 0, 0, 7); g.fill();
        g.fillStyle = C.red; g.beginPath(); g.ellipse(0, -2, 7, 10, 0, Math.PI, 0); g.fill();
        g.fillStyle = '#f7f4ec'; g.beginPath(); g.ellipse(0, -2, 7, 8, 0, 0, Math.PI); g.fill();
        g.strokeStyle = '#222'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -12); g.lineTo(0, -20); g.stroke();
        g.restore();
        if (state === 'bite') { const s = 1 + Math.sin(st * 20) * 0.1; text(g, '!', p.x, p.y - 44, { size: 44 * s, color: C.amber, stroke: '#3a1a00', lw: 5 }); }
      }
      // rail and rod
      const ry = H * 0.86;
      g.fillStyle = '#26384f'; g.fillRect(0, ry, W, H - ry);
      const rg = g.createLinearGradient(0, ry - 8, 0, ry + 8); rg.addColorStop(0, '#d2dbe4'); rg.addColorStop(1, '#5c7085');
      g.fillStyle = rg; rr(g, 0, ry - 8, W, 14, 6); g.fill();
      for (let x = 20; x < W; x += 70) { g.fillStyle = '#4a5f76'; g.fillRect(x, ry, 8, H - ry); }
      g.save(); g.lineCap = 'round';
      g.strokeStyle = '#3a2614'; g.lineWidth = 9; g.beginPath(); g.moveTo(W * 0.95, H * 0.98); g.lineTo(W * 0.89, H * 0.62); g.stroke();
      const bend = state === 'reel' ? tension * 30 : 0;
      g.strokeStyle = '#d9b26a'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.89, H * 0.62); g.quadraticCurveTo(W * 0.86, H * 0.4 + bend, tip.x, tip.y + bend * 0.6); g.stroke();
      g.restore();
      // reel spool
      const sp = state === 'reel' && holding ? t * 14 : 0;
      g.save(); g.translate(W * 0.9, H * 0.72); g.rotate(sp); circle(g, 0, 0, 13, C.brass, C.brassD, 3);
      g.strokeStyle = C.brassD; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 0); g.lineTo(13, 0); g.stroke(); g.restore();
      // tension meter
      if (state === 'reel') {
        const mx = 18, my = H * 0.3, mh = H * 0.5, mw = 22;
        panel(g, mx - 6, my - 26, mw + 12, mh + 40, { r: 10, top: 'rgba(20,41,74,.92)', bot: 'rgba(7,17,31,.92)' });
        const gr = g.createLinearGradient(0, my + mh, 0, my); gr.addColorStop(0, C.green); gr.addColorStop(0.65, C.amber); gr.addColorStop(1, C.red);
        g.fillStyle = 'rgba(0,0,0,.4)'; rr(g, mx, my, mw, mh, 6); g.fill();
        g.fillStyle = gr; const th = mh * clamp(tension, 0, 1); rr(g, mx, my + mh - th, mw, th, 6); g.fill();
        text(g, 'GERİLİM', mx + mw / 2, my - 12, { size: 10, color: C.cream });
        if (surge > 0.3) text(g, 'ÇEKİYOR!', W / 2, H * 0.48, { size: 22 + surge * 6, color: '#ffb07a', stroke: '#300', lw: 4 });
        // distance bar
        const bx = W * 0.25, bw = W * 0.5, by = H * 0.9;
        g.fillStyle = 'rgba(0,0,0,.45)'; rr(g, bx, by, bw, 10, 5); g.fill();
        g.fillStyle = C.brass2; rr(g, bx, by, bw * (1 - dist), 10, 5); g.fill();
        text(g, holding ? 'SARIYOR...' : 'Basılı tut: sar', W / 2, by - 14, { size: 15, color: C.cream });
      } else if (state === 'wait' || state === 'bite') {
        text(g, state === 'bite' ? 'ŞİMDİ DOKUN!' : 'Bekle... gerçek vuruşu kolla', W / 2, H * 0.93, { size: 16, color: state === 'bite' ? C.amber : C.cream });
      }
      if (show) {
        const k = Math.min(1, show.t * 4);
        g.save(); g.globalAlpha = k;
        drawFish(g, show.c, W / 2, H * 0.5 - (1 - k) * 60, (0.8 + 0.5 * k) * show.c.s * Math.min(1.3, W / 360), Math.sin(show.t * 9) * 0.25);
        g.restore();
      }
      F.draw(g);
      pill(g, 12, 8, `Av ${caught}/${need}`);
      if (snaps) pill(g, W - 12, 8, `Kopan ${snaps}`, { align: 'right', color: '#ffb3a8' });
      vignette(g, W, H, ctx.night ? 0.6 : 0.35);
      flash(g, W, H, flCol, fl * 0.35);
    }

    function onPointer(type, x, y, id) {
      if (type === 'down') { ptrs.add(id ?? 0); if (state !== 'reel') press(); }
      else if (type === 'up') ptrs.delete(id ?? 0);
    }
    function onKey(code, down) {
      if (code !== 'Space' && code !== 'Enter') return;
      if (down && !keyHeld && state !== 'reel') press();
      keyHeld = down;
    }
    return game;
  },
};
