// Shared drawing + feel helpers for the big-event minigames (Canvas 2D only, no DOM).
export const C = {
  deep: '#050d19', navy: '#0b1a2e', navy2: '#142b4c', steel: '#2b4566', sea: '#1d4e74', sea2: '#2f6f9a',
  brass: '#d9ad55', brassL: '#f4d58d', brassD: '#7d5a22', rust: '#b5532a', rustD: '#6e2d14',
  foam: '#e8f1f7', white: '#f4efe4', red: '#e8493a', green: '#4fd07a', amber: '#f2b134', cyan: '#62d8ea', dim: '#8aa0b8',
};

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const TAU = Math.PI * 2;
export const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
export const hit = (b, x, y, pad = 0) => b && x >= b.x - pad && x <= b.x + b.w + pad && y >= b.y - pad && y <= b.y + b.h + pad;
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

export function rr(g, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

export function vgrad(g, x, y, w, h, c0, c1) {
  if (!isFinite(y) || !isFinite(h)) return c1;
  const gr = g.createLinearGradient(x, y, x, y + h);
  gr.addColorStop(0, c0); gr.addColorStop(1, c1);
  return gr;
}

// Full background: sky/sea gradient tuned by night/weather.
export function backdrop(g, W, H, ctx, top, bot) {
  const night = ctx && ctx.night;
  const wx = ctx && ctx.weather;
  let c0 = top || (night ? '#030812' : wx === 'storm' ? '#1a2433' : wx === 'fog' ? '#5d6b78' : '#16365c');
  let c1 = bot || (night ? '#0a1a30' : wx === 'storm' ? '#0c1520' : wx === 'fog' ? '#2c3a47' : '#0b1a2e');
  g.fillStyle = vgrad(g, 0, 0, W, H, c0, c1);
  g.fillRect(0, 0, W, H);
}

export function panel(g, x, y, w, h, r = 12, fill = 'rgba(11,26,46,0.88)', stroke = C.brass) {
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.45)'; g.shadowBlur = 12; g.shadowOffsetY = 4;
  rr(g, x, y, w, h, r); g.fillStyle = fill; g.fill();
  g.restore();
  if (stroke) { rr(g, x, y, w, h, r); g.strokeStyle = stroke; g.lineWidth = 1.5; g.stroke(); }
}

export function text(g, s, x, y, size = 16, color = C.white, align = 'center', weight = 600, base = 'middle') {
  g.font = `${weight} ${Math.round(size)}px system-ui, sans-serif`;
  g.textAlign = align; g.textBaseline = base;
  g.fillStyle = 'rgba(0,0,0,0.55)'; g.fillText(s, x + 1, y + 1.5);
  g.fillStyle = color; g.fillText(s, x, y);
}

