// The zombie horde (23 Dec; Randi: "potenial zombie hoard mode too"): waves
// that climb out of the ground on a course and come for whoever's nearest,
// one player alone in the test hall or up to four together in the arena.
// Rules only, no drawing or network, so it runs under node
// (tests/armor-lab/horde.test.js); zombies3d.js draws them.
//
// They're built like the bad guys (foes.js): the same six parts, so they
// come apart, and every blow has its wind-up first. In the arena one browser
// runs them all and the others show what it says.
const HORDE = (() => {
  const AL_ = typeof AL !== 'undefined' ? AL : require('./rules.js'), F = typeof FOES !== 'undefined' ? FOES : require('./foes.js'), C = typeof COURSES !== 'undefined' ? COURSES : require('./courses.js');
  const clamp = AL_.clamp;
  // pace: metres a second. tough: hits a part takes (under 1, a hit takes
  // more than one). reach, wind (seconds of warning), dmg: its blow
  const KINDS = {
    shuffler: { pace: 1.25, tall: 1.8, wide: .42, tough: .5, reach: 1.25, wind: .6, dmg: 1 },
    sprinter: { pace: 3.7, tall: 1.75, wide: .4, tough: .34, reach: 1.3, wind: .42, dmg: 1 },
    crawler: { pace: 2.3, tall: .75, wide: .5, tough: .34, reach: 1.2, wind: .5, dmg: 1 },
    brute: { pace: 1.35, tall: 2.6, wide: .75, tough: 2.2, reach: 2, wind: .95, dmg: 3, up: 5 },
  };
  const IDS = Object.keys(KINDS), PARTS = ['armL', 'legL', 'armR', 'legR', 'head', 'chest'], MOST = 12, REST = 8, RISE = 1.5, MODES = ['rise', 'go', 'wind', 'strike'];
  function make(id, kind, x, z, seed) {
    const K = KINDS[kind];
    return { id, kind, seed, zombie: true, x, y: 0, z, yaw: 0, size: 1, tall: K.tall, wide: K.wide, pace: K.pace * (.88 + (seed % 25) / 100), armor: K.tough, guard: 0, wear: 0, parts: PARTS.slice(), down: false, hurt: 0, mode: 'rise', mt: 0, t: seed % 10, hide: 1, cd: 0 };
  }
  // crawling: made that way, or both legs gone
  const low = r => r.kind === 'crawler' || !(r.parts.includes('legL') || r.parts.includes('legR'));
  // what a wave is made of: more each time, the fast ones from the second,
  // the crawlers from the third, a brute from the fourth
  function wave(n, players) {
    const total = 4 + n * 2 + (players - 1) * (2 + n), out = [];
    for (let i = 0; i < total; i++) { const k = (i * 7 + n * 3) % 10; out.push(n > 3 && i % 9 === 5 ? 'brute' : n > 1 && k < Math.min(4, n) ? 'sprinter' : n > 2 && k > 7 ? 'crawler' : 'shuffler'); } return out;
  }
  // h: { wave, rest: seconds to the next one, todo, list, downed, best }
  const start = course => ({ course, wave: 0, rest: 4, todo: [], list: [], next: 0, gap: 0, downed: 0, over: false });
  // somewhere open, not on top of anyone, for one to climb out
  function hole(h, players, rnd) {
    const boxes = C.get(h.course).boxes; let best = [0, 0], far = -1;
    for (let i = 0; i < 24; i++) { const x = (rnd() - .5) * 32, z = (rnd() - .5) * 32; if (C.covered(x, z, boxes, .9)) continue; const d = Math.min(99, ...players.map(p => Math.hypot(p.x - x, p.z - z)), ...h.list.map(r => Math.hypot(r.x - x, r.z - z) + 5.5)); if (d > 7 && d < 17) return [x, z]; if (d > far) { far = d; best = [x, z]; } } return best;
  }
  // One moment. players: [{ id, x, y, z, down }]. Returns { bumps: [{ to, dmg,
  // x, z, up }], fx: [[word, x, z]] }: words are wave, clear, rise, groan,
  // swipe, slam, over
  function step(h, players, dt, world, rnd = Math.random) {
    const out = { bumps: [], fx: [] }; if (h.over) return out; dt = Math.min(dt, .05);
    const up = players.filter(p => !p.down); if (players.length && !up.length && h.wave) {   // (before the first wave they're only getting up from the last game)
      h.over = true; out.fx.push(['over', 0, 0]); return out; }
    if (h.rest > 0) { if ((h.rest -= dt) <= 0) { h.rest = 0; h.wave++; h.todo = wave(h.wave, players.length); h.gap = 0; out.fx.push(['wave', 0, 0]); } }
    else if (h.todo.length) { if ((h.gap -= dt) <= 0 && h.list.length < MOST) { h.gap = Math.max(.35, 1.3 - h.wave * .1); const [x, z] = hole(h, up, rnd), r = make(h.next++, h.todo.shift(), x, z, Math.floor(rnd() * 1000)); r.pace *= Math.min(1.35, 1 + (h.wave - 1) * .03); h.list.push(r); out.fx.push(['rise', x, z]); } }
    else if (!h.list.some(r => !r.down)) { h.rest = REST; out.fx.push(['clear', 0, 0]); }
    for (const r of h.list) one(r, up, dt, world, rnd, out);
    // they jostle, but don't stand inside each other
    for (let i = 0; i < h.list.length; i++) for (let j = i + 1; j < h.list.length; j++) { const a = h.list[i], b = h.list[j]; if (a.down || b.down || a.mode === 'rise' || b.mode === 'rise') continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || .01, m = a.wide + b.wide - d; if (m > 0) { const k = m * .5 / d * Math.min(1, dt * 12); a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; } }
    for (const r of h.list) if (r.down) r.gone = (r.gone || 0) + dt; h.list = h.list.filter(r => !(r.gone > 1.2)); return out;
  }
  function one(r, up, dt, world, rnd, out) {
    if (r.down) return; const K = KINDS[r.kind]; r.t += dt; r.mt += dt; r.hurt = Math.max(0, r.hurt - dt * 4); const to = m => { r.mode = m; r.mt = 0; };
    let b = up[0], d = Infinity; for (const p of up) { const q = Math.hypot(p.x - r.x, p.z - r.z); if (q < d) { d = q; b = p; } } if (!b) return;
    const ux = (b.x - r.x) / (d || 1), uz = (b.z - r.z) / (d || 1), crawl = low(r), look = rate => { let q = Math.atan2(ux, uz) - r.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); r.yaw += clamp(q, -rate * dt, rate * dt); }; r.tall = crawl ? .75 : K.tall;
    if (r.mode === 'rise') { r.hide = clamp(1 - (r.mt - .7) / (RISE - .7), 0, 1); if (r.mt < dt * 2) r.yaw = Math.atan2(ux, uz); if (r.mt > RISE) { r.hide = 0; to('go'); } return; }
    if (r.mode === 'go') {
      look(4); const blind = !!world.boxes?.length && C.cut({ x: r.x, y: .9, z: r.z }, { x: b.x, y: b.y + .9, z: b.z }, world.boxes, .15) !== null, w = blind && C.way(world.boxes, r, b, r.wide) || { x: ux, z: uz };
      // a shamble: it lurches, and wanders a little off the line
      const lurch = r.kind === 'sprinter' ? 1 : .65 + .7 * Math.max(0, Math.sin(r.t * 3.1)), s = Math.sin(r.t * .9 + r.seed) * (blind ? 0 : .28), v = r.pace * (crawl && r.kind !== 'crawler' ? .5 : 1) * lurch;
      if (d > K.reach * .75) { r.x += (w.x + w.z * s) * v * dt; r.z += (w.z - w.x * s) * v * dt; }
      if (d < K.reach + .2 && b.y < r.tall + .6 && !blind) { to('wind'); out.fx.push(['groan', r.x, r.z]); } else if (rnd() < dt * .12) out.fx.push(['groan', r.x, r.z]);
    } else if (r.mode === 'wind') { look(3); if (r.mt > K.wind) { to('strike'); out.fx.push([K.up ? 'slam' : 'swipe', r.x, r.z]); if (r.parts.includes('armL') || r.parts.includes('armR') || r.parts.includes('head')) for (const p of up) { const x = p.x - r.x, z = p.z - r.z, q = Math.hypot(x, z) || 1; if (q < K.reach + .45 && p.y < r.tall + .5 && (K.up || (x * Math.sin(r.yaw) + z * Math.cos(r.yaw)) / q > .3)) out.bumps.push({ to: p.id, dmg: K.dmg, x: x / q, z: z / q, up: K.up && p.y < .3 ? K.up : 0 }); } } }
    else if (r.mt > .55) to('go');
    if (world.boxes?.length) { const p = { x: r.x, y: 0, z: r.z, vx: 0, vy: 0, vz: 0, ground: false }; C.solid(p, world.boxes, { r: r.wide * .9, tall: r.tall, step: 0 }); r.x = p.x; r.z = p.z; }
    const S = world.size - .4; r.x = clamp(r.x, -S, S); r.z = clamp(r.z, -S, S);
  }
  // hit by a shot, a blade or a cloud: the parts knocked off. Half out of the
  // ground it can be hit; under it, not
  const hidden = r => r.down || (r.mode === 'rise' && r.hide > .7), mid = r => r.y + (low(r) ? .4 : r.tall * .62);
  function hit(h, r, dmg, way) { if (hidden(r)) return []; const { off } = F.hit(r, dmg, null); if (way && !r.down && r.kind !== 'brute') { const l = Math.hypot(way.x, way.z) || 1; r.x += way.x / l * .16; r.z += way.z / l * .16; } if (off.length && (r.mode === 'wind') && r.kind !== 'brute') { r.mode = 'go'; r.mt = 0; } if (r.down) h.downed++; return off; }
  const touches = (r, s) => !hidden(r) && AL_.touches(s, r.x, r.y, r.z, r.wide, low(r) ? .8 : r.tall);

  // ---------- For the others in the arena ----------
  const r1 = v => Math.round(v * 20) / 20, bits = r => PARTS.reduce((n, p, i) => n | (r.parts.includes(p) ? 1 << i : 0), 0);
  const pack = h => [h.wave, Math.ceil(h.rest), h.todo.length, h.downed, h.list.map(r => [r.id, IDS.indexOf(r.kind), r1(r.x), r1(r.z), r1(r.yaw), MODES.indexOf(r.mode), bits(r), r.seed])];
  // take in what the host says. Zombies already here keep going from where
  // they are (drift moves them); returns the parts that have come off
  function take(h, x) {
    const num = (v, a, b) => typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : a, lost = []; if (!Array.isArray(x) || !Array.isArray(x[4])) return lost;
    h.wave = num(x[0], 0, 999); h.rest = num(x[1], 0, 99); h.left = num(x[2], 0, 999); h.downed = num(x[3], 0, 99999); const was = new Map(h.list.map(r => [r.id, r])), now = [];
    for (const q of x[4].slice(0, MOST + 4)) {
      if (!Array.isArray(q) || !IDS[q[1]] || typeof q[0] !== 'number') continue; let r = was.get(q[0]); const px = num(q[2], -18, 18), pz = num(q[3], -18, 18);
      if (!r) { r = make(q[0], IDS[q[1]], px, pz, num(q[7], 0, 999)); r.yaw = num(q[4], -99, 99); if (q[5] > 0) r.hide = 0; } r.tx = px; r.tz = pz; r.tyaw = num(q[4], -99, 99);
      const m = MODES[q[5]] || 'go'; if (m !== r.mode) { r.mode = m; r.mt = 0; } for (let i = 0; i < 6; i++) if (r.parts.includes(PARTS[i]) && !(q[6] & 1 << i)) { r.parts.splice(r.parts.indexOf(PARTS[i]), 1); lost.push([r, PARTS[i]]); } if (!r.parts.length) r.down = true; now.push(r);
    }
    h.list = now; return lost;
  }
  function drift(h, dt) {
    for (const r of h.list) { r.t += dt; r.mt += dt; r.hurt = Math.max(0, r.hurt - dt * 4); if (r.mode === 'rise') r.hide = clamp(1 - (r.mt - .7) / (RISE - .7), 0, 1); else r.hide = 0; if (r.tx === undefined) continue; const k = 1 - Math.exp(-9 * dt); r.x += (r.tx - r.x) * k; r.z += (r.tz - r.z) * k; let q = r.tyaw - r.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); r.yaw += q * k; r.tall = low(r) ? .75 : KINDS[r.kind].tall; }
  }
  const left = h => (h.left ?? h.todo.length) + h.list.filter(r => !r.down).length;
  // whoever was in charge has left: carry on from what he last said
  function lead(h, players) { if (h.left === undefined) return; h.todo = h.left > 0 ? wave(h.wave, players).slice(-h.left) : []; delete h.left; h.next = Math.max(0, ...h.list.map(r => r.id + 1)); for (const r of h.list) delete r.tx; }
  return { lead, KINDS, IDS, PARTS, MOST, REST, start, wave, step, make, low, hidden, mid, hit, touches, pack, take, drift, left };
})();
if (typeof module === 'object') module.exports = HORDE;
