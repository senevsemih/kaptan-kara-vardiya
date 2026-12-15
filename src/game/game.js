// Gameplay: day cycle, hero control, crew, tasks, events, sleep debt, gossip, ports, saving and endings.
import * as THREE from 'three';
import { input } from '../engine/input.js';
import { sfx, ambience, setMood } from '../engine/audio.js';
import { runMini, isMiniActive, GAMES } from '../minigames/host.js';
import { LOC, PORTALS, LEVEL_Y, free, floorY, zoneOf } from '../world/nav.js';
import { makeCharacter } from '../actors/character.js';
import { REGIONS, regionOf, pickWeather, isAtBerth, MAP_PTS, TOTAL_DAYS } from './route.js';
import * as UI from './ui.js';
const { $ } = UI;

const SAVE_KEY = 'kkv_save_v1';
const TIME_SCALE = 5.1;            // game minutes per real second (06:00-24:00 ≈ 3.5 min)
const pick = a => a && a.length ? a[Math.floor(Math.random() * a.length)] : '';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const hhmm = m => { m = Math.floor(m); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); };

export function newState() {
  return { v: 1, day: 1, min: 360, hp: 100, st: 80, moral: 55, sleep: 72, money: 40, rep: 10, paranoia: 30,
    flags: {}, rel: {}, done: {}, seenDlg: {}, gossipSeen: {}, gossipPending: [], tasksDone: 0, totalTasks: 0, curses: 0, fish: 0,
    level: 'main', x: -60, z: 5.6, yaw: Math.PI / 2, ending: null };
}

