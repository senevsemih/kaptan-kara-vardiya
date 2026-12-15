// Sinyal bayrakları: pick the ICS flag matching the message and hoist it up the halyard.
import { C, clamp, lerp, rr, panel, text, circle, vignette, fx, flash, finish, wrapCtx, pill, easeOutBack, easeOut } from './_kit.js';

const DUR = 28;
const R = '#d62b2b', B = '#1f4fa6', Y = '#f2c21b', Wh = '#f6f3ea', K = '#17171a';

// Each flag: meaning + painter(g,w,h) in a 0..w x 0..h box, optional swallowtail.
const FLAGS = {
  A: { m: 'Dalgıç var, uzak dur', tail: 1, p: (g, w, h) => { box(g, 0, 0, w / 2, h, Wh); box(g, w / 2, 0, w / 2, h, B); } },
  B: { m: 'Tehlikeli yük elleçliyorum', tail: 1, p: (g, w, h) => box(g, 0, 0, w, h, R) },
  C: { m: 'Evet (olumlu)', p: (g, w, h) => [B, Wh, R, Wh, B].forEach((c, i) => box(g, 0, i * h / 5, w, h / 5 + 0.5, c)) },
  D: { m: 'Uzak dur, manevram zor', p: (g, w, h) => { box(g, 0, 0, w, h, Y); box(g, 0, h / 4, w, h / 2, B); } },
  E: { m: 'Rotamı sancağa değiştiriyorum', p: (g, w, h) => { box(g, 0, 0, w, h / 2, B); box(g, 0, h / 2, w, h / 2, R); } },
  F: { m: 'Arızalıyım, benimle haberleşin', p: (g, w, h) => { box(g, 0, 0, w, h, Wh); poly(g, R, [[w / 2, 0], [w, h / 2], [w / 2, h], [0, h / 2]]); } },
  G: { m: 'Kılavuz istiyorum', p: (g, w, h) => { for (let i = 0; i < 6; i++) box(g, i * w / 6, 0, w / 6 + 0.5, h, i % 2 ? B : Y); } },
  H: { m: 'Gemide kılavuz var', p: (g, w, h) => { box(g, 0, 0, w / 2, h, Wh); box(g, w / 2, 0, w / 2, h, R); } },
  I: { m: 'Rotamı iskeleye değiştiriyorum', p: (g, w, h) => { box(g, 0, 0, w, h, Y); circle(g, w / 2, h / 2, h * 0.28, K); } },
  K: { m: 'Sizinle haberleşmek istiyorum', p: (g, w, h) => { box(g, 0, 0, w / 2, h, Y); box(g, w / 2, 0, w / 2, h, B); } },
  L: { m: 'Geminizi hemen durdurun', p: (g, w, h) => quarters(g, w, h, Y, K) },
  N: { m: 'Hayır (olumsuz)', p: (g, w, h) => { for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) box(g, i * w / 4, j * h / 4, w / 4 + 0.5, h / 4 + 0.5, (i + j) % 2 ? Wh : B); } },
  O: { m: 'Denize adam düştü!', p: (g, w, h) => { poly(g, Y, [[0, 0], [w, h], [0, h]]); poly(g, R, [[0, 0], [w, 0], [w, h]]); } },
  P: { m: 'Gemi kalkıyor, herkes gemiye', p: (g, w, h) => { box(g, 0, 0, w, h, B); box(g, w / 3, h / 3, w / 3, h / 3, Wh); } },
  Q: { m: 'Gemim sağlıklı, serbest pratika istiyorum', p: (g, w, h) => box(g, 0, 0, w, h, Y) },
  S: { m: 'Makinelerim tornistan çalışıyor', p: (g, w, h) => { box(g, 0, 0, w, h, Wh); box(g, w / 3, h / 3, w / 3, h / 3, B); } },
  T: { m: 'Benden uzak durun, çift trol', p: (g, w, h) => [R, Wh, B].forEach((c, i) => box(g, i * w / 3, 0, w / 3 + 0.5, h, c)) },
  U: { m: 'Tehlikeye doğru gidiyorsunuz', p: (g, w, h) => quarters(g, w, h, R, Wh) },
  V: { m: 'Yardım istiyorum', p: (g, w, h) => { box(g, 0, 0, w, h, Wh); g.save(); g.strokeStyle = R; g.lineWidth = h * 0.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(w, h); g.moveTo(w, 0); g.lineTo(0, h); g.stroke(); g.restore(); } },
  X: { m: 'Niyetinizden vazgeçin, işaretimi izleyin', p: (g, w, h) => { box(g, 0, 0, w, h, Wh); box(g, w * 0.4, 0, w * 0.2, h, B); box(g, 0, h * 0.4, w, h * 0.2, B); } },
  Y: { m: 'Demir tarıyorum', p: (g, w, h) => { box(g, 0, 0, w, h, Y); g.save(); g.strokeStyle = R; g.lineWidth = w * 0.1; for (let i = -4; i < 8; i++) { g.beginPath(); g.moveTo(i * w * 0.2, h); g.lineTo(i * w * 0.2 + h, 0); g.stroke(); } g.restore(); } },
  Z: { m: 'Römorkör istiyorum', p: (g, w, h) => { const c = [w / 2, h / 2]; poly(g, Y, [[0, 0], [w, 0], c]); poly(g, B, [[w, 0], [w, h], c]); poly(g, R, [[0, h], [w, h], c]); poly(g, K, [[0, 0], [0, h], c]); } },
};
function box(g, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x, y, w, h); }
function poly(g, c, pts) { g.fillStyle = c; g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }
function quarters(g, w, h, a, b) { box(g, 0, 0, w / 2, h / 2, a); box(g, w / 2, 0, w / 2, h / 2, b); box(g, 0, h / 2, w / 2, h / 2, b); box(g, w / 2, h / 2, w / 2, h / 2, a); }

