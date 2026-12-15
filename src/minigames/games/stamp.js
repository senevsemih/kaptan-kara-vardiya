// Damga: papers slide under the stamp; slam it when the stamp box lines up. Skip cancelled ones.
import { C, clamp, lerp, rr, panel, text, circle, woodBg, vignette, fx, flash, finish, wrapCtx, pill, shadowEllipse } from './_kit.js';

const DUR = 25;
const TITLES = ['GÜMRÜK BEYANI', 'MÜRETTEBAT LİSTESİ', 'KUMANYA LİSTESİ', 'YÜK MANİFESTOSU', 'ATIK MAKBUZU', 'SAĞLIK BEYANI'];

export default {
  id: 'stamp',
  title: 'Damga',
  help: 'Kutucuk damganın altına gelince dokun. İPTAL yazanı damgalama! (klavye: Boşluk)',
  duration: DUR,
  cat: 'paper',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    const need = P.count || Math.round(6 + D * 2);
    const speed = lerp(0.26, 0.42, D);     // paper widths... fraction of W per second
    const tol = lerp(30, 15, D);
    let W = ctx.W, H = ctx.H, t = 0, fl = 0, flCol = '#fff';
    const F = fx();
    const papers = [];
    let good = 0, bad = 0, slam = 0, cool = 0, spawnGap = 0;
    const marks = [];
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey };

    const pw = () => clamp(Math.min(W * 0.42, H * 0.55), 140, 230);
    const ph = () => pw() * 1.25;
    const lineX = () => W * 0.5;
    const deskY = () => H * 0.56;
    function spawn() {
      papers.push({ x: -pw() / W * 0.6, cancel: D > 0.4 && good > 0 && Math.random() < 0.18 + D * 0.15, stamped: false, title: ctx.pick(TITLES),
        box: ctx.rand(0.25, 0.75), rot: ctx.rand(-0.04, 0.04), ok: false, seed: Math.random() * 9 });
    }
    spawn();

    function boxX(p) { return p.x * W - pw() / 2 + p.box * pw(); }

    function doStamp() {
      if (game.done || cool > 0) return;
      slam = 1; cool = 0.28;
      let best = null, bd = 1e9;
      for (const p of papers) { if (p.stamped) continue; const d = Math.abs(boxX(p) - lineX()); if (d < bd) { bd = d; best = p; } }
      const sy = deskY();
      if (best && bd < pw() * 0.5) {
        best.stamped = true;
        const local = { dx: lineX() - best.x * W, ok: bd < tol && !best.cancel };
        best.mark = local;
        if (best.cancel) {
          bad++; ctx.sfx('bad'); ctx.haptic(90); ctx.shake(7); fl = 0.5; flCol = C.red;
          F.pop(lineX(), sy - 70, 'İPTAL EVRAK!', C.red, 22);
          if (Math.random() < 0.5) ctx.say('Hay ben o evrakın...');
          good = Math.max(0, good - 1);
        } else if (bd < tol) {
          good++; best.ok = true; ctx.sfx('hit'); ctx.haptic(25); ctx.shake(4);
          F.burst(lineX(), sy, 14, { cols: ['#b5231c', '#e0473c', '#7a120d'], speed: 160, r: 2.5, g: 200 });
          F.ring(lineX(), sy, C.red, 34);
          F.pop(lineX(), sy - 80, bd < tol * 0.4 ? 'TAM İSABET!' : 'ONAY', bd < tol * 0.4 ? C.amber : C.brass2, bd < tol * 0.4 ? 24 : 20);
        } else {
          bad++; ctx.sfx('paper'); ctx.haptic(50); ctx.shake(2);
          F.pop(lineX(), sy - 70, 'KAYDI!', '#ffb3a8', 20);
        }
      } else { ctx.sfx('tap'); F.burst(lineX(), sy, 5, { col: '#c9a', speed: 60 }); }
      game.progress = clamp(good / need, 0, 1);
      if (good >= need) finish(game, ctx, true, clamp(0.95 - bad * 0.1 + 0.05 * (1 - t / DUR), 0.3, 1), 'Evraklar onaylandı');
    }

    function update(dt) {
      t += dt; fl = Math.max(0, fl - dt * 2); slam = Math.max(0, slam - dt * 5); cool -= dt;
      F.update(dt);
      if (game.done) return;
      for (let i = papers.length - 1; i >= 0; i--) {
        const p = papers[i]; p.x += speed * dt * (400 / Math.max(300, W)) * (W > H ? 1.4 : 1);
        if (p.x * W - pw() / 2 > W + 20) papers.splice(i, 1);
      }
      const last = papers[papers.length - 1];
      spawnGap = lerp(1.25, 1.05, D);
      if (!last || last.x * W - pw() / 2 > pw() * (spawnGap - 1) + 10) spawn();
    }

    function drawPaper(g, p) {
      const w = pw(), h = ph(), x = p.x * W, y = deskY();
      g.save(); g.translate(x, y); g.rotate(p.rot);
      g.save(); g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 10; g.shadowOffsetY = 5;
      const gr = g.createLinearGradient(0, -h / 2, 0, h / 2); gr.addColorStop(0, '#f8f0dc'); gr.addColorStop(1, '#e3d6b6');
      g.fillStyle = gr; rr(g, -w / 2, -h / 2, w, h, 4); g.fill(); g.restore();
      text(g, p.title, 0, -h / 2 + 18, { size: Math.max(10, w * 0.07), color: C.ink, shadow: false, weight: 800 });
      text(g, 'M/V ÇİLE', 0, -h / 2 + 36, { size: Math.max(9, w * 0.055), color: '#5c513e', shadow: false });
      g.strokeStyle = 'rgba(60,50,35,.35)'; g.lineWidth = 1;
      for (let i = 0; i < 6; i++) { const yy = -h / 2 + 52 + i * 12; g.beginPath(); g.moveTo(-w / 2 + 14, yy); g.lineTo(w / 2 - 14 - ((i * 37 + p.seed * 10) % 40), yy); g.stroke(); }
      const bx = -w / 2 + p.box * w, by = h * 0.22;
      g.setLineDash([5, 4]); g.strokeStyle = '#3a5a8a'; g.lineWidth = 2; rr(g, bx - 26, by - 22, 52, 44, 4); g.stroke(); g.setLineDash([]);
      text(g, 'MÜHÜR', bx, by + 30, { size: 9, color: '#3a5a8a', shadow: false });
      if (p.cancel) {
        g.save(); g.rotate(-0.35); g.strokeStyle = 'rgba(200,30,25,.85)'; g.lineWidth = 3; rr(g, -w * 0.32, -h * 0.12, w * 0.64, 34, 4); g.stroke();
        text(g, 'İPTAL', 0, -h * 0.12 + 17, { size: 22, color: 'rgba(200,30,25,.9)', shadow: false, weight: 900 }); g.restore();
      }
      if (p.mark) {
        const m = p.mark;
        g.save(); g.translate(m.dx, by); g.rotate(p.seed % 0.6 - 0.3);
        const col = m.ok ? 'rgba(190,30,25,.88)' : 'rgba(120,60,140,.7)';
        circle(g, 0, 0, 25, null, col, 3); circle(g, 0, 0, 19, null, col, 1.5);
        text(g, m.ok ? 'ONAY' : 'HATA', 0, 1, { size: 11, color: col, shadow: false, weight: 900 });
        g.restore();
      }
      g.restore();
    }

    function drawStamp(g) {
      const x = lineX(), base = deskY() + ph() * 0.22;
      const up = 1 - slam, y = base - 40 - up * 70;
      const sq = slam > 0.6 ? 1 + (slam - 0.6) * 0.6 : 1;
      shadowEllipse(g, x, base, 30 * (1.2 - up * 0.4), 9, 0.25 + slam * 0.2);
      g.save(); g.translate(x, y); g.scale(sq, 2 - sq);
      const hg = g.createLinearGradient(-14, 0, 14, 0); hg.addColorStop(0, '#5a3418'); hg.addColorStop(1, '#2e180a');
      g.fillStyle = hg; rr(g, -11, -70, 22, 46, 8); g.fill();
      circle(g, 0, -76, 16, '#6b3d1c', '#2e180a', 2);
      const bg = g.createLinearGradient(0, -26, 0, 14); bg.addColorStop(0, C.brass2); bg.addColorStop(1, C.brassD);
      g.fillStyle = bg; rr(g, -32, -26, 64, 24, 5); g.fill();
      g.fillStyle = '#8e1f1a'; rr(g, -28, -2, 56, 10, 3); g.fill();
      g.restore();
    }

    function draw(g, w, h) {
      W = w; H = h;
      woodBg(g, W, H);
      const y = deskY();
      g.save(); g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, y - ph() / 2 - 10, W, ph() + 20); g.restore();
      for (const p of papers) drawPaper(g, p);
      g.save(); g.strokeStyle = 'rgba(240,211,138,.55)'; g.lineWidth = 2; g.setLineDash([8, 8]);
      g.beginPath(); g.moveTo(lineX(), y - ph() / 2 - 14); g.lineTo(lineX(), y + ph() / 2 + 14); g.stroke(); g.restore();
      g.save(); g.fillStyle = 'rgba(82,196,122,.18)'; g.fillRect(lineX() - tol, y - ph() / 2 - 14, tol * 2, ph() + 28); g.restore();
      drawStamp(g);
      F.draw(g);
      pill(g, 12, 8, `Onay ${good}/${need}`);
      if (bad) pill(g, W - 12, 8, `Hata ${bad}`, { align: 'right', color: '#ffb3a8' });
      if (t < 2.5) text(g, 'Kutu çizgide → dokun!', W / 2, H - 22, { size: 18, color: C.brass2 });
      vignette(g, W, H, 0.45);
      flash(g, W, H, flCol, fl * 0.35);
    }

    function onPointer(type) { if (type === 'down') doStamp(); }
    function onKey(code, down) { if (down && (code === 'Space' || code === 'Enter')) doStamp(); }
    return game;
  },
};
