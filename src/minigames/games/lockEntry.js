// Kiel Canal lock entry (Brunsbüttel/Holtenau): con the ship into the narrow lock chamber with
// rudder + engine telegraph while the crosswind pushes you sideways; call tug pushes to correct.
// Wall touches cost score; stop the bow inside the green zone before the gate and hold it there.
// params: { width?: metres chamber width, wind?: lateral wind accel, tugs?: number of tug pushes allowed }
import { C, clamp, TAU, hit, rr, vgrad, backdrop, panel, text, button, fx, weather, finish, banner, hint } from './_evkit.js';

const SL = 24, SB = 7, CH_LEN = 62, FUN = 22, GATE = CH_LEN;
const SPEEDS = [-1.8, 0, 2.2, 4.4], TNAME = ['TAM GERİ', 'STOP', 'YAVAŞ', 'İLERİ'];

export default {
  id: 'lockEntry',
  title: 'Kiel Kanalı: Havuza giriş',
  help: '◄ ► dümen, makine kolu ile hız ver, rüzgâra karşı römorkörle it. Yeşil bölgede dur.',
  duration: 40,
  cat: 'helm',
  create(ctx) {
    const P = ctx.params || {};
    const d = ctx.diff || 0;
    const half = (typeof P.width === 'number' ? P.width : (11.5 - d * 2) - (P.width === 'tight' ? 1.2 : 0)) / 2;
    const wdir = ctx.rand(0, 1) < 0.5 ? -1 : 1;
    const windBase = (typeof P.wind === 'number' ? P.wind : 0.18 + d * 0.22 + (ctx.weather === 'storm' ? 0.25 : ctx.weather === 'rain' ? 0.1 : 0)) * wdir;
    let tugsLeft = P.tugs || 8;
    let W = ctx.W || 360, H = ctx.H || 520;
    // ship state: x lateral, y along (bow position = y + SL/2), heading psi (0 = straight in)
    let x = ctx.rand(3, 6) * -wdir, y = -46, psi = ctx.rand(-0.05, 0.05), u = 3.4, v = 0, r = 0;
    let rud = 0, rudIn = 0, tel = 3, t = 0, score = 1, hitCd = 0, gust = 0, hold = 0, end = 0, endOk = false, tugFx = [0, 0];
    const zone0 = GATE - 9, zone1 = GATE - 1;
    const F = fx(), WX = weather(ctx);
    const L = {};
    let s = 8, vx0 = 0, vy0 = 0, vw = 0, vh = 0, cam = 0;
    function layout() {
      const land = W > H * 1.3;
      if (land) { const pw = 190; vw = W - pw; vh = H; vx0 = 0; vy0 = 0; const cx = W - pw / 2;
        L.up = { x: cx - 80, y: 46, w: 75, h: 50 }; L.dn = { x: cx + 5, y: 46, w: 75, h: 50 };
        L.tl = { x: cx - 80, y: H - 120, w: 75, h: 54 }; L.tr = { x: cx + 5, y: H - 120, w: 75, h: 54 }; L.tel = { x: cx, y: 150 }; }
      else { const ph = 128; vw = W; vh = H - ph; vx0 = 0; vy0 = 0; const by = H - ph + 10;
        L.up = { x: 10, y: by, w: 80, h: 50 }; L.dn = { x: 10, y: by + 58, w: 80, h: 50 };
        L.tl = { x: W - 170, y: by + 30, w: 76, h: 54 }; L.tr = { x: W - 86, y: by + 30, w: 76, h: 54 }; L.tel = { x: 140, y: by + 54 }; }
      s = Math.min(vw / 32, vh / 46);
    }
    layout();
    const wallHalf = (wy) => wy < -FUN ? 99 : wy < 0 ? half + (10 * -wy) / FUN : half;
    const corners = () => {
      const cs = Math.cos(psi), sn = Math.sin(psi), out = [];
      for (const [a, b] of [[SL / 2, SB / 2], [SL / 2, -SB / 2], [-SL / 2, SB / 2], [-SL / 2, -SB / 2], [SL / 2 + 1.5, 0]])
        out.push([x + sn * a + cs * b, y + cs * a - sn * b]);
      return out;
    };
    const bow = () => y + Math.cos(psi) * (SL / 2 + 1.5);
    function tug(side) {
      if (end || game.done) return;
      if (tugsLeft <= 0) { ctx.sfx('bad'); F.pop(W / 2, 60, 'Römorkör yok!', C.red, 16); return; }
      tugsLeft--; v += side * 1.1; tugFx[side < 0 ? 1 : 0] = 1;
      ctx.sfx('horn'); ctx.haptic(25);
    }
    const game = {
      progress: 0, done: false, result: null,
      buttons: [{ name: 'L', label: '◄ DÜMEN', key: 'ArrowLeft' }, { name: 'R', label: 'DÜMEN ►', key: 'ArrowRight' }],
      update(dt) {
        WX.update(dt); F.update(dt);
        if (game.done) return;
        if (end) { end -= dt; if (end <= 0) finish(game, ctx, endOk, endOk ? clamp(score, 0.2, 1) : 0.3 * score, endOk ? 'Havuza girdik, halatlar verildi.' : 'Havuz kapısı...'); return; }
        t += dt; hitCd -= dt; tugFx = tugFx.map(k => Math.max(0, k - dt * 1.5));
        rud += (rudIn - rud) * Math.min(1, dt * 3);
        u += (SPEEDS[tel] - u) * dt * 0.45;
        r += (rud * 0.055 * u - r) * dt * 2;
        psi = clamp(psi + r * dt, -0.6, 0.6);
        const inside = y > 0;
        gust += ((ctx.rand(-1, 1) * 0.5 + 1) * windBase * (inside ? 0.45 : 1) - gust) * dt * 1.5;
        v += gust * dt; v *= Math.pow(0.55, dt);
        x += (u * Math.sin(psi) + v) * dt; y += u * Math.cos(psi) * dt;
        // walls
        for (const [cx, cy] of corners()) {
          const hw = wallHalf(cy);
          if (Math.abs(cx) > hw) {
            const pen = Math.abs(cx) - hw, sg = Math.sign(cx);
            x -= sg * pen; const imp = Math.abs(v + u * Math.sin(psi));
            v = -sg * Math.max(0.15, Math.abs(v) * 0.3); psi *= 0.85; r *= 0.5;
            if (hitCd <= 0 && imp > 0.15) {
              hitCd = 0.7; const loss = clamp(0.05 + imp * 0.12, 0.05, 0.2); score -= loss;
              ctx.sfx('metal'); ctx.haptic(80); ctx.shake(4 + imp * 5);
              F.pop(W / 2, vh * 0.3, `Duvar! -${Math.round(loss * 100)}`, C.red, 18);
              if (score < 0.75 && score + loss >= 0.75) ctx.say('Kıçı sürttük, kaptan bunu duyar...');
            }
          }
        }
        if (bow() > GATE) {
          score -= 0.35; y = GATE - SL / 2 - 1.6; u = 0; tel = 1;
          ctx.sfx('hit'); ctx.shake(12); ctx.haptic(200); F.pop(W / 2, vh * 0.3, 'KAPIYA VURDUK!', C.red, 22);
          if (score <= 0) { end = 1; endOk = false; return; }
        }
        const b = bow();
        if (b >= zone0 && b <= zone1 && Math.abs(u) < 0.35 && y > 0) {
          hold += dt; if (hold >= 1.2) { end = 1; endOk = true; ctx.sfx('ok'); F.burst(W / 2, vh * 0.25, 30, C.green, 140); }
        } else hold = 0;
        game.progress = clamp((b + 50) / (zone0 + 50), 0, 1);
      },
      draw(g, w, h) {
        W = w; H = h; layout();
        g.fillStyle = ctx.night ? '#020610' : '#0b1a2e'; g.fillRect(0, 0, W, H);
        cam += ((clamp(y + 6, -40, GATE - 14)) - cam) * 0.15;
        const cx = vx0 + vw / 2, cy = vy0 + vh * 0.62;
        const SX = (wx) => cx + wx * s, SY = (wy) => cy - (wy - cam) * s;
        g.save(); rr(g, vx0, vy0, vw, vh, 0); g.clip();
        // water
        g.fillStyle = vgrad(g, 0, 0, 1, vh, ctx.night ? '#071a2c' : '#1e5577', ctx.night ? '#04101c' : '#163e5a'); g.fillRect(vx0, vy0, vw, vh);
        g.strokeStyle = 'rgba(255,255,255,0.06)'; g.lineWidth = 1;
        for (let k = 0; k < 14; k++) { const yy = SY(Math.floor(cam / 6) * 6 + k * 6 - 40); g.beginPath(); g.moveTo(vx0, yy); g.quadraticCurveTo(cx, yy + 4 * Math.sin(t + k), vx0 + vw, yy); g.stroke(); }
        // quay walls (concrete) with funnel
        for (const sg of [-1, 1]) {
          g.fillStyle = vgrad(g, 0, 0, 1, vh, '#8b8f94', '#5c6066');
          g.beginPath(); g.moveTo(SX(sg * 40), SY(-FUN)); g.lineTo(SX(sg * (half + 10)), SY(-FUN)); g.lineTo(SX(sg * half), SY(0)); g.lineTo(SX(sg * half), SY(GATE + 30)); g.lineTo(SX(sg * 40), SY(GATE + 30)); g.closePath(); g.fill();
          g.fillStyle = '#2b2b2b';
          for (let wy = -FUN + 3; wy < GATE; wy += 6) { const hw = wallHalf(wy); g.fillRect(SX(sg * hw) - (sg > 0 ? 0 : 4), SY(wy) - 6, 4, 12); }
          g.fillStyle = C.amber; for (let wy = 2; wy < GATE; wy += 10) { g.beginPath(); g.arc(SX(sg * (half + 1.2)), SY(wy), Math.max(2, s * 0.4), 0, TAU); g.fill(); }
        }
        // stop zone + gate
        g.fillStyle = `rgba(79,208,122,${0.18 + 0.1 * Math.sin(t * 4)})`; g.fillRect(SX(-half), SY(zone1), half * 2 * s, (zone1 - zone0) * s);
        g.strokeStyle = C.green; g.setLineDash([6, 5]); g.strokeRect(SX(-half), SY(zone1), half * 2 * s, (zone1 - zone0) * s); g.setLineDash([]);
        g.fillStyle = vgrad(g, 0, SY(GATE + 2), 1, 2 * s, '#5a4a2a', '#2a2010'); g.fillRect(SX(-half), SY(GATE + 2), half * 2 * s, 2 * s);
        g.fillStyle = C.red; for (let k = -half; k < half; k += 2) g.fillRect(SX(k), SY(GATE + 2), s, 2 * s);
        // ship
        g.save(); g.translate(SX(x), SY(y)); g.rotate(psi);
        g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 12;
        g.beginPath(); g.moveTo(0, -(SL / 2 + 3) * s); g.quadraticCurveTo(SB / 2 * s, -SL / 2 * s, SB / 2 * s, -SL / 4 * s);
        g.lineTo(SB / 2 * s, SL / 2 * s); g.lineTo(-SB / 2 * s, SL / 2 * s); g.lineTo(-SB / 2 * s, -SL / 4 * s); g.quadraticCurveTo(-SB / 2 * s, -SL / 2 * s, 0, -(SL / 2 + 3) * s); g.closePath();
        g.fillStyle = vgrad(g, 0, -SL / 2 * s, 1, SL * s, C.rust, C.rustD); g.fill(); g.shadowBlur = 0;
        g.fillStyle = '#3d2a1c'; for (let k = 0; k < 3; k++) g.fillRect(-SB / 3 * s, (-SL / 3 + k * SL / 5) * s, SB / 1.5 * s, SL / 7 * s);
        g.fillStyle = C.white; g.fillRect(-SB / 2.4 * s, SL / 3.4 * s, SB / 1.2 * s, SL / 7 * s);
        g.restore();
        // tug wash
        for (const k of [0, 1]) if (tugFx[k] > 0) {
          const sg = k === 0 ? -1 : 1;
          g.fillStyle = `rgba(255,255,255,${tugFx[k] * 0.6})`;
          g.beginPath(); g.arc(SX(x + sg * (SB / 2 + 2)), SY(y), (2 + (1 - tugFx[k]) * 3) * s, 0, TAU); g.fill();
          g.fillStyle = '#c0392b'; g.fillRect(SX(x + sg * (SB / 2 + 2.6)) - s * 1.2, SY(y) - s * 2.5, s * 2.4, s * 5);
        }
        g.restore();
        // wind arrow
        panel(g, vx0 + 8, vy0 + 38, 96, 30, 8, 'rgba(5,13,25,0.75)', null);
        text(g, 'Rüzgâr', vx0 + 34, vy0 + 53, 11, C.dim);
        g.strokeStyle = C.cyan; g.lineWidth = 3; const ax = vx0 + 78; g.beginPath(); g.moveTo(ax - 14 * wdir, vy0 + 53); g.lineTo(ax + 14 * wdir, vy0 + 53); g.lineTo(ax + 6 * wdir, vy0 + 47); g.moveTo(ax + 14 * wdir, vy0 + 53); g.lineTo(ax + 6 * wdir, vy0 + 59); g.stroke();
        // controls
        if (vh < H) { g.fillStyle = vgrad(g, 0, vh, 1, H - vh, '#14263f', '#08111f'); g.fillRect(0, vh, W, H - vh); }
        if (vw < W) { g.fillStyle = vgrad(g, vw, 0, 1, H, '#14263f', '#08111f'); g.fillRect(vw, 0, W - vw, H); }
        button(g, L.up, '▲ İLERİ', 0, 14); button(g, L.dn, '▼ GERİ', 0, 14);
        button(g, L.tl, '◄ İT', tugsLeft ? 0 : -1, 15, '#e57a5a'); button(g, L.tr, 'İT ►', tugsLeft ? 0 : -1, 15, '#e57a5a');
        text(g, `Römorkör: ${tugsLeft}`, L.tl.x + 78, L.tl.y - 14, 12, C.dim);
        // telegraph dial
        const tx = L.tel.x, ty = L.tel.y;
        panel(g, tx - 44, ty - 34, 88, 68, 12, 'rgba(30,20,8,0.9)', C.brass);
        text(g, TNAME[tel], tx, ty - 16, 13, tel === 1 ? C.amber : tel === 0 ? C.red : C.green, 'center', 800);
        text(g, `${(u * 1.6).toFixed(1)} kn`, tx, ty + 4, 15, C.white);
        // rudder bar
        g.fillStyle = 'rgba(255,255,255,0.15)'; g.fillRect(tx - 36, ty + 20, 72, 6);
        g.fillStyle = C.brassL; g.fillRect(tx + rud * 34 - 3, ty + 17, 6, 12);
        hint(g, vw, hold > 0 ? `Tut... ${(1.2 - hold).toFixed(1)}` : `Puan %${Math.round(clamp(score, 0, 1) * 100)}  •  yeşilde dur`, 16, hold > 0 ? C.green : C.brassL);
        F.draw(g); WX.draw(g, W, H);
        if (end) banner(g, W, H, endOk ? 'HAVUZDAYIZ!' : 'KAPI HASARLI', endOk ? C.green : C.red);
      },
      onButton(name, down) {
        if (name === 'L') rudIn = down ? -1 : (rudIn < 0 ? 0 : rudIn);
        if (name === 'R') rudIn = down ? 1 : (rudIn > 0 ? 0 : rudIn);
      },
      onKey(code, down) {
        if (code === 'ArrowLeft' || code === 'ArrowRight') return game.onButton(code === 'ArrowLeft' ? 'L' : 'R', down);
        if (!down) return;
        if (code === 'ArrowUp' || code === 'ArrowDown') setTel(code === 'ArrowUp' ? 1 : -1);
        if (code === 'KeyA') tug(-1); if (code === 'KeyD') tug(1);
      },
      onPointer(type, px, py) {
        if (type !== 'down' || end || game.done) return;
        if (hit(L.up, px, py)) setTel(1); else if (hit(L.dn, px, py)) setTel(-1);
        else if (hit(L.tl, px, py)) tug(-1); else if (hit(L.tr, px, py)) tug(1);
      },
      timeout() { finish(game, ctx, false, clamp(score, 0, 1) * game.progress * 0.5, 'Havuza giremedik, kanal pilotu söylendi.'); },
    };
    function setTel(dz) { const n = clamp(tel + dz, 0, 3); if (n !== tel) { tel = n; ctx.sfx('ratchet'); ctx.haptic(15); } }
    return game;
  },
};
