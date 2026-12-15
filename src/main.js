// Boot: build the world, wire UI, run the frame loop.
import * as THREE from 'three';
import { Renderer, detectTier, IS_TOUCH, TIER } from './engine/renderer.js';
import { initAudio, sfx, setSound, setMusic, startMusic, setMood, SET as ASET } from './engine/audio.js';
import { initInput, input } from './engine/input.js';
import { Sky, WEATHER } from './world/sky.js';
import { Ocean } from './world/ocean.js';
import { buildShip } from './world/ship.js';
import { VFX } from './world/vfx.js';
import { Scenery } from './world/scenery.js';
import { HULL } from './world/hull.js';
import { zoneOf, LEVEL_Y } from './world/nav.js';
import { loadGames } from './minigames/host.js';
import { Game } from './game/game.js';
import { REGIONS, regionOf } from './game/route.js';
import * as UI from './game/ui.js';
const $ = id => document.getElementById(id);

const SETTINGS_KEY = 'kkv_set';
const SET = Object.assign({ sound: true, music: true, vibe: true, q: 'auto', diff: 1 }, JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}'));
const saveSet = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(SET));
const stage = async (p, t) => { $('loadBar').style.width = p + '%'; $('loadTxt').textContent = t; await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); };
const fail = e => { console.error(e); const d = $('err'); d.style.display = 'block'; d.textContent += (e && e.stack || e) + '\n'; $('loadTxt').textContent = 'Hata: ' + (e && e.message || e); };
addEventListener('error', e => fail(e.error || e.message));
addEventListener('unhandledrejection', e => fail(e.reason));