// Draw a waving flag with its hoist at (x,y).
function drawFlag(g, L, x, y, w, h, t, wave) {
  const f = FLAGS[L]; const strips = 12;
  const shape = () => {
    g.beginPath(); g.moveTo(0, 0); g.lineTo(w, 0);
    if (f.tail) g.lineTo(w * 0.72, h / 2);
    g.lineTo(w, h); g.lineTo(0, h); g.closePath();
  };
  g.save(); g.translate(x, y);
  g.save(); g.translate(3, 5); g.fillStyle = 'rgba(0,0,0,.22)'; shape(); g.fill(); g.restore();
  for (let i = 0; i < strips; i++) {
    const sx = (i / strips) * w, sw = w / strips + 0.8;
    const off = wave ? Math.sin(t * 6 - i * 0.6) * (i / strips) * h * 0.12 : 0;
    g.save(); g.beginPath(); g.rect(sx, -h, sw, h * 3); g.clip();
    g.translate(0, off); shape(); g.clip(); f.p(g, w, h);
    const shade = wave ? Math.cos(t * 6 - i * 0.6) * 0.12 : 0;
    g.fillStyle = shade > 0 ? `rgba(255,255,255,${shade})` : `rgba(0,0,0,${-shade})`; g.fillRect(sx, 0, sw, h);
    g.restore();
  }
  g.restore();
}

