// ===================== WATCH HISTORY =====================
// A guided flight across the Atlantic world from 1700 to 2060: the camera moves between real turning points while the years run,
// so cities, borders, railways, roads, ships, planes and lights grow on their own. Any tap, click or key stops it.
const TOUR = [
  { y: 1700, lon: -32, lat: 44, d: 15000, t: 'An Atlantic world of sail', s: 'Empires, colonies and kingdoms linked only by wind and wood.' },
  { y: 1715, lon: -72, lat: 42, d: 4200, t: 'Three Americas', s: 'New France on the St Lawrence, New Spain in the south, Britain\'s colonies along the coast.' },
  { y: 1765, lon: -2.2, lat: 53, d: 2600, t: 'Coal and steam in Britain', s: 'Mines, mills and canals: the Industrial Revolution begins.' },
  { y: 1776, lon: -75, lat: 40.5, d: 2800, t: 'Independence', s: 'Thirteen colonies declare themselves the United States.' },
  { y: 1789, lon: 2.3, lat: 48.8, d: 2400, t: 'Revolution in France', s: 'Paris overthrows the old order; war follows across Europe.' },
  { y: 1830, lon: -2.6, lat: 53.4, d: 1500, t: 'The first railway', s: 'Liverpool to Manchester. Within a generation, rails cross every country.' },
  { y: 1869, lon: -100, lat: 41, d: 7500, t: 'Across a continent', s: 'The first transcontinental railroad joins at Promontory, Utah.' },
  { y: 1900, lon: -74, lat: 40.7, d: 1700, t: 'The great migration', s: 'Steamships carry millions from Europe to New York.' },
  { y: 1914, lon: 4, lat: 49.5, d: 3200, t: 'The Great War', s: 'Four years of war break Europe\'s empires.' },
  { y: 1945, lon: 11, lat: 51, d: 5200, t: 'Ruin and recovery', s: 'A divided continent rebuilds with American help.' },
  { y: 1962, lon: -40, lat: 48, d: 10000, t: 'The jet age', s: 'Six hours from London to New York.' },
  { y: 1985, lon: -92, lat: 35, d: 8500, t: 'Interstates and the Sun Belt', s: 'New cities rise from Florida to Arizona.' },
  { y: 2005, lon: 6, lat: 50, d: 3800, t: 'A continent of lights', s: 'From Lisbon to Moscow, the night is never dark.', night: 1 },
  { y: 2025, lon: -78, lat: 40, d: 4200, t: 'Today', s: 'The busiest skies and seas in history.', night: 1 },
  { y: 2060, lon: -38, lat: 46, d: 15500, t: 'One possible future', s: 'Projections from today\'s trends. In the campaign, you decide.' },
];
let tourOn = false;
async function startTour() {
  if (tourOn) return; tourOn = true; if (typeof playTimer !== 'undefined' && playTimer) togglePlay();
  if (mode !== 'explore') enterExplore(1700); $('#start').className = 'overlay'; closePanel(); $('#modal').className = 'modal';
  const night0 = window.mapLayers ? !!mapLayers().night : false;
  const ov = document.createElement('div'); ov.id = 'tour'; ov.innerHTML = '<div class="tr-y"></div><div class="tr-t"></div><div class="tr-s"></div><div class="tr-bar"><i></i></div><button class="tr-x">Stop ✕</button>';
  document.body.appendChild(ov); document.body.classList.add('touring');
  const stop = () => { tourOn = false; }; ov.querySelector('.tr-x').onclick = stop;
  const keyStop = e => { if (e.key === 'Escape' || e.key === ' ') stop(); }; window.addEventListener('keydown', keyStop);
  const glCanvas = document.getElementById('gl'); const tapStop = () => stop(); setTimeout(() => { (glCanvas || document).addEventListener('pointerdown', tapStop, { once: true }); document.getElementById('map') && document.getElementById('map').addEventListener('pointerdown', tapStop, { once: true }); }, 400);
  const run = (fromY, toY, ms) => new Promise(res => { const s0 = performance.now(); let last = -1;
    (function st(now) { if (!tourOn) return res(); const u = Math.min(1, (now - s0) / ms), y = Math.round(fromY + (toY - fromY) * u); if (y !== last) { last = y; setYear(y); } if (u < 1) requestAnimationFrame(st); else res(); })(performance.now()); });
  const move = (S, ms, k) => { const [x, z] = projectLL(S.lon, S.lat);
    if (window.V3 && V3.active) return V3.glide(x, z, S.d, ms, (k % 2 ? 1 : -1) * 0.25);
    const VHh = window.innerHeight, s1 = VHh / (S.d * 0.9), c0 = { x: cam.x, y: cam.y, s: cam.s }, s0 = performance.now(); // 2D: pan and zoom the flat map
    return new Promise(res => { (function st(now) { const u = Math.min(1, (now - s0) / ms), e = u < .5 ? 2 * u * u : 1 - (-2 * u + 2) ** 2 / 2; cam.x = c0.x + (x - c0.x) * e; cam.y = c0.y + (z - c0.y) * e; cam.s = Math.exp(Math.log(c0.s) * (1 - e) + Math.log(s1) * e); clampCam(); drawNow(); if (u < 1 && tourOn) requestAnimationFrame(st); else res(); })(performance.now()); }); };
  const caption = (S, k) => { ov.querySelector('.tr-y').textContent = S.y; ov.querySelector('.tr-t').textContent = S.t; ov.querySelector('.tr-s').textContent = S.s; ov.querySelector('.tr-bar i').style.width = ((k + 1) / TOUR.length * 100) + '%'; ov.classList.remove('show'); void ov.offsetWidth; ov.classList.add('show'); };
  try {
    for (let k = 0; k < TOUR.length && tourOn; k++) { const S = TOUR[k], P = TOUR[k - 1] || S;
      if (window.setLayer && !!S.night !== !!(window.mapLayers && mapLayers().night)) setLayer('night', S.night ? 1 : 0);
      caption(S, k); await Promise.all([move(S, k ? 4200 : 2500, k), run(P.y, S.y, k ? 4200 : 600)]); if (!tourOn) break;
      await new Promise(r => setTimeout(r, 2600)); }
  } finally {
    tourOn = false; window.removeEventListener('keydown', keyStop); ov.classList.add('out'); setTimeout(() => ov.remove(), 600); document.body.classList.remove('touring');
    if (window.setLayer && window.mapLayers && !!mapLayers().night !== night0) setLayer('night', night0 ? 1 : 0); }
}
