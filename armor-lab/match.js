// The arena's games (23 Dec): who's on which team, the score, the flags and
// the middle. One browser keeps the score (the host: whoever opened it, or
// the first in line if he leaves) and tells the others; everyone else just
// shows what it says. No drawing and no network here, so it runs under node
// (tests/armor-lab/match.test.js).
//
//   battle  most knockouts, first to 10 (teams: 15)
//   flag    take their flag back to yours, first to 3; always two teams
//   horde   everyone together against the zombies (horde.js); the score is
//           the wave, and arena.js says when it's over
//   middle  stand in the ring alone (or with your team), first to 60 seconds
//
// Nobody is ever out: a suit out of armor is back in three seconds.
const MATCH = (() => {
  const GAMES = { battle: { to: 10, teamTo: 15 }, flag: { to: 3, teamTo: 3, teams: true }, middle: { to: 60, teamTo: 60 }, horde: { to: 0, teamTo: 0, teams: true, coop: true } }, IDS = Object.keys(GAMES), MOST = 4;
  const COLORS = ['#2f6fd1', '#d33a2c', '#2f9a55', '#8a4bd0'], ZONE = 2.7, AGAIN = 12, HOME = 15;
  const C = typeof COURSES !== 'undefined' ? COURSES : require('./courses.js');
  const clean = r => { const game = IDS.includes(r?.game) ? r.game : 'battle'; return { game, course: C.IDS.includes(r?.course) ? r.course : 'paintball', teams: !!GAMES[game].teams || !!r?.teams }; };
  const flags = rules => rules.game === 'flag' ? C.get(rules.course).flags.map(([x, z]) => ({ at: 'home', x, z, t: 0 })) : [];
  // m: { rules, slots: { id: which place he has, 0 to 3 }, score: [a number a
  // side], flags, holder: whose side has the middle, or -1 (nobody) or -2
  // (fought over), over: the winning side or -1, t }
  const make = rules => { rules = clean(rules); return { rules, slots: {}, score: [0, 0, 0, 0], flags: flags(rules), holder: -1, over: -1, t: 0, n: 0 }; };
  // the lowest free place, so two players in a team game are on both sides
  // and four are two and two
  function seat(m, ids) { for (const id in m.slots) if (!ids.includes(id)) delete m.slots[id]; for (const id of ids) if (m.slots[id] === undefined) { const used = Object.values(m.slots), side = s => used.filter(u => u % 2 === s).length; let free = [0, 1, 2, 3].filter(s => !used.includes(s)); if (!free.length) continue; if (m.rules.teams) { const few = side(1) < side(0) ? 1 : 0; free = [...free.filter(s => s % 2 === few), ...free]; } m.slots[id] = free[0]; } }
  const sideOf = (m, id) => { const s = m.slots[id]; return s === undefined ? -1 : GAMES[m.rules.game].coop ? 0 : m.rules.teams ? s % 2 : s; };
  const mates = (m, a, b) => m.rules.teams && a !== b && sideOf(m, a) >= 0 && sideOf(m, a) === sideOf(m, b);
  const goal = m => GAMES[m.rules.game][m.rules.teams ? 'teamTo' : 'to'];
  // One moment, on the host. players: [{ id, x, y, z, down }]; kos: [{ who, by }]
  // since last time. Returns what happened, as words with an id or a side:
  // taken, back, scored, dropped, won, again
  function step(m, players, kos, dt) {
    const out = []; m.t += dt; seat(m, players.map(p => p.id));
    if (m.over >= 0) { if (m.t > AGAIN) { const { rules, slots } = m; Object.assign(m, make(rules), { slots, n: m.n + 1 }); out.push(['again']); } return out; }
    if (m.rules.game === 'horde') return out;
    const add = (side, n) => { m.score[side] += n; };
    if (m.rules.game === 'battle') for (const k of kos) { const by = sideOf(m, k.by); if (k.by !== k.who && by >= 0 && !mates(m, k.by, k.who)) add(by, 1); }
    if (m.rules.game === 'flag') m.flags.forEach((f, side) => {
      const home = C.get(m.rules.course).flags[side], back = () => { f.at = 'home'; [f.x, f.z] = home; f.t = 0; };
      const by = (x, z, p, r = 1.3) => !p.down && p.y < 2 && Math.hypot(p.x - x, p.z - z) < r;
      if (f.at !== 'home' && f.at !== 'floor') {
        const p = players.find(q => q.id === f.at); if (!p || p.down) { f.at = 'floor'; f.t = 0; out.push(['dropped', side]); return; }
        f.x = p.x; f.z = p.z; const [hx, hz] = C.get(m.rules.course).flags[1 - side];
        if (by(hx, hz, p, 1.5)) { add(1 - side, 1); back(); out.push(['scored', p.id]); } return;
      }
      if (f.at === 'floor') { f.t += dt; const own = players.find(p => sideOf(m, p.id) === side && by(f.x, f.z, p)); if (own || f.t > HOME) { back(); out.push(['back', side]); return; } }
      const thief = players.find(p => sideOf(m, p.id) === 1 - side && by(f.x, f.z, p)); if (thief) { f.at = thief.id; out.push(['taken', thief.id]); }
    });
    if (m.rules.game === 'middle') { const in_ = new Set(players.filter(p => !p.down && Math.hypot(p.x, p.z) < ZONE + .3).map(p => sideOf(m, p.id)).filter(s => s >= 0)); m.holder = !in_.size ? -1 : in_.size > 1 ? -2 : [...in_][0]; if (m.holder >= 0) add(m.holder, dt); }
    const w = m.score.findIndex(s => s >= goal(m)); if (w >= 0) { m.over = w; m.t = 0; out.push(['won', w]); }
    return out;
  }
  // to send, small; and back, checked, since it comes from another browser
  const pack = m => ({ r: [IDS.indexOf(m.rules.game), C.IDS.indexOf(m.rules.course), m.rules.teams ? 1 : 0], s: m.slots, p: m.score.map(v => Math.round(v * 10) / 10), f: m.flags.map(f => [f.at, Math.round(f.x * 10) / 10, Math.round(f.z * 10) / 10]), h: m.holder, o: m.over, t: Math.round(m.t * 10) / 10, n: m.n });
  function unpack(x) {
    const num = (v, a, b, or = 0) => typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, v)) : or; if (!x || !Array.isArray(x.r) || !Array.isArray(x.p)) return null;
    const m = make({ game: IDS[x.r[0]], course: C.IDS[x.r[1]], teams: !!x.r[2] }); m.score = [0, 1, 2, 3].map(i => num(x.p[i], 0, 999));
    if (x.s && typeof x.s === 'object') for (const [id, s] of Object.entries(x.s).slice(0, MOST)) if (/^[a-z0-9]{4,12}$/.test(id) && [0, 1, 2, 3].includes(s)) m.slots[id] = s;
    if (Array.isArray(x.f)) m.flags.forEach((f, i) => { const g = x.f[i]; if (Array.isArray(g) && typeof g[0] === 'string' && /^[a-z0-9]{2,12}$/.test(g[0])) { f.at = g[0]; f.x = num(g[1], -18, 18); f.z = num(g[2], -18, 18); } });
    m.holder = Math.round(num(x.h, -2, 3, -1)); m.over = Math.round(num(x.o, -1, 3, -1)); m.t = num(x.t, 0, 1e6); m.n = num(x.n, 0, 1e6); return m;
  }
  // who keeps the score: the opener while he's there, else the first by name
  const host = (ids, opener) => ids.includes(opener) ? opener : ids.slice().sort()[0];
  return { GAMES, IDS, COLORS, ZONE, AGAIN, MOST, clean, make, seat, sideOf, mates, goal, step, pack, unpack, host };
})();
if (typeof module === 'object') module.exports = MATCH;
