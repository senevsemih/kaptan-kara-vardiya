// DOM UI: radio, speech bubbles, prompts, gains, banners, panels and the dialog engine.
import * as THREE from 'three';
import { sfx } from '../engine/audio.js';
import { input } from '../engine/input.js';
export const $ = id => document.getElementById(id);

export const NAMES = { hero: 'SEN (4. KAPTAN)', captain: 'KAPTAN', mate: 'BİRİNCİ ZABİT', chief: 'BAŞMÜHENDİS', cook: 'AŞÇI', bosun: 'LOSTROMO',
  intern: 'STAJYER UMUT', pilot: 'KILAVUZ KAPTAN', inspector: 'PSC MÜFETTİŞİ', agent: 'ACENTE', owner: 'ARMATÖR (TELEFON)', stowaway: 'KAÇAK YOLCU', radio: 'TELSİZ · VTS' };
export function setNames(crew, intern) {
  for (const k in crew || {}) if (crew[k].title) NAMES[k] = crew[k].title + (crew[k].name ? ' · ' + crew[k].name.replace(/^(Kaptan|Aşçı|Lostromo)\s+/, '') : '');
  if (intern && intern.name) NAMES.intern = 'STAJYER ' + intern.name.toLocaleUpperCase('tr');
}

// ---------- radio ----------
let radioT = 0;
export function radio(from, msg) {
  const r = $('radio'); r.innerHTML = `<b>📻 ${(NAMES[from] || from || '').toLocaleUpperCase('tr')}</b>`; r.appendChild(document.createTextNode(msg));
  r.classList.add('show'); radioT = Math.min(9, 3.5 + msg.length * .045); sfx.radio();
}
export function setTask(t, d = '', l = '') { $('taskT').textContent = t; $('taskD').textContent = d; $('taskL').textContent = l; }

// ---------- bubbles ----------
const bubs = new Map(); let bubId = 0;
const _v = new THREE.Vector3();
export function bubble(anchorFn, text, cls = '', dur = 3.2, owner = null) {
  // keep it readable: one bubble per speaker, at most 3 on screen
  for (const [k, b] of bubs) if (owner && b.owner === owner) { b.el.remove(); bubs.delete(k); }
  while (bubs.size >= 3) { const [k, b] = bubs.entries().next().value; b.el.remove(); bubs.delete(k); }
  const el = document.createElement('div'); el.className = 'bub ' + cls; el.textContent = text;
  $('bubbles').appendChild(el);
  const id = ++bubId; bubs.set(id, { el, anchorFn, t: dur, owner });
  return id;
}
export function clearBubbles() { for (const b of bubs.values()) b.el.remove(); bubs.clear(); }
export function updateUI(dt, camera) {
  if (radioT > 0) { radioT -= dt; if (radioT <= 0) $('radio').classList.remove('show'); }
  const used = [];
  for (const [id, b] of bubs) {
    b.t -= dt;
    if (b.t <= 0) { b.el.remove(); bubs.delete(id); continue; }
    b.anchorFn(_v); _v.project(camera);
    const vis = _v.z < 1;
    let x = (_v.x * .5 + .5) * innerWidth, y = (-_v.y * .5 + .5) * innerHeight;
    // avoid overlapping bubbles: push up
    for (const u of used) if (Math.abs(u[0] - x) < 150 && Math.abs(u[1] - y) < 40) y = u[1] - 44;
    used.push([x, y]);
    x = Math.max(80, Math.min(innerWidth - 80, x)); y = Math.max(70, y);
    b.el.style.display = vis ? '' : 'none'; b.el.style.left = x + 'px'; b.el.style.top = y + 'px';
    b.el.style.opacity = Math.min(1, b.t * 3);
  }
}
export function prompt(text) { const p = $('prompt'); if (text) { p.textContent = text; p.classList.add('show'); } else p.classList.remove('show'); }
export function gain(text, neg) { const el = document.createElement('div'); el.className = 'gain' + (neg ? ' neg' : ''); el.textContent = text; $('gains').appendChild(el); setTimeout(() => el.remove(), 2300); }
export function banner(sub, title) {
  const b = $('banner'); $('banSub').textContent = sub; $('banTitle').textContent = title;
  b.classList.remove('hidden'); b.style.animation = 'none'; void b.offsetWidth; b.style.animation = '';
  clearTimeout(banner.t); banner.t = setTimeout(() => b.classList.add('hidden'), 3700);
}
export function fade(cb, ms = 380) {
  const f = $('fade'); f.style.opacity = '1';
  return new Promise(res => setTimeout(async () => { try { await (cb && cb()); } finally { f.style.opacity = '0'; setTimeout(res, ms); } }, ms));
}