// Brass button; b = {x,y,w,h}. state: 0 normal, 1 hot/highlight, -1 disabled
export function button(g, b, label, state = 0, size = 16, tint) {
  const hot = state === 1, off = state === -1;
  g.save();
  g.globalAlpha = off ? 0.45 : 1;
  g.shadowColor = hot ? (tint || C.brassL) : 'rgba(0,0,0,0.5)'; g.shadowBlur = hot ? 18 : 8; g.shadowOffsetY = hot ? 0 : 3;
  rr(g, b.x, b.y, b.w, b.h, 10);
  g.fillStyle = vgrad(g, b.x, b.y, b.w, b.h, tint ? tint : hot ? '#f6dc9a' : '#e2b964', hot ? C.brass : C.brassD);
  g.fill();
  g.restore();
  g.save(); g.globalAlpha = off ? 0.45 : 1;
  rr(g, b.x + 2, b.y + 2, b.w - 4, b.h * 0.45, 8); g.fillStyle = 'rgba(255,255,255,0.18)'; g.fill();
  g.font = `700 ${size}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillStyle = '#2a1a06'; g.fillText(label, b.x + b.w / 2, b.y + b.h / 2 + 1);
  g.restore();
}

// Round gauge with optional coloured zones [[from,to,color],...] in 0..1.
export function gauge(g, cx, cy, r, v, label, zones, unit) {
  const a0 = Math.PI * 0.75, span = Math.PI * 1.5;
  g.save();
  g.shadowColor = 'rgba(0,0,0,0.5)'; g.shadowBlur = 10;
  g.beginPath(); g.arc(cx, cy, r + 5, 0, TAU);
  g.fillStyle = vgrad(g, cx, cy - r, 1, r * 2, C.brassL, C.brassD); g.fill();
  g.restore();
  g.beginPath(); g.arc(cx, cy, r, 0, TAU);
  const rg = g.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r);
  rg.addColorStop(0, '#f8f3e6'); rg.addColorStop(1, '#cfc6b0');
  g.fillStyle = rg; g.fill();
  if (zones) for (const [f, t, c] of zones) {
    g.beginPath(); g.arc(cx, cy, r * 0.82, a0 + span * f, a0 + span * t);
    g.strokeStyle = c; g.lineWidth = r * 0.14; g.stroke();
  }
  g.strokeStyle = '#333'; g.lineWidth = 1.5;
  for (let i = 0; i <= 10; i++) {
    const a = a0 + span * i / 10;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.92, cy + Math.sin(a) * r * 0.92);
    g.lineTo(cx + Math.cos(a) * r * (i % 5 ? 0.82 : 0.74), cy + Math.sin(a) * r * (i % 5 ? 0.82 : 0.74)); g.stroke();
  }
  const a = a0 + span * clamp(v, 0, 1);
  g.strokeStyle = C.red; g.lineWidth = 3; g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - Math.cos(a) * r * 0.15, cy - Math.sin(a) * r * 0.15);
  g.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8); g.stroke();
  g.beginPath(); g.arc(cx, cy, r * 0.09, 0, TAU); g.fillStyle = '#222'; g.fill();
  if (label) {
    g.font = `700 ${Math.max(10, r * 0.22)}px system-ui, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = '#2b2b2b'; g.fillText(label, cx, cy + r * 0.45);
  }
  if (unit) { g.font = `600 ${Math.max(9, r * 0.17)}px system-ui, sans-serif`; g.fillStyle = '#555'; g.fillText(unit, cx, cy - r * 0.38); }
}

// Particles + floating number pops.
export function fx() {
  const P = [], T = [];
  return {
    burst(x, y, n, color, spd = 120, life = 0.7, grav = 200, size = 3) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, s = spd * (0.3 + Math.random() * 0.9);
        P.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - spd * 0.3, l: life * (0.6 + Math.random() * 0.6), L: life, c: color, g: grav, s: size * (0.6 + Math.random() * 0.8) });
      }
    },
    pop(x, y, s, color = C.brassL, size = 20) { T.push({ x, y, s, c: color, l: 1.1, size }); },
    update(dt) {
      for (let i = P.length - 1; i >= 0; i--) {
        const p = P[i]; p.l -= dt; if (p.l <= 0) { P.splice(i, 1); continue; }
        p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      }
      for (let i = T.length - 1; i >= 0; i--) { const t = T[i]; t.l -= dt; t.y -= 40 * dt; if (t.l <= 0) T.splice(i, 1); }
    },
    draw(g) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      for (const p of P) { g.globalAlpha = clamp(p.l / p.L, 0, 1); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.s, 0, TAU); g.fill(); }
      g.restore();
      for (const t of T) {
        g.save(); g.globalAlpha = clamp(t.l, 0, 1);
        const sc = 1 + Math.max(0, t.l - 0.85) * 2;
        text(g, t.s, t.x, t.y, t.size * sc, t.c, 'center', 800);
        g.restore();
      }
    },
  };
}

