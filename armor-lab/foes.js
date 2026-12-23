// Armor Lab's bad guys (23 Dec). The kid testers wanted to pick who they
// test against and change them: "ones that fly or have strong defence or are
// fast or burrow under and pop up, maybe something that hides and teleports
// in shadows". The rules only, no drawing, so they run under node
// (tests/armor-lab/foes.test.js); foes3d.js draws them.
//
// All of them are robots, and fall into pieces like the first one. Two rules
// of ours: nothing hits out of nowhere (the digger's crack and the shadow's
// eyes always show first, the flyer hangs still before a dive, the runner
// winds up), and each has a way to be beaten that the others don't.
//
// A design is { kind, size, speed, armor, gun, color }. In the hall one is
// { ...where it is, parts, wear, mode, mt: seconds in it, hide: 0 to 1 }.
const FOES = (() => {
  const AL_ = typeof AL !== 'undefined' ? AL : require('./rules.js'), D = typeof AL_DATA !== 'undefined' ? AL_DATA : require('./data.js');
  const C = typeof COURSES !== 'undefined' ? COURSES : require('./courses.js');
  const clamp = AL_.clamp, PARTS = AL_.ROBOT_PARTS, G = AL_.G;
  // speed in metres a second, tall in metres, guard: hits the shield takes
  // from in front before it breaks
  const KINDS = {
    walker: { speed: 1, tall: 2.1, wide: .55, gun: 'ball', color: 'yellow' },
    flyer: { speed: 3.4, tall: 1.5, wide: .6, gun: 'ball', color: 'sky' },
    tank: { speed: .7, tall: 2.2, wide: .8, gun: 'lob', color: 'olive', guard: 10 },
    runner: { speed: 4.4, tall: 1.8, wide: .5, gun: 'none', color: 'orange' },
    digger: { speed: 3.2, tall: 2, wide: .6, gun: 'ball', color: 'tan' },
    shadow: { speed: 1.4, tall: 2.1, wide: .55, gun: 'fast', color: 'black' },
  };
  const IDS = Object.keys(KINDS), GUNS = ['none', 'ball', 'fast', 'three', 'lob'], MINE = 6, MOST = 4;
  const PAINTS = ['yellow', 'red', 'black', 'white', 'olive', 'navy', 'blue', 'sky', 'green', 'orange', 'purple', 'grey', 'tan'];
  const RANGE = { size: [.6, 1.7], speed: [.5, 2], armor: [1, 5] };
  const plain = kind => ({ kind, size: 1, speed: 1, armor: 1, gun: KINDS[kind].gun, color: KINDS[kind].color });
  // one from a save, or null
  function clean(x) {
    if (!x || !Object.hasOwn(KINDS, x.kind)) return null; const o = plain(x.kind), n = v => typeof v === 'number' && isFinite(v);
    for (const k in RANGE) if (n(x[k])) o[k] = clamp(k === 'armor' ? Math.round(x[k]) : x[k], ...RANGE[k]);
    if (GUNS.includes(x.gun)) o.gun = x.gun; if (PAINTS.includes(x.color)) o.color = x.color; return o;
  }
  // what a file keeps: whose turn it is ('walker', 'mix', 'horde' for the
  // zombies of horde.js, or 'm0' for his first own one), how many at once, and his own
  function tidy(f) { const mine = (Array.isArray(f?.mine) ? f.mine : []).map(clean).filter(Boolean).slice(0, MINE), at = f?.pick; return { pick: at === 'mix' || at === 'horde' || IDS.includes(at) || (/^m\d$/.test(at) && mine[+at[1]]) ? at : 'walker', n: clamp(Math.round(f?.n) || 1, 1, MOST), mine }; }
  const design = f => f.pick === 'mix' || f.pick === 'horde' ? null : f.pick[0] === 'm' && f.mine[+f.pick[1]] || plain(f.pick);

  // ---------- In the hall ----------
  function make(d, level = 1, x = 0, z = -16) {
    const K = KINDS[d.kind];
    return { ...AL_.robot(level, x, z), ...clean(d), kind: d.kind, y: d.kind === 'flyer' ? 4.5 : 0, tall: K.tall * d.size, wide: K.wide * d.size, pace: K.speed * d.speed, guard: K.guard ? K.guard + d.armor * 2 : 0, wear: 0, mode: 'go', mt: 0, hide: 0, turn: Math.random() * 6, face: 0, vy: 0, cd: 1.5 + Math.random() };
  }
  // the next lot: n of them, spread along the far wall
  function squad(f, level, rnd = Math.random) { const d = design(f), L = Math.min(6, level); return Array.from({ length: f.n }, (_, i) => make(d || plain(IDS[Math.floor(rnd() * IDS.length)]), L, (i - (f.n - 1) / 2) * 4 + (rnd() - .5) * 2, -15 - rnd())); }
  const armed = r => r.parts.includes('armL') || r.parts.includes('armR');
  // out of reach: under the floor, or a shadow with only its eyes out counts
  // as there (seeing it is the trick to beating it)
  const hidden = r => r.down || (r.kind === 'digger' && r.mode === 'under') || (r.kind === 'shadow' && r.mode === 'gone');
  const mid = r => r.y + r.tall * .66;

  function fire(r, b) {
    const dx = b.x - r.x, dz = b.z - r.z, d = Math.hypot(dx, dz) || 1, g0 = { ball: .15, three: .15, fast: 0, lob: .8 }[r.gun], sp = r.shotSpeed * { ball: 1, three: .9, fast: 1.7, lob: .85 }[r.gun], y = mid(r), out = [];
    for (const a of r.gun === 'three' ? [-.22, 0, .22] : [0]) {
      const c = Math.cos(a), s = Math.sin(a), ux = (dx * c - dz * s) / d, uz = (dz * c + dx * s) / d, tt = d / sp;
      out.push(AL_.shot(r.x + ux * r.wide, y, r.z + uz * r.wide, ux * sp, (b.y + 1.1 - y) / tt + G * g0 * tt / 2, uz * sp, { from: 'bot', grav: g0, r: .16 * r.size, big: r.size * (r.gun === 'lob' ? 1.6 : 1), dmg: r.gun === 'lob' ? 2 : 1, life: 5 }));
    }
    return out;
  }
  // One moment. Returns what it did: { shots, bump: { dmg, x, z, up } if it
  // ran into him, fx: words for the sounds and dust }
  function step(r, b, dt, world, rnd = Math.random) {
    const out = { shots: [], bump: null, fx: [] }; if (r.down) return out;
    dt = Math.min(dt, 1 / 20); r.t += dt; r.mt += dt; r.cd -= dt;
    const dx = b.x - r.x, dz = b.z - r.z, d = Math.hypot(dx, dz) || 1, ux = dx / d, uz = dz / d, S = world.size - .5, legs = r.parts.includes('legL') || r.parts.includes('legR');
    const to = m => { r.mode = m; r.mt = 0; }, go = (x, z, v) => { r.x += x * v * dt; r.z += z * v * dt; };
    const look = (rate = 99) => { const w = Math.atan2(dx, dz); let q = w - r.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); r.yaw += clamp(q, -rate * dt, rate * dt); };
    // a wall between them: it comes looking, a bit quicker, and saves its shots
    const blind = !!world.boxes?.length && C.cut({ x: r.x, y: r.y + r.tall * .66, z: r.z }, { x: b.x, y: b.y + 1.2, z: b.z }, world.boxes) !== null;
    // and it knows the way round (sliding along the walls was tried first, and
    // left them stuck behind a castle's)
    const way = () => C.way(world.boxes, r, b, r.wide) || { x: ux, z: uz };
    const shoot = () => { if (r.gun === 'none' || (blind && r.gun !== 'lob') || !armed(r) || r.cd > 0) return; r.cd = r.every * (r.gun === 'three' ? 1.5 : r.gun === 'lob' ? 1.4 : 1) * (.85 + rnd() * .3); out.shots.push(...fire(r, b)); out.fx.push('shoot'); };
    const near = (k = 1) => d < r.wide + .55 * k && b.y < r.y + r.tall && b.y + 1.8 > r.y;
    const bump = (dmg, up = 0) => { out.bump = { dmg, x: ux, z: uz, up }; };
    // round him at a distance, the way the first robot does
    const circle = (lo, hi) => { if (!legs) return; if (blind) { const q = way(); return go(q.x, q.z, r.pace * 1.5); } const f = d > hi ? 1 : d < lo ? -1 : 0, s = Math.sin(r.t * .7 + r.turn) * .6; go(ux * f + uz * s, uz * f - ux * s, r.pace); };
    if (r.kind === 'walker') { look(); circle(5, 9); shoot(); }
    else if (r.kind === 'tank') {
      // turns slowly, so running round it gets him behind the shield
      look(r.guard > 0 ? .75 * r.speed : 2); if (legs && blind) { const q = way(); go(q.x, q.z, r.pace * 1.5); } else if (legs && d > 6) go(Math.sin(r.yaw), Math.cos(r.yaw), r.pace); shoot();
      if (near(1.1) && r.mt > 1.4) { r.mt = 0; bump(2); out.fx.push('slam'); }
    } else if (r.kind === 'runner') {
      if (r.mode === 'go' && blind) { look(); const q = way(); go(q.x, q.z, r.pace * (legs ? 1 : .35)); }
      else if (r.mode === 'go') { look(); const s = Math.sin(r.t * 5 + r.turn) * 1.1, v = r.pace * (legs ? 1 : .35); go(ux + uz * s * .7, uz - ux * s * .7, v); shoot(); if (d < 1.9 + r.wide) { to('wind'); out.fx.push('wind'); } }
      else if (r.mode === 'wind') { look(); if (r.mt > .4) { to('leap'); r.lx = ux; r.lz = uz; } }
      else if (r.mode === 'leap') { go(r.lx, r.lz, r.pace * 1.9); if (near() && !r.hit) { r.hit = true; bump(1); out.fx.push('slam'); } if (r.mt > .32) { to('away'); r.hit = false; } }
      else { go(-ux + uz * Math.sin(r.turn) * .8, -uz - ux * Math.sin(r.turn) * .8, r.pace * .9); r.yaw = Math.atan2(-dx, -dz); if (r.mt > .9) { r.turn += 2; to('go'); } }
    } else if (r.kind === 'flyer') {
      const wings = r.parts.includes('legL') || r.parts.includes('legR'), top = wings ? Math.min(world.top - 2, Math.max(3.6, b.y + 2.5)) : 1;
      if (r.mode === 'go') {
        look(); r.y += (top + Math.sin(r.t * 2) * .3 - r.y) * Math.min(1, dt * 1.6); const f = d > 8 ? 1 : d < 5 ? -1 : 0, s = Math.sin(r.turn) > 0 ? 1 : -1; go(ux * f * .8 + uz * s, uz * f * .8 - ux * s, r.pace); shoot();
        if (r.mt > 5 && d < 11 && wings) { to('wind'); out.fx.push('screech'); }
      } else if (r.mode === 'wind') { look(); if (r.mt > .75) { const l = Math.hypot(dx, b.y + .9 - r.y, dz) || 1; r.lx = dx / l; r.lz = dz / l; r.ly = (b.y + .4 - r.y) / l; to('dive'); } }
      else if (r.mode === 'dive') { const v = 11 * Math.sqrt(r.speed); go(r.lx, r.lz, v); r.y += r.ly * v * dt; if (near(1.3) && !r.hit) { r.hit = true; bump(2); out.fx.push('slam'); } if (r.y < .25) r.y = .25; if (r.mt > 1.1 || (r.y <= .25 && r.mt > .35)) { r.hit = false; r.turn += 3; to('go'); } }
    } else if (r.kind === 'digger') {
      if (r.mode === 'go') { look(); r.hide = 0; if (r.mt > .5) { circle(4, 8); shoot(); } if (r.mt > 4.2) { to('sink'); out.fx.push('dig'); } }
      else if (r.mode === 'sink') { r.hide = Math.min(1, r.mt / .6); if (r.mt > .6) to('under'); }
      else if (r.mode === 'under') { r.hide = 1; look(); if (d > .3) go(ux, uz, Math.min(r.pace, d / dt)); if ((d < .9 && r.mt > .7) || r.mt > 6) { to('wind'); out.fx.push('rumble'); } }
      // stopped under him, shaking the floor: time to jump clear
      else if (r.mode === 'wind') { if (r.mt > .85) { to('pop'); out.fx.push('burst'); if (d < 1.5 * r.size && b.y < 1.3) bump(2, 6.5); } }
      else { r.hide = Math.max(0, 1 - r.mt / .16); if (r.mt > .3) { to('go'); r.cd = .9; } }
    } else if (r.kind === 'shadow') {
      if (r.mode === 'go') { look(); r.hide = 0; circle(3, 7); shoot(); if (r.mt > 2.6) { to('fade'); out.fx.push('fade'); } }
      else if (r.mode === 'fade') { r.hide = Math.min(1, r.mt / .5); if (r.mt > .5) to('gone'); }
      else if (r.mode === 'gone') {
        r.hide = 1; if (r.mt > .9) {
          // out of a dark corner, or right behind him
          const f = AL_.facing(b.yaw); if (rnd() < .6) { r.x = b.x - f.x * 3.2; r.z = b.z - f.z * 3.2; } else { r.x = (rnd() < .5 ? -1 : 1) * (S - 2); r.z = (rnd() < .5 ? -1 : 1) * (S - 2); }
          to('eyes'); out.fx.push('eyes');
        }
      } else if (r.mode === 'eyes') { look(); r.hide = 1; if (r.mt > 1.1) to('come'); }
      else { look(); r.hide = Math.max(0, 1 - r.mt / .35); if (r.mt > .35) { r.cd = 0; if (d < 1.6) { bump(1); out.fx.push('slam'); } to('go'); } }
    }
    if (r.kind !== 'flyer' && r.kind !== 'digger') r.y = 0;
    // round the cover, not through it; a digger under the floor goes under it
    if (world.boxes?.length && r.mode !== 'under') { const p = { x: r.x, y: r.y, z: r.z, vx: 0, vy: 0, vz: 0, ground: false }; C.solid(p, world.boxes, { r: r.wide, tall: r.tall, step: 0 }); r.x = p.x; r.z = p.z; }
    r.x = clamp(r.x, -S, S); r.z = clamp(r.z, -S, S); r.hurt = Math.max(0, (r.hurt || 0) - dt * 4);
    return out;
  }
  // Hit. way: which way the blow was going. Returns { off: the parts knocked
  // off, block: true if the shield took it, broke: true if that finished it }
  function hit(r, dmg = 1, way = null) {
    if (hidden(r)) return { off: [] };
    if (r.guard > 0 && way) { const l = Math.hypot(way.x, way.z) || 1; if ((Math.sin(r.yaw) * -way.x + Math.cos(r.yaw) * -way.z) / l > .25) { r.guard = Math.max(0, r.guard - dmg); return { off: [], block: true, broke: r.guard === 0 }; } }
    r.wear += dmg; r.hurt = 1; const n = Math.floor(r.wear / r.armor); r.wear -= n * r.armor;
    return { off: n ? AL_.hitRobot(r, n) : [] };
  }
  const touches = (r, s) => !hidden(r) && AL_.touches(s, r.x, r.y, r.z, r.wide, r.tall);
  return { KINDS, IDS, GUNS, PAINTS, RANGE, MINE, MOST, plain, clean, tidy, design, make, squad, step, hit, touches, hidden, mid };
})();
if (typeof module === 'object') module.exports = FOES;
