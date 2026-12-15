// Shared drawing / juice helpers for the general minigames (Canvas 2D only, no DOM).
// Every helper only calls CanvasRenderingContext2D methods, so it is safe to import anywhere.

export const C = {
  navy0: '#07111f', navy1: '#0c1b30', navy2: '#14294a', navy3: '#1e3a63',
  steel: '#3d5675', steel2: '#5d7896', steelD: '#26384f',
  brass: '#c9a14a', brass2: '#f0d38a', brassD: '#8a6a26',
  rust: '#9c4520', rust2: '#d4703a', rustD: '#5e2810',
  cream: '#f3e6c8', paper: '#efe4c9', paperD: '#cdbd98', ink: '#1d1a16',
  sea: '#16506a', sea2: '#2b7e98', foam: '#d6eef4',
  red: '#e0473c', redD: '#8e1f1a', green: '#52c47a', greenD: '#1f6e3d',
  amber: '#f2a93b', white: '#f7f4ec', wood: '#7b5232', wood2: '#a8743f',
};

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export const easeOut = (t) => 1 - (1 - t) * (1 - t);
export const easeOutBack = (t) => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
export const approach = (v, target, rate, dt) => v + (target - v) * Math.min(1, rate * dt);

export function rr(g, x, y, w, h, r) {
  r = Math.max(0, Math.min(r, w / 2, h / 2));
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

// Gradient panel with soft drop shadow.
export function panel(g, x, y, w, h, o = {}) {
  const r = o.r ?? 12;
  g.save();
  if (o.shadow !== false) { g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = o.blur ?? 14; g.shadowOffsetY = o.dy ?? 5; }
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, o.top || C.navy3);
  gr.addColorStop(1, o.bot || C.navy1);
  g.fillStyle = gr;
  rr(g, x, y, w, h, r); g.fill();
  g.restore();
  if (o.stroke !== null) {
    g.save(); g.lineWidth = o.lw ?? 2; g.strokeStyle = o.stroke || 'rgba(240,211,138,.55)';
    rr(g, x + 1, y + 1, w - 2, h - 2, r); g.stroke(); g.restore();
  }
}

export function text(g, s, x, y, o = {}) {
  g.save();
  g.font = `${o.weight || 700} ${Math.round(o.size || 16)}px system-ui, -apple-system, sans-serif`;
  g.textAlign = o.align || 'center';
  g.textBaseline = o.base || 'middle';
  if (o.shadow !== false) { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 4; g.shadowOffsetY = 2; }
  if (o.stroke) { g.lineWidth = o.lw || 4; g.strokeStyle = o.stroke; g.strokeText(s, x, y); }
  g.fillStyle = o.color || C.cream;
  g.fillText(s, x, y);
  g.restore();
}

export function circle(g, x, y, r, fill, stroke, lw) {
  g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2);
  if (fill) { g.fillStyle = fill; g.fill(); }
  if (stroke) { g.lineWidth = lw || 2; g.strokeStyle = stroke; g.stroke(); }
}

export function shadowEllipse(g, x, y, rx, ry, a = 0.35) {
  g.save(); g.fillStyle = `rgba(0,0,0,${a})`; g.beginPath(); g.ellipse(x, y, Math.max(.1, rx), Math.max(.1, ry), 0, 0, Math.PI * 2); g.fill(); g.restore();
}

export function vgrad(g, x, y, w, h, stops) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  stops.forEach((c, i) => gr.addColorStop(i / Math.max(1, stops.length - 1), c));
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}

export function vignette(g, W, H, a = 0.55) {
  const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, `rgba(0,0,0,${a})`);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
}

// Riveted steel plating background.
export function steelBg(g, W, H, o = {}) {
  vgrad(g, 0, 0, W, H, o.colors || ['#3f5671', '#2b3e57', '#1c2a3e']);
  const s = o.plate || 110;
  g.save(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2;
  for (let x = 0; x < W; x += s) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
  for (let y = 0; y < H; y += s * 0.7) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.12)';
  for (let x = 0; x < W; x += s) for (let y = 0; y < H; y += s * 0.7) {
    for (const [dx, dy] of [[8, 8], [s - 8, 8], [8, s * 0.7 - 8], [s - 8, s * 0.7 - 8]]) { g.beginPath(); g.arc(x + dx, y + dy, 2.2, 0, 7); g.fill(); }
  }
  g.restore();
}

// Planked wooden background (galley, mess).
export function woodBg(g, W, H, o = {}) {
  vgrad(g, 0, 0, W, H, o.colors || ['#6d4529', '#55341e', '#3b2414']);
  g.save(); g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 2;
  const p = o.plank || 34;
  for (let y = 0; y < H; y += p) {
    g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke();
    const off = ((y / p) % 2) * 90;
    for (let x = off; x < W; x += 180) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + p); g.stroke(); }
  }
  g.strokeStyle = 'rgba(255,220,170,.06)'; g.lineWidth = 1;
  for (let y = 6; y < H; y += 9) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(W * .3, y + 3, W * .6, y - 3, W, y + 1); g.stroke(); }
  g.restore();
}

