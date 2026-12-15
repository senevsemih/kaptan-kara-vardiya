// Filika indir: free the gripes, lower the lifeboat gently by the brake lever, release both hooks together.
import { C, clamp, lerp, rr, panel, text, circle, seaBg, vignette, fx, flash, finish, wrapCtx, pill, roundButton } from './_kit.js';

const DUR = 30;
const STAGES = ['Gripe vidalarını sök', 'Fren koluyla indir', 'Kancaları birlikte aç'];

export default {
  id: 'lifeboatDrill',
  title: 'Filika indir',
  help: 'Gripe vidalarına dokun, fren kolunu basılı tutup yavaş indir, iki kancayı birlikte aç. (klavye: Boşluk)',
  duration: DUR,
  cat: 'drill',
  create(ctx0) {
    const ctx = wrapCtx(ctx0);
    const D = ctx.diff, P = ctx.params;
    let W = ctx.W, H = ctx.H, t = 0;
    const F = fx();
    const roll = (ctx.weather === 'storm' ? 2 : 1) * lerp(0.6, 1.3, D);
    const pinHp = 2 + Math.round(D * 2);
    const pins = [{ side: -1, hp: pinHp }, { side: 1, hp: pinHp }];
    const safeV = P.safeV || lerp(0.17, 0.11, D);
    let stage = 0, pos = 0, vel = 0, holding = false, keyHeld = false, ptrs = new Set();
    let splashHard = 0, syncFails = 0, hooks = [false, false], hookT = 0, onload = 0, onloadHeld = false;
    let fl = 0, flCol = '#fff', stageT = 0, away = 0, impactV = 0;
    const game = { progress: 0, done: false, result: null, update, draw, onPointer, onKey, timeout };

    function L() {
      const deckY = H * 0.2, waterY = H * 0.8;
      const bw = Math.min(W * 0.72, 340), bh = Math.max(34, bw * 0.2);
      const sway = Math.sin(t * 1.2) * 6 * roll;
      const bx = W / 2 + sway + away * W * 0.8;
      const by = lerp(deckY + bh * 0.6, waterY - bh * 0.35, pos) + (stage >= 2 ? Math.sin(t * 2.4) * 3 : 0);
      const lever = { x: W - Math.max(48, W * 0.09), y: H - Math.max(50, H * 0.11), r: 38 };
      const onBtn = { x: Math.max(48, W * 0.09), y: H - Math.max(50, H * 0.11), r: 36 };
      return { deckY, waterY, bw, bh, bx, by, ang: Math.sin(t * 1.3) * 0.03 * roll * (stage >= 2 ? 0.4 : 1), lever, onBtn };
    }
    const hookPos = (l, s) => ({ x: l.bx + s * l.bw * 0.36, y: l.by - l.bh * 0.55 });

    function setProgress() { game.progress = clamp((stage + (stage === 0 ? (2 * pinHp - pins[0].hp - pins[1].hp) / (2 * pinHp) : stage === 1 ? pos : hooks.filter(Boolean).length / 2)) / 3, 0, 1); }

    function nextStage() {
      stage++; stageT = 0; ctx.sfx('ok'); F.pop(W / 2, H * 0.4, stage < 3 ? STAGES[stage] : 'FİLİKA SUDA!', C.brass2, 20);
      if (stage === 3) {
        const sc = clamp(1 - splashHard * 0.3 - syncFails * 0.1 - 0.25 * (t / DUR), 0.3, 1);
        finish(game, ctx, true, sc, splashHard ? 'Sert indi ama tamam' : 'Kitap gibi tatbikat');
      }
    }

    function tap(x, y) {
      if (game.done) return;
      const l = L();
      if (stage === 0) {
        for (const p of pins) {
          if (p.hp <= 0) continue;
          const q = hookPos(l, p.side * 0.75);
          if (Math.hypot(x - q.x, y - (l.by - l.bh * 0.1)) < 40) {
            p.hp--; ctx.sfx('ratchet'); ctx.haptic(15);
            F.burst(q.x, l.by - l.bh * 0.1, 6, { cols: ['#d8d8d8', C.brass2], speed: 120, r: 2 });
            if (p.hp <= 0) { ctx.sfx('metal'); F.pop(q.x, l.by - l.bh, 'SÖKÜLDÜ', C.brass2, 18); ctx.shake(2); }
            if (pins.every((pp) => pp.hp <= 0)) nextStage();
            setProgress(); return;
          }
        }
      } else if (stage === 2) {
        for (let i = 0; i < 2; i++) {
          const q = hookPos(l, i ? 1 : -1);
          if (!hooks[i] && Math.hypot(x - q.x, y - q.y) < 42) {
            hooks[i] = true; ctx.sfx('click'); ctx.haptic(20);
            F.burst(q.x, q.y, 8, { cols: [C.amber, '#fff'], speed: 140, r: 2.5 });
            if (hooks[0] && hooks[1]) { ctx.sfx('metal'); nextStage(); } else hookT = 1.2;
            setProgress(); return;
          }
        }
      }
    }

    function update(dt) {
      F.update(dt); fl = Math.max(0, fl - dt * 2);
      holding = ptrs.size > 0 || keyHeld;
      if (stage >= 3 && stageT > 0.6) away = Math.min(1, away + dt * 0.25);
      if (game.done) { t += dt; stageT += dt; return; }
      t += dt; stageT += dt;
      const l = L();
      if (stage === 1) {
        if (holding) { vel = Math.min(0.42, vel + dt * 0.32); if (Math.random() < dt * 10) ctx.sfx('ratchet'); }
        else vel = Math.max(0, vel - dt * 1.1);
        pos += vel * dt;
        if (pos >= 1) {
          pos = 1; impactV = vel;
          const hard = vel > safeV;
          F.burst(l.bx, l.waterY, hard ? 40 : 16, { cols: [C.foam, '#fff', '#9fd0e0'], speed: hard ? 300 : 140, g: 500, r: 4, spread: 2.4, angle: -Math.PI / 2 });
          ctx.sfx('splash'); ctx.shake(hard ? 10 : 3); ctx.haptic(hard ? 120 : 30);
          if (hard) { splashHard++; fl = 0.5; flCol = C.foam; F.pop(l.bx, l.by - 60, 'SERT İNİŞ!', C.red, 22); ctx.say('Kaptan görse kafamı keser... yavaş be!'); }
          else F.pop(l.bx, l.by - 60, 'YUMUŞAK!', C.green, 22);
          vel = 0; nextStage();
        }
      } else if (stage === 2) {
        if (hookT > 0) { hookT -= dt; if (hookT <= 0 && hooks[0] !== hooks[1]) { hooks = [false, false]; syncFails++; ctx.sfx('bad'); fl = 0.3; flCol = C.red; F.pop(W / 2, H * 0.45, 'BİRLİKTE AÇ!', C.red, 20); } }
        if (onloadHeld) { onload += dt; if (onload > 0.9) { hooks = [true, true]; ctx.sfx('metal'); nextStage(); } } else onload = Math.max(0, onload - dt * 2);
      }
      setProgress();
    }
    function timeout() { finish(game, ctx, false, clamp(game.progress * 0.6, 0, 1), 'Tatbikat yarım kaldı'); }

    function drawBoat(g, l) {
      g.save(); g.translate(l.bx, l.by); g.rotate(l.ang);
      const w = l.bw, h = l.bh;
      g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(0, h * 0.6, w * 0.5, h * 0.15, 0, 0, 7); g.fill();
      const hg = g.createLinearGradient(0, -h * 0.4, 0, h * 0.5); hg.addColorStop(0, '#ff9a3c'); hg.addColorStop(1, '#c4520f');
      g.fillStyle = hg; g.beginPath(); g.moveTo(-w / 2, -h * 0.35); g.lineTo(w / 2, -h * 0.35);
      g.quadraticCurveTo(w / 2, h * 0.5, w * 0.3, h * 0.5); g.lineTo(-w * 0.3, h * 0.5); g.quadraticCurveTo(-w / 2, h * 0.5, -w / 2, -h * 0.35); g.fill();
      g.fillStyle = '#f4efe2'; rr(g, -w * 0.38, -h * 0.95, w * 0.76, h * 0.62, h * 0.3); g.fill();
      g.fillStyle = '#2b3e5c'; for (let i = 0; i < 5; i++) { rr(g, -w * 0.32 + i * w * 0.135, -h * 0.8, w * 0.08, h * 0.25, 4); g.fill(); }
      g.strokeStyle = '#fff'; g.lineWidth = 2; g.beginPath(); g.moveTo(-w / 2, -h * 0.1); g.lineTo(w / 2, -h * 0.1); g.stroke();
      g.restore();
      text(g, 'M/V ÇİLE  •  25 KİŞİ', l.bx, l.by + l.bh * 0.2, { size: Math.max(9, l.bh * 0.24), color: '#4a1c06', shadow: false });
      if (stage === 0) for (const p of pins) {
        const q = hookPos(l, p.side * 0.75), y = l.by - l.bh * 0.1;
        g.strokeStyle = p.hp > 0 ? '#c8c8c0' : 'rgba(200,200,192,.25)'; g.lineWidth = 6;
        g.beginPath(); g.moveTo(q.x, l.by - l.bh); g.lineTo(q.x, y); g.lineTo(q.x + 10 * p.side, l.by + l.bh * 0.6); g.stroke();
        if (p.hp > 0) {
          const pulse = 1 + Math.sin(t * 6) * 0.06;
          circle(g, q.x, y, 22 * pulse, 'rgba(242,169,59,.25)', C.amber, 3);
          g.fillStyle = C.brass; rr(g, q.x - 6, y - 14, 12, 28, 4); g.fill();
          text(g, String(p.hp), q.x, y - 32, { size: 14, color: C.brass2 });
        }
      }
    }

    function draw(g, w, h) {
      W = w; H = h;
      const l = L();
      seaBg(g, W, H, l.waterY - H * 0.02, t, ctx.night);
      // ship hull wall + deck
      const hg = g.createLinearGradient(0, 0, 0, l.waterY);
      hg.addColorStop(0, '#2c3f58'); hg.addColorStop(1, '#16253a');
      g.fillStyle = hg; g.fillRect(0, 0, W, l.waterY - 4);
      g.fillStyle = C.rustD; g.fillRect(0, l.waterY - 22, W, 18);
      g.fillStyle = 'rgba(160,70,30,.35)'; for (let x = 10; x < W; x += 47) g.fillRect(x, l.waterY - 40 - (x % 30), 5, 40 + (x % 30));
      g.fillStyle = '#d9d2c0'; g.fillRect(0, l.deckY - 18, W, 6);
      for (let x = 0; x < W; x += 26) g.fillRect(x, l.deckY - 40, 3, 24);
      g.fillRect(0, l.deckY - 40, W, 3);
      // davits + falls
      for (const s of [-1, 1]) {
        const dx = l.bx - away * W * 0.8 + s * l.bw * 0.36;
        g.strokeStyle = '#e6e1d2'; g.lineWidth = 10; g.lineCap = 'round';
        g.beginPath(); g.moveTo(dx - s * 30, l.deckY - 10); g.quadraticCurveTo(dx - s * 30, l.deckY - 60, dx, l.deckY - 56); g.stroke();
        circle(g, dx, l.deckY - 56, 6, '#555');
        const q = hookPos(l, s);
        g.strokeStyle = '#cfc8a8'; g.lineWidth = 2;
        if (!(stage >= 2 && hooks[s > 0 ? 1 : 0])) { g.beginPath(); g.moveTo(dx - 3, l.deckY - 56); g.lineTo(q.x - 3, q.y); g.moveTo(dx + 3, l.deckY - 56); g.lineTo(q.x + 3, q.y); g.stroke(); }
        const open = stage >= 2 && hooks[s > 0 ? 1 : 0];
        g.strokeStyle = open ? '#888' : '#2a2a2a'; g.lineWidth = 4; g.beginPath(); g.arc(q.x, q.y + 6, 7, Math.PI * 0.2, Math.PI * (open ? 1.1 : 1.8)); g.stroke();
        if (stage === 2 && !open) circle(g, q.x, q.y, 24 + Math.sin(t * 7) * 2, 'rgba(242,169,59,.22)', C.amber, 3);
      }
      drawBoat(g, l);
      if (ctx.night) {
        g.fillStyle = 'rgba(2,6,16,.45)'; g.fillRect(0, 0, W, H);
        const lg = g.createRadialGradient(l.bx, l.by, 10, l.bx, l.by, l.bw * 0.8);
        lg.addColorStop(0, 'rgba(255,230,160,.28)'); lg.addColorStop(1, 'rgba(255,230,160,0)'); g.fillStyle = lg; g.fillRect(0, 0, W, H);
      }
      F.draw(g);
      // controls
      if (stage === 1) {
        roundButton(g, l.lever.x, l.lever.y, l.lever.r, 'FREN', { pressed: holding, col: '#6a4a10', hi: C.brass2 });
        text(g, 'Basılı tut', l.lever.x, l.lever.y - l.lever.r - 12, { size: 13, color: C.cream });
        const gx = 16, gy = H * 0.3, gh = H * 0.36;
        panel(g, gx - 4, gy - 22, 30, gh + 30, { r: 8, top: 'rgba(20,41,74,.9)', bot: 'rgba(7,17,31,.9)' });
        const sy = gy + gh * (1 - safeV / 0.42);
        g.fillStyle = 'rgba(82,196,122,.35)'; g.fillRect(gx, sy, 22, gy + gh - sy);
        g.fillStyle = vel > safeV ? C.red : C.green; const vh = gh * (vel / 0.42); g.fillRect(gx + 4, gy + gh - vh, 14, vh);
        text(g, 'HIZ', gx + 11, gy - 10, { size: 10 });
        if (pos > 0.75 && vel > safeV) text(g, 'FRENLE!', W / 2, H * 0.5, { size: 26, color: C.red, stroke: '#300', lw: 4 });
      }
      if (stage === 2) {
        roundButton(g, l.onBtn.x, l.onBtn.y, l.onBtn.r, 'ON-LOAD', { pressed: onloadHeld, size: 12, col: '#14294a', hi: '#5d7896' });
        if (onload > 0) { g.strokeStyle = C.amber; g.lineWidth = 5; g.beginPath(); g.arc(l.onBtn.x, l.onBtn.y, l.onBtn.r + 6, -Math.PI / 2, -Math.PI / 2 + (onload / 0.9) * Math.PI * 2); g.stroke(); }
      }
      // checklist
      const cw = Math.min(210, W * 0.55);
      panel(g, W - cw - 10, 8, cw, 76, { r: 10, top: 'rgba(239,228,201,.95)', bot: 'rgba(205,189,152,.95)', stroke: C.brassD });
      STAGES.forEach((s, i) => {
        const y = 22 + i * 21, done = i < stage;
        text(g, done ? '✔' : i === stage ? '▶' : '•', W - cw + 4, y, { size: 13, color: done ? C.greenD : i === stage ? C.redD : '#7a6a50', shadow: false });
        text(g, s, W - cw + 18, y, { size: 12, color: done ? '#6a8a6a' : C.ink, align: 'left', shadow: false, weight: i === stage ? 800 : 600 });
      });
      if (splashHard) pill(g, 12, 8, 'Sert iniş', { color: '#ffb3a8', size: 13 });
      vignette(g, W, H, ctx.night ? 0.6 : 0.35);
      flash(g, W, H, flCol, fl * 0.35);
    }

    function onPointer(type, x, y, id) {
      const l = L();
      if (type === 'down') {
        if (stage === 1) ptrs.add(id ?? 0);
        else if (stage === 2 && Math.hypot(x - l.onBtn.x, y - l.onBtn.y) < l.onBtn.r + 8) { onloadHeld = true; ctx.sfx('tap'); }
        else tap(x, y);
      } else if (type === 'up') { ptrs.delete(id ?? 0); onloadHeld = false; }
    }
    function onKey(code, down) {
      if (code !== 'Space' && code !== 'Enter') return;
      if (stage === 1) keyHeld = down;
      else if (down && stage === 0) { const p = pins.find((q) => q.hp > 0); if (p) { const l = L(), q = hookPos(l, p.side * 0.75); tap(q.x, l.by - l.bh * 0.1); } }
      else if (stage === 2) onloadHeld = down;
    }
    return game;
  },
};
