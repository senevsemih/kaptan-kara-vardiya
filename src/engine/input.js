// Keyboard + floating touch joystick + action/run buttons.
const $ = id => document.getElementById(id);
export const input = {
  keys: new Set(), joy: { active: false, id: null, x: 0, y: 0 }, run: false, actPressed: false, enabled: true,
  onAct: null, onKey: null,
  move() {
    if (!this.enabled) return { x: 0, y: 0, run: false };
    let x = 0, y = 0; const k = this.keys;
    if (k.has('KeyA') || k.has('ArrowLeft')) x -= 1; if (k.has('KeyD') || k.has('ArrowRight')) x += 1;
    if (k.has('KeyW') || k.has('ArrowUp')) y -= 1; if (k.has('KeyS') || k.has('ArrowDown')) y += 1;
    if (this.joy.active) { x = this.joy.x; y = this.joy.y; }
    const m = Math.hypot(x, y); if (m > 1) { x /= m; y /= m; }
    return { x, y, run: this.run || k.has('ShiftLeft') || k.has('ShiftRight') || (this.joy.active && Math.hypot(this.joy.x, this.joy.y) > .97) };
  },
  reset() { this.keys.clear(); this.joy.active = false; this.joy.id = null; this.joy.x = this.joy.y = 0; this.run = false; $('joy').classList.remove('on'); $('joyK').style.transform = ''; placeJoyIdle(); },
};
function placeJoyIdle() { const j = $('joy'); j.style.left = '90px'; j.style.top = (innerHeight - 110) + 'px'; }

export function initInput() {
  addEventListener('keydown', e => {
    if (e.repeat) return;
    input.keys.add(e.code);
    if (input.onKey && input.onKey(e.code, true)) { e.preventDefault(); return; }
    if ((e.code === 'KeyE' || e.code === 'Enter' || e.code === 'Space') && input.onAct) { input.onAct(); e.preventDefault(); }
  });
  addEventListener('keyup', e => { input.keys.delete(e.code); input.onKey && input.onKey(e.code, false); });
  addEventListener('blur', () => input.reset());
  // floating joystick on left half of the screen
  const RAD = 52; let ox = 0, oy = 0;
  const canvas = $('c');
  const down = e => {
    if (!input.enabled || input.joy.active) return;
    if (e.clientX > innerWidth * .55) return;
    input.joy.active = true; input.joy.id = e.pointerId; ox = e.clientX; oy = e.clientY;
    const j = $('joy'); j.style.left = ox + 'px'; j.style.top = oy + 'px'; j.classList.add('on');
    canvas.setPointerCapture?.(e.pointerId);
  };
  const move = e => {
    if (!input.joy.active || e.pointerId !== input.joy.id) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const m = Math.hypot(dx, dy);
    if (m > RAD) { dx *= RAD / m; dy *= RAD / m; }
    input.joy.x = dx / RAD; input.joy.y = dy / RAD;
    $('joyK').style.transform = `translate(${dx}px,${dy}px)`;
  };
  const up = e => { if (e.pointerId === input.joy.id) { input.joy.active = false; input.joy.id = null; input.joy.x = input.joy.y = 0; $('joy').classList.remove('on'); $('joyK').style.transform = ''; placeJoyIdle(); } };
  canvas.addEventListener('pointerdown', down); addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  placeJoyIdle(); addEventListener('resize', placeJoyIdle);
  const act = $('bAct');
  act.addEventListener('pointerdown', e => { e.stopPropagation(); input.onAct && input.onAct(); });
  const run = $('bRun');
  run.addEventListener('pointerdown', e => { e.stopPropagation(); input.run = !input.run; run.style.background = input.run ? 'linear-gradient(#f0c46c,#c98f32)' : ''; });
}
