// The lie of the land in Steam Line's 3D (23 Dec, #67): how high it is
// anywhere, worked out from the map's letters, where the track runs and where
// the places stand. Land rolls a little, hills and mountains stand up, rivers
// and the sea are cut down, and beside track it's levelled: a cutting through
// high ground, a bank over low. Where track goes under a hill the hill is
// made thick enough to cover it, so even a one-square hill can have a tunnel.
//
// Heights are in metres, places in squares. No page and no drawing in here:
// tests/steam-train/lie.test.js.
const LIE = (() => {
  const U = 7.2, WATER = -3, DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], opp = d => (d + 2) % 4;
  const LEVEL = 3.4, COVER = 7.8, BED = -.6;   // half the width kept level by track; how thick a hill is over a tunnel; the ground under the gravel
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
  const rough = (x, y, s) => { let n = (x * 374761393 + y * 668265263 + s * 974711) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, y, s) => { const X = Math.floor(x), Y = Math.floor(y), u = ease(x - X), v = ease(y - Y); return mix(mix(rough(X, Y, s), rough(X + 1, Y, s), u), mix(rough(X, Y + 1, s), rough(X + 1, Y + 1, s), u), v); };
  const under = c => c === 'h' || c === 'm', wet = c => c === 'w' || c === 's';

  function make({ w, h, ter, track, line, occ = [] }) {
    const letter = (x, y) => ter[clamp(y, 0, h - 1) * w + clamp(x, 0, w - 1)];
    // how high each letter would stand on its own
    const stand = (c, x, y) => c === 'h' ? 8.6 + noise(x * .7, y * .7, 2) * 3 : c === 'm' ? 19 + noise(x * .55, y * .55, 3) * 15 + noise(x * 1.7, y * 1.7, 4) * 4 : c === 'w' ? -5.4 : c === 's' ? -6.5 : c === 'b' ? -.4 + noise(x, y, 5) * .5 : noise(x * .4, y * .4, 1) * 1.3 + noise(x * 1.6, y * 1.6, 6) * .3;
    // each square's height blended into the next over half a square; cliffs aren't
    function wild(x, y) {
      const X = Math.floor(x), Y = Math.floor(y); let sum = 0, all = 0, sheer = 0;
      for (let v = Y - 1; v <= Y + 1; v++) for (let u = X - 1; u <= X + 1; u++) {
        const d = Math.hypot(Math.max(u - x, 0, x - u - 1), Math.max(v - y, 0, y - v - 1)), c = letter(u, v);
        if (c === 'c') { sheer = Math.max(sheer, 1 - d / .07); continue; }
        if (d < .55) { const k = (1 - d / .55) ** 2; sum += stand(c, x, y) * k; all += k; }
      }
      const low = all ? sum / all : 13; return sheer > 0 ? mix(low, 13 + noise(x * .9, y * .9, 7) * 4, sheer) : low;
    }

    // points along the drawn track, kept by the square they're in
    let pts = new Map();
    const dots = i => { const r = [], c = ter[i], kind = under(c) ? 1 : wet(c) ? 2 : 0; for (const way of line.ways(i)) for (let k = 0; k <= 6; k++) { const [x, y] = line.at(way, k / 6); r.push(x, y, kind); } return r; };
    let own = new Map();
    function lay(hit) { pts = new Map(); const was = own; own = new Map(); for (const k in track) if (track[k]) { const l = hit && !hit.has(+k) && was.get(k) || dots(+k); own.set(k, l); for (let n = 0; n < l.length; n += 3) { const j = Math.floor(l[n + 1]) * w + Math.floor(l[n]); if (!pts.has(j)) pts.set(j, []); pts.get(j).push(l[n], l[n + 1], l[n + 2]); } } }
    // metres to the nearest track of a kind: 0 on the ground, 1 in a tunnel
    function gaps(x, y) { const X = Math.floor(x), Y = Math.floor(y); let a = 1e9, b = 1e9; for (let v = Math.max(0, Y - 2); v <= Math.min(h - 1, Y + 2); v++) for (let u = Math.max(0, X - 2); u <= Math.min(w - 1, X + 2); u++) { const l = pts.get(v * w + u); if (l) for (let n = 0; n < l.length; n += 3) { const d = (l[n] - x) ** 2 + (l[n + 1] - y) ** 2; if (l[n + 2] === 0) { if (d < a) a = d; } else if (l[n + 2] === 1 && d < b) b = d; } } return [Math.sqrt(a) * U, Math.sqrt(b) * U]; }
    const site = (x, y) => { const X = Math.floor(x), Y = Math.floor(y); let best = 1e9; for (let v = Y - 1; v <= Y + 1; v++) for (let u = X - 1; u <= X + 1; u++) if (u >= 0 && v >= 0 && u < w && v < h && occ[v * w + u] && occ[v * w + u] !== 'dock') best = Math.min(best, Math.hypot(Math.max(u - x, 0, x - u - 1), Math.max(v - y, 0, y - v - 1))); return best * U; };

    function height(x, y) {
      let z = wild(x, y); const c = letter(Math.floor(x), Math.floor(y)), [open, tunnel] = gaps(x, y);
      if (under(c) && tunnel <= open + .05) z = Math.max(z, COVER - Math.max(0, tunnel - 4.6) * .9);
      else { const s = Math.max(0, open - LEVEL); z = Math.min(z, s * .95); if (!wet(c)) z = Math.max(z, -s * .8); }
      const p = Math.max(0, site(x, y) - 1.2); if (!wet(c) || !p) z = clamp(z, -p * .8, p * 1.1);
      if (!(under(c) && tunnel <= open + .05)) z = Math.min(z, BED + Math.max(0, open - 2.5) * .7);
      return z;
    }

    const joined = (i, d) => { const x = i % w + DX[d], y = Math.floor(i / w) + DY[d], n = x >= 0 && y >= 0 && x < w && y < h ? y * w + x : -1; return n >= 0 && (track[n] || 0) & (1 << opp(d)) ? n : -1; };
    const out = { U, height, mouths: [], bridges: [], setLine(l) { line = l; } };
    // after track or places change; hit: the squares it could have reached
    out.refresh = hit => {
      lay(hit); out.mouths = []; out.bridges = []; const seen = new Set();
      for (const k in track) {
        const i = +k, m = track[k]; if (!m) continue;
        if (under(ter[i])) for (let d = 0; d < 4; d++) if (m & (1 << d)) { const n = joined(i, d); if (n >= 0 && !under(ter[n])) out.mouths.push({ i, side: d }); }
        if (ter[i] === 'w' && !seen.has(i)) { const run = [i]; seen.add(i); for (const j of run) for (let d = 0; d < 4; d++) if (track[j] & (1 << d)) { const n = joined(j, d); if (n >= 0 && ter[n] === 'w' && !seen.has(n)) { seen.add(n); run.push(n); } } out.bridges.push(run); }
      }
    };
    // the squares whose land can change when square i's track does
    out.touch = i => { const r = [], X = i % w, Y = Math.floor(i / w); for (let y = Math.max(0, Y - 5); y <= Math.min(h - 1, Y + 5); y++) for (let x = Math.max(0, X - 5); x <= Math.min(w - 1, X + 5); x++) r.push(y * w + x); return r; };
    out.refresh(); return out;
  }
  return { make, U, WATER, BED, noise, rough };
})();
if (typeof module === 'object') module.exports = LIE;
