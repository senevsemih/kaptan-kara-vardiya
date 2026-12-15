// heavyHelm — heavy weather steering: keep the swell 10–35° on the bow (green wedges).
// Dead ahead = slamming, beam seas = violent roll (inclinometer). If roll danger fills, cargo shifts (fail).
// The swell veers now and then: follow it. Drag left/right or ◄ ► to put on rudder.
// params: { need?: seconds in the good zone to win, shifts?: number of swell veers }
import { C, clamp, TAU, angDiff, rr, vgrad, backdrop, panel, text, fx, weather, finish, banner, hint } from './_evkit.js';

const D2R = Math.PI / 180;

export default {
  id: 'heavyHelm',
  title: 'Ağır havada dümen',
  help: 'Dalgayı pruvanın 10–35° omzundan al (yeşil). Borda denizinden kaç! Sürükle ya da ◄ ►.',
  duration: 40,
  cat: 'storm',
  create(ctx) {
    const p = ctx.params || {}, d = ctx.diff || 0;
    let W = ctx.W || 360, H = ctx.H || 520;
    const storm = ctx.weather === 'storm';
    const need = p.need || 14 + d * 3;
    const fxs = fx(), wx = weather(ctx);
    let hdg = 0, rot = 0, rud = 0, swell = ctx.pick([-55, 55, 65, -65]); // swell starts broad on the bow: act!
    let dragX = null, bL = false, bR = false, kL = false, kR = false;
    let t = 0, good = 0, danger = 0, rollA = 6, roll = 0, rollPh = 0, pitch = 0, slamT = 0, veerT = 9 - d * 3, veerMsg = 0;
    let endT = -1, ok = false, crestT = 0, zone = '', lastZone = '', spray = 0;
    const rate = 0.15 + d * 0.15 + (storm ? 0.08 : 0);

    const relDeg = () => angDiff(hdg * D2R, swell * D2R) / D2R; // where the swell comes from, relative to bow
    function zoneOf(a) {
      const r = Math.abs(a);
      return r < 10 ? 'slam' : r <= 35 ? 'good' : r <= 55 ? 'ok' : r <= 125 ? 'beam' : 'follow';
    }
    function layout() {
      const land = W > H * 1.3;
      const R = land ? Math.min(H * 0.42, W * 0.27) : Math.min(W * 0.42, H * 0.3);
      const cx = land ? W * 0.36 : W / 2, cy = land ? H * 0.55 : H * 0.42;
      const inc = land ? { cx: W * 0.8, cy: H * 0.45, r: Math.min(H * 0.26, 90) } : { cx: W * 0.5, cy: H - Math.min(H * 0.13, 70) - 12, r: Math.min(H * 0.13, 70) };
      return { land, R, cx, cy, inc };
    }

    const game = {
      progress: 0, done: false, result: null,
      buttons: [{ name: 'L', label: '◄ İskele', key: 'ArrowLeft' }, { name: 'R', label: 'Sancak ►', key: 'ArrowRight' }],
      update(dt) {
        t += dt; fxs.update(dt); wx.update(dt);
        spray = Math.max(0, spray - dt * 2); veerMsg = Math.max(0, veerMsg - dt);
        if (game.done) return;
        if (endT > 0) { endT -= dt; if (endT <= 0) finish(game, ctx, ok, ok ? clamp(0.55 + 0.45 * (1 - danger), 0, 1) : clamp(good / need * 0.5, 0, 0.5), ok ? 'gemiyi denize verdin' : 'yük kaydı'); return; }
        const input = (bR || kR ? 1 : 0) - (bL || kL ? 1 : 0);
        if (dragX === null) rud += (input - rud) * Math.min(1, dt * 4);
        // sluggish loaded ship + wind/sea yaw
        rot += (rud * 14 - rot) * Math.min(1, dt * 1.1);
        hdg += (rot + Math.sin(t * 0.9) * (3 + d * 5) + (storm ? Math.sin(t * 2.3) * 3 : 0)) * dt;
        swell += Math.sin(t * 0.21) * dt * 2;
        veerT -= dt;
        if (veerT <= 0) {
          veerT = ctx.rand(8, 11) - d * 3;
          const ra = relDeg(), sg = ra >= 0 ? 1 : -1; // veer always pushes the sea toward the beam
          swell += (Math.abs(ra) < 90 ? sg : -sg) * ctx.rand(35, 55);
          veerMsg = 2; ctx.sfx('beep'); ctx.say(ctx.pick(['Deniz döndü! Lanet Biskay!', 'Dalga yön değiştirdi, uyan!']));
        }
        const a = relDeg();
        zone = zoneOf(a);
        const beamK = Math.abs(Math.sin(a * D2R));
        const target = 4 + beamK * (21 + d * 10) * (zone === 'follow' ? 0.6 : 1) + (zone === 'follow' ? 10 : 0);
        rollA += (target - rollA) * Math.min(1, dt * 0.35);
        rollPh += dt * 1.6; roll = Math.sin(rollPh) * rollA;
        pitch = Math.sin(t * 2.2) * (zone === 'slam' ? 1 : 0.5);
        // crests: slams and spray
        crestT -= dt;
        if (crestT <= 0) {
          crestT = 2.2 - d * 0.5;
          if (zone === 'slam') { ctx.sfx('hit'); ctx.shake(6); ctx.haptic(70); spray = 1; danger = clamp(danger + 0.05, 0, 1); }
          else if (zone === 'beam') { ctx.sfx('splash'); ctx.shake(4); spray = 0.6; }
          else ctx.sfx('splash');
          const L = layout(); fxs.burst(L.cx, L.cy - L.R * 0.35, zone === 'slam' ? 30 : 10, '#e6f4ff', 140, 0.8, 220, 3);
        }
        if (rollA > 24) danger = clamp(danger + dt * rate * (rollA - 24) / 14, 0, 1);
        else danger = clamp(danger - dt * 0.06, 0, 1);
        if (zone === 'good') good += dt;
        else if (zone === 'ok') good += dt * 0.4;
        if (zone !== lastZone) { if (zone === 'good') { ctx.sfx('ok'); ctx.haptic(15); } if (zone === 'beam') { ctx.sfx('alarm'); } lastZone = zone; }
        game.progress = clamp(good / need, 0, 1);
        if (danger >= 1) { ok = false; endT = 1.2; ctx.shake(16); ctx.sfx('metal'); ctx.say('Yük kaydı, siktir! Gemi yatıyor!'); }
        else if (good >= need) { ok = true; endT = 1; }
      },
      draw(g, w, h) {
        W = w; H = h;
        const L = layout(), a = relDeg();
        backdrop(g, W, H, ctx, ctx.night ? '#040a14' : '#25313f', ctx.night ? '#02060c' : '#0e1722');
        // sea disc (head-up): swell crests perpendicular to the swell's direction, moving toward the ship
        g.save();
        g.beginPath(); g.arc(L.cx, L.cy, L.R, 0, TAU); g.clip();
        g.fillStyle = vgrad(g, L.cx, L.cy - L.R, 1, L.R * 2, ctx.night ? '#0d2338' : '#2b5f82', ctx.night ? '#06111e' : '#163650'); g.fillRect(L.cx - L.R, L.cy - L.R, L.R * 2, L.R * 2);
        g.translate(L.cx, L.cy); g.rotate(a * D2R);
        const sp = L.R * 0.34, off = (t * L.R * 0.22) % sp;
        for (let y = -L.R * 1.4 + off; y < L.R * 1.4; y += sp) {
          const gr = g.createLinearGradient(0, y - 14, 0, y + 6);
          gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(225,242,255,0.55)');
          g.fillStyle = gr; g.beginPath(); g.moveTo(-L.R * 1.5, y + 6);
          for (let x = -L.R * 1.5; x <= L.R * 1.5; x += 14) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 4);
          g.lineTo(L.R * 1.5, y + 6); g.closePath(); g.fill();
        }
        g.restore();
        // good / slam / beam sectors relative to bow
        const sector = (from, to, col) => {
          g.fillStyle = col; g.beginPath(); g.moveTo(L.cx, L.cy);
          g.arc(L.cx, L.cy, L.R, (from - 90) * D2R, (to - 90) * D2R); g.closePath(); g.fill();
        };
        sector(10, 35, 'rgba(79,208,122,0.22)'); sector(-35, -10, 'rgba(79,208,122,0.22)');
        sector(-10, 10, 'rgba(242,177,52,0.14)');
        sector(55, 125, 'rgba(232,73,58,0.13)'); sector(-125, -55, 'rgba(232,73,58,0.13)');
        g.strokeStyle = C.brass; g.lineWidth = 3; g.beginPath(); g.arc(L.cx, L.cy, L.R, 0, TAU); g.stroke();
        // ship (rolls visually by narrowing hull)
        const sl = L.R * 0.62, sw = L.R * 0.16 * (1 - Math.abs(roll) / 90);
        g.save(); g.translate(L.cx, L.cy + pitch * 3);
        g.shadowColor = 'rgba(0,0,0,0.6)'; g.shadowBlur = 10;
        g.beginPath(); g.moveTo(0, -sl * 0.55); g.quadraticCurveTo(sw, -sl * 0.3, sw, sl * 0.1);
        g.lineTo(sw * 0.9, sl * 0.45); g.lineTo(-sw * 0.9, sl * 0.45); g.lineTo(-sw, sl * 0.1); g.quadraticCurveTo(-sw, -sl * 0.3, 0, -sl * 0.55);
        g.fillStyle = vgrad(g, -sw, 0, sw * 2, 1, '#6e2d14', '#b5532a'); g.fill();
        g.shadowBlur = 0;
        g.fillStyle = '#e9e2d0'; rr(g, -sw * 0.7, sl * 0.2, sw * 1.4, sl * 0.18, 3); g.fill();
        g.fillStyle = '#3a3f48'; for (let i = 0; i < 3; i++) g.fillRect(-sw * 0.6, -sl * 0.3 + i * sl * 0.15, sw * 1.2, sl * 0.1);
        g.restore();
        // swell arrow (from)
        const ax = L.cx + Math.sin(a * D2R) * (L.R + 2), ay = L.cy - Math.cos(a * D2R) * (L.R + 2);
        g.save(); g.translate(ax, ay); g.rotate(a * D2R);
        g.fillStyle = zone === 'good' ? C.green : zone === 'beam' ? C.red : C.amber;
        g.shadowColor = g.fillStyle; g.shadowBlur = 12;
        g.beginPath(); g.moveTo(0, 18); g.lineTo(-13, -8); g.lineTo(13, -8); g.closePath(); g.fill();
        g.restore();
        // compass ribbon
        const cw = Math.min(W - 20, 360), cx0 = (W - cw) / 2, cy0 = 44;
        panel(g, cx0, cy0, cw, 30, 8, 'rgba(5,13,25,0.85)', C.brassD);
        g.save(); rr(g, cx0, cy0, cw, 30, 8); g.clip();
        const H0 = ((hdg % 360) + 360) % 360;
        for (let dg = -60; dg <= 60; dg += 5) {
          const v = Math.round(H0 / 5) * 5 + dg, x = W / 2 + (v - H0) * cw / 120;
          g.strokeStyle = C.brassL; g.lineWidth = 1; g.beginPath(); g.moveTo(x, cy0 + 30); g.lineTo(x, cy0 + (v % 10 ? 24 : 18)); g.stroke();
          if (v % 30 === 0) text(g, String(((v % 360) + 360) % 360), x, cy0 + 10, 11, C.brassL, 'center', 700);
        }
        g.restore();
        g.fillStyle = C.red; g.beginPath(); g.moveTo(W / 2, cy0 + 30); g.lineTo(W / 2 - 6, cy0 + 38); g.lineTo(W / 2 + 6, cy0 + 38); g.fill();
        // inclinometer
        const I = L.inc;
        g.save(); g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 10;
        g.beginPath(); g.arc(I.cx, I.cy, I.r, Math.PI, 0); g.closePath(); g.fillStyle = vgrad(g, I.cx, I.cy - I.r, 1, I.r, '#f3ecd8', '#c9bf9f'); g.fill(); g.restore();
        g.strokeStyle = C.brassD; g.lineWidth = 3; g.beginPath(); g.arc(I.cx, I.cy, I.r, Math.PI, 0); g.stroke();
        for (let k = -40; k <= 40; k += 10) {
          const an = (k - 90) * D2R;
          g.strokeStyle = Math.abs(k) >= 30 ? C.red : '#333'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(I.cx + Math.cos(an) * I.r * 0.8, I.cy + Math.sin(an) * I.r * 0.8); g.lineTo(I.cx + Math.cos(an) * I.r * 0.95, I.cy + Math.sin(an) * I.r * 0.95); g.stroke();
        }
        const ra = (clamp(roll, -45, 45) - 90) * D2R;
        g.strokeStyle = '#222'; g.lineWidth = 3; g.beginPath(); g.moveTo(I.cx, I.cy); g.lineTo(I.cx + Math.cos(ra) * I.r * 0.85, I.cy + Math.sin(ra) * I.r * 0.85); g.stroke();
        text(g, `YALPA ${Math.abs(Math.round(roll))}°`, I.cx, I.cy - I.r * 0.3, 13, '#222', 'center', 800);
        // danger bar under inclinometer
        const bw = I.r * 1.8;
        rr(g, I.cx - bw / 2, I.cy + 6, bw, 10, 5); g.fillStyle = 'rgba(0,0,0,0.5)'; g.fill();
        rr(g, I.cx - bw / 2, I.cy + 6, bw * danger, 10, 5); g.fillStyle = danger > 0.6 ? C.red : C.amber; g.fill();
        if (spray > 0) { g.fillStyle = `rgba(230,244,255,${spray * 0.3})`; g.fillRect(0, 0, W, H); }
        fxs.draw(g);
        wx.draw(g, W, H);
        const msg = { good: 'İYİ: dalga omuzda', ok: 'idare eder', slam: 'TAM PRUVA: dövünüyor!', beam: 'BORDA DENİZİ! DÖN!', follow: 'Kıçtan deniz: kontrol zor!' }[zone] || '';
        hint(g, W, veerMsg > 0 ? 'DALGA YÖN DEĞİŞTİRDİ!' : msg, 18, zone === 'good' ? C.green : zone === 'ok' ? C.brassL : '#ff7a5a');
        if (endT > 0) banner(g, W, H, ok ? 'GEMİ AYAKTA!' : 'YÜK KAYDI!', ok ? C.green : C.red);
      },
      onPointer(type, x) {
        if (type === 'down') dragX = x;
        else if (type === 'move' && dragX !== null) { rud = clamp(rud + (x - dragX) / 80, -1, 1); dragX = x; }
        else if (type === 'up') dragX = null;
      },
      onButton(name, down) { if (name === 'L') bL = down; if (name === 'R') bR = down; if (down) ctx.sfx('click'); },
      onKey(code, down) { if (code === 'ArrowLeft' || code === 'KeyA') kL = down; if (code === 'ArrowRight' || code === 'KeyD') kR = down; },
      timeout() { const r = good / need; finish(game, ctx, r >= 0.9 && danger < 0.8, clamp(r * 0.8, 0, 0.85), 'süre bitti'); },
    };
    return game;
  },
};