export default {
  id: 'flags',
  title: 'Sinyal bayrakları',
  help: 'Mesajın bayrağını bul ve dokun: gönderde çekilsin.',
  duration: DUR,
  cat: 'general',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const need = clamp(P.count || Math.round(5 + D * 2), 2, 8);
    const showLetter = P.letter ?? D <= 0.6;
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    const pool = Object.keys(FLAGS).sort(() => Math.random() - 0.5);
    let qi = 0, right = 0, mistakes = 0, fl = 0, qT = 0, shakeT = 0;
    const hoisted = []; // {L, t0}
    let q = null;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer };

    function newQ() {
      const ans = pool[qi++ % pool.length];
      const opts = [ans]; const others = Object.keys(FLAGS).filter((k) => k !== ans).sort(() => Math.random() - 0.5);
      while (opts.length < 4) opts.push(others.pop());
      opts.sort(() => Math.random() - 0.5);
      q = { ans, opts, bad: [] }; qT = 0;
    }
    newQ();

    function lay() {
      const portrait = H > W * 1.05;
      if (portrait) {
        const top = 36, mh = H * 0.36;
        const gy = top + mh + 10, gh = H - gy - 10, cw = (W - 30) / 2, ch = (gh - 10) / 2;
        return { mast: { x: 30, y: top, h: mh }, prompt: { x: 88, y: top + 6, w: W - 100, h: mh - 12 },
          cards: [0, 1, 2, 3].map((i) => ({ x: 10 + (i % 2) * (cw + 10), y: gy + ((i / 2) | 0) * (ch + 10), w: cw, h: ch })) };
      }
      const top = 34, mw = W * 0.2, ph = H * 0.3, gy = top + ph + 10, cw = (W - mw - 20 - 30) / 4, ch = H - gy - 10;
      return { mast: { x: 28, y: top, h: H - top - 14 }, prompt: { x: mw + 10, y: top, w: W - mw - 20, h: ph },
        cards: [0, 1, 2, 3].map((i) => ({ x: mw + 10 + i * (cw + 10), y: gy, w: cw, h: ch })) };
    }

    function choose(i) {
      if (game.done || !q) return;
      const L = q.opts[i]; if (q.bad.includes(L)) return;
      const c = lay().cards[i];
      if (L === q.ans) {
        right++; hoisted.push({ L, t0: t });
        ctx.sfx('rope'); ctx.sfx('ok'); ctx.haptic(20);
        F.burst(c.x + c.w / 2, c.y + c.h / 2, 18, { cols: [C.brass2, '#fff', Y], speed: 220, r: 3 });
        F.pop(c.x + c.w / 2, c.y + c.h / 2 - 10, 'DOĞRU!', C.green, 22);
        game.progress = right / need;
        if (right >= need) finish(game, ctx, true, clamp(1 - mistakes * 0.12 - t / DUR * 0.25, 0.3, 1), 'Bayraklar çekildi');
        else newQ();
      } else {
        q.bad.push(L); mistakes++; fl = 0.5; shakeT = 0.4;
        ctx.sfx('bad'); ctx.haptic(80); ctx.shake(6);
        F.pop(c.x + c.w / 2, c.y + c.h / 2, `${L} değil!`, C.red, 20);
        if (mistakes === 3) ctx.say('Bu bayrakların hepsi aynı renk lan, kim icat etti bunu?');
      }
    }

    function update(dt) {
      t += dt; qT += dt; fl = Math.max(0, fl - dt * 2); shakeT = Math.max(0, shakeT - dt);
      F.update(dt);
    }

    function draw(g, w, h) {
      W = w; H = h;
      const L = lay();
      const sky = g.createLinearGradient(0, 0, 0, H);
      if (ctx.night) { sky.addColorStop(0, '#040a18'); sky.addColorStop(1, '#14294a'); } else { sky.addColorStop(0, '#5f93bd'); sky.addColorStop(1, '#c9dce4'); }
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      // mast + halyard
      const m = L.mast;
      const mg = g.createLinearGradient(m.x - 5, 0, m.x + 5, 0); mg.addColorStop(0, '#9aa6b2'); mg.addColorStop(1, '#4a5562');
      g.fillStyle = mg; rr(g, m.x - 4, m.y, 8, m.h, 3); g.fill();
      circle(g, m.x, m.y, 6, C.brass, C.brassD, 2);
      g.strokeStyle = 'rgba(240,230,210,.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(m.x + 7, m.y + 4); g.lineTo(m.x + 7, m.y + m.h); g.stroke();
      const fh = clamp(m.h / (need + 1) * 0.8, 12, 30), fw = fh * 1.45;
      hoisted.forEach((f, i) => {
        const k = easeOut(clamp((t - f.t0) / 0.9, 0, 1));
        const ty = m.y + 6 + i * (fh + 4), y = lerp(m.y + m.h - fh, ty, k);
        drawFlag(g, f.L, m.x + 7, y, fw, fh, t + i, true);
      });
      // prompt
      const p = L.prompt;
      panel(g, p.x, p.y, p.w, p.h, { r: 12, top: 'rgba(20,41,74,.95)', bot: 'rgba(7,17,31,.95)' });
      const big = Math.min(p.h * 0.42, 52);
      if (showLetter) text(g, q.ans, p.x + p.w / 2, p.y + p.h * 0.36, { size: big, color: C.brass2 });
      else text(g, 'MESAJ', p.x + p.w / 2, p.y + p.h * 0.28, { size: 14, color: C.steel2 });
      const msg = FLAGS[q.ans].m; const fs = clamp(p.w / Math.max(12, msg.length) * 1.7, 13, 22);
      text(g, msg, p.x + p.w / 2, p.y + p.h * (showLetter ? 0.75 : 0.6), { size: fs, color: C.cream });
      // cards
      L.cards.forEach((c, i) => {
        const Lt = q.opts[i], bad = q.bad.includes(Lt);
        const pop = easeOutBack(clamp(qT * 4 - i * 0.3, 0, 1));
        const jig = bad && shakeT > 0 ? Math.sin(t * 60) * 5 * shakeT : 0;
        g.save(); g.translate(c.x + c.w / 2 + jig, c.y + c.h / 2); g.scale(pop, pop); g.translate(-c.w / 2, -c.h / 2);
        panel(g, 0, 0, c.w, c.h, { r: 12, top: bad ? '#4a2422' : '#2a4a74', bot: bad ? '#2a1110' : '#14294a' });
        const fw2 = Math.min(c.w * 0.72, c.h * 0.9), fh2 = fw2 * 0.68;
        g.globalAlpha = bad ? 0.35 : 1;
        drawFlag(g, Lt, (c.w - fw2) / 2, (c.h - fh2) / 2 - (D <= 0.6 ? 6 : 0), fw2, fh2, t + i * 0.7, true);
        g.globalAlpha = 1;
        if (bad) text(g, '✕', c.w / 2, c.h / 2, { size: 40, color: C.red });
        g.restore();
      });
      F.draw(g);
      pill(g, 10, 6, `Bayrak ${right}/${need}`);
      if (mistakes) pill(g, W - 10, 6, `Hata ${mistakes}`, { align: 'right', color: '#ffb3a8' });
      vignette(g, W, H, 0.35);
      flash(g, W, H, C.red, fl * 0.3);
    }

    function onPointer(type, x, y) {
      if (type !== 'down') return;
      lay().cards.forEach((c, i) => { if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) choose(i); });
    }
    return game;
  },
};
