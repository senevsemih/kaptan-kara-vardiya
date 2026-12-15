// Ship's crane: the hook load swings like a pendulum under the trolley. Move the trolley to damp
// the swing (chase the load), lower it through the hatch opening and set it down gently on the slot.
// params: { lifts?: number (2–3), opening?: metres (hatch width), wind?: number (m/s² gust strength) }
import { C, clamp, TAU, rr, vgrad, backdrop, panel, text, fx, weather, seaBand, finish, banner, hint } from './_evkit.js';

const SPAN = 30, DEPTH = 24, DECK = 14, FLOOR = 22, BOX_W = 2.6, BOX_H = 1.3, QUAY_END = 10, HULL_X = 12;

export default {
  id: 'craneLoad',
  title: 'Vinçle yükleme',
  help: '◄ ► ile arabayı sür, sallantıyı yükün altına girerek söndür; ▼ ile ambara yavaşça indir. (klavye: oklar)',
  duration: 40,
  cat: 'lines',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const lifts = P.lifts || (d < 0.7 ? 2 : 3);
    const opening = P.opening || (7.5 - d * 2.5);
    const ox0 = 19 - opening / 2 + ctx.rand(-1.5, 1.5), ox1 = ox0 + opening;
    const windK = (typeof P.wind === 'number' ? P.wind : P.wind === 'gusty' ? 1.0 : (ctx.weather === 'storm' ? 1.4 : ctx.weather === 'rain' ? 0.6 : 0.2)) * (0.6 + d * 0.6);
    let W = ctx.W || 360, H = ctx.H || 520;
    let tx = 4, tv = 0, l = 8, hv = 0, th = 0.18, om = 0, t = 0;
    let dir = 0, hoist = 0, dragX = null;
    let done = 0, scores = [], cur = 1, hits = 0, pause = 0, end = 0, slot = 0, gust = 0;
    const F = fx(), WX = weather(ctx);
    const newSlot = () => { slot = ctx.rand(ox0 + BOX_W / 2 + 0.3, ox1 - BOX_W / 2 - 0.3); };
    newSlot();
    let sx = 1, sy = 1, X0 = 0, Y0 = 0;
    function layout() { sx = (W - 16) / SPAN; sy = (H - 60) / DEPTH; X0 = 8; Y0 = 44; }
    const px = (x) => X0 + x * sx, py = (y) => Y0 + y * sy;
    const loadX = () => tx + Math.sin(th) * l;
    const loadY = () => Math.cos(th) * l;
    function nextLift(ok, s, note) {
      scores.push(s); done++;
      F.pop(px(loadX()), py(loadY()) - 20, ok ? (s > 0.85 ? 'TAM YERİNE!' : 'İNDİ') : 'SERT!', ok && s > 0.85 ? C.green : C.amber, 20);
      if (note) ctx.say(note);
      game.progress = done / lifts;
      if (done >= lifts) { end = 1; return; }
      pause = 1.0; cur = 1; hits = 0;
    }
    const game = {
      progress: 0, done: false, result: null,
      buttons: [{ name: 'L', label: '◄', key: 'ArrowLeft' }, { name: 'D', label: '▼', key: 'ArrowDown' }, { name: 'U', label: '▲', key: 'ArrowUp' }, { name: 'R', label: '►', key: 'ArrowRight' }],
      update(dt) {
        WX.update(dt); F.update(dt);
        if (game.done) return;
        t += dt;
        if (end) { end -= dt; if (end <= 0) { const s = scores.reduce((a, b) => a + b, 0) / lifts; finish(game, ctx, true, s, 'Yükler ambarda.'); } return; }
        if (pause > 0) {
          pause -= dt;
          if (pause <= 0) { tx = 3 + ctx.rand(0, 2); tv = 0; l = 8; hv = 0; th = ctx.rand(0.1, 0.25) * (1 + d); om = 0; newSlot(); }
          return;
        }
        // trolley
        let want = dir;
        if (dragX != null && dir === 0) want = clamp((dragX - tx) * 1.2, -1, 1);
        const acc = clamp((want * 4.2 - tv) * 3, -5, 5);
        tv += acc * dt; tx += tv * dt;
        if (tx < 1) { tx = 1; tv = 0; } if (tx > SPAN - 1) { tx = SPAN - 1; tv = 0; }
        // pendulum (trolley accel + wind gusts)
        gust += (ctx.rand(-1, 1) * windK * 3 - gust) * dt;
        const al = -(9.8 / l) * Math.sin(th) - (acc / l) * Math.cos(th) + gust / l - 0.12 * om;
        om += al * dt; th += om * dt; th = clamp(th, -1.1, 1.1);
        // hoist
        hv += clamp(hoist * 5 - hv, -6, 6) * dt * 2.5;
        if (hoist === 0) hv *= Math.pow(0.02, dt);
        l = clamp(l + hv * dt, 4, 30);
        const lx = loadX(), bottom = loadY() + BOX_H;
        const inOpen = lx - BOX_W / 2 >= ox0 && lx + BOX_W / 2 <= ox1;
        if (bottom > DECK) {
          if (lx + BOX_W / 2 < HULL_X || (!inOpen && loadY() < DECK)) {
            // over quay / water gap / hatch coaming: blocked
            const overlapsHull = lx + BOX_W / 2 > HULL_X;
            if (overlapsHull && Math.abs(hv) > 0.5) {
              hits++; cur = Math.max(0.3, cur - 0.2);
              F.burst(px(lx), py(DECK), 14, C.brassL, 120, 0.5, 300, 2);
              ctx.sfx('metal'); ctx.shake(5); ctx.haptic(60);
              F.pop(px(lx), py(DECK) - 20, 'GÜM! -20', C.red, 18);
              om += ctx.rand(-0.4, 0.4);
            }
            l = (DECK - BOX_H) / Math.cos(th) - 0.01; hv = Math.min(hv, 0) * -0.2;
          } else if (!inOpen) {
            // swinging into the hold walls
            if (lx - BOX_W / 2 < ox0) th = Math.asin(clamp((ox0 + BOX_W / 2 - tx) / l, -1, 1));
            else th = Math.asin(clamp((ox1 - BOX_W / 2 - tx) / l, -1, 1));
            if (Math.abs(om) > 0.15) { ctx.sfx('metal'); ctx.haptic(30); cur = Math.max(0.3, cur - 0.08); F.burst(px(lx), py(loadY()), 8, C.brassL, 80, 0.4, 200, 2); }
            om *= -0.3;
          }
        }
        if (loadY() + BOX_H >= FLOOR) {
          const vx = Math.abs(tv + l * om * Math.cos(th));
          let s = cur;
          const off = Math.abs(lx - slot);
          if (off > 1.2) s -= Math.min(0.3, (off - 1.2) * 0.15);
          if (hv > 2.6) { s -= 0.2; ctx.shake(7); ctx.sfx('hit'); }
          if (vx > 1.4) { s -= 0.15; ctx.shake(4); }
          ctx.sfx(s > 0.75 ? 'ok' : 'metal'); ctx.haptic(50);
          F.burst(px(lx), py(FLOOR), 22, '#c8b89a', 90, 0.8, 150, 3);
          nextLift(true, clamp(s, 0.2, 1), s < 0.6 ? 'Yavaş indir dedim kendime, dinlemedim.' : null);
        }
      },
      draw(g, w, h) {
        W = w; H = h; layout();
        backdrop(g, W, H, ctx);
        seaBand(g, W, H, py(DECK + 2), t, ctx.night, 3);
        // quay
        g.fillStyle = vgrad(g, 0, py(DECK), 1, H, '#8d8a82', '#4a4843'); g.fillRect(0, py(DECK), px(QUAY_END), H - py(DECK));
        g.fillStyle = C.amber; for (let x = 0; x < QUAY_END; x += 1.2) g.fillRect(px(x), py(DECK), sx * 0.6, 3);
        // hull
        g.fillStyle = vgrad(g, 0, py(DECK), 1, H, C.rust, C.rustD);
        g.beginPath(); g.moveTo(px(HULL_X), py(DECK)); g.lineTo(px(SPAN) + 8, py(DECK)); g.lineTo(px(SPAN) + 8, H); g.lineTo(px(HULL_X + 1), H); g.closePath(); g.fill();
        g.fillStyle = '#1c2430'; g.fillRect(px(HULL_X), py(DECK) - 3, px(SPAN) - px(HULL_X) + 8, 6);
        // hold
        g.fillStyle = vgrad(g, 0, py(DECK), 1, py(FLOOR) - py(DECK), '#1a1410', '#050302');
        g.fillRect(px(ox0), py(DECK), px(ox1) - px(ox0), py(FLOOR) - py(DECK));
        g.fillStyle = C.brassD; g.fillRect(px(ox0) - 5, py(DECK) - 10, 6, 13); g.fillRect(px(ox1) - 1, py(DECK) - 10, 6, 13);
        for (let i = 0; i < done; i++) { const bx = ox0 + 0.2 + i * (BOX_W + 0.1); if (bx + BOX_W < ox1) { g.fillStyle = '#3c5a78'; g.fillRect(px(bx), py(FLOOR - BOX_H * 0.6), BOX_W * sx, BOX_H * 0.6 * sy); } }
        // target slot
        g.strokeStyle = C.brassL; g.lineWidth = 2; g.setLineDash([6, 4]);
        g.strokeRect(px(slot - BOX_W / 2), py(FLOOR - BOX_H), BOX_W * sx, BOX_H * sy); g.setLineDash([]);
        g.fillStyle = `rgba(244,213,141,${0.12 + 0.08 * Math.sin(t * 5)})`; g.fillRect(px(slot - BOX_W / 2), py(FLOOR - BOX_H), BOX_W * sx, BOX_H * sy);
        // jib
        g.fillStyle = vgrad(g, 0, Y0 - 16, 1, 16, '#f2c14e', '#a37a1e'); g.fillRect(0, Y0 - 16, W, 12);
        g.strokeStyle = 'rgba(60,40,10,0.7)'; g.lineWidth = 1.5; g.beginPath();
        for (let x = 0; x < W; x += 18) { g.moveTo(x, Y0 - 16); g.lineTo(x + 9, Y0 - 4); g.lineTo(x + 18, Y0 - 16); }
        g.stroke();
        const lx = loadX(), ly = loadY();
        // trolley + rope + box
        panel(g, px(tx) - 16, Y0 - 8, 32, 14, 4, '#3a4655', C.brass);
        if (pause <= 0) {
          g.strokeStyle = '#ccd'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(px(tx), Y0 + 4); g.lineTo(px(lx), py(ly)); g.stroke();
          if (ly + BOX_H < FLOOR - 0.5) { g.strokeStyle = 'rgba(244,213,141,0.35)'; g.setLineDash([3, 6]); g.beginPath(); g.moveTo(px(lx), py(ly + BOX_H)); g.lineTo(px(lx), py(FLOOR)); g.stroke(); g.setLineDash([]); }
          g.save(); g.translate(px(lx), py(ly)); g.rotate(th * 0.6);
          g.fillStyle = '#222'; g.fillRect(-3, -6, 6, 8);
          const bw = BOX_W * sx, bh = BOX_H * sy;
          g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 8;
          g.fillStyle = vgrad(g, 0, 0, 1, bh, ['#c0392b', '#2e86c1', '#27ae60'][done % 3], '#222');
          g.fillRect(-bw / 2, 0, bw, bh); g.shadowBlur = 0;
          g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 1;
          for (let k = 1; k < 8; k++) { g.beginPath(); g.moveTo(-bw / 2 + bw * k / 8, 2); g.lineTo(-bw / 2 + bw * k / 8, bh - 2); g.stroke(); }
          g.restore();
        }
        // swing meter
        const sw = clamp(Math.abs(th) / 0.5, 0, 1);
        panel(g, 10, H - 34, 120, 24, 8, 'rgba(5,13,25,0.8)', null);
        g.fillStyle = sw < 0.3 ? C.green : sw < 0.65 ? C.amber : C.red; g.fillRect(56, H - 27, 68 * sw, 10);
        text(g, 'Salınım', 32, H - 22, 11, C.dim);
        panel(g, W - 130, H - 34, 120, 24, 8, 'rgba(5,13,25,0.8)', null);
        text(g, `Yük ${Math.min(done + 1, lifts)}/${lifts}  ${hv > 2.6 ? 'HIZLI!' : ''}`, W - 70, H - 22, 12, hv > 2.6 ? C.red : C.brassL);
        F.draw(g); WX.draw(g, W, H);
        hint(g, W, pause > 0 ? 'Yeni yük kancada…' : 'Ambar ağzına ortala, yavaş indir', 16);
        if (end) banner(g, W, H, 'YÜKLEME TAMAM', C.green);
      },
      onButton(name, down) {
        if (name === 'L') dir = down ? -1 : (dir === -1 ? 0 : dir);
        if (name === 'R') dir = down ? 1 : (dir === 1 ? 0 : dir);
        if (name === 'D') hoist = down ? 1 : (hoist === 1 ? 0 : hoist);
        if (name === 'U') hoist = down ? -1 : (hoist === -1 ? 0 : hoist);
        if (down) ctx.sfx('click');
      },
      onKey(code, down) {
        const m = { ArrowLeft: 'L', ArrowRight: 'R', ArrowDown: 'D', ArrowUp: 'U', KeyA: 'L', KeyD: 'R', KeyS: 'D', KeyW: 'U' }[code];
        if (m) game.onButton(m, down);
      },
      onPointer(type, x, y) {
        // drag: horizontal follow; holding in the lower half also lowers the load
        if (type === 'down' || type === 'move') {
          if (type === 'move' && dragX == null) return;
          dragX = clamp((x - X0) / sx, 1, SPAN - 1);
          hoist = y > py(DECK) ? 0.48 : y < Y0 + 30 ? -0.7 : 0;
        } else if (type === 'up') { dragX = null; hoist = 0; }
      },
      timeout() { const s = scores.reduce((a, b) => a + b, 0) / lifts; finish(game, ctx, done >= lifts, s * 0.8, 'Vardiya bitti, yük havada kaldı.'); },
    };
    return game;
  },
};