// Night / day sea backdrop with horizon at hy.
export function seaBg(g, W, H, hy, t, night) {
  vgrad(g, 0, 0, W, hy, night ? ['#020611', '#0b1a33', '#1a2f50'] : ['#4f86b4', '#8fb9d4', '#d7e6ea']);
  vgrad(g, 0, hy, W, H - hy, night ? ['#0b2238', '#06121f'] : ['#2b7e98', '#15506a', '#0b2f44']);
  g.save(); g.strokeStyle = night ? 'rgba(150,190,230,.12)' : 'rgba(255,255,255,.22)'; g.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const y = hy + 8 + i * i * 2.2; if (y > H) break;
    const ph = t * (0.6 + i * 0.05) + i * 1.7;
    g.beginPath();
    for (let x = -10; x <= W + 10; x += 14) { const yy = y + Math.sin(x * 0.03 + ph) * (1 + i * 0.25); x < 0 ? g.moveTo(x, yy) : g.lineTo(x, yy); }
    g.stroke();
  }
  g.restore();
}

// Round dial gauge. v 0..1, zones: [[from,to,color],...]
export function gauge(g, cx, cy, r, v, o = {}) {
  const a0 = Math.PI * 0.75, a1 = Math.PI * 2.25;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = 10; g.shadowOffsetY = 4;
  const rim = g.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rim.addColorStop(0, C.brass2); rim.addColorStop(0.5, C.brass); rim.addColorStop(1, C.brassD);
  circle(g, cx, cy, r, rim);
  g.restore();
  const face = g.createRadialGradient(cx, cy - r * 0.3, r * 0.1, cx, cy, r);
  face.addColorStop(0, '#fbf6e8'); face.addColorStop(1, '#d9cfb4');
  circle(g, cx, cy, r * 0.86, face);
  for (const [f, t, col] of (o.zones || [])) {
    g.beginPath(); g.lineWidth = r * 0.14; g.strokeStyle = col;
    g.arc(cx, cy, r * 0.7, lerp(a0, a1, f), lerp(a0, a1, t)); g.stroke();
  }
  g.strokeStyle = C.ink; g.lineWidth = 1.5;
  for (let i = 0; i <= 10; i++) {
    const a = lerp(a0, a1, i / 10), l = i % 5 === 0 ? 0.2 : 0.1;
    g.beginPath(); g.moveTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
    g.lineTo(cx + Math.cos(a) * r * (0.8 - l), cy + Math.sin(a) * r * (0.8 - l)); g.stroke();
  }
  if (o.label) text(g, o.label, cx, cy + r * 0.42, { size: Math.max(10, r * 0.2), color: C.ink, shadow: false });
  const a = lerp(a0, a1, clamp(v, 0, 1));
  g.save(); g.shadowColor = 'rgba(0,0,0,.4)'; g.shadowBlur = 3; g.shadowOffsetY = 2;
  g.strokeStyle = o.needle || C.red; g.lineWidth = Math.max(2, r * 0.06); g.lineCap = 'round';
  g.beginPath(); g.moveTo(cx - Math.cos(a) * r * 0.12, cy - Math.sin(a) * r * 0.12);
  g.lineTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72); g.stroke();
  g.restore();
  circle(g, cx, cy, r * 0.09, C.brassD, C.brass2, 2);
}

// Hand wheel (valve) rotated by angle.
export function valveWheel(g, cx, cy, r, ang, col = C.red) {
  g.save(); g.translate(cx, cy);
  shadowEllipse(g, 4, 6, r, r, 0.35);
  g.rotate(ang);
  g.lineCap = 'round';
  g.strokeStyle = col; g.lineWidth = r * 0.16;
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85); g.stroke(); }
  g.lineWidth = r * 0.2; g.beginPath(); g.arc(0, 0, r * 0.85, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = r * 0.06; g.beginPath(); g.arc(0, 0, r * 0.9, -2.6, -1.2); g.stroke();
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5 + 0.6; circle(g, Math.cos(a) * r * 0.85, Math.sin(a) * r * 0.85, r * 0.07, 'rgba(0,0,0,.25)'); }
  circle(g, 0, 0, r * 0.22, C.brass, C.brassD, 2);
  g.restore();
}

// Big round touch button drawn in-canvas.
export function roundButton(g, x, y, r, label, o = {}) {
  const pressed = !!o.pressed;
  g.save();
  g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = pressed ? 4 : 12; g.shadowOffsetY = pressed ? 1 : 5;
  const gr = g.createRadialGradient(x - r * 0.3, y - r * 0.4 + (pressed ? 2 : 0), r * 0.1, x, y, r);
  gr.addColorStop(0, o.hi || '#f37a5f'); gr.addColorStop(1, o.col || C.redD);
  circle(g, x, y + (pressed ? 2 : 0), r, gr);
  g.restore();
  circle(g, x, y + (pressed ? 2 : 0), r - 2, null, 'rgba(255,255,255,.35)', 2);
  if (label) text(g, label, x, y + (pressed ? 2 : 0), { size: o.size || Math.max(13, r * 0.42), color: C.white });
}