// Rain / fog / night overlay driven by ctx. Call update(dt) and draw(g,W,H).
export function weather(ctx) {
  const drops = [];
  const wx = ctx && ctx.weather;
  const n = wx === 'storm' ? 90 : wx === 'rain' ? 55 : 0;
  for (let i = 0; i < n; i++) drops.push({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.8 });
  let t = 0, flash = 0;
  return {
    update(dt) {
      t += dt;
      for (const d of drops) { d.y += dt * 1.6 * d.s; d.x -= dt * 0.25 * d.s; if (d.y > 1) { d.y -= 1; d.x = Math.random() * 1.2; } }
      if (wx === 'storm') { flash = Math.max(0, flash - dt * 3); if (Math.random() < dt * 0.12) flash = 1; }
    },
    draw(g, W, H) {
      if (drops.length) {
        g.save(); g.strokeStyle = 'rgba(190,215,240,0.35)'; g.lineWidth = 1;
        g.beginPath();
        for (const d of drops) { const x = d.x * W, y = d.y * H; g.moveTo(x, y); g.lineTo(x - 4 * d.s, y + 14 * d.s); }
        g.stroke(); g.restore();
      }
      if (wx === 'fog') {
        g.save();
        for (let i = 0; i < 3; i++) {
          const y = H * (0.2 + i * 0.3) + Math.sin(t * 0.4 + i) * 12;
          const gr = g.createLinearGradient(0, y - 60, 0, y + 60);
          gr.addColorStop(0, 'rgba(200,210,220,0)'); gr.addColorStop(0.5, 'rgba(200,210,220,0.16)'); gr.addColorStop(1, 'rgba(200,210,220,0)');
          g.fillStyle = gr; g.fillRect(0, y - 60, W, 120);
        }
        g.restore();
      }
      if (flash > 0) { g.fillStyle = `rgba(220,230,255,${flash * 0.35})`; g.fillRect(0, 0, W, H); }
      if (ctx && ctx.night) vignette(g, W, H, 0.55);
    },
  };
}

export function vignette(g, W, H, k = 0.5) {
  const rg = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  rg.addColorStop(0, 'rgba(0,0,0,0)'); rg.addColorStop(1, `rgba(0,0,0,${k})`);
  g.fillStyle = rg; g.fillRect(0, 0, W, H);
}

// Animated sea band from y to bottom.
export function seaBand(g, W, H, y, t, night, amp = 6, col) {
  const c0 = col || (night ? '#0c2238' : C.sea2), c1 = night ? '#030a14' : C.navy;
  g.fillStyle = vgrad(g, 0, y, W, H - y, c0, c1);
  g.beginPath(); g.moveTo(0, H);
  for (let x = 0; x <= W; x += 12) g.lineTo(x, y + Math.sin(x * 0.03 + t * 1.7) * amp + Math.sin(x * 0.011 - t) * amp * 0.7);
  g.lineTo(W, H); g.closePath(); g.fill();
  g.strokeStyle = night ? 'rgba(140,180,220,0.25)' : 'rgba(232,241,247,0.45)'; g.lineWidth = 2;
  g.beginPath();
  for (let x = 0; x <= W; x += 12) { const yy = y + Math.sin(x * 0.03 + t * 1.7) * amp + Math.sin(x * 0.011 - t) * amp * 0.7; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
  g.stroke();
}

// Finish helper: sets done/result once, plays juice.
export function finish(game, ctx, ok, score, note) {
  if (game.done) return;
  game.done = true;
  game.result = { ok: !!ok, score: clamp(score, 0, 1), note };
  ctx.sfx(ok ? 'win' : 'fail');
  ctx.haptic(ok ? 60 : 160);
  if (!ok) ctx.shake(8);
}

// Banner shown in the last moments (e.g. on finish) — "TAMAM!" / "OLMADI".
export function banner(g, W, H, s, color = C.brassL) {
  g.save();
  g.fillStyle = 'rgba(5,13,25,0.6)'; g.fillRect(0, H / 2 - 34, W, 68);
  text(g, s, W / 2, H / 2, Math.min(40, W / 10), color, 'center', 900);
  g.restore();
}

// Hint line at the top of the play area.
export function hint(g, W, s, y = 18, color = C.brassL) {
  const size = W < 420 ? 14 : 16;
  g.font = `700 ${size}px system-ui, sans-serif`;
  const w = Math.min(W - 16, g.measureText(s).width + 28);
  panel(g, (W - w) / 2, y - 14, w, 28, 14, 'rgba(5,13,25,0.75)', null);
  text(g, s, W / 2, y, size, color);
}