export class Game {
  constructor(w, content) {
    this.w = w; this.C = content; this.G = null;
    this.state = 'title';
    this.hero = null; this.npcs = {}; this.extra = {};
    this.task = null; this.callT = 20; this.taskAge = 0; this.lying = false; this.lieT = 0;
    this.busy = false; this.event = null; this.eventQueue = [];
    this.sayT = 6; this.gossipT = 40; this.dayEvents = {}; this.mealOpen = null; this.coffeeCD = 0;
    this.marker = this.makeMarker();
    this.camPos = new THREE.Vector3(); this.camTarget = new THREE.Vector3(); this.camInit = false;
    this.fx = { sleep: 0, hit: 0, blink: 0 }; this.microT = 20; this.stepT = 0;
    input.onAct = () => this.act();
    UI.setNames(content.CREW, content.INTERN);
    this.diffSet = 1;
  }
  // ------------------------------------------------------------------ setup
  spawnCast() {
    const ship = this.w.ship;
    this.hero = makeCharacter('hero'); ship.add(this.hero.root);
    for (const id of ['captain', 'mate', 'chief', 'cook', 'bosun', 'intern']) {
      const c = makeCharacter(id); c.id = id; ship.add(c.root); this.npcs[id] = c;
      c.level = 'main'; c.goal = null; c.root.visible = id !== 'intern';
    }
  }
  extraNpc(id) {
    if (this.npcs[id]) return this.npcs[id];
    if (!this.extra[id]) {
      const look = { pilot: 'pilot', inspector: 'inspector', stowaway: 'stowaway', agent: 'inspector' }[id];
      if (!look) return null;
      const c = makeCharacter(look); c.id = id; c.level = 'main'; this.w.ship.add(c.root); this.extra[id] = c;
    }
    return this.extra[id];
  }
  makeMarker() {
    const g = new THREE.Group();
    const ring = new THREE.Mesh(new THREE.RingGeometry(.55, .75, 32), new THREE.MeshBasicMaterial({ color: 0xffc95a, transparent: true, opacity: .85, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .05; g.add(ring);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(.5, .5, 6, 16, 1, true), new THREE.MeshBasicMaterial({ color: 0xffc95a, transparent: true, opacity: .12, toneMapped: false, side: THREE.DoubleSide, depthWrite: false }));
    beam.position.y = 3; g.add(beam);
    const arrow = new THREE.Mesh(new THREE.ConeGeometry(.25, .5, 4), new THREE.MeshBasicMaterial({ color: 0xffd98a, toneMapped: false }));
    arrow.rotation.x = Math.PI; arrow.position.y = 2.6; g.add(arrow); g.userData.arrow = arrow;
    g.visible = false; this.w.ship.add(g);
    return g;
  }
  // ------------------------------------------------------------------ save
  hasSave() { try { const o = JSON.parse(localStorage.getItem(SAVE_KEY)); return o && o.v === 1 ? o : null; } catch (e) { return null; } }
  save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(this.G)); } catch (e) { } }
  clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { } }

  async start(fromSave) {
    this.G = fromSave ? Object.assign(newState(), fromSave) : newState();
    for (const k in this.G.done) if (this.G.done[k] === 'running') delete this.G.done[k]; // interrupted event replays
    if (!this.hero) this.spawnCast();
    this.state = 'play';
    this.place(this.hero, this.G.level, this.G.x, this.G.z, this.G.yaw);
    this.heroLevel = this.G.level;
    $('hud').classList.remove('hidden');
    await this.startDay(this.G.day, !fromSave);
  }
  place(c, level, x, z, yaw) {
    c.level = level; c.root.position.set(x, floorY(level, x, z), z); if (yaw !== undefined) c.root.rotation.y = yaw;
    if (c === this.hero) this.camInit = false;
  }
  // ------------------------------------------------------------------ days
  async startDay(day, fresh) {
    const G = this.G; G.day = day; G.min = fresh || G.min < 360 || G.min >= 1440 ? 360 : G.min;
    G.ate = {}; this.dayEvents = {}; G.tasksToday = 0; G.cursesToday = 0; this.task = null; this.callT = 25; this.eventQueue = [];
    const rid = regionOf(day), R = REGIONS[rid];
    this.region = rid;
    G.weather = G.weatherDay === day && G.weather ? G.weather : pickWeather(day); G.weatherDay = day;
    this.w.sky.setWeather(G.weather, true);
    this.w.scenery.setRegion(rid, R);
    this.lying = true; this.lieT = 0; this.place(this.hero, 'main', LOC.bunk.x, LOC.bunk.z, LOC.bunk.yaw); this.hero.play('lie');
    if (day > 1) { G.sleep = clamp(G.sleep - 18, 0, 100); G.st = clamp(G.st + 30, 0, 100); G.hp = clamp(G.hp + 15, 0, 100); }
    this.placeCrewForTime(true);
    UI.banner('GÜN ' + day + ' / ' + TOTAL_DAYS, R.name);
    UI.setTask('Kalk', '06:00. Alarm çalıyor.', '📍 Kamaran');
    sfx.bell();
    const ds = this.C.RADIO?.dayStart?.[rid];
    setTimeout(() => this.state === 'play' && UI.radio('radio', pick(ds) || 'Günaydın ÇİLE.'), 1600);
    setTimeout(() => this.state === 'play' && !this.busy && this.heroSay(pick(this.C.SAY.morning), 'curse'), 3200);
    // schedule events of the day
    for (const e of this.C.EVENTS || []) {
      if (G.done[e.id]) continue;
      if (day >= e.days[0] && day <= e.days[1]) this.dayEvents[e.id] = e;
    }
    this.save();
  }
  async endDay() {
    if (this.state !== 'play') return;
    const G = this.G;
    this.state = 'dayend'; this.task = null; this.marker.visible = false; UI.clearBubbles();
    const wage = Math.round(38 + G.tasksToday * 6);
    G.money += wage;
    if (G.day >= TOTAL_DAYS || G.flags.endEscape || G.flags.endRenew || G.flags.endHome) { this.save(); return this.ending(); }
    const log = this.C.DAY_FLAVOR?.[G.day] || '';
    await UI.fade(() => { $('hud').classList.add('hidden'); });
    const R = REGIONS[regionOf(G.day)];
    await UI.panel(`GÜN ${G.day} BİTTİ · 24:00`, `
      <div class="log">${log || 'Gemi sallanıyor, sen uyuyorsun. En azından birkaç saat.'}</div>
      <div class="stats"><span>Konum</span><span>${R.name}</span><span>Günlük ücret</span><span>€${wage}</span><span>Kasa</span><span>€${G.money}</span>
      <span>Biten görev</span><span>${G.tasksToday}</span><span>Küfür</span><span>${G.cursesToday}</span><span>Uyku borcu</span><span>${Math.round(G.sleep)}%</span>
      <span>Paranoya</span><span>${Math.round(G.paranoia)}%</span></div>
      ${this.routeSVG(G.day)}
      <div class="dim">${TOTAL_DAYS - G.day} gün kaldı. ${G.day < 42 ? `Kuzey Avrupa'ya ${42 - G.day} gün.` : 'Avrupa\'dasın. Uykusuz ama Avrupa\'dasın.'}</div>`, [{ t: 'YATAĞA DÜŞ', pri: true }]);
    $('hud').classList.remove('hidden');
    this.state = 'play';
    await this.startDay(G.day + 1, true);
  }
  // ------------------------------------------------------------------ helpers
  heroSay(text, cls = 'curse', dur) {
    if (!text) return;
    if (cls === 'curse') { this.G.curses++; this.G.cursesToday = (this.G.cursesToday || 0) + 1; }
    const h = this.hero; h.talk = Math.min(2.5, text.length * .05);
    UI.bubble(v => h.headTop(v), text, cls, dur || Math.min(5, 2 + text.length * .04), h);
  }
  npcSay(id, text, cls = 'npc') {
    const c = this.npcs[id] || this.extra[id]; if (!c || !c.root.visible) return;
    c.talk = Math.min(2.5, text.length * .05);
    UI.bubble(v => c.headTop(v), text, cls, Math.min(5.5, 2.2 + text.length * .045), c);
  }
  curse(cat) { const s = this.C.SAY; const a = s[cat] || s.general; return pick(a); }
  applyFx(fx) {
    if (!fx) return; const G = this.G;
    const n = (k, lab) => { if (fx[k]) { G[k] = k === 'money' ? G[k] + fx[k] : clamp(G[k] + fx[k], 0, 100); if (lab) UI.gain((fx[k] > 0 ? '+' : '') + fx[k] + ' ' + lab, (k === 'sleep' || k === 'paranoia') ? fx[k] > 0 : fx[k] < 0); } };
    n('moral', 'moral'); n('st', 'derman'); n('hp', 'can'); n('sleep', 'uyku'); n('rep', 'sicil'); n('paranoia', 'paranoya');
    if (fx.money) { G.money += fx.money; UI.gain((fx.money > 0 ? '+€' : '-€') + Math.abs(fx.money), fx.money < 0); if (fx.money > 0) sfx.coin(); }
    if (fx.rel) for (const k in fx.rel) G.rel[k] = clamp((G.rel[k] || 0) + fx.rel[k], -5, 5);
    if (fx.flag) G.flags[fx.flag] = true;
    if (fx.unflag) delete G.flags[fx.unflag];
  }
  internOn() { const G = this.G; return (G.flags.internOnboard || G.done.intern) && !G.flags.internGone; }
  diff() { return clamp(.12 + this.G.day / TOTAL_DAYS * .65 + (this.diffSet - 1) * .2, 0, 1); }
  isNight() { return this.G.min < 360 || this.G.min > 1230; }
  locOf(id) { return LOC[id] || LOC.deck_mid; }
  near(c, loc, r = 1.6) { return c.level === loc.level && Math.hypot(c.root.position.x - loc.x, c.root.position.z - loc.z) < r; }
  // ------------------------------------------------------------------ crew schedule
  crewSpot(id) {
    const m = this.G.min, meal = this.mealOpen;
    if (meal && id !== 'captain' && id !== 'chief') return id === 'cook' ? LOC.galley : { level: 'main', x: { mate: -53.2, bosun: -49.2, intern: -52.4 }[id] || -50, z: -4.2, yaw: Math.PI };
    switch (id) {
      case 'captain': return m < 1260 ? LOC.bridge_chart : LOC.office;
      case 'mate': return m < 720 ? LOC.office : m < 960 ? LOC.bridge_radar : LOC.office;
      case 'chief': return m < 1200 ? LOC.engine : LOC.engine_control;
      case 'cook': return LOC.galley;
      case 'bosun': return [LOC.deck_mid, LOC.hatch3, LOC.bow, LOC.deck_aft][Math.floor(m / 240) % 4];
      case 'intern': {
        if (this.G.flags.internFollow || (m > 600 && m < 1100 && this.G.day % 2 === 0)) return null; // follows hero
        return m < 900 ? LOC.bridge : LOC.mess;
      }
    }
    return LOC.corridor;
  }
  placeCrewForTime(snap) {
    for (const id in this.npcs) {
      const c = this.npcs[id];
      c.root.visible = id !== 'intern' || this.internOn();
      let s = this.crewSpot(id);
      if (!s) s = { level: this.hero.level, x: this.hero.root.position.x - 1.5, z: this.hero.root.position.z + .5 };
      // offset so they don't stand on the hero's work spot
      const tx = s.x + (id === 'captain' ? 1.2 : id === 'mate' ? -1 : .8), tz = s.z + (id === 'bosun' ? .6 : -.6);
      const fx = free(s.level, tx, tz) ? tx : s.x, fz = free(s.level, tx, tz) ? tz : s.z;
      if (snap || c.level !== s.level) this.place(c, s.level, fx, fz, s.yaw);
      c.goal = { x: fx, z: fz, yaw: s.yaw };
    }
  }
  // ------------------------------------------------------------------ interaction
  currentInteract() {
    if (this.busy || this.state !== 'play') return null;
    const h = this.hero, p = h.root.position, G = this.G;
    if (this.lying) return { label: 'Kalk', run: () => this.getUp() };
    // task
    if (this.task) {
      const L = this.locOf(this.task.loc);
      if (this.near(h, L, 1.7)) return { label: this.task.title, key: true, run: () => this.doTask() };
    }
    if (this.waitGoto) { const L = this.locOf(this.waitGoto.loc); if (this.near(h, L, 1.8)) return { label: this.waitGoto.hint || 'Burada', key: true, run: () => this.waitGoto.resolve() }; }
    for (const pt of PORTALS) if (pt.level === h.level && Math.hypot(p.x - pt.x, p.z - pt.z) < pt.r + .4) return { label: pt.label, run: () => this.usePortal(pt) };
    if (this.near(h, LOC.bunk, 1.5) && !this.event) return { label: 'Ranzaya uzan', run: () => this.lieDown() };
    if (this.mealOpen && !G.ate[this.mealOpen.id] && this.near(h, LOC.mess, 2.6)) return { label: 'Ye: ' + this.mealOpen.dish, run: () => this.eat() };
    if (this.near(h, { level: 'main', x: -58.5, z: -4.6 }, 1.8) && this.coffeeCD <= 0) return { label: 'Kahve iç', run: () => this.coffee() };
    if (isAtBerth(G.day) && REGIONS[this.region].port && G.min > 960 && this.near(h, LOC.gangway, 2.2) && G.shoreUsed !== G.day) return { label: 'Kıyı izni', run: () => this.shore() };
    // talk
    let best = null, bd = 2.1;
    for (const c of [...Object.values(this.npcs), ...Object.values(this.extra)]) {
      if (!c.root.visible || c.level !== h.level) continue;
      const d = c.root.position.distanceTo(p); if (d < bd) { bd = d; best = c; }
    }
    if (best) return { label: 'Konuş: ' + (UI.NAMES[best.id] || best.id), run: () => this.talk(best.id) };
    return null;
  }
  act() {
    if (this.state !== 'play' || UI.dialogOpen() || UI.panelOpen() || isMiniActive()) return;
    const it = this.currentInteract(); if (it) { sfx.click(); it.run(); }
  }
  lieDown() { this.lying = true; this.lieT = 0; this.place(this.hero, 'main', LOC.bunk.x, LOC.bunk.z, LOC.bunk.yaw); this.hero.play('lie'); this.heroSay(pick(this.C.SAY.rest), 'think'); }
  getUp() {
    this.lying = false; this.hero.play('idle'); this.place(this.hero, 'main', LOC.cabin.x, LOC.cabin.z, LOC.cabin.yaw);
    if (this.G.min < 400) this.heroSay(pick(this.C.SAY.morning));
  }
  async usePortal(pt) {
    sfx.door(); this.busy = true;
    await UI.fade(() => { this.place(this.hero, pt.to.level, pt.to.x, pt.to.z, pt.to.yaw); });
    this.busy = false;
  }
  coffee() {
    this.coffeeCD = 90; const G = this.G; sfx.pour();
    this.applyFx({ sleep: -9, st: 6 }); this.heroSay(pick(['Kahve değil bu, sintine suyu. Ama içerim.', 'Neskafe... Avrupa\'da buna kahve demezler, şikâyet ederler.', 'Bir yudum daha, belki gözlerim açılır, amına koyayım.']), 'think');
    if (this.internOn() && Math.random() < .4) setTimeout(() => this.npcSay('intern', pick(this.C.INTERN.lines.wonder)), 1500);
  }
  eat() {
    const G = this.G, m = this.mealOpen; G.ate[m.id] = 1;
    const fish = /balık|hamsi|levrek|uskumru|palamut|lüfer|çupra/i.test(m.dish);
    this.applyFx({ st: 18, moral: fish ? -2 : 6, hp: 5 });
    if (fish) G.fish++;
    this.heroSay(pick(fish ? this.C.SAY.fish : ['Balık değil! Ağlayacağım lan.', 'Tavuk! TAVUK! Yaşıyorum!']), fish ? 'curse' : 'think');
  }
  async talk(id) {
    const G = this.G, C = id === 'intern' ? this.C.INTERN : this.C.CREW[id];
    const c = this.npcs[id] || this.extra[id];
    if (c) c.root.lookAt(this.hero.root.position.x, c.root.position.y, this.hero.root.position.z);
    this.hero.root.lookAt(c.root.position.x, this.hero.root.position.y, c.root.position.z);
    if (!C || !C.topics) { this.npcSay(id, '...'); return; }
    const ok = C.topics.filter(t => this.condOk(t) && (G.seenDlg[t.id] || 0) < 1);
    const pool = ok.length ? ok : C.topics.filter(t => this.condOk(t));
    if (!pool.length || Math.random() < .25) {
      const ls = C.lines || {}; const key = this.isNight() ? 'night' : this.G.weather === 'storm' ? 'storm' : 'greet';
      const t = pick(ls[key] || ls.greet || ['...']); this.npcSay(id, t); c.play('talk'); setTimeout(() => c.play('idle'), 2500); return;
    }
    const tree = pool[0]; G.seenDlg[tree.id] = 1;
    c.play('talk');
    await UI.playTree(tree, this.dlgHooks());
    c.play('idle');
  }
  condOk(t) {
    const G = this.G, c = t.cond || {};
    if (t.minDay && G.day < t.minDay) return false; if (t.maxDay && G.day > t.maxDay) return false;
    if (c.flag && !G.flags[c.flag]) return false; if (c.notFlag && G.flags[c.notFlag]) return false;
    if (c.region && c.region !== this.region) return false; if (c.weather && c.weather !== G.weather) return false;
    if (c.night !== undefined && c.night !== this.isNight()) return false;
    return true;
  }
  dlgHooks() {
    return {
      speak: (who) => { const c = who === 'hero' ? this.hero : (this.npcs[who] || this.extra[who]); if (c) { c.talk = 1.6; } },
      fx: (fx) => this.applyFx(fx),
    };
  }
  // ------------------------------------------------------------------ tasks
  callTask() {
    const G = this.G, T = this.C.TASKS || [];
    const atPort = isAtBerth(G.day);
    const ok = T.filter(t => (!t.minDay || G.day >= t.minDay) && (!t.maxDay || G.day <= t.maxDay) && (!t.wx || t.wx === G.weather)
      && (t.night === undefined || t.night === this.isNight()) && (!t.port || atPort) && GAMES[t.game] && t.id !== this.lastTask && (t.from !== 'intern' || this.internOn()));
    if (!ok.length) return;
    let sum = 0; for (const t of ok) sum += t.w || 1; let r = Math.random() * sum, t = ok[0];
    for (const x of ok) { r -= x.w || 1; if (r <= 0) { t = x; break; } }
    this.task = t; this.lastTask = t.id; this.taskAge = 0;
    UI.radio(t.from, t.msg);
    UI.setTask(t.title, t.msg, '📍 ' + this.locOf(t.loc).name);
    if (this.lying) setTimeout(() => this.heroSay(pick(this.C.SAY.call)), 900);
  }
  async doTask() {
    const t = this.task; if (!t) return;
    const G = this.G; this.busy = true;
    const L = this.locOf(t.loc); this.hero.root.rotation.y = L.yaw ?? this.hero.root.rotation.y;
    this.hero.play(animFor(t.game));
    const res = await runMini(t.game, { diff: this.diff(), params: t.params, night: this.isNight(), weather: G.weather, curse: c => this.curse(c) });
    this.hero.play('idle');
    const sc = res.score ?? (res.ok ? .8 : .3);
    if (res.ok) {
      const pay = Math.round(8 + sc * 10);
      this.applyFx({ money: pay, rep: 1, moral: sc > .85 ? 2 : 0 });
      G.tasksToday++; G.tasksDone++;
      setTimeout(() => this.heroSay(pick(sc > .9 && Math.random() < .3 ? this.C.SAY.win : this.C.SAY.done)), 300);
      if (this.internOn() && Math.random() < .5) { const r = this.C.INTERN.reactions?.[t.game]; setTimeout(() => this.npcSay('intern', pick(r || this.C.INTERN.lines.proud)), 2000); }
    } else {
      this.applyFx({ moral: -4, rep: -1 });
      setTimeout(() => this.heroSay(pick(this.C.SAY.fail)), 300);
      UI.radio(t.from, pick(['Bu ne biçim iş efendi kaptan?', 'Yarım yamalak. Tutanağa geçiyorum.', 'Gözünü açıp yap şu işi!']));
    }
    this.applyFx({ st: -8, sleep: 3 });
    G.totalTasks++;
    this.task = null; this.callT = 35 + Math.random() * 40; this.busy = false;
    UI.setTask('Serbest', 'Kamarana dön, uzan. Ya da kahve iç.', '');
  }
  // ------------------------------------------------------------------ events
  async runEvent(e) {
    const G = this.G; this.event = e; this.busy = false; this.task = null;
    G.done[e.id] = 'running';
    if (this.lying) this.getUp();
    if (e.weather) this.w.sky.setWeather(e.weather, false), G.weather = e.weather;
    setMood(/biscay|mob|blackout|cargoHeat|gibraltar|channelFog|stowaway/.test(e.id) ? 'tense' : e.id === 'rotterdam' ? 'europe' : 'calm');
    UI.banner(e.subtitle || 'BÜYÜK OLAY', e.title);
    sfx.alarm();
    await wait(2200);
    try { await this.runSteps(e.steps || []); } catch (err) { console.error(err); }
    if (e.reward) this.applyFx(e.reward);
    G.done[e.id] = true; this.event = null; this.waitGoto = null; this.marker.visible = false;
    setMood('calm'); this.callT = 40;
    UI.setTask('Serbest', 'Olay atlatıldı. Şimdilik.', '');
    for (const id in this.extra) { this.extra[id].root.visible = false; }
    this.save();
  }
  async runSteps(steps) {
    for (const s of steps) {
      if (this.state !== 'play') return;
      switch (s.t) {
        case 'radio': UI.radio(s.from, s.text); await wait(Math.min(5000, 1800 + s.text.length * 30)); break;
        case 'scene': this.summon(s.lines.map(l => l[0])); await UI.playLines(s.lines, this.dlgHooks()); break;
        case 'goto': await this.gotoStep(s); break;
        case 'mini': await this.miniStep(s); break;
        case 'dialog': this.summon(Object.values(s.tree.nodes).map(n => n.who)); await UI.playTree(s.tree, this.dlgHooks()); break;
        case 'fx': this.applyFx(s.fx); break;
        case 'choice': {
          const k = await UI.choice(s.who || 'hero', s.text, s.opts);
          const o = s.opts[k]; if (o.fx) this.applyFx(o.fx); if (o.then) await this.runSteps(o.then);
          break;
        }
        case 'wait': await wait((s.s || 1) * 1000); break;
      }
    }
  }
  summon(whos) {
    const h = this.hero.root.position; let k = 0;
    for (const who of new Set(whos)) {
      if (who === 'hero' || who === 'radio' || who === 'owner') continue;
      if (who === 'intern' && !this.G.flags.internOnboard && this.event?.id !== 'intern') this.G.flags.internOnboard = this.G.day >= 10 || undefined;
      const c = this.npcs[who] || this.extraNpc(who); if (!c) continue;
      c.root.visible = true;
      const near = c.level === this.hero.level && c.root.position.distanceTo(h) < 4;
      if (near) continue;
      const ang = [0.9, -0.9, 2.2, -2.2, 3][k++ % 5];
      for (let r = 1.6; r < 4; r += .4) {
        const x = h.x + Math.cos(ang) * r, z = h.z + Math.sin(ang) * r;
        if (free(this.hero.level, x, z)) { this.place(c, this.hero.level, x, z); c.root.lookAt(h.x, c.root.position.y, h.z); c.goal = null; c.hold = 30; break; }
      }
    }
  }
  gotoStep(s) {
    return new Promise(res => {
      const L = this.locOf(s.loc);
      UI.setTask(this.event ? this.event.title : 'Git', s.hint || 'Yerine git.', '📍 ' + L.name);
      if (this.near(this.hero, L, 1.8)) { res(); return; }
      this.waitGoto = { loc: s.loc, hint: s.hint, resolve: () => { this.waitGoto = null; res(); } };
    });
  }
  async miniStep(s) {
    for (let tries = 0; tries < 3; tries++) {
      this.busy = true; this.hero.play(animFor(s.game));
      const res = await runMini(s.game, { diff: this.diff(), params: s.params, night: this.isNight(), weather: this.G.weather, curse: c => this.curse(c) });
      this.busy = false; this.hero.play('idle');
      if (res.ok) { if (s.win) { this.summon(s.win.map(l => l[0])); await UI.playLines(s.win, this.dlgHooks()); } if (s.winFx) this.applyFx(s.winFx); return true; }
      if (s.lose) { this.summon(s.lose.map(l => l[0])); await UI.playLines(s.lose, this.dlgHooks()); }
      this.applyFx({ moral: -3 });
      if (!s.retry) return false;
      const k = await UI.choice('hero', 'Bir daha denesem mi? (Kaçış yok zaten.)', [{ t: 'Tekrar dene' }, { t: 'Boş ver, olduğu kadar' }]);
      if (k === 1) return false;
    }
    return false;
  }
  // ------------------------------------------------------------------ shore leave
  async shore() {
    const G = this.G, opts = this.C.SHORE?.[this.region] || [];
    G.shoreUsed = G.day;
    let rounds = 0;
    const tryOne = async () => {
      const btns = opts.map(o => ({ t: `${o.l} (€${o.cost})`, dis: G.money < o.cost, v: o })).concat([{ t: 'Gemiye dön', v: null }]);
      const v = await UI.panel('KIYI İZNİ · ' + REGIONS[this.region].name, `<p>4 saatlik izin. Avrupa. Sonunda. Ama yağmur yağıyor ve her şey 9 euro.</p><p class="dim">Kasa: €${G.money}</p>`, btns);
      if (!v) return;
      G.money -= v.cost; this.applyFx(v.fx); G.min += 60; G.flags.sawEurope = true;
      await UI.panel(v.l, `<p>${v.text}</p>`, [{ t: 'DEVAM' }]);
      if (++rounds < 3 && G.min < 1300) await tryOne();
    };
    setMood('europe');
    await UI.fade(() => { $('hud').classList.add('hidden'); });
    await tryOne();
    $('hud').classList.remove('hidden'); setMood('calm');
    UI.radio('captain', 'İzin bitti efendi kaptan. Avrupa kaçmıyor. Sen de kaçmıyorsun.');
  }
  // ------------------------------------------------------------------ ending
  async ending() {
    const G = this.G, E = [...(this.C.ENDINGS || [])].sort((a, b) => (b.priority || 0) - (a.priority || 0));
    const main = E.filter(e => !e.epilogue), epi = E.filter(e => e.epilogue && this.endCond(e));
    let end = main.find(e => this.endCond(e)) || main[main.length - 1] || { title: 'SON', text: ['60 gün bitti. Sen de bittin.'] };
    G.ending = end.id; this.clearSave();
    try { localStorage.setItem('kkv_endings', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('kkv_endings') || '{}'), { [end.id]: 1 }))); } catch (e) { }
    $('hud').classList.add('hidden'); setMood(end.id === 'escape' ? 'europe' : 'sad');
    await UI.panel(end.title, (end.text || []).map(p => `<p>${p}</p>`).join('') +
      `<div class="stats"><span>Biten görev</span><span>${G.tasksDone}</span><span>Küfür</span><span>${G.curses}</span><span>Yenen balık</span><span>${G.fish}</span><span>Kasa</span><span>€${G.money}</span><span>Yığılma</span><span>${G.collapses || 0}</span></div>`,
      [{ t: epi.length ? 'SONRA…' : 'ANA MENÜ', pri: true }]);
    for (const e of epi) await UI.panel(e.title, (e.text || []).map(p => `<p>${p}</p>`).join(''), [{ t: 'ANA MENÜ', pri: true }]);
    location.reload();
  }
  endCond(e) {
    const c = e.cond || {}, G = this.G;
    // "collapse" ending: too many collapses from sleep debt or finishing the voyage wrecked
    if (e.id === 'collapse') return (G.collapses || 0) >= 3 || G.sleep >= 95;
    if (c.flag && !G.flags[c.flag]) return false; if (c.notFlag && G.flags[c.notFlag]) return false;
    if (c.flags && !c.flags.every(f => G.flags[f])) return false;
    if (c.minRel) for (const k in c.minRel) if ((G.rel[k] || 0) < c.minRel[k]) return false;
    if (c.minMoral !== undefined && G.moral < c.minMoral) return false; if (c.maxMoral !== undefined && G.moral > c.maxMoral) return false;
    if (c.minMoney !== undefined && G.money < c.minMoney) return false; if (c.minRep !== undefined && G.rep < c.minRep) return false;
    if (c.maxParanoia !== undefined && G.paranoia > c.maxParanoia) return false;
    return true;
  }
  // ------------------------------------------------------------------ route map
  routeSVG(day) {
    const pts = MAP_PTS; let d = '', done = '';
    pts.forEach((p, i) => { d += (i ? 'L' : 'M') + p[1] * 3 + ' ' + p[2] * 2; if (p[0] <= day) done += (i ? 'L' : 'M') + p[1] * 3 + ' ' + p[2] * 2; });
    let cur = pts[0]; for (const p of pts) if (p[0] <= day) cur = p;
    const labels = pts.filter(p => p[3]).map(p => `<circle cx="${p[1] * 3}" cy="${p[2] * 2}" r="3" fill="${p[0] <= day ? '#ffd88a' : '#5b6b80'}"/><text x="${p[1] * 3 + (p[4] ? p[4][0] : 5)}" y="${p[2] * 2 + (p[4] ? p[4][1] : -4)}" text-anchor="${p[4] ? p[4][2] : 'start'}" font-size="9" fill="#cfd8e3">${p[3]}</text>`).join('');
    return `<div class="route"><svg viewBox="0 0 300 200"><rect width="300" height="200" rx="10" fill="#0b1726"/>
      <path d="M0 150 Q40 120 60 130 T120 150 T180 140 T240 160 T300 140 V200 H0Z" fill="#14263a"/>
      <path d="M20 0 Q60 40 90 30 T160 60 T230 30 T300 40 V0Z" fill="#14263a"/>
      <path d="${d}" stroke="#3d5570" stroke-width="2" fill="none" stroke-dasharray="4 4"/>
      <path d="${done}" stroke="#e0b25a" stroke-width="2.5" fill="none"/>${labels}
      <circle cx="${cur[1] * 3}" cy="${cur[2] * 2}" r="5" fill="#ff6a1a"><animate attributeName="r" values="4;7;4" dur="1.4s" repeatCount="indefinite"/></circle></svg></div>`;
  }
  async showMap() {
    const G = this.G; const R = REGIONS[regionOf(G.day)];
    await UI.panel('ROTA · M/V ÇİLE', `${this.routeSVG(G.day)}<div class="stats"><span>Gün</span><span>${G.day} / ${TOTAL_DAYS}</span><span>Konum</span><span>${R.name}</span>
      <span>Saat</span><span>${hhmm(G.min)}</span><span>Hava</span><span>${({ clear: 'Açık', cloudy: 'Bulutlu', fog: 'Sisli', rain: 'Yağmurlu', storm: 'Fırtına' })[G.weather]}</span></div>`, [{ t: 'KAPAT' }]);
  }
  // ------------------------------------------------------------------ per-frame
  update(dt, t) {
    if (this.state !== 'play') return;
    const G = this.G, h = this.hero;
    const paused = UI.dialogOpen() || UI.panelOpen() || isMiniActive();
    // time
    if (!paused) {
      const speedup = this.lying ? 4 : 1;
      G.min += dt * TIME_SCALE * speedup;
      // stats drift
      const hours = dt * TIME_SCALE * speedup / 60;
      if (this.lying) { G.sleep = clamp(G.sleep - hours * 9, 0, 100); G.st = clamp(G.st + hours * 12, 0, 100); }
      else { G.sleep = clamp(G.sleep + hours * 2.2, 0, 100); G.st = clamp(G.st - hours * 1.5, 0, 100); }
      if (G.st < 10) G.hp = clamp(G.hp - hours * 4, 0, 100);
      this.coffeeCD -= dt;
      if (G.min >= 1440) { this.endDay(); return; }
    }
    this.checkClock(paused);
    // movement
    let speed = 0;
    if (!this.lying && !paused && !this.busy) {
      const mv = input.move();
      const m = Math.hypot(mv.x, mv.y);
      if (m > .12) {
        const tired = G.sleep > 85 ? .75 : 1;
        const sp = (mv.run && G.st > 5 ? 5.2 : 2.6) * tired * Math.min(1, m);
        let dx = mv.x * sp * dt, dz = mv.y * sp * dt;
        if (G.sleep > 80) { dx += Math.sin(t * 1.3) * .012 * (G.sleep - 80) / 20; }
        const p = h.root.position, lv = h.level;
        const okX = free(lv, p.x + dx, p.z), okZ = free(lv, p.x, p.z + dz);
        if (okX) p.x += dx;
        if (okZ) p.z += dz;
        // door / corner assist: when pushing into a wall, slide sideways toward a nearby opening
        if (!okZ && Math.abs(dz) > Math.abs(dx)) { for (let o = .05; o <= .95; o += .05) { if (free(lv, p.x + o, p.z + dz * 3)) { p.x += Math.min(o, sp * dt); break; } if (free(lv, p.x - o, p.z + dz * 3)) { p.x -= Math.min(o, sp * dt); break; } } }
        if (!okX && Math.abs(dx) > Math.abs(dz)) { for (let o = .05; o <= .95; o += .05) { if (free(lv, p.x + dx * 3, p.z + o)) { p.z += Math.min(o, sp * dt); break; } if (free(lv, p.x + dx * 3, p.z - o)) { p.z -= Math.min(o, sp * dt); break; } } }
        p.y = floorY(h.level, p.x, p.z);
        const yaw = Math.atan2(mv.x, mv.y);
        h.root.rotation.y += angDiff(h.root.rotation.y, yaw) * Math.min(1, dt * 12);
        speed = mv.run ? 1.5 : Math.min(1, m);
        if (mv.run) G.st = clamp(G.st - dt * .8, 0, 100);
        this.stepT -= dt * (mv.run ? 1.8 : 1); if (this.stepT <= 0) { this.stepT = .42; if (h.level !== 'main' || zoneOf(h.level, p.x, p.z) !== 'deck') sfx.step(); }
        if (h.anim !== 'idle' && h.anim !== 'yawn') h.play('idle');
      }
    }
    h.update(dt, speed);
    this.heroLevel = h.level;
    // npcs
    for (const c of [...Object.values(this.npcs), ...Object.values(this.extra)]) {
      if (!c.root.visible) continue;
      let sp = 0;
      if (c.hold > 0) c.hold -= dt;
      else if (c.goal && !paused) {
        const p = c.root.position, dx = c.goal.x - p.x, dz = c.goal.z - p.z, d = Math.hypot(dx, dz);
        if (d > .3) { const s = Math.min(d, 1.8 * dt); p.x += dx / d * s; p.z += dz / d * s; p.y = floorY(c.level, p.x, p.z); c.root.rotation.y += angDiff(c.root.rotation.y, Math.atan2(dx, dz)) * Math.min(1, dt * 8); sp = .8; }
        else if (c.goal.yaw !== undefined && !c.talk) c.root.rotation.y += angDiff(c.root.rotation.y, c.goal.yaw) * Math.min(1, dt * 3);
      }
      c.update(dt, sp);
    }
    // ambient lines / gossip
    if (!paused && !this.busy) this.ambientTalk(dt);
    if (this.waitGoto && !paused && this.near(h, this.locOf(this.waitGoto.loc), 1.8)) this.waitGoto.resolve();
    // markers & prompt
    let target = null;
    if (this.waitGoto) target = this.locOf(this.waitGoto.loc); else if (this.task) target = this.locOf(this.task.loc);
    this.marker.visible = !!target && target.level === h.level && !paused;
    if (this.marker.visible) { this.marker.position.set(target.x, floorY(target.level, target.x, target.z), target.z); this.marker.userData.arrow.position.y = 2.6 + Math.sin(t * 4) * .2; this.marker.rotation.y = t; }
    if (target && target.level !== h.level && !paused) UI.setTask(UI.$('taskT').textContent, UI.$('taskD').textContent, '📍 ' + target.name + ' · ' + (target.level === 'bridge' ? 'yukarı çık' : target.level === 'engine' ? 'makineye in' : 'güverteye in'));
    const it = !paused ? this.currentInteract() : null;
    const btn = $('bAct');
    if (it) { btn.classList.remove('hidden'); btn.textContent = document.body.classList.contains('touch') ? it.label.split(':')[0].slice(0, 14) : 'E · ' + it.label; UI.prompt(document.body.classList.contains('touch') ? it.label : ''); }
    else { btn.classList.add('hidden'); UI.prompt(''); }
    // sleep deprivation effects
    const s = clamp((G.sleep - 55) / 45, 0, 1);
    this.fx.sleep = s;
    this.microT -= dt;
    if (G.sleep > 88 && this.microT <= 0 && !paused) { this.microT = 9 + Math.random() * 10; this.fx.blink = 1; this.heroSay(pick(this.C.SAY.sleepy), 'think'); }
    this.fx.blink = Math.max(0, this.fx.blink - dt * .8);
    this.fx.hit = Math.max(0, this.fx.hit - dt * 2);
    if (G.sleep >= 100 && !paused && !this.busy) this.collapse();
    if (G.hp <= 0 && !paused && !this.busy) this.collapse(true);
    // audio
    const zone = zoneOf(h.level, h.root.position.x, h.root.position.z);
    ambience({ inside: zone !== 'deck', engineRoom: h.level === 'engine', sea: this.w.sky.w.sea, wind: this.w.sky.w.wind, rain: this.w.sky.w.rain, engine: REGIONS[this.region].speed > 0 ? 1 : .3 });
    this.hud();
  }
  ambientTalk(dt) {
    const G = this.G;
    this.sayT -= dt;
    if (this.sayT <= 0) {
      this.sayT = 9 + Math.random() * 10;
      const S = this.C.SAY;
      let cat = 'walk';
      if (G.sleep > 80) cat = 'sleepy'; else if (G.st < 25) cat = 'tired';
      else if (G.weather === 'storm') cat = 'storm'; else if (G.weather === 'fog') cat = 'fog';
      else if (this.isNight()) cat = 'night';
      const r = Math.random();
      if (r < .18) cat = 'europe'; else if (r < .32) cat = 'paranoia';
      if (REGIONS[this.region].port && r < .4) cat = 'port';
      this.heroSay(pick(S[cat] || S.walk), cat === 'paranoia' || cat === 'europe' ? 'think' : 'curse');
      if (this.internOn() && this.npcs.intern.root.visible && this.npcs.intern.root.position.distanceTo(this.hero.root.position) < 8 && Math.random() < .45) {
        const L = this.C.INTERN.lines; const k = G.weather === 'storm' ? 'storm' : this.isNight() ? 'night' : Math.random() < .5 ? 'wonder' : 'question';
        setTimeout(() => this.npcSay('intern', pick(L[k] || L.wonder)), 2200);
        if (Math.random() < .5) setTimeout(() => this.heroSay(pick(this.C.SAY.intern)), 4800);
      }
    }
    // overheard gossip
    this.gossipT -= dt;
    if (this.gossipT <= 0) {
      this.gossipT = 28 + Math.random() * 30;
      const h = this.hero.root.position;
      const ok = (this.C.GOSSIP || []).filter(g => !G.gossipSeen[g.id] && (!g.minDay || G.day >= g.minDay) && this.npcs[g.a]?.root.visible && this.npcs[g.b]?.root.visible
        && this.npcs[g.a].level === this.hero.level && this.npcs[g.a].root.position.distanceTo(h) < 12);
      const g = ok[0];
      if (g) {
        G.gossipSeen[g.id] = 1;
        g.lines.forEach(([who, text], i) => setTimeout(() => this.npcSay(who, text, 'gossip'), i * 2600));
        setTimeout(() => { this.applyFx(g.fx || { paranoia: 4 }); this.heroSay(pick(this.C.SAY.paranoia), 'think'); }, g.lines.length * 2600 + 300);
        G.gossipPending.push({ id: g.id, day: G.day });
      } else {
        // reveal an older rumour's truth
        const p = G.gossipPending.find(x => x.day < G.day);
        if (p) { const gg = this.C.GOSSIP.find(x => x.id === p.id); G.gossipPending = G.gossipPending.filter(x => x !== p); if (gg) { UI.panel('DEDİKODUNUN ASLI', `<p>${gg.truth}</p><p class="dim">Paranoya biraz azaldı. Biraz.</p>`, [{ t: 'Hmph.' }]); this.applyFx({ paranoia: -6 }); } }
      }
    }
  }
  checkClock(paused) {
    const G = this.G;
    // meals
    const MEALS = [{ id: 'b', from: 420, to: 480, name: 'Kahvaltı' }, { id: 'l', from: 720, to: 780, name: 'Öğle yemeği' }, { id: 'd', from: 1080, to: 1140, name: 'Akşam yemeği' }];
    let open = null; for (const m of MEALS) if (G.min >= m.from && G.min < m.to) open = m;
    if (open && (!this.mealOpen || this.mealOpen.id !== open.id)) {
      const fishy = G.day % 5 !== 0;
      open.dish = fishy ? pick(['Balık çorbası', 'Izgara uskumru', 'Hamsi tava', 'Balık köfte', 'Balıklı pilav', 'Palamut buğulama']) : pick(['Kuru fasulye', 'Tavuk sote', 'Mercimek çorbası']);
      this.mealOpen = open; this.placeCrewForTime();
      UI.radio('cook', `${open.name} hazır. Menü: ${open.dish}.${fishy ? ' Tabii ki balık.' : ' Bugün balık yok, sevinme.'}`);
    } else if (!open && this.mealOpen) { this.mealOpen = null; this.placeCrewForTime(); }
    // crew re-route every 2 game hours
    const slot = Math.floor(G.min / 120);
    if (slot !== this.crewSlot) { this.crewSlot = slot; this.placeCrewForTime(); }
    // intern follows hero
    if (this.internOn() && !this.crewSpot('intern') && !paused) {
      const c = this.npcs.intern, hp = this.hero.root.position;
      if (c.level !== this.hero.level) this.place(c, this.hero.level, hp.x - 1.2, hp.z + .8);
      else if (c.root.position.distanceTo(hp) > 2.4) { const a = Math.atan2(c.root.position.z - hp.z, c.root.position.x - hp.x); const x = hp.x + Math.cos(a) * 1.6, z = hp.z + Math.sin(a) * 1.6; if (free(c.level, x, z)) c.goal = { x, z }; }
    }
    if (paused || this.busy || this.event) return;
    // events
    for (const id in this.dayEvents) {
      const e = this.dayEvents[id];
      if (G.min >= (e.at || 600) && !G.done[e.id] && (!e.after || G.done[e.after]) && (!e.group || !e.part || e.part === 1 || G.done[`${e.group}${e.part - 1}`] || this.prevPartDone(e))) {
        delete this.dayEvents[id]; this.runEvent(e); return;
      }
    }
    // task calls
    if (!this.task) { this.callT -= 1 / 60 * TIME_SCALE * (this.lying ? 4 : 1); if (this.callT <= 0 && G.min < 1380) this.callTask(); }
    else {
      this.taskAge += 1 / 60 * TIME_SCALE;
      if (this.taskAge > 150) { UI.radio(this.task.from, 'Efendi kaptan, hâlâ bekliyoruz. Tutanağa geçiyorum.'); this.applyFx({ moral: -3, rep: -2 }); this.task = null; this.callT = 30; UI.setTask('Serbest', '', ''); }
    }
  }
  prevPartDone(e) { return (this.C.EVENTS || []).some(x => x.group === e.group && x.part === e.part - 1 && this.G.done[x.id] === true); }
  async collapse(hp) {
    const G = this.G; this.busy = true; this.task = null;
    G.collapses = (G.collapses || 0) + 1;
    this.fx.blink = 1;
    await UI.fade(async () => {
      this.place(this.hero, 'main', LOC.bunk.x, LOC.bunk.z, LOC.bunk.yaw); this.lying = true; this.hero.play('lie');
      G.min = Math.min(1430, G.min + 240); G.sleep = 55; G.hp = Math.max(G.hp, 40); G.st = 50; G.moral = clamp(G.moral - 8, 0, 100); G.rep = clamp(G.rep - 3, 0, 100);
    }, 900);
    await UI.panel('YIĞILDIN', `<p>${hp ? 'Vücudun pes etti.' : 'Kırk sekiz saatte iki saat uyku. Gözlerin kendiliğinden kapandı.'} Lostromo seni koridorda bulup ranzana taşımış.</p><p class="dim">Dört saat kayıp. Kaptan: "Efendi kaptan, gemide uyunmaz, ölünür."</p>`, [{ t: 'Kalk' }]);
    this.busy = false;
  }
  hud() {
    const G = this.G;
    $('hDay').textContent = 'GÜN ' + G.day; $('hClock').textContent = hhmm(G.min); $('hRegion').textContent = REGIONS[this.region].name;
    $('bHp').style.width = G.hp + '%'; $('bSt').style.width = G.st + '%'; $('bMo').style.width = G.moral + '%'; $('bSl').style.width = G.sleep + '%';
    $('bSl').parentElement.parentElement.classList.toggle('crit', G.sleep > 85);
    $('hMoney').textContent = '€' + G.money;
  }
}

function animFor(game) {
  if (/rust|hammer|knots|lashing/.test(game)) return 'hammer';
  if (/mop|paint|firefight/.test(game)) return 'scrub';
  if (/docs|stamp|chart|tea|flags|deficiency|fusePanel/.test(game)) return 'write';
  if (/helm|radar|colreg|williamson|lock|heavy/.test(game)) return 'helm';
  if (/mooring|pilot|lifeboat|crane|bunker|pump|lifebuoy/.test(game)) return 'pull';
  return 'write';
}
const angDiff = (a, b) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };
const wait = ms => new Promise(r => setTimeout(r, ms));
export { hhmm };
