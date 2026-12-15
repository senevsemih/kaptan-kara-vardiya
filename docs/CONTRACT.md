# Kaptan: Kara Vardiya — module contract

Web game, no build step. Plain ES modules loaded by `index.html` through an importmap
(`three` → `vendor/three/three.module.js`, `three/addons/` → `vendor/three/addons/`).
Everything must run offline from a static server and **on phones first** (touch, portrait and landscape).
UI language: Turkish. Code identifiers and comments: English.

Syntax check any module without a browser:
`/System/Library/Frameworks/JavaScriptCore.framework/Versions/Current/Helpers/jsc -m <file.js>`
(jsc has no DOM: a module that only defines things must load cleanly).

## Premise
Sequel to *4. Kaptan — M/V ÇİLE* (reference: `/private/tmp/claude-501/s/657447657522/scratchpad/src/kaptan/index.html`,
read its `SAY`, `TASKS`, `MINI`, `NPCL`, `TOPICS`, `RUM` for tone). The sinking at the end of game 1 was a nightmare:
game 2 opens with the hero waking up screaming in his cabin on the same old dry-cargo ship **M/V ÇİLE**.

- **Hero:** the ship's 4. Kaptan ("Dördüncü"). Exhausted (slept 2 hours in 48), doesn't want to be there, paranoid
  that the crew gossips behind his back. Superiors (captain, mate, chief) mockingly call him **"Efendi kaptan"**.
  Obsessed with Europe: always dreamed of living and building a life there, a total admirer of Western life
  (cafés, trains that run on time, bike lanes, "orada insanlar sıraya giriyor"). The voyage finally goes to Europe
  but he never really gets to enjoy it. His speech bubbles curse **as heavily as game 1** (user's explicit choice);
  no slurs against ethnic/religious/sexual groups.
- **Intern (Stajyer Umut, id `intern`):** joins at Genoa (day ~10). Young cadet who dreams of being a captain,
  loves every second on board, thinks this is the most beautiful profession in the world. Clean language,
  relentlessly cheerful, admires the hero, asks earnest questions, finds wonder in rust and fish soup. Exact
  opposite of the hero; comedy comes from the contrast. Over 60 days a grudging bond can form.
- **Crew ids:** `captain` (Kaptan), `mate` (Birinci Zabit), `chief` (Başmühendis), `cook` (Aşçı), `bosun` (Lostromo),
  `intern`. Event-only speakers: `pilot` (Kılavuz Kaptan), `inspector` (PSC müfettişi), `agent` (Acente),
  `owner` (Armatör, phone), `stowaway` (Kaçak yolcu), `radio` (VTS/telsiz), `hero` (the player character).

## Route (60 days, every day fully played, 06:00–24:00, ~3.5 real minutes per day)
| Days | Region id | Where |
|---|---|---|
| 1 | `ambarli` | Ambarlı limanı, yükleme, kalkış |
| 2 | `canakkale` | Çanakkale Boğazı geçişi |
| 3–5 | `aegean` | Ege |
| 6–7 | `piraeus` | Pire limanı |
| 8–9 | `ionian` | İyon Denizi, Messina |
| 10–11 | `genoa` | Cenova limanı |
| 12–14 | `ligurian` | Ligurya / Akdeniz |
| 15–16 | `barcelona` | Barselona limanı |
| 17–21 | `alboran` | Alboran Denizi |
| 22–23 | `gibraltar` | Cebelitarık Boğazı |
| 24–26 | `portugal` | Portekiz açıkları, Atlantik |
| 27–31 | `biscay` | Biskay Körfezi |
| 32–36 | `brittany` | Brest açıkları |
| 37–41 | `channel` | Manş Denizi |
| 42–46 | `rotterdam` | Rotterdam limanı |
| 47–48 | `hamburg` | Elbe / Hamburg |
| 49–50 | `kiel` | Kiel Kanalı |
| 51–56 | `baltic` | Baltık / Gdańsk |
| 57–60 | `antwerp` | Kuzey Denizi → Anvers (final) |

Weather ids: `clear`, `cloudy`, `fog`, `rain`, `storm`. `night` is not weather (time of day).

## Big events (one every 5–7 days)
| id | days | title | special minigame ids |
|---|---|---|---|
| `pilot` | 2 | Çanakkale: Kılavuz kaptan | `pilotLadder`, `helmTrack` |
| `psc` | 6–7 | Pire: PSC denetimi | `deficiencyHunt`, `docsSort` |
| `intern` | 10 | Cenova: Stajyer geliyor | `gangway`, (intro dialog) |
| `blackout` | 13–14 | Akdeniz: Karartma | `blackoutRestart`, `fusePanel` |
| `cargoHeat` | 18–19 | Ambarda kızışma | `tempProbe`, `co2Valves` |
| `gibraltar` | 22 | Cebelitarık gece geçişi | `colregRadar` |
| `biscay` | 27–30 | Biskay fırtınası (multi-part) | `lashing`, `heavyHelm`, `pumpOut` |
| `mob` | 34 | Adam denize düştü (Umut düşer) | `williamsonTurn`, `lifebuoyThrow` |
| `channelFog` | 38–39 | Manş'ta sis | `fogSignal`, `colregRadar` |
| `rotterdam` | 43–45 | Rotterdam: liman ve kıyı izni | `mooring`, `bunkering`, `craneLoad` |
| `kiel` | 49–50 | Kiel Kanalı | `lockEntry` |
| `stowaway` | 53–54 | Baltık: Kaçak yolcu | `stowawaySearch` |
| `finale` | 58–60 | Anvers: armatör gemiyi satıyor | `finalShift` + ending choice |

## General minigame ids (daily tasks)
`mop` (paspas), `rust` (pas vur), `paint` (boya), `stamp` (damga zamanlama), `docsSort` (evrak ayıkla),
`helmTrack` (dümen: iğneyi tut), `radarWatch` (radar gözcülüğü), `chartPlot` (harita noktaları), `flags` (sinyal bayrakları),
`knots` (halat düğümü), `mooringLines` (palamar sık), `tea` (çay/kahve doldur), `fishBones` (kılçık ayıkla),
`engineTemp` (motor sıcaklığı vanası), `oilLevel` (yağ tankları), `rats` (fare kov), `bilgePump` (sintine),
`sextant` (yıldızla konum), `cups` (Lostromo ile bardak oyunu), `sing` (tayfa şarkı ritmi), `fishing` (olta),
`stowCrates` (kasa istifi, tetris-benzeri), `firefight` (yangın söndür), `lifeboatDrill` (filika indir).

## Ship location ids (where a task/event step happens)
`cabin`, `intern_cabin`, `corridor`, `office`, `mess`, `galley`, `bridge` (dümen), `bridge_radar`, `bridge_chart`,
`bridge_wing` (bayrak, düdük, sextant), `engine`, `engine_control`, `engine_gen`, `deck_aft` (kıç palamar),
`deck_mid`, `hatch1`, `hatch2`, `hatch3`, `hatch4`, `crane1`, `crane2`, `crane3`, `bow` (baş kasara), `pilot_ladder`,
`lifeboat`, `muster`, `rail` (korkuluk, olta), `store` (baş depo, boya), `gangway`.

---

## Minigame module contract
One file per game: `src/minigames/games/<id>.js`, default export:
```js
export default {
  id: 'rust',
  title: 'Pas vur',                 // header text
  help: 'Pas lekelerine dokun, kır.', // one short line, touch wording first; may add "(klavye: ...)"
  duration: 25,                     // seconds; host shows a timer; null = no limit
  cat: 'rust',                      // hero curse category used by host for bubbles
  create(ctx) { return game; }
};
```
`game` object:
- `update(dt)` — seconds (≤0.05).
- `draw(g, W, H)` — `g` is a CanvasRenderingContext2D already scaled for devicePixelRatio; W,H in CSS px.
  The play area can be portrait (~360×520) or landscape (~820×380): **lay out relative to W,H**, touch targets ≥ 44 px.
- `onPointer(type, x, y, id)` — `'down' | 'move' | 'up'`, CSS px inside play area, `id` = pointer id (multi-touch).
- `onKey(code, down)` — optional, `KeyboardEvent.code`.
- `buttons` — optional array like `[{name:'L',label:'◄',key:'ArrowLeft'},{name:'R',label:'►',key:'ArrowRight'}]`;
  host renders big on-screen buttons under the play area and calls `onButton(name, down)`; host also maps the key.
- `progress` — 0..1, host draws a progress bar.
- `done` / `result` — when finished set `done = true` and `result = { ok: boolean, score: 0..1, note?: string }`.
- `timeout()` — optional; host calls it when time runs out (else result = `{ok:false, score:progress}`).

`ctx` (provided by host):
`diff` 0..1 (grows with day and difficulty setting) · `params` (object from the task/event step) ·
`rand(a,b)` · `pick(arr)` · `sfx(name)` with names `tap ok bad hit splash whoosh beep metal paper win fail click horn alarm pour ratchet tick spark rope` ·
`haptic(ms)` · `shake(amount)` (host shakes the canvas) · `say(text)` (hero bubble; host also adds random curse bubbles by `cat`) ·
`night` boolean · `weather` id · `W`,`H` (initial size; read current size from draw args).

Visual standard: polished, not programmer art. Navy/brass/rust maritime palette, gradients, soft shadows,
drawn props (hammer, mop, valve wheel, gauges, papers with stamps), particles and juicy feedback
(squash, flashes, number pops), readable big type (`600 16px system-ui` and up). No external images or fonts:
draw everything with Canvas 2D. No DOM access inside games. Keep each game self-contained, 120–300 lines.

Registries: `src/minigames/games/general.js` and `src/minigames/games/events.js` each `export default [ ...games ]`.

---

## Content contract (`src/content/`)
All pure data modules (no DOM). Turkish text.

### `hero.js`
`export const SAY = { <cat>: [string,...] }` with ≥ 8 lines per category. Categories:
`general clean paper rust paint helm lines fish engine rest call tired sleepy done fail walk wave storm fog night drill morning`
`europe` (dream monologues), `paranoia` (sure they're talking about him), `intern` (reacting to the intern), `port`,
`efendi` (reaction to being called efendi kaptan), `win` (rare grudging pride).

### `crew.js`
```js
export const CREW = {
  captain: { name:'Kaptan Haydar', title:'KAPTAN', calls:'Efendi kaptan', color:'#...', bio:'...',
    lines: { greet:[...], busy:[...], night:[...], storm:[...], port:[...], afterIntern:[...] },
    topics: [ Dialog, ... ] },   // ≥ 6 dialog trees each
  ...
};
```
### `intern.js`
`export const INTERN = { name:'Umut', lines:{ greet, wonder, question, follow, storm, night, fish, rust, europe, sad, proud, bye }, topics:[Dialog...] , reactions: { <minigameId>: [..] } }`
≥ 12 dialog trees; arc over days 10–60 (flags `internTrust` grows; early naive, later he admires/teases the hero).

### Dialog tree format
```js
{ id:'cap_coffee', minDay:1, maxDay:60, cond:{flag?:'x', notFlag?:'y', region?:'biscay', weather?:'storm', night?:true},
  start:'a',
  nodes: {
    a: { who:'captain', text:'...', opts:[ { t:'Hero answer', next:'b', fx:{ moral:+3 } }, { t:'...', next:'c' } ] },
    b: { who:'captain', text:'...' },          // no opts = end
  } }
```
`fx` keys: `moral st hp sleep money rep paranoia` (numbers), `rel:{npcId:n}`, `flag:'name'`, `unflag:'name'`.
`who` may be `hero` for hero lines inside a node chain.

### `gossip.js`
`export const GOSSIP = [ { a:'cook', b:'bosun', lines:[[who,text],...], truth:'...', minDay:1, fx:{paranoia:+5} } ]`
Overheard conversations that sound like they are about the hero; `truth` is the funny real meaning, revealed later.
≥ 30 entries.

### `tasks.js`
`export const TASKS = [ { id, game, title, loc, from, msg, cat, w:weight, minDay?, maxDay?, wx?, night?, port?:bool, params? } ]`
`from` is a crew id; `msg` is the radio order (superiors say "Efendi kaptan"). ≥ 40 tasks covering all general minigame ids.

### `radio.js`
`export const RADIO = { dayStart:{ <region>:[...] }, morning:[...], evening:[...], lateNight:[...], weather:{<wx>:[...]}, captain:[...], vts:[...] }`

### `events.js`
```js
export const EVENTS = [ {
  id:'pilot', days:[2,2], at:600 /* game minute */, region:'canakkale', weather:'clear', title:'...', subtitle:'...',
  steps: [
    { t:'radio', from:'captain', text:'...' },
    { t:'scene', lines:[ ['captain','...'], ['hero','...'] ] },     // cinematic bubbles
    { t:'goto', loc:'pilot_ladder', hint:'...' },
    { t:'mini', game:'pilotLadder', params:{}, win:[['pilot','...']], lose:[['captain','...']], retry:true },
    { t:'dialog', tree: Dialog },
    { t:'fx', fx:{ flag:'internOnboard', moral:+5 } },
    { t:'choice', text:'...', opts:[ { t:'...', fx:{}, then:[ ...steps ] } ] },
  ],
  reward:{ money:300, rep:5 } } ]
```
### `endings.js`
`export const ENDINGS = [ { id, title, cond:{...}, text:[paragraphs] } ]` for: stay in Europe (escape), renew contract,
go home, intern becomes captain epilogue, collapse from sleep debt.

### `days.js`
`export const DAY_FLAVOR = { 1:'...', 2:'...', ... 60:'...' }` one-line log entry ("Seyir defteri") per day, plus
`export const SHORE = { <port region>: [ { l:'Option', cost:20, text:'what happens', fx:{} } ] }` for port days.