// Particle + floating text system.
export function fx() {
  const list = [];
  const sys = {
    list,
    add(p) { if (list.length < 400) list.push(Object.assign({ x: 0, y: 0, vx: 0, vy: 0, g: 0, life: 1, max: 1, r: 3, col: '#fff', drag: 0, kind: 'dot', rot: 0, vr: 0 }, p, { max: p.life || 1 })); },
    burst(x, y, n, o = {}) {
      for (let i = 0; i < n; i++) {
        const a = (o.angle ?? Math.random() * Math.PI * 2) + (o.spread != null ? (Math.random() - 0.5) * o.spread : 0);
        const s = (o.speed || 120) * (0.4 + Math.random() * 0.8);
        const cols = o.cols || [o.col || '#fff'];
        sys.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: o.g ?? 300, life: (o.life || 0.7) * (0.6 + Math.random() * 0.6),
          r: (o.r || 3) * (0.6 + Math.random() * 0.8), col: cols[(Math.random() * cols.length) | 0], drag: o.drag ?? 1.5, kind: o.kind || 'dot', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 12 });
      }
    },
    pop(x, y, s, col = C.brass2, size = 22) { sys.add({ x, y, vy: -70, g: 60, life: 0.9, kind: 'text', s, col, r: size }); },
    ring(x, y, col = '#fff', r = 30) { sys.add({ x, y, life: 0.45, kind: 'ring', col, r }); },
    update(dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i];
        p.life -= dt; if (p.life <= 0) { list.splice(i, 1); continue; }
        p.vy += p.g * dt; const d = Math.max(0, 1 - p.drag * dt); p.vx *= d; p.vy *= d;
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
      }
    },
    draw(g) {
      for (const p of list) {
        const k = clamp(p.life / p.max, 0, 1);
        g.globalAlpha = k;
        if (p.kind === 'text') {
          const s = 1 + (1 - k) * 0.15 + (k > 0.85 ? (k - 0.85) * 3 : 0);
          text(g, p.s, p.x, p.y, { size: p.r * s, color: p.col, stroke: 'rgba(0,0,0,.55)', lw: 4 });
        } else if (p.kind === 'ring') {
          circle(g, p.x, p.y, p.r * (1.6 - k), null, p.col, 3 * k + 1);
        } else if (p.kind === 'flake') {
          g.save(); g.translate(p.x, p.y); g.rotate(p.rot); g.fillStyle = p.col; g.fillRect(-p.r, -p.r * 0.6, p.r * 2, p.r * 1.2); g.restore();
        } else if (p.kind === 'bubble') {
          circle(g, p.x, p.y, p.r * (1.3 - k * 0.3), 'rgba(255,255,255,.12)', p.col, 1.5);
        } else {
          circle(g, p.x, p.y, p.r * (0.4 + k * 0.6), p.col);
        }
      }
      g.globalAlpha = 1;
    },
  };
  return sys;
}

// Screen flash overlay; call with remaining 0..1.
export function flash(g, W, H, col, a) {
  if (a <= 0) return;
  g.save(); g.globalAlpha = clamp(a, 0, 1); g.fillStyle = col; g.fillRect(0, 0, W, H); g.restore();
}

// Standard finish: sets done/result and fires feedback once.
export function finish(game, ctx, ok, score, note) {
  if (game.done) return;
  game.done = true;
  game.result = { ok: !!ok, score: clamp(score, 0, 1), note };
  try { ctx.sfx(ok ? 'win' : 'fail'); ctx.haptic(ok ? 40 : 120); } catch (e) { /* host stub */ }
}

// Safe wrappers so games never crash if the host omits something.
export function wrapCtx(ctx) {
  const noop = () => {};
  const c = ctx || {};
  return {
    diff: clamp(+c.diff || 0, 0, 1),
    params: c.params || {},
    rand: c.rand || ((a, b) => a + Math.random() * (b - a)),
    pick: c.pick || ((arr) => arr[(Math.random() * arr.length) | 0]),
    sfx: c.sfx || noop, haptic: c.haptic || noop, shake: c.shake || noop, say: c.say || noop,
    night: !!c.night, weather: c.weather || 'clear', W: c.W || 360, H: c.H || 520,
  };
}

// Small HUD pill (counter) in a corner.
export function pill(g, x, y, s, o = {}) {
  g.save();
  g.font = `700 ${o.size || 16}px system-ui, sans-serif`;
  const w = g.measureText(s).width + 26, h = (o.size || 16) + 14;
  const px = o.align === 'right' ? x - w : o.align === 'center' ? x - w / 2 : x;
  g.restore();
  panel(g, px, y, w, h, { r: h / 2, top: o.top || 'rgba(20,41,74,.92)', bot: o.bot || 'rgba(7,17,31,.92)', blur: 6, dy: 2 });
  text(g, s, px + w / 2, y + h / 2 + 1, { size: o.size || 16, color: o.color || C.brass2 });
}