async function boot() {
  if (IS_TOUCH) document.body.classList.add('touch');
  ASET.sound = SET.sound; ASET.music = SET.music;
  await stage(5, 'Motor ısınıyor…');
  const tier = detectTier(SET.q);
  const R = new Renderer($('c'), tier);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, innerWidth / innerHeight, .1, 2500);
  // camera zoom: mouse wheel / two-finger pinch
  let camZoom = 1, pinch0 = 0, zoom0 = 1;
  const clampZoom = z => Math.min(1.7, Math.max(.65, z));
  addEventListener('wheel', e => { if (!(e.target.closest && e.target.closest('#mg, #panel, #dlg, #title'))) camZoom = clampZoom(camZoom * (1 + Math.sign(e.deltaY) * .08)); }, { passive: true });
  const pd = e => Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
  addEventListener('touchstart', e => { if (e.touches.length === 2) { pinch0 = pd(e); zoom0 = camZoom; } }, { passive: true });
  addEventListener('touchmove', e => { if (e.touches.length === 2 && pinch0) camZoom = clampZoom(zoom0 * pinch0 / pd(e)); }, { passive: true });
  addEventListener('touchend', e => { if (e.touches.length < 2) pinch0 = 0; }, { passive: true });
  R.setup(scene, camera);
  await stage(15, 'Gökyüzü boyanıyor…');
  const sky = new Sky(scene, R.r, tier);
  await stage(25, 'Okyanus dalgalanıyor…');
  const ocean = new Ocean(scene, tier);
  await stage(40, 'M/V ÇİLE yamanıyor…');
  const S = buildShip(tier);
  const shipRoot = new THREE.Group(); shipRoot.add(S.ship); scene.add(shipRoot);
  await stage(60, 'Baca tütüyor…');
  const vfx = new VFX(scene, S.ship, tier);
  const scenery = new Scenery(scene, tier);
  sky.onThunder = () => setTimeout(() => sfx.thunder(), 300 + Math.random() * 900);
  // point-light pool for interior lamps (nearest N to the hero)
  const pool = []; for (let i = 0; i < TIER[tier].lights; i++) { const l = new THREE.PointLight(0xffffff, 0, 9, 1.6); S.ship.add(l); pool.push(l); }
  await stage(70, 'Mini oyunlar yükleniyor…');
  const nGames = await loadGames();
  await stage(80, 'Mürettebat uyandırılıyor…');
  const content = await loadContent();
  const world = { scene, camera, sky, ocean, ship: S.ship, S, vfx, scenery };
  window.__k = { world, R }; // debug handle
  const game = new Game(world, content); window.__k.game = game;
  game.diffSet = SET.diff;
  game.spawnCast();
  initInput();
  await stage(92, 'Shader\'lar derleniyor…');
  sky.setWeather('cloudy', true);
  scenery.setRegion('ambarli', REGIONS.ambarli);
  R.r.compile(scene, camera);
  await stage(100, `Hazır · ${nGames} mini oyun · kalite ${TIER[tier].name}`);

  // ---------------- frame loop ----------------
  const clock = new THREE.Clock();
  let t = 0, shipRoll = 0, shipPitch = 0, prevPitch = 0;
  const tmpV = new THREE.Vector3(), camGoal = new THREE.Vector3(), lookGoal = new THREE.Vector3(), lookCur = new THREE.Vector3();
  const fx = { time: 0, sleep: 0, hit: 0, blink: 0, vig: .35, sat: 1.05, tint: new THREE.Vector3(1, 1, 1), bloom: .3 };
  let titleOrbit = 0, lastZone = '';
  const setCutaway = (zone) => {
    if (zone === lastZone) return; lastZone = zone;
    const g = S.groups;
    const inside = zone === 'interior', bridge = zone === 'bridge', eng = zone === 'engine';
    g.accomUpper.visible = !inside && !eng && !bridge ? true : bridge;
    g.bridge.visible = !inside && !eng; g.bridgeWalls.visible = !inside && !eng; g.bridgeRoof.visible = !inside && !eng && !bridge;
    g.mainWalls.visible = !eng; g.accomMain.visible = !eng; g.aftDeck.visible = !eng; g.engine.visible = eng;
    const s = inside ? .32 : 1; g.mainWalls.scale.y = s;
    const bs = bridge ? .3 : 1; g.bridgeWalls.scale.y = bs; g.bridgeWalls.position.y = LEVEL_Y.bridge * (1 - bs);
    if (inside || bridge) g.accomUpper.visible = false;
    if (bridge) { g.accomUpper.visible = false; }
  };

  function frame() {
    const dt = Math.min(.05, clock.getDelta()); t += dt;
    R.adapt(dt);
    const G = game.G, playing = game.state === 'play' || game.state === 'dayend';
    const hour = playing ? G.min / 60 : 7.2 + Math.sin(t * .02) * .3;
    const region = playing ? REGIONS[regionOf(G.day)] : REGIONS.ambarli;
    const speed = region.speed || 0, sea = sky.w.sea;
    // ship motion: buoyancy from wave samples
    const hb = HULL.halfBeam;
    const hBow = ocean.height(50, 0), hSt = ocean.height(-50, 0), hP = ocean.height(0, -hb), hS = ocean.height(0, hb), hMid = ocean.height(0, 0);
    const docked = speed === 0 && region.port;
    const k = docked ? .25 : 1;
    shipPitch += ((Math.atan2(hBow - hSt, 100) * .9 * k) - shipPitch) * Math.min(1, dt * 1.5);
    shipRoll += ((Math.atan2(hS - hP, 2 * hb) * 1.4 * k + Math.sin(t * .45) * .012 * sea) - shipRoll) * Math.min(1, dt * 1.2);
    shipRoot.position.y = -HULL.waterY + (hBow + hSt + hMid) / 3 * .7 * k;
    shipRoot.rotation.set(-shipRoll, 0, shipPitch);
    shipRoot.updateMatrixWorld();
    // hero, camera
    if (playing) game.update(dt, t);
    const hero = game.hero;
    let zone = 'deck';
    if (playing && hero) {
      const hp = hero.root.position; zone = zoneOf(hero.level, hp.x, hp.z);
      setCutaway(zone);
      const dist = (zone === 'interior' ? 11 : zone === 'bridge' ? 12.5 : zone === 'engine' ? 12 : 18) * camZoom;
      // open deck: lower, wider shot so the sea and the coast are part of the picture
      const pitch = zone === 'deck' ? .62 + (camZoom - 1) * .2 : zone === 'engine' ? 1.18 : 1.0;
      const portrait = innerHeight > innerWidth ? 1.08 : 1;
      tmpV.set(hp.x, hp.y + (zone === 'deck' ? 2.2 : 1.1), hp.z - (zone === 'deck' ? 2 : 0));
      lookGoal.copy(tmpV); S.ship.localToWorld(lookGoal);
      camGoal.set(hp.x - 1.2, hp.y + 1.1 + Math.sin(pitch) * dist * portrait, hp.z + Math.cos(pitch) * dist * portrait);
      S.ship.localToWorld(camGoal);
      // keep the horizon calmer than the ship: remove most of the roll
      camGoal.y -= shipRoll * 4; lookGoal.y -= shipRoll * 2;
      if (!game.camInit) { camera.position.copy(camGoal); lookCur.copy(lookGoal); game.camInit = true; }
      camera.position.lerp(camGoal, Math.min(1, dt * 4));
      lookCur.lerp(lookGoal, Math.min(1, dt * 6));
      camera.lookAt(lookCur);
    } else {
      // title: slow orbit around the ship
      titleOrbit += dt * .05;
      camera.position.set(Math.cos(titleOrbit) * 70 - 10, 22 + Math.sin(titleOrbit * .7) * 4, Math.sin(titleOrbit) * 70);
      camera.lookAt(-10, 6, 0);
      setCutaway('deck');
    }
    // lamp pool
    const night = sky.state.night;
    const lampBoost = zone === 'deck' ? night : 1;
    const hp = hero ? hero.root.position : tmpV.set(0, 0, 0);
    const lamps = S.lamps.filter(l => (zone === 'engine') === (l.y < -1)).map(l => [l, (l.x - hp.x) ** 2 + (l.y - hp.y) ** 2 + (l.z - hp.z) ** 2]).sort((a, b) => a[1] - b[1]);
    pool.forEach((pl, i) => { const L = lamps[i]?.[0]; if (!L || lamps[i][1] > 400) { pl.intensity = 0; return; } pl.position.set(L.x, L.y - .3, L.z); pl.color.setHex(L.c); pl.intensity = L.i * 5 * (L.dim ? .6 : 1) * Math.max(.35, lampBoost); });
    S.M.window.emissiveIntensity = night * 1.6;
    S.M.lampOn.emissiveIntensity = 1 + night * 2;
    for (const r of S.radars) r.rotation.y += dt * 2.6;
    for (const n of S.navLights) n.visible = night > .15 || sky.w.fog > .5;
    // flag wave
    { const p = S.flag.geometry.attributes.position, b = S.flag.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3] + .9; p.setZ(i, Math.sin(x * 3 - t * 6) * .12 * x * (1 + sky.w.wind)); } p.needsUpdate = true; S.flag.geometry.computeVertexNormals(); }
    // world systems
    const center = hero && playing ? S.ship.localToWorld(tmpV.copy(hero.root.position)) : tmpV.set(-10, 0, 0);
    sky.update(dt, hour, t, ocean.off, center, camera, TIER[tier].envEvery * (playing ? 1 : .3));
    ocean.update(dt, speed, sky, S.ship.matrixWorld, WEATHER_SEA(sky));
    vfx.update(dt, t, { ship: S.ship, funnelTop: S.funnelTop, camera, rain: sky.w.rain, wind: sky.w.wind, speed, sea, gulls: !!region.port || region.land === 'both' || region.land === 'canal', pitch: shipPitch - prevPitch });
    prevPitch = shipPitch;
    scenery.update(dt, t, { night, speed, sea, traffic: region.land !== 'canal' && !region.port, waveH: (x, z) => ocean.height(x, z) });
    UI.updateUI(dt, camera);
    // post fx
    fx.time = t;
    fx.sleep = playing ? game.fx.sleep : 0; fx.blink = playing ? Math.min(1, game.fx.blink * 1.5) : 0; fx.hit = playing ? game.fx.hit : 0;
    fx.vig = .28 + (zone === 'engine' ? .15 : 0) + night * .15;
    fx.sat = 1.08 - sky.w.dark * .25;
    fx.tint.set(1 + night * -.04, 1, 1 + night * .08 + sky.w.fog * .03);
    fx.bloom = .22 + night * .35;
    if (!R.composer) { $('grade').style.opacity = String(.6 + fx.sleep * .4); $('sleepVeil').style.opacity = String(fx.blink); }
    R.render(fx);
    requestAnimationFrame(frame);
  }
  const WEATHER_SEA = s => s.w.sea;
  requestAnimationFrame(frame);

  // ---------------- title + menus ----------------
  $('loading').classList.add('hidden'); $('title').classList.remove('hidden');
  const save = game.hasSave();
  if (save) { $('bContinue').classList.remove('hidden'); $('bContinue').textContent = `DEVAM ET · GÜN ${save.day}`; }
  const begin = async (fromSave) => {
    initAudio(); startMusic(); setMood('calm'); sfx.ok();
    if (!fromSave && save) {
      const k = await UI.panel('YENİ SEFER', '<p>Kayıtlı seferin silinecek. Emin misin?</p>', [{ t: 'Vazgeç' }, { t: 'Sil ve başla', pri: true }]);
      if (k !== 1) return;
      game.clearSave();
    }
    await UI.fade(() => { $('title').classList.add('hidden'); });
    await game.start(fromSave ? save : null);
  };
  $('bNew').onclick = () => begin(false);
  $('bContinue').onclick = () => begin(true);
  $('bSettings').onclick = () => settings();
  $('bMap').onclick = () => { sfx.click(); game.showMap(); };
  $('bPause').onclick = () => pauseMenu();
  async function settings() {
    initAudio();
    const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-k="${key}" data-v="${v}" class="${String(SET[key]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    const html = `
      <div class="opt"><span>Ses</span>${seg('sound', [[true, 'Açık'], [false, 'Kapalı']])}</div>
      <div class="opt"><span>Müzik</span>${seg('music', [[true, 'Açık'], [false, 'Kapalı']])}</div>
      <div class="opt"><span>Titreşim</span>${seg('vibe', [[true, 'Açık'], [false, 'Kapalı']])}</div>
      <div class="opt"><span>Grafik</span>${seg('q', [['auto', 'Oto'], ['low', 'Düşük'], ['med', 'Orta'], ['high', 'Yüksek']])}</div>
      <div class="opt"><span>Zorluk</span>${seg('diff', [[0, 'Rahat'], [1, 'Normal'], [2, 'Zalim']])}</div>
      <p class="dim">Şu anki kalite: ${TIER[tier].name}. Grafik değişikliği yeniden yüklemede uygulanır.</p>`;
    const p = UI.panel('AYARLAR', html, [{ t: 'KAPAT', pri: true }]);
    document.querySelectorAll('#pBody .seg button').forEach(b => b.onclick = () => {
      const k = b.dataset.k; let v = b.dataset.v; v = v === 'true' ? true : v === 'false' ? false : /^\d$/.test(v) ? +v : v;
      SET[k] = v; saveSet(); sfx.click();
      b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
      if (k === 'sound') setSound(v); if (k === 'music') setMusic(v); if (k === 'diff') game.diffSet = v;
    });
    await p;
    if (SET.q !== (({ 0: 'low', 1: 'med', 2: 'high' })[tier]) && SET.q !== 'auto') { const k = await UI.panel('GRAFİK', '<p>Yeni kalite için oyun yeniden yüklensin mi? (Gün başı kaydı korunur.)</p>', [{ t: 'Sonra' }, { t: 'Yeniden yükle', pri: true }]); if (k === 1) location.reload(); }
  }
  async function pauseMenu() {
    if (game.state !== 'play') return; sfx.click();
    const k = await UI.panel('DURAKLATILDI', `<p class="dim">Gün ${game.G.day} · ${REGIONS[regionOf(game.G.day)].name}</p><p>Kayıt her gün başında ve her büyük olaydan sonra otomatik alınır.</p>`,
      [{ t: 'AYARLAR' }, { t: 'ANA MENÜ' }, { t: 'DEVAM', pri: true }]);
    if (k === 0) await settings();
    if (k === 1) { game.save(); location.reload(); }
  }
  addEventListener('keydown', e => { if (e.code === 'Escape') pauseMenu(); if (e.code === 'KeyM' && game.state === 'play' && !UI.panelOpen()) game.showMap(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && game.state === 'play') game.save(); });
  if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !/localhost|127\.0\.0\.1/.test(location.hostname)) navigator.serviceWorker.register('sw.js').catch(() => { });
}

async function loadContent() {
  const mods = ['hero', 'crew', 'intern', 'gossip', 'tasks', 'radio', 'events', 'endings', 'days'];
  const out = {};
  const res = await Promise.all(mods.map(m => import(`./content/${m}.js`).catch(e => { console.error(m, e); return {}; })));
  for (const r of res) Object.assign(out, r);
  out.SAY = out.SAY || { general: ['...'] };
  return out;
}

boot().catch(fail);
