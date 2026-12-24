// Where Steam Line's track is drawn in 3D (23 Dec, #67). Track is laid and
// saved in squares, and a train turns a corner inside one of them: about 26
// times too tight for an engine as long as BIG BOY. So the 3D draws that line
// rounded off, and a staircase of squares comes out as a diagonal. Rails and
// trains both ask here, so a train can't be drawn off its rails.
//
// Every point is the average of the laid line for a way either side of it,
// the near part counting most (a bell curve). How far it looks is `spread`:
// 1.5 squares in the open, 0 on a square that has to stay straight (a
// station, a shed, a bridge), and less wherever the full amount would run
// over a building or up against other track. It eases from one to the other,
// so there's never a kink.
//
// No page and no drawing in here: tests/steam-train/line.test.js.
const LINE = (() => {
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0], EDGE = [[.5, 0], [1, .5], [.5, 1], [0, .5]];
  const opp = d => (d + 2) % 4;
  const R = 4;            // steps looked at each side of the one we're on
  const SPREAD = 1.5, EASE = .4, FAR = 2.5, FINE = 10, APART = .45, NEAR = 8, RING = 6;

  // the line as laid: a step is [tile, side in, side out]
  function laid([i, a, b], f, w) {
    const X = i % w, Y = Math.floor(i / w), A = EDGE[a], B = EDGE[b];
    if (a === b) { const k = f < .5 ? f * 2 : 2 - f * 2; return [X + A[0] + (.5 - A[0]) * k, Y + A[1] + (.5 - A[1]) * k]; }
    if (b === opp(a)) return [X + A[0] + (B[0] - A[0]) * f, Y + A[1] + (B[1] - A[1]) * f];
    const u = 1 - f; return [X + u * u * A[0] + u * f + f * f * B[0], Y + u * u * A[1] + u * f + f * f * B[1]];
  }

  function make({ w, h, track, straight = () => false, solid = () => false, near: moved = null, was = null }) {
    track = { ...track };   // as it is now: the game lays more before asking again
    const nb = (i, d) => { const x = i % w + DX[d], y = Math.floor(i / w) + DY[d]; return x >= 0 && y >= 0 && x < w && y < h ? y * w + x : -1; };
    const sides = i => [0, 1, 2, 3].filter(d => (track[i] || 0) & (1 << d));
    const joined = (i, d) => { const n = nb(i, d); return n >= 0 && (track[n] || 0) & (1 << opp(d)) ? n : -1; };
    // Track packed with switches: every one doubles the ways through the
    // squares near it, and a scribbled ladder of them never finished. There
    // it rounds only a little, so it needs to look only one step on.
    const crowded = i => { let n = 0; const seen = new Set([i]); let edge = [i]; for (let k = 0; k <= R; k++) { const next = []; for (const j of edge) { const c = sides(j); if (c.length === 3) n++; for (const d of c) { const m = joined(j, d); if (m >= 0 && !seen.has(m)) { seen.add(m); next.push(m); } } } if (n > (k < 3 ? 2 : 3)) return true; edge = next; } return false; };
    // near and was: only squares within NEAR of the ones named can have changed,
    // so the rest keep what they had. A ring RING wide past them is worked out
    // too and thrown away, or the squares at the edge miss what their
    // neighbours do to them
    const old = moved && was && was.w === w ? was.spread : null, within = (i, r) => { for (const j of moved) if (Math.abs(i % w - j % w) <= r && Math.abs(Math.floor(i / w) - Math.floor(j / w)) <= r) return true; return false; };
    const mine = old ? new Set(Object.keys(track).map(Number).filter(i => within(i, NEAR + RING))) : null, fresh = i => !mine || mine.has(i) || old[i] == null;
    const spread = {}; for (const i in track) spread[i] = !fresh(+i) ? old[i] : straight(+i) ? 0 : crowded(+i) ? .4 : SPREAD;
    const reach = i => Math.min(R, Math.ceil(FAR * spread[i] - 1e-9));

    const plain = new WeakMap(), isPlain = c => { let v = plain.get(c); if (v == null) plain.set(c, v = c.every(s => s && s[2] === opp(s[1]))); return v; };
    function at(ctx, f) {
      if (isPlain(ctx)) return laid(ctx[R], f, w);
      const p = R + f; let s = SPREAD;
      for (let k = 0; k < ctx.length; k++) {
        const c = ctx[k]; if (!c) continue;
        const d = Math.abs(k + .5 - p);
        s = Math.min(s, (spread[c[0]] ?? SPREAD) + EASE * Math.max(0, d - .5));
        if (c[1] === c[2]) s = Math.min(s, EASE * d);   // the end of the line
      }
      if (s < .02) return laid(ctx[R], f, w);
      let X = 0, Y = 0, all = 0; const m = Math.ceil(FAR * s * FINE - 1e-6) - 1;
      for (let j = -m; j <= m; j++) {
        const q = p + j / FINE, k = Math.floor(q), c = ctx[k]; if (!c) continue;
        const g = Math.exp(-((j / FINE / s) ** 2) / 2), [x, y] = laid(c, q - k, w); X += x * g; Y += y * g; all += g;
      }
      return [X / all, Y / all];
    }
    // the steps on from tile i by side d, every way they can go
    function on(i, d, n) {
      if (!n) return [[]];
      const j = joined(i, d), e = opp(d); if (j < 0) return [Array(n).fill(null)];
      const c = sides(j), out = c.length === 4 ? [opp(e)] : c.filter(x => x !== e);
      if (!out.length) return [[[j, e, e], ...Array(n - 1).fill(null)]];
      return out.flatMap(o => on(j, o, n - 1).map(t => [[j, e, o], ...t]));
    }
    const back = steps => steps.map(s => s && [s[0], s[2], s[1]]).reverse(), kept = new Map();
    // every way through a tile, as the steps round it
    function ways(i) {
      if (kept.has(i)) return kept.get(i); if (!track[i]) return [];
      const c = sides(i), n = reach(i), rest = Array(R - n).fill(null), r = [], pairs = c.length === 1 ? [[c[0], c[0]]] : c.flatMap((a, k) => c.slice(k + 1).map(b => [a, b])).filter(([a, b]) => c.length < 4 || b === opp(a));
      for (const [a, b] of pairs) for (const F of a === b ? [Array(n).fill(null)] : on(i, b, n)) for (const B of on(i, a, n)) r.push([...rest, ...back(B), [i, a, b], ...F, ...rest]);
      kept.set(i, r); return r;
    }

    // Tighten it where it runs over something, or against other track. Track
    // joined within a few steps is the same line, so it may come together.
    const close = i => { const seen = new Set([i]); let edge = [i]; for (let k = 0; k < R + 1; k++) { const next = []; for (const j of edge) for (const d of sides(j)) { const n = joined(j, d); if (n >= 0 && !seen.has(n)) { seen.add(n); next.push(n); } } edge = next; } return seen; };
    const tiles = Object.keys(track).map(Number).filter(i => track[i]), kin = new Map(), F = [0, .25, .5, .75, 1];
    // only a line near a corner moves off its squares
    const bends = i => ways(i).some(c => c.some(s => s && s[2] !== opp(s[1])));
    const loose = tiles.filter(i => fresh(i) && bends(i)), loosened = new Set(loose), about = !mine ? tiles : tiles.filter(i => { if (mine.has(i)) return true; const x = i % w, y = Math.floor(i / w); for (let v = -3; v <= 3; v++) for (let u = -3; u <= 3; u++) if (mine.has((y + v) * w + x + u)) return true; return false; });
    for (let round = 0; round < 8; round++) {
      const pts = new Map(), put = (i, x, y) => { const k = Math.floor(y) * w + Math.floor(x); if (!pts.has(k)) pts.set(k, []); pts.get(k).push([i, x, y]); }, drawn = new Map();
      for (const i of about) { const l = []; if (loosened.has(i) || mine && !mine.has(i) && bends(i)) for (const c of ways(i)) for (const f of F) l.push([...at(c, f), c]); else { const x = i % w, y = Math.floor(i / w); for (const d of sides(i)) for (const k of [0, .5, 1]) l.push([x + .5 + (EDGE[d][0] - .5) * k, y + .5 + (EDGE[d][1] - .5) * k, null]); } drawn.set(i, l); for (const [x, y] of l) put(i, x, y); }
      const tight = new Set();
      for (const i of loose) for (const [x, y, c] of drawn.get(i)) {
        const X = Math.floor(x), Y = Math.floor(y), k = Y * w + X; let bad = k !== i && !track[k] && solid(k);
        for (let v = Y - 1; v <= Y + 1 && !bad; v++) for (let u = X - 1; u <= X + 1 && !bad; u++) for (const [j, a, b] of pts.get(v * w + u) || []) {
          if (j === i || Math.hypot(a - x, b - y) >= APART) continue;
          if (!kin.has(i)) kin.set(i, close(i)); if (!kin.get(i).has(j)) { bad = true; break; }
        }
        if (bad) for (const s of c.slice(R - 1, R + 2)) if (s) tight.add(s[0]);
      }
      if (!tight.size) break;
      for (const i of tight) spread[i] = spread[i] < .2 ? 0 : spread[i] * .6; kept.clear();
    }

    if (mine) { for (const i of mine) if (old[i] != null && !within(i, NEAR)) spread[i] = old[i]; kept.clear(); }

    // a train's path as the steps round its k-th; ahead: steps past its front
    function context(path, k, ahead = []) { const c = []; for (let j = k - R; j <= k + R; j++) c.push(j < 0 ? before(path, j) : j < path.length ? path[j] : ahead[j - path.length] || null); return c; }
    // track behind a path's oldest step, taken the straightest way
    function before(path, j) { let [i, a] = path[0], s = null; for (let n = 0; n < -j; n++) { const p = joined(i, a), e = opp(a); if (p < 0 || (n && a === s?.[2])) return null; const o = sides(p).filter(d => d !== e); s = [p, !o.length ? e : o.includes(a) ? a : o[0], e]; if (s[1] === e) return n === -j - 1 ? s : null; [i, a] = s; } return s; }
    const len = new Map();
    function length(ctx) { const key = ctx.join('|'); if (len.has(key)) return len.get(key); let l = 0, p = at(ctx, 0); for (let k = 1; k <= 8; k++) { const q = at(ctx, k / 8); l += Math.hypot(q[0] - p[0], q[1] - p[1]); p = q; } if (len.size > 4000) len.clear(); len.set(key, l); return l; }
    // the place on a path that's `dist` drawn squares behind `head`
    function behind(path, head, dist, ahead) {
      let k = Math.min(path.length - 1, Math.floor(head)), f = head - k;
      for (; k >= 0; k--, f = 1) {
        const c = context(path, k, ahead), whole = length(c); let part = whole;
        if (f < 1 || dist < whole) {   // walk it finely
          let p = at(c, f), left = dist; const n = Math.max(1, Math.ceil(f * 16));
          for (let j = 1; j <= n; j++) { const g = f * (1 - j / n), q = at(c, g), l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l >= left) return k + f * (1 - (j - 1) / n) - (left / l) * f / n; left -= l; p = q; }
          part = dist - left;
        }
        dist -= part;
      }
      return 0;
    }
    // the square whose drawn track is nearest, within a square or so
    function near(x, y) {
      let best = null; const X = Math.floor(x), Y = Math.floor(y);
      for (let v = Math.max(0, Y - 2); v <= Math.min(h - 1, Y + 2); v++) for (let u = Math.max(0, X - 2); u <= Math.min(w - 1, X + 2); u++) {
        const i = v * w + u; if (!track[i]) continue;
        for (const c of ways(i)) for (let k = 0; k <= 8; k++) { const [a, b] = at(c, k / 8), d = Math.hypot(a - x, b - y); if (!best || d < best.d - 1e-9) best = { i, d }; }
      }
      return best && best.d < 1.2 ? best : null;
    }
    return { at, ways, context, length, back: behind, near, spread, joined, R, w };
  }
  return { make, laid, R, opp };
})();
if (typeof module === 'object') module.exports = LINE;
