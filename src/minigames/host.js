// Runs a minigame module (see docs/CONTRACT.md) in the overlay canvas and resolves with its result.
import { sfx } from '../engine/audio.js';
import { input } from '../engine/input.js';
const $ = id => document.getElementById(id);

export const GAMES = {};
export async function loadGames() {
  const lists = await Promise.all([
    import('./games/general.js').catch(e => { console.error(e); return { default: [] }; }),
    import('./games/events.js').catch(e => { console.error(e); return { default: [] }; }),
  ]);
  for (const l of lists) for (const g of l.default) GAMES[g.id] = g;
  return Object.keys(GAMES).length;
}

let active = null;
export const isMiniActive = () => !!active;
export const debugWinMini = () => active && active.win && active.win();

// opts: { diff, params, night, weather, say(text) -> void, curse(cat) -> string|null, haptic(ms) }
export function runMini(id, opts = {}) {
  const def = GAMES[id];
  if (!def) return Promise.resolve({ ok: true, score: .7, note: 'missing:' + id });
  return new Promise(resolve => {
    const cv = $('mgCanvas'), wrap = $('mgWrap'), g = cv.getContext('2d');
    $('mg').classList.remove('hidden');
    $('mgTitle').textContent = def.title; $('mgHelp').textContent = def.help || '';
    input.reset(); input.enabled = false;
    let W = 0, H = 0, dpr = 1, shake = 0, time = 0, last = performance.now(), bubbleT = 0, curseT = 4 + Math.random() * 3;
    const fit = () => {
      const r = wrap.getBoundingClientRect(); dpr = Math.min(devicePixelRatio || 1, 2);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      cv.width = W * dpr; cv.height = H * dpr;
    };
    fit();
    const bubble = (t) => { const b = $('mgBubble'); b.textContent = t; b.classList.add('show'); bubbleT = 2.6; };
    const ctx = {
      diff: opts.diff ?? .3, params: opts.params || {}, night: !!opts.night, weather: opts.weather || 'clear', W, H,
      rand: (a, b) => a + Math.random() * (b - a), pick: a => a[Math.floor(Math.random() * a.length)],
      sfx: n => (sfx[n] || sfx.tap)(), haptic: ms => { try { navigator.vibrate && opts.vibe !== false && navigator.vibrate(ms); } catch (e) { } },
      shake: a => { shake = Math.max(shake, a); }, say: t => bubble(t),
    };
    let game;
    try { game = def.create(ctx); } catch (e) { console.error(e); finish({ ok: true, score: .5 }); return; }
    const pad = $('mgPad'); pad.innerHTML = '';
    const keyMap = {};
    if (game.buttons) for (const b of game.buttons) {
      const el = document.createElement('button'); el.textContent = b.label; pad.appendChild(el);
      if (b.key) keyMap[b.key] = b.name;
      const d = e => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); game.onButton && game.onButton(b.name, true); };
      const u = e => { e.preventDefault(); game.onButton && game.onButton(b.name, false); };
      el.addEventListener('pointerdown', d); el.addEventListener('pointerup', u); el.addEventListener('pointercancel', u);
    }
    const ptr = (type) => e => {
      e.preventDefault();
      const r = cv.getBoundingClientRect();
      if (type === 'down') cv.setPointerCapture?.(e.pointerId);
      try { game.onPointer && game.onPointer(type, e.clientX - r.left, e.clientY - r.top, e.pointerId); } catch (err) { console.error(err); }
    };
    const pd = ptr('down'), pm = ptr('move'), pu = ptr('up');
    cv.addEventListener('pointerdown', pd); cv.addEventListener('pointermove', pm); cv.addEventListener('pointerup', pu); cv.addEventListener('pointercancel', pu);
    const prevKey = input.onKey;
    input.onKey = (code, down) => {
      if (keyMap[code] && game.onButton) { game.onButton(keyMap[code], down); return true; }
      if (game.onKey) { try { game.onKey(code, down); } catch (e) { console.error(e); } }
      return true;
    };
    addEventListener('resize', fit);
    let raf = 0, done = false;
    const frame = (now) => {
      if (done) return;
      const dt = Math.min(.05, (now - last) / 1000); last = now; time += dt;
      try { game.update(dt); } catch (e) { console.error(e); finish({ ok: true, score: .5 }); return; }
      const dur = def.duration;
      if (dur) {
        const left = Math.max(0, dur - time);
        const tEl = $('mgTime'); tEl.textContent = Math.ceil(left) + ' sn'; tEl.classList.toggle('low', left < 5);
        if (left <= 0 && !game.done) { if (game.timeout) { try { game.timeout(); } catch (e) { } } if (!game.done) { game.done = true; game.result = { ok: false, score: game.progress || 0 }; } }
      } else $('mgTime').textContent = '';
      $('mgProg').firstElementChild.style.width = Math.round(Math.max(0, Math.min(1, game.progress || 0)) * 100) + '%';
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      if (shake > 0) { g.translate((Math.random() - .5) * shake * 10, (Math.random() - .5) * shake * 10); shake = Math.max(0, shake - dt * 3); }
      try { game.draw(g, W, H); } catch (e) { console.error(e); }
      // hero curses while working
      curseT -= dt; if (curseT <= 0) { curseT = 5 + Math.random() * 5; const c = opts.curse && opts.curse(def.cat); if (c) bubble(c); }
      if (bubbleT > 0) { bubbleT -= dt; if (bubbleT <= 0) $('mgBubble').classList.remove('show'); }
      if (game.done) { done = true; setTimeout(() => finish(game.result || { ok: false, score: 0 }), 650); return; }
      raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    active = { stop: () => { done = true; finish({ ok: false, score: 0, aborted: true }); }, win: () => { done = true; finish({ ok: true, score: 1 }); } };
    function finish(res) {
      cancelAnimationFrame(raf); active = null;
      cv.removeEventListener('pointerdown', pd); cv.removeEventListener('pointermove', pm); cv.removeEventListener('pointerup', pu); cv.removeEventListener('pointercancel', pu);
      removeEventListener('resize', fit);
      input.onKey = prevKey; input.enabled = true; input.reset();
      $('mg').classList.add('hidden'); $('mgBubble').classList.remove('show'); pad.innerHTML = '';
      (res.ok ? sfx.win : sfx.fail)();
      resolve(res);
    }
  });
}
