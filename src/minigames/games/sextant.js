// Sextant: drag the reflected star down onto the rolling horizon and record the sight at the right moment.
import { C, clamp, lerp, rr, panel, text, circle, vignette, fx, flash, finish, wrapCtx, pill, roundButton } from './_kit.js';

const DUR = 28;

export default {
  id: 'sextant',
  title: 'Sekstant',
  help: 'Yıldızı sürükleyip ufka değdir, sonra KAYDET. (klavye: ↑ ↓, Boşluk)',
  duration: DUR,
  cat: 'night',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const need = P.count || 3;
    const day = !ctx.night;
    const roll = (lerp(0.05, 0.16, D) + (ctx.weather === 'storm' ? 0.07 : 0)) ;
    const tol = lerp(0.075, 0.045, D);
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    let star = 0, good = 0, bad = 0, fl = 0, flCol = C.green, drag = null, btnU = false, btnD = false, press = 0, cool = 0;
    let base = ctx.rand(22, 48), shots = [];
    const stars = Array.from({ length: 70 }, () => ({ x: Math.random() * 2 - 1, y: Math.random() * 2 - 1, r: Math.random() * 1.4 + 0.3, tw: Math.random() * 6 }));
    function reset() { star = ctx.pick([-1, 1]) * ctx.rand(0.35, 0.6); }
    reset();
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, onButton,
      buttons: [{ name: 'U', label: '▲', key: 'ArrowUp' }, { name: 'D', label: '▼', key: 'ArrowDown' }, { name: 'K', label: 'KAYDET', key: 'Space' }] };

    function layout() {
      const land = W > H * 1.15;
      const R = land ? Math.min(H * 0.44, W * 0.3) : Math.min(W * 0.44, H * 0.32);
      const cx = land ? W * 0.4 : W / 2, cy = land ? H * 0.52 : H * 0.42;
      const bx = land ? W * 0.84 : W / 2, by = land ? H * 0.55 : Math.min(H - 50, cy + R + 70);
      return { land, R, cx, cy, bx, by, br: 38 };
    }
    // horizon offset (in R units) at the star's x (centre) and tilt
    const horizon = () => roll * Math.sin(t * 1.1) + roll * 0.4 * Math.sin(t * 2.3 + 1);
    const tilt = () => roll * 0.5 * Math.sin(t * 0.8 + 0.5);

    function shoot() {
      if (game.done || cool > 0) return;
      const L = layout(); press = 1; cool = 0.5;
      const err = Math.abs(star - horizon());
      if (err < tol) {
        good++; fl = 0.5; flCol = C.green; ctx.sfx('ok'); ctx.haptic(30);
        const alt = base + (horizon() + 0.5) * 2;
        shots.push(`${Math.floor(alt)}° ${((alt % 1) * 60).toFixed(1)}'`);
        F.ring(L.cx, L.cy + star * L.R, '#fff6c0', 30); F.burst(L.cx, L.cy + star * L.R, 16, { cols: ['#fff6c0', C.brass2], speed: 160, g: 0, r: 2.5 });
        F.pop(L.cx, L.cy - L.R * 0.6, err < tol * 0.4 ? 'TAM İSABET!' : 'KAYDEDİLDİ', C.brass2, 24);
        game.progress = clamp(good / need, 0, 1);
        base = ctx.rand(18, 60); reset();
        if (good >= need) finish(game, ctx, true, clamp(1 - bad * 0.12 - t / DUR * 0.3, 0.35, 1), 'Mevki bulundu');
      } else {
        bad++; fl = 0.5; flCol = C.red; ctx.sfx('bad'); ctx.haptic(70); ctx.shake(4);
        F.pop(L.cx, L.cy - L.R * 0.6, star < horizon() ? 'YUKARIDA' : 'AŞAĞIDA', '#ffb3a8', 22);
        if (bad === 2) ctx.say('GPS varken sekstant... Avrupa\'da kimse bunu yapmıyor!');
      }
    }

    function update(dt) {
      if (game.done) { F.update(dt); return; }
      t += dt; fl = Math.max(0, fl - dt * 2); press = Math.max(0, press - dt * 5); cool = Math.max(0, cool - dt);
      if (btnU) star -= dt * 0.45; if (btnD) star += dt * 0.45;
      star = clamp(star, -0.9, 0.9);
      F.update(dt);
    }

    function draw(g, w, h) {
      W = w; H = h;
      const L = layout();
      // brass instrument body background
      const bg = g.createLinearGradient(0, 0, W, H); bg.addColorStop(0, '#0b1424'); bg.addColorStop(1, '#03070e');
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      // telescope view
      g.save(); g.beginPath(); g.arc(L.cx, L.cy, L.R, 0, Math.PI * 2); g.clip();
      g.translate(L.cx, L.cy); g.rotate(tilt());
      const hy = horizon() * L.R;
      const sky = g.createLinearGradient(0, -L.R, 0, hy);
      if (day) { sky.addColorStop(0, '#6a8fb5'); sky.addColorStop(1, '#c9d9e0'); } else { sky.addColorStop(0, '#02050d'); sky.addColorStop(1, '#16294a'); }
      g.fillStyle = sky; g.fillRect(-L.R * 1.5, -L.R * 1.5, L.R * 3, L.R * 1.5 + hy);
      if (!day) stars.forEach((s) => circle(g, s.x * L.R * 1.3, s.y * L.R * 1.3 - L.R * 0.2, s.r * (0.7 + 0.3 * Math.sin(t * 3 + s.tw)), 'rgba(230,240,255,.8)'));
      const sea = g.createLinearGradient(0, hy, 0, L.R * 1.4);
      if (day) { sea.addColorStop(0, '#2b6f8a'); sea.addColorStop(1, '#0d3346'); } else { sea.addColorStop(0, '#0e2236'); sea.addColorStop(1, '#03080f'); }
      g.fillStyle = sea; g.fillRect(-L.R * 1.5, hy, L.R * 3, L.R * 1.5);
      g.strokeStyle = day ? 'rgba(255,255,255,.7)' : 'rgba(160,200,240,.5)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(-L.R * 1.5, hy); g.lineTo(L.R * 1.5, hy); g.stroke();
      g.restore();
      // split mirror: right half shows reflected body (not tilted)
      g.save(); g.beginPath(); g.arc(L.cx, L.cy, L.R, 0, Math.PI * 2); g.clip();
      g.fillStyle = day ? 'rgba(255,140,40,.12)' : 'rgba(80,120,180,.08)'; g.fillRect(L.cx, L.cy - L.R, L.R, L.R * 2);
      g.strokeStyle = 'rgba(255,255,255,.15)'; g.lineWidth = 1; g.beginPath(); g.moveTo(L.cx, L.cy - L.R); g.lineTo(L.cx, L.cy + L.R); g.stroke();
      const sy = L.cy + star * L.R;
      const near = Math.abs(star - horizon()) < tol;
      const glow = g.createRadialGradient(L.cx, sy, 1, L.cx, sy, day ? 34 : 24);
      glow.addColorStop(0, day ? 'rgba(255,200,90,.95)' : 'rgba(255,255,230,1)'); glow.addColorStop(1, 'rgba(255,200,90,0)');
      g.fillStyle = glow; g.fillRect(L.cx - 40, sy - 40, 80, 80);
      circle(g, L.cx, sy, day ? 13 : 4.5, day ? '#ffcf6a' : '#ffffff');
      if (near) circle(g, L.cx, sy, 20 + Math.sin(t * 12) * 3, null, C.green, 2);
      g.restore();
      // brass eyepiece ring
      g.save(); g.lineWidth = 16;
      const rim = g.createLinearGradient(L.cx - L.R, L.cy - L.R, L.cx + L.R, L.cy + L.R);
      rim.addColorStop(0, C.brass2); rim.addColorStop(0.5, C.brassD); rim.addColorStop(1, C.brass);
      g.strokeStyle = rim; g.beginPath(); g.arc(L.cx, L.cy, L.R + 6, 0, Math.PI * 2); g.stroke(); g.restore();
      const vg = g.createRadialGradient(L.cx, L.cy, L.R * 0.6, L.cx, L.cy, L.R);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)');
      g.fillStyle = vg; g.beginPath(); g.arc(L.cx, L.cy, L.R, 0, Math.PI * 2); g.fill();
      // micrometer drum readout
      const alt = base + (star + 0.5) * 2;
      const rx = L.land ? L.bx : L.cx + L.R * 0.55, ry = L.land ? L.by - 110 : L.cy - L.R - 8;
      panel(g, rx - 62, ry - 18, 124, 34, { r: 8, top: '#3a2c14', bot: '#1a1208', stroke: C.brass });
      text(g, `${Math.floor(alt)}° ${((alt % 1) * 60).toFixed(1)}'`, rx, ry, { size: 17, color: C.brass2, weight: 800 });
      // drum ticks scrolling
      g.save(); rr(g, rx - 60, ry + 20, 120, 18, 4); g.clip();
      g.fillStyle = '#c9a14a'; g.fillRect(rx - 60, ry + 20, 120, 18);
      g.strokeStyle = '#3a2c14'; g.lineWidth = 1.5;
      const off = (star * 600) % 12;
      for (let x = -66; x < 66; x += 12) { g.beginPath(); g.moveTo(rx + x - off, ry + 20); g.lineTo(rx + x - off, ry + 30); g.stroke(); }
      g.restore();
      roundButton(g, L.bx, L.by, L.br, 'KAYDET', { pressed: press > 0, col: near ? C.greenD : C.redD, hi: near ? '#7fe0a0' : '#f37a5f', size: 13 });
      if (t < 3.5) text(g, 'Yıldızı yukarı-aşağı sürükle', L.cx, L.cy + L.R + (L.land ? 18 : 26), { size: 14, color: C.brass2 });
      F.draw(g);
      pill(g, 12, 8, `Gözlem ${good}/${need}`);
      if (shots.length) pill(g, W - 12, 8, shots[shots.length - 1], { align: 'right', size: 13 });
      vignette(g, W, H, 0.35);
      flash(g, W, H, flCol, fl * 0.3);
    }

    function onPointer(type, x, y, id) {
      const L = layout();
      if (type === 'down') {
        if (Math.hypot(x - L.bx, y - L.by) < L.br + 14) { shoot(); return; }
        drag = { id, y, s: star }; ctx.sfx('tick');
      } else if (type === 'move' && drag && drag.id === id) {
        const before = star;
        star = clamp(drag.s + (y - drag.y) / L.R * 0.7, -0.9, 0.9);
        if (Math.floor(before * 30) !== Math.floor(star * 30)) ctx.sfx('tick');
      } else if (type === 'up' && drag && drag.id === id) drag = null;
    }
    function onButton(name, down) { if (name === 'U') btnU = down; else if (name === 'D') btnD = down; else if (name === 'K' && down) shoot(); }
    function onKey(code, down) {
      if (code === 'ArrowUp') btnU = down; else if (code === 'ArrowDown') btnD = down; else if (code === 'Space' && down) shoot();
    }
    return game;
  },
};
