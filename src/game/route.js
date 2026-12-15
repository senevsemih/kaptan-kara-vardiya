// 60-day voyage: Ambarlı → Antwerp. Regions drive scenery, weather odds, ship speed and port days.
export const REGIONS = {
  ambarli: { name: 'Ambarlı Limanı', days: [1, 1], port: true, land: 'left', dist: 160, landmark: 'istanbul', speed: 0, wx: { clear: 5, cloudy: 3 }, city: '#e8a05a' },
  canakkale: { name: 'Çanakkale Boğazı', days: [2, 2], land: 'both', dist: 520, landmark: 'canakkale', speed: 5, wx: { clear: 6, cloudy: 2 }, city: '#e8a05a' },
  aegean: { name: 'Ege Denizi', days: [3, 5], land: 'far', dist: 900, speed: 6, wx: { clear: 6, cloudy: 3, rain: 1 } },
  piraeus: { name: 'Pire Limanı', days: [6, 7], port: true, land: 'left', dist: 170, landmark: 'piraeus', speed: 0, wx: { clear: 6, cloudy: 2 }, city: '#f0d6a0' },
  ionian: { name: 'İyon Denizi · Messina', days: [8, 9], land: 'far', dist: 800, speed: 6, wx: { clear: 4, cloudy: 3, rain: 2 } },
  genoa: { name: 'Cenova Limanı', days: [10, 11], port: true, land: 'left', dist: 170, landmark: 'genoa', speed: 0, wx: { clear: 4, cloudy: 3, rain: 1 }, city: '#f5c27a' },
  ligurian: { name: 'Ligurya Denizi', days: [12, 14], land: 'none', speed: 6, wx: { clear: 4, cloudy: 3, rain: 2 } },
  barcelona: { name: 'Barselona Limanı', days: [15, 16], port: true, land: 'left', dist: 170, landmark: 'barcelona', speed: 0, wx: { clear: 7, cloudy: 2 }, city: '#ffd08a' },
  alboran: { name: 'Alboran Denizi', days: [17, 21], land: 'far', dist: 900, speed: 6, wx: { clear: 5, cloudy: 3, fog: 1, rain: 1 } },
  gibraltar: { name: 'Cebelitarık Boğazı', days: [22, 23], land: 'both', dist: 600, landmark: 'gibraltar', speed: 6, wx: { clear: 3, cloudy: 3, fog: 2 }, city: '#ffd08a' },
  portugal: { name: 'Portekiz Açıkları', days: [24, 26], land: 'far', dist: 1000, speed: 6.5, wx: { clear: 3, cloudy: 4, rain: 2 } },
  biscay: { name: 'Biskay Körfezi', days: [27, 31], land: 'none', speed: 5, wx: { cloudy: 3, rain: 4, storm: 4 } },
  brittany: { name: 'Brest Açıkları', days: [32, 36], land: 'far', dist: 900, speed: 6, wx: { cloudy: 4, rain: 3, fog: 2, clear: 1 } },
  channel: { name: 'Manş Denizi', days: [37, 41], land: 'far', dist: 700, landmark: 'dover', speed: 6, wx: { fog: 4, cloudy: 3, rain: 2 } },
  rotterdam: { name: 'Rotterdam Limanı', days: [42, 46], port: true, land: 'left', dist: 160, landmark: 'rotterdam', speed: 0, wx: { cloudy: 4, rain: 3, clear: 2 }, city: '#ffe0a0' },
  hamburg: { name: 'Elbe · Hamburg', days: [47, 48], port: true, land: 'left', dist: 170, landmark: 'hamburg', speed: 0, wx: { cloudy: 4, rain: 3, fog: 1 }, city: '#ffe0a0' },
  kiel: { name: 'Kiel Kanalı', days: [49, 50], land: 'canal', dist: 60, speed: 3, wx: { cloudy: 4, clear: 2, fog: 1 } },
  baltic: { name: 'Baltık Denizi · Gdańsk', days: [51, 56], land: 'far', dist: 900, speed: 6, wx: { cloudy: 4, fog: 2, rain: 2, clear: 2 } },
  antwerp: { name: 'Kuzey Denizi → Anvers', days: [57, 60], port: true, land: 'left', dist: 180, landmark: 'antwerp', speed: 0, wx: { cloudy: 4, rain: 3 }, city: '#ffe0a0' },
};
export const TOTAL_DAYS = 60;
export function regionOf(day) {
  for (const id in REGIONS) { const r = REGIONS[id]; if (day >= r.days[0] && day <= r.days[1]) return id; }
  return 'antwerp';
}
// Port regions are "at sea" for part of their days (arrival/departure); first/last day of the voyage legs.
export function isAtBerth(day, min) {
  const id = regionOf(day), r = REGIONS[id];
  if (!r.port) return false;
  if (id === 'antwerp') return day >= 59;
  return true;
}
export function pickWeather(day, rng = Math.random) {
  const r = REGIONS[regionOf(day)], w = r.wx; let sum = 0;
  for (const k in w) sum += w[k];
  let x = rng() * sum;
  for (const k in w) { x -= w[k]; if (x <= 0) return k; }
  return 'clear';
}
// [day, x, y] on a stylised Europe map (0..100) for the route screen
export const MAP_PTS = [
  [1, 86, 72, 'İstanbul'], [2, 81, 75], [4, 77, 81], [6, 72, 84, 'Pire'], [8, 62, 82], [10, 47, 63, 'Cenova'], [13, 42, 70],
  [15, 33, 72, 'Barselona'], [19, 22, 80], [22, 14, 84, 'Cebelitarık'], [25, 8, 72], [29, 14, 54], [34, 18, 44, 'Brest'],
  [39, 27, 37, 'Manş', [-6, 12, 'end']], [42, 36, 31, 'Rotterdam', [-5, -5, 'end']], [47, 45, 27, 'Hamburg', [5, 11, 'start']], [49, 48, 24, 'Kiel', [0, -8, 'middle']], [53, 60, 23, 'Gdańsk'],
  [57, 46, 26], [60, 34, 33, 'Anvers', [4, 13, 'start']],
];