// ---------- generic panel ----------
export function panel(title, html, buttons = [{ t: 'TAMAM' }]) {
  return new Promise(res => {
    input.reset(); input.enabled = false;
    $('pTitle').textContent = title; $('pBody').innerHTML = html;
    const bb = $('pBtns'); bb.innerHTML = '';
    buttons.forEach((b, i) => {
      const el = document.createElement('button'); el.textContent = b.t; if (b.pri || i === buttons.length - 1 && buttons.length === 1) el.className = 'pri';
      if (b.dis) el.disabled = true;
      el.onclick = () => { sfx.click(); if (b.keep) { b.fn && b.fn(); return; } close(); b.fn && b.fn(); res(b.v ?? i); };
      bb.appendChild(el);
    });
    $('panel').classList.remove('hidden');
    function close() { $('panel').classList.add('hidden'); input.enabled = true; }
  });
}
export const panelOpen = () => !$('panel').classList.contains('hidden');

// ---------- dialog ----------
// Plays a tree (contract format) or a list of [who, text] lines. hooks: { speak(who), fx(fx), heroLine(text) }
let dlgOpen = false;
export const dialogOpen = () => dlgOpen;
function showLine(who, text, opts) {
  return new Promise(res => {
    $('dlgWho').textContent = NAMES[who] || who;
    const tEl = $('dlgText'); tEl.textContent = '';
    const box = $('dlgOpts'); box.innerHTML = '';
    let i = 0, full = false;
    const typer = setInterval(() => { i += 2; tEl.textContent = text.slice(0, i); if (i >= text.length) { clearInterval(typer); full = true; showOpts(); } }, 16);
    const skip = () => { if (!full) { clearInterval(typer); tEl.textContent = text; full = true; showOpts(); } };
    $('dlgBox').onclick = (e) => { if (e.target.tagName !== 'BUTTON') skip(); };
    function showOpts() {
      if (opts && opts.length) {
        opts.forEach((o, k) => {
          const b = document.createElement('button'); b.className = 'hero'; b.textContent = o.t;
          b.onclick = (e) => { e.stopPropagation(); sfx.click(); res(k); };
          box.appendChild(b);
        });
      } else {
        const b = document.createElement('button'); b.textContent = '▸ Devam'; b.onclick = (e) => { e.stopPropagation(); sfx.click(); res(-1); };
        box.appendChild(b);
      }
    }
    const kh = input.onKey;
    input.onKey = (code, down) => {
      if (!down) return true;
      if (!full && (code === 'Space' || code === 'Enter' || code === 'KeyE')) { skip(); return true; }
      if (full) {
        const n = parseInt(code.replace('Digit', ''), 10);
        if (opts && opts.length && n >= 1 && n <= opts.length) { input.onKey = kh; res(n - 1); return true; }
        if ((!opts || !opts.length) && (code === 'Space' || code === 'Enter' || code === 'KeyE')) { input.onKey = kh; res(-1); return true; }
      }
      return true;
    };
    const done = res; res = (v) => { input.onKey = kh; done(v); };
  });
}
export async function playLines(lines, hooks = {}) {
  dlgOpen = true; input.reset(); input.enabled = false;
  $('dlg').classList.remove('hidden');
  try {
    for (const l of lines) {
      const [who, text] = Array.isArray(l) ? l : [l.who, l.text];
      hooks.speak && hooks.speak(who, text);
      await showLine(who, text, null);
    }
  } finally { $('dlg').classList.add('hidden'); dlgOpen = false; input.enabled = true; }
}
export async function playTree(tree, hooks = {}) {
  dlgOpen = true; input.reset(); input.enabled = false;
  $('dlg').classList.remove('hidden');
  try {
    let id = tree.start || Object.keys(tree.nodes)[0], guard = 0;
    while (id && tree.nodes[id] && guard++ < 40) {
      const n = tree.nodes[id];
      hooks.speak && hooks.speak(n.who, n.text);
      const k = await showLine(n.who, n.text, n.opts);
      if (!n.opts || !n.opts.length) break;
      const o = n.opts[k];
      if (o.fx) hooks.fx && hooks.fx(o.fx);
      if (o.reply) { hooks.speak && hooks.speak(n.who, o.reply); await showLine(n.who, o.reply, null); }
      id = o.next;
    }
    if (tree.fx) hooks.fx && hooks.fx(tree.fx);
  } finally { $('dlg').classList.add('hidden'); dlgOpen = false; input.enabled = true; }
}
// one-shot choice with a narrative question; returns option index
export async function choice(who, text, opts) {
  dlgOpen = true; input.reset(); input.enabled = false; $('dlg').classList.remove('hidden');
  try { return await showLine(who, text, opts); } finally { $('dlg').classList.add('hidden'); dlgOpen = false; input.enabled = true; }
}
