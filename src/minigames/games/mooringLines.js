// Palamar sık: keep three mooring lines in the green by holding their winch buttons.
import { C, clamp, lerp, rr, panel, text, circle, vignette, fx, flash, finish, wrapCtx, pill, roundButton, vgrad, shadowEllipse } from './_kit.js';

const DUR = 28;
const G0 = 0.42, G1 = 0.74, RED = 0.88;

export default {
  id: 'mooringLines',
  title: 'Palamar sık',
  help: 'Gevşeyen halatın vira düğmesini basılı tut; kırmızıya kaçırma! (klavye: 1-2-3)',
  duration: DUR,
  cat: 'lines',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const storm = ctx.weather === 'storm' || !!P.storm;
    const goal = P.goal || lerp(12, 16, D);
    const names = ['BAŞ', 'SPRİNG', 'KIÇ'];
    const lines = [0.38, 0.5, 0.44].map((T, i) => ({ T, held: 0, red: 0, drift: lerp(0.04, 0.085, D) * (storm ? 1.3 : 1) * (0.75 + Math.random() * 0.5), vib: 0, snapped: false, name: names[i] }));
    let W = ctx.W, H = ctx.H, t = 0, green = 0, fl = 0, flCol = C.red, surgeT = ctx.rand(2, 4), drift = 0, tickT = 0;
    const ptr = new Map(), keys = [0, 0, 0];
    const F = fx();
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey };

    function lay() {
      const qy = H * (H > W ? 0.58 : 0.55);
      const cols = lines.map((_, i) => W * (0.18 + i * 0.32));
      const br = clamp(Math.min(W, H) * 0.085, 26, 40);
      return { qy, cols, br, by: H - br - 12, gy: qy + 14, gh: H - qy - br * 2 - 36 };
    }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2);
      if (!game.done) {
        surgeT -= dt;
        if (surgeT <= 0) {
          surgeT = ctx.rand(lerp(3.5, 1.8, D), lerp(5, 3, D));
          const l = ctx.pick(lines.filter((q) => !q.snapped));
          if (l) { const up = Math.random() < 0.3; l.T = clamp(l.T + (up ? 0.12 : -0.16), 0, 1); ctx.sfx('whoosh'); l.vib = 0.6;
            const L = lay(), i = lines.indexOf(l); F.pop(L.cols[i], L.qy - 30, up ? 'ÇEKTİ!' : 'BOŞALDI!', up ? C.amber : '#9fd3ff', 17); }
        }
        let allG = true;
        lines.forEach((l, i) => {
          const held = l.held || keys[i];
          l.T += (held ? 0.36 : 0) * dt - l.drift * dt - (l.T > 0.78 ? 0.07 * dt : 0) + Math.sin(t * 1.7 + i * 2) * 0.012 * dt * (storm ? 3 : 1);
          l.T = clamp(l.T, 0, 1); l.vib = Math.max(0, l.vib - dt);
          if (held && Math.random() < dt * 8) ctx.sfx('ratchet');
          if (l.T > RED) {
            l.red += dt; l.vib = 0.3;
            if (Math.random() < dt * 10) ctx.haptic(10);
            if (l.red > 1.5) snap(i);
          } else l.red = Math.max(0, l.red - dt * 2);
          if (l.T < G0 || l.T > G1) allG = false;
        });
        if (allG && !game.done) {
          green += dt; tickT -= dt; if (tickT <= 0) { tickT = 1; ctx.sfx('tick'); }
          game.progress = clamp(green / goal, 0, 1);
          if (green >= goal) finish(game, ctx, true, clamp(0.6 + 0.4 * (1 - t / DUR) + 0.1, 0.4, 1), 'Gemi kıyıda sağlam');
        }
      }
      const slack = lines.reduce((s, l) => s + Math.max(0, G0 - l.T), 0) / 3;
      drift = lerp(drift, slack, Math.min(1, dt * 2));
      F.update(dt);
    }

    function snap(i) {
      const l = lines[i]; l.snapped = true; fl = 1; flCol = '#fff';
      ctx.sfx('alarm'); ctx.sfx('hit'); ctx.haptic(250); ctx.shake(16);
      const L = lay();
      F.burst(L.cols[i], L.qy - 40, 40, { cols: ['#d8b77d', '#fff', C.amber], speed: 380, r: 3, kind: 'flake' });
      F.pop(L.cols[i], L.qy - 60, 'HALAT KOPTU!', C.red, 26);
      ctx.say('Kopan halat adamı ikiye böler! Ölmeyeceğim, Avrupa’yı görmeden ölmeyeceğim!');
      finish(game, ctx, false, game.progress * 0.5, 'Palamar koptu');
    }

    function draw(g, w, h) {
      W = w; H = h;
      const L = lay(), hy = L.qy * 0.38;
      vgrad(g, 0, 0, W, hy, ctx.night ? ['#030814', '#14294a'] : ['#6c9cc4', '#c6dbe6']);
      vgrad(g, 0, hy, W, L.qy - hy, ctx.night ? ['#0b2238', '#061321'] : ['#2b7e98', '#0f3e55']);
      // ship hull, pushed away when slack
      const bob = Math.sin(t * 1.3) * (storm ? 5 : 2);
      const sy = hy + L.qy * 0.05 - drift * 70 + bob, sh = L.qy * 0.38, sc = 1 - drift * 0.25;
      g.save(); g.translate(W / 2, sy); g.scale(sc, sc); g.translate(-W / 2, 0);
      g.fillStyle = '#e8e4dc'; rr(g, W * 0.62, -sh * 0.55, W * 0.22, sh * 0.6, 4); g.fill();
      g.fillStyle = '#26303c'; for (let i = 0; i < 4; i++) g.fillRect(W * 0.64 + i * W * 0.05, -sh * 0.42, W * 0.03, sh * 0.1);
      const hg = g.createLinearGradient(0, 0, 0, sh); hg.addColorStop(0, '#2a3d5a'); hg.addColorStop(0.62, '#1b2a42'); hg.addColorStop(0.63, '#8e2a20'); hg.addColorStop(1, '#5e1a14');
      g.fillStyle = hg; g.beginPath(); g.moveTo(-20, 0); g.lineTo(W * 0.96, 0); g.quadraticCurveTo(W + 30, sh * 0.1, W * 0.97, sh); g.lineTo(-20, sh); g.closePath(); g.fill();
      text(g, 'M/V ÇİLE', W * 0.45, sh * 0.32, { size: 16, color: 'rgba(240,240,230,.8)', shadow: false });
      g.fillStyle = 'rgba(160,70,30,.4)'; for (let i = 0; i < 8; i++) g.fillRect(W * (0.08 + i * 0.11), sh * 0.12, 3, sh * 0.3);
      g.restore();
      const fair = L.cols.map((x) => [W / 2 + (x - W / 2) * sc, sy + sh * 0.08 * sc]);
      // quay
      vgrad(g, 0, L.qy, W, H - L.qy, ['#7d7a72', '#5c5951', '#3b3934']);
      g.fillStyle = '#2c2a26'; g.fillRect(0, L.qy, W, 6);
      g.fillStyle = '#d9b43a'; for (let x = 0; x < W; x += 40) g.fillRect(x, L.qy + 6, 20, 4);
      lines.forEach((l, i) => {
        const bx = L.cols[i], byy = L.qy + 2;
        shadowEllipse(g, bx + 3, byy + 6, 16, 5);
        g.fillStyle = '#1d232b'; rr(g, bx - 12, byy - 20, 24, 24, 6); g.fill(); circle(g, bx, byy - 20, 14, '#2b333d', '#11151a', 2);
        const f = fair[i];
        if (!l.snapped) {
          const sag = Math.max(0, G0 + 0.1 - l.T) * 120, vib = l.vib > 0 ? Math.sin(t * 70) * 3 * l.vib : 0;
          const col = l.T > RED ? `rgb(255,${130 + Math.sin(t * 20) * 60 | 0},90)` : '#d8b77d';
          g.save(); g.lineCap = 'round'; g.strokeStyle = '#3d2c17'; g.lineWidth = 7;
          g.beginPath(); g.moveTo(f[0], f[1]); g.quadraticCurveTo((f[0] + bx) / 2 + vib, (f[1] + byy) / 2 + sag + vib, bx, byy - 20); g.stroke();
          g.strokeStyle = col; g.lineWidth = 4; g.stroke(); g.restore();
        } else {
          g.save(); g.strokeStyle = '#d8b77d'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx, byy - 20); g.quadraticCurveTo(bx + 30, byy - 50, bx + 50, byy - 30); g.stroke(); g.restore();
        }
        // tension bar
        const gx = bx + L.br + 10 > W - 18 ? bx - L.br - 26 : bx + L.br + 8, gy = L.gy, gh = Math.max(40, L.by + L.br - gy);
        panel(g, gx, gy, 16, gh, { r: 6, top: '#0c1b30', bot: '#07111f', blur: 4, dy: 2, stroke: 'rgba(240,211,138,.4)' });
        const yAt = (v) => gy + gh - 3 - v * (gh - 6);
        g.fillStyle = 'rgba(82,196,122,.35)'; g.fillRect(gx + 2, yAt(G1), 12, yAt(G0) - yAt(G1));
        g.fillStyle = 'rgba(224,71,60,.4)'; g.fillRect(gx + 2, yAt(1), 12, yAt(RED) - yAt(1));
        const ok = l.T >= G0 && l.T <= G1;
        g.fillStyle = l.T > RED ? C.red : ok ? C.green : C.amber; rr(g, gx + 4, yAt(l.T), 8, gy + gh - 3 - yAt(l.T), 3); g.fill();
        g.fillStyle = '#fff'; g.fillRect(gx - 2, yAt(l.T) - 1.5, 20, 3);
        const held = !!(l.held || keys[i]);
        roundButton(g, bx, L.by, L.br, String(i + 1), { pressed: held, col: l.T < G0 ? '#7a4d0c' : C.redD, hi: l.T < G0 ? '#f6b54a' : '#f37a5f' });
        text(g, l.name, bx, L.by - L.br - 10, { size: 12, color: C.cream });
        if (l.T < G0 && !l.snapped) text(g, 'VİRA!', bx, L.qy + 26, { size: 15, color: C.amber });
      });
      F.draw(g);
      pill(g, 10, 6, `Gergin: ${green.toFixed(1)} / ${goal.toFixed(0)} sn`);
      vignette(g, W, H, 0.35);
      flash(g, W, H, flCol, fl * 0.5);
    }

    function hitBtn(x, y) { const L = lay(); for (let i = 0; i < 3; i++) if (Math.hypot(L.cols[i] - x, L.by - y) < L.br + 14) return i; return -1; }
    function onPointer(type, x, y, id) {
      if (game.done) return;
      const pid = id ?? 0;
      if (type === 'down') { const i = hitBtn(x, y); if (i >= 0) { ptr.set(pid, i); lines[i].held++; ctx.sfx('click'); ctx.haptic(10); } }
      else if (type === 'up' && ptr.has(pid)) { const i = ptr.get(pid); lines[i].held = Math.max(0, lines[i].held - 1); ptr.delete(pid); }
    }
    function onKey(code, down) { const i = ['Digit1', 'Digit2', 'Digit3'].indexOf(code); if (i >= 0) keys[i] = down ? 1 : 0; }
    return game;
  },
};
