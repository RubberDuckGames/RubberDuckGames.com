// Armor Lab rules (22 Dec): what a suit adds up to, how it moves, and what
// flies about the test hall. No drawing and no page here, so it runs under
// node too (tests/armor-lab/). Metres, seconds, kilograms, newtons.
//
// The realism Randi asked for ("like the movies have the hero building and
// designing his armor") lives in stats(): every plate weighs something, the
// jets have to beat the whole suit's weight to lift it, and lights, jets and
// weapons share the power the chest core makes. A heavy suit hops and falls
// back; trimming plates or adding jets is how a second and third suit come
// about.
const AL = (() => {
  const D = typeof AL_DATA !== 'undefined' ? AL_DATA : require('./data.js');
  const F = typeof FORGE !== 'undefined' ? FORGE : require('./forge.js');
  const M = typeof MAKE !== 'undefined' ? MAKE : require('./sets.js');
  const C = typeof COURSES !== 'undefined' ? COURSES : require('./courses.js');
  const G = 9.8;
  const BODY = 35;          // kg: the wearer, before any armor
  const STEP = 1 / 120;     // physics steps this long
  const MAXDT = 1 / 20;     // a frame never moves things more than this
  const HIT = 8;            // armor points one robot shot takes

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  // ---------- Suits ----------
  const PIECE_DEF = () => ({ shape: 'none', mat: 'steel', paint: 'none', wear: 'shiny', light: 'cyan' });
  function newSuit(n = 1) {
    const pieces = {};
    D.PIECES.forEach(p => { pieces[p.id] = PIECE_DEF(); });
    return { n, pieces, weapons: { right: 'none', left: 'none', mount: 'none' }, built: {}, made: {}, buddy: 'corgi', dog: { dhelm: 'none', dvest: 'none', dboots: 'none', dback: 'none', dgun: 'none' }, own: {} };
  }
  function styleSuit(style, n = 1) {
    const s = newSuit(n), st = D.STYLES[style];
    for (const p of D.PIECES) {
      const id = st.shapes[p.id];
      s.pieces[p.id] = { shape: id || 'none', mat: p.id === 'body' ? (style === 'knight' ? 'iron' : 'leather') : st.mat, paint: p.id === 'body' ? 'none' : st.paint, wear: 'shiny', light: st.light };
      // under layers are cloth, padding or mail, not the suit's plate metal
      if (p.id === 'body' && (id === 'fatigues' || id === 'bodysuit' || id === 'flightsuit' || id === 'gambeson')) s.pieces.body.paint = { knight: 'tan', soldier: 'olive', trooper: 'black', power: 'black' }[style] || 'none';
      if (p.id === 'body' && id === 'chainmail') s.pieces.body.mat = 'steel';
      // an emblem in the suit's own paint would vanish into it
      if (p.id === 'emblem') s.pieces.emblem.paint = st.paint === 'none' ? 'red' : 'white';
    }
    s.weapons = { right: 'none', left: 'none', mount: 'none', ...st.weapons };
    s.dog = { ...s.dog, ...(st.dog || {}) };
    // made parts all over, so every one can be opened and changed
    for (const p of D.PIECES) if (st.set && M.has(p.id)) { s.pieces[p.id].shape = 'custom'; s.pieces[p.id].custom = F.preset(st.set, p.id); if (st.soft?.includes(p.id)) s.pieces[p.id].mat = 'leather'; }   // cloth and hide, not plate
    // and made weapons, and the buddy in the same set
    const fin = o => ({ shape: 'custom', mat: st.mat === 'foam' ? 'foam' : st.mat, paint: st.paint, wear: 'shiny', light: st.light, ...o });
    if (st.arms) for (const h in st.arms) { s.weapons[h] = 'custom'; s.made['w-' + h] = fin({ custom: F.preset(st.arms[h], 'w-' + h) }); }
    if (st.set) s.pieces.crest.shape = s.pieces.belt.shape = 'none';
    return match(s);
  }
  // A suit from another browser (the arena, a sent suit), built up again from
  // only what a suit can have: known shapes and paints, sizes a suit could
  // be. Null if it isn't a suit at all.
  function cleanSuit(raw) {
    if (!raw || typeof raw !== 'object' || !raw.pieces || typeof raw.pieces !== 'object') return null;
    const s = newSuit(1), ids = l => l.map(x => x.id), has = (list, v, or) => list.includes(v) ? v : or, num = v => typeof v === 'number' && isFinite(v), own = (o, k) => o && typeof o === 'object' && Object.hasOwn(o, k) ? o[k] : undefined;
    const fin = x => ({ mat: has(ids(D.MATS), x?.mat, 'steel'), paint: has(ids(D.PAINTS), x?.paint, 'none'), wear: has(D.WEARS, x?.wear, 'shiny'), light: has(ids(D.LIGHTS), x?.light, 'cyan'), ...(D.BEATS.indexOf(x?.beat) > 0 ? { beat: x.beat } : {}) });   // (no beat is steady)
    const part = c => {
      try { c = F.clean(c && JSON.parse(JSON.stringify(c))); } catch (e) { return null; } if (!c) return null;
      for (const k of ['w', 'h', 'd']) c.base[k] = clamp(c.base[k], .004, 1); if (c.neck !== undefined && !num(c.neck)) delete c.neck;
      for (const p of c.parts) { p.s = p.s.map(v => clamp(v, .05, 12)); for (const k of ['t', 'lift', 'turn']) if (p[k] !== undefined && !num(p[k])) delete p[k]; if (num(p.t)) p.t = clamp(p.t, 0, 4); if (num(p.lift)) p.lift = clamp(p.lift, -.1, .1); if (p.fin) { const f = fin(p.fin); p.fin = Object.fromEntries(Object.keys(p.fin).filter(k => f[k]).map(k => [k, f[k]])); } if (p.role) p.role = has(['m', 't', 'g', 'l', 'd', 'o'], p.role, 'm'); }
      return c;
    };
    const made = id => { const m = own(raw.made, id), custom = m && part(m.custom); return custom ? { shape: 'custom', ...fin(m), custom } : null; };
    for (const p of D.PIECES) {
      const x = own(raw.pieces, p.id); if (!x) continue; const o = { ...fin(x), shape: x.shape === 'custom' ? 'custom' : D.shape(p.id, x.shape).id };
      if (o.shape === 'custom' && !(M.has(p.id) && (o.custom = part(x.custom)))) { o.shape = 'none'; delete o.custom; } s.pieces[p.id] = o;
    }
    for (const h of D.HANDS) {
      const v = own(raw.weapons, h), m = v === 'custom' && made('w-' + h);
      if (m) { s.weapons[h] = 'custom'; s.made['w-' + h] = m; } else if (D.weapon(v)?.hands.includes(h)) s.weapons[h] = v;
    }
    s.buddy = has([...D.BUDDIES, 'none'], raw.buddy, 'corgi');
    for (const p of D.DOG) { const v = own(raw.dog, p.id), m = v === 'custom' && made(p.id); if (m) { s.dog[p.id] = 'custom'; s.made[p.id] = m; } else s.dog[p.id] = has(p.shapes, v, 'none'); }
    s.own = raw.own && typeof raw.own === 'object' ? Object.fromEntries(Object.keys(LIKE).filter(k => own(raw.own, k) === true).map(k => [k, true])) : ownsNow(s);
    return match(s);
  }
  // ---------- The buddy matches ----------
  // Its armor is the suit's own, made over to fit (24 Dec, from a play-test:
  // "take on the look and feel of the armor that they have automatically").
  // suit.own says which pieces he has changed himself; those stay his. What's
  // made over isn't saved or sent, since the suit it comes from is.
  const LIKE = { dhelm: 'helmet', dvest: 'chest', dboots: 'shin', dback: 'back' }, readyMade = new Map(), over = new WeakMap();
  const FIN = ['mat', 'paint', 'wear', 'light', 'beat'];
  function fitted(pid, src) {
    const c = JSON.parse(JSON.stringify(src));
    // the rest are the same shells as the suit's; a chest goes round its body,
    // half the size, with the front of it along its back
    if (pid === 'dvest') {
      const k = .5; c.base = { ...JSON.parse(JSON.stringify(M.dvest.base)), ...(src.base.p >= 6 ? { p: src.base.p } : {}) };
      c.parts = c.parts.filter(p => p.k !== 'skirt'); if (c.clay) c.clay = c.clay.map(v => Math.round(v * k));
      for (const p of c.parts) { p.s = p.s.map(v => v * k); p.t *= F.isDrawn(p) ? .7 : k; p.lift = (p.lift || 0) * k; }
    }
    c.rev = src.rev || 0; Object.defineProperty(c, 'toJSON', { value: () => undefined, configurable: true }); return c;
  }
  function match(suit) {
    suit.own = suit.own || ownsNow(suit); suit.made = suit.made || {};
    for (const pid in LIKE) {
      if (suit.own[pid]) continue; const id = LIKE[pid], pc = suit.pieces[id];
      if (!pc || pc.shape === 'none') { suit.dog[pid] = 'none'; delete suit.made[pid]; continue; }
      let src = pc.shape === 'custom' && pc.custom;
      if (!src) { const set = M.opensAs(id, pc.shape, D.shape(id, pc.shape).style), key = id + set; if (!readyMade.has(key)) readyMade.set(key, F.preset(set, id)); src = readyMade.get(key); }
      let q = over.get(src); if (!q) over.set(src, q = {}); const key = (src.rev || 0) + '|' + src.parts.length;
      if (q[pid]?.key !== key || q[pid].c.rev !== (src.rev || 0) || !q[pid].c.toJSON) q[pid] = { key, c: fitted(pid, src) };
      suit.dog[pid] = 'custom'; suit.made[pid] = { shape: 'custom', custom: q[pid].c }; for (const k of FIN) if (pc[k] !== undefined) suit.made[pid][k] = pc[k];
    }
    return suit;
  }
  // he's about to change one: it's a design of its own from here
  function unfit(suit, pid) { const m = suit.made?.[pid]; if (m?.custom?.toJSON) { m.custom = JSON.parse(JSON.stringify({ ...m.custom })); } return m; }
  const keep = (suit, pid) => { if (LIKE[pid]) { unfit(suit, pid); (suit.own = suit.own || {})[pid] = true; } };
  const rematch = suit => { suit.own = {}; return match(suit); }, matches = suit => !Object.keys(LIKE).some(k => suit.own?.[k]);
  // A suit from before this: ready-made buddy pieces nobody touched follow the
  // suit now, and anything changed, picked or taken off stays as it is.
  function ownsNow(suit) {
    const same = (m, f) => ['mat', 'paint', 'light'].every(k => m[k] === f[k]), own = {};
    for (const pid in LIKE) { const m = suit.made?.[pid]; if (suit.dog?.[pid] === 'custom' && m?.custom && !m.custom.rev && ([suit.pieces.chest, suit.pieces[LIKE[pid]], ...Object.values(D.STYLES)].some(f => f && same(m, f)))) continue; own[pid] = true; }
    return own;
  }

  // ---------- The buddy helps ----------
  // Its weapon fires by itself at whoever's nearest, slower and softer than
  // his own: at most PET.most barrels, PET.slow times as long between shots and
  // PET.even seconds a shot however many it has, never more than 1 a hit. It
  // can't be hurt.
  const PET = { reach: 11, close: 3.6, slow: 2.4, even: 1.2, most: 4 };
  function petArm(suit) {
    const m = suit.buddy !== 'none' && suit.dog?.dgun === 'custom' && suit.made?.dgun; if (!m?.custom) return null;
    const c = m.custom, front = g => M.ahead(c, g.dir)[2], guns = F.arm(c).guns.sort((a, b) => front(b) - front(a)).slice(0, PET.most);
    return guns.length ? { guns, c, cd: guns.map((g, i) => .6 + i * PET.even) } : null;
  }
  // what the weapon bench says about it: the buddy's own pace
  function petTally(c) { const m = petArm({ buddy: 'corgi', dog: { dgun: 'custom' }, made: { dgun: { custom: c } } }), n = m ? m.guns.length : 0, rate = m ? m.guns.reduce((q, g) => q + 1 / Math.max(g.gun.every * PET.slow, n * PET.even), 0) : 0; return { power: rate, rate }; }
  // list: [{ x, y, z }], the middles of what it may shoot at. Returns volley's
  // shots and clouds, or null.
  function petFire(m, d, list, boxes, dt, rnd = Math.random) {
    d.face = undefined; if (!m) return null; m.cd = m.cd.map(k => Math.max(0, k - dt));
    const gas = m.guns.every(g => g.gun.gas); let best = gas ? PET.close : PET.reach, aim = null; const eye = { x: d.x, y: d.y + .75, z: d.z };
    for (const p of list) { const r = Math.hypot(p.x - d.x, p.z - d.z); if (r < best && r > .4 && !(boxes?.length && C.cut(eye, p, boxes) !== null)) { best = r; aim = p; } }
    if (!aim) return null; d.face = Math.atan2(aim.x - d.x, aim.z - d.z);
    if (Math.cos(d.face - d.yaw) < .93 || m.cd.every(k => k > 0)) return null;
    const was = m.cd.slice(), v = volley(m, 'dgun', { x: d.x, y: d.y, z: d.z, yaw: d.yaw, vx: 0, vy: 0, vz: 0, ground: true }, { kg: 60 }, aim, rnd);
    m.cd = m.cd.map((k, i) => was[i] > 0 ? k : Math.max(k * PET.slow, m.guns.length * PET.even));
    for (const s of v.shots) { s.dmg = 1; s.big *= .7; s.pet = true; } for (const g of v.gas) { g.r *= .75; g.dmg = 1; } return v;
  }
  const canAdd = suits => suits.length < 6;
  // A skin repaints every piece that's on and adds its own few; nothing he
  // picked is taken off, except a back piece is only added where there's
  // none.
  function skin(suit, id) {
    const k = D.SKINS[id];
    for (const p of D.PIECES) {
      const pc = suit.pieces[p.id];
      if (k.add[p.id]) pc.shape = k.add[p.id];
      if (p.id === 'back' && k.backIfNone && pc.shape === 'none') pc.shape = k.backIfNone;
      if (pc.shape === 'none') continue;
      pc.paint = p.id === 'emblem' ? k.emblemPaint : k.paint;
      pc.light = k.light;
    }
    for (const m of Object.values(suit.made || {})) { m.paint = k.paint; m.light = k.light; }
    return suit;
  }
  // the buddy flies with any jet or wing on it
  const dogFlies = suit => suit.buddy !== 'none' && !!suit.dog && Object.entries(suit.dog).some(([k, v]) => { if (v !== 'custom') return D.DOG_FLIES.includes(v); const m = suit.made?.[k]; if (!m) return false; const w = F.weigh(m.custom, m, D.mat); return w.thrust > 0 || w.glide; });

  // What the whole suit adds up to.
  function stats(suit) {
    let kg = BODY, armor = 0, thrust = 0, supply = 0, draw = 0, glide = false, plane = false, lights = 0;
    for (const p of D.PIECES) {
      const pc = suit.pieces[p.id]; if (!pc) continue;
      // a part he made: weighed piece by piece
      if (pc.shape === 'custom' && pc.custom) {
        const w = F.weigh(pc.custom, pc, D.mat), k = p.side ? 2 : 1;
        kg += w.kg * k; armor += w.armor * k; draw += w.draw * k; supply += w.supply * k; thrust += w.thrust * k; if (w.glide) glide = true; if (w.plane) plane = true; if (w.draw || w.supply) lights += k;
        continue;
      }
      const sh = D.shape(p.id, pc.shape); if (sh.id === 'none') continue;
      const m = D.mat(pc.mat), k = p.side ? 2 : 1;
      kg += sh.kg * m.kg * k; armor += sh.armor * m.armor * k;
      thrust += (sh.thrust || 0) * k; supply += (sh.supply || 0) * k; draw += (sh.draw || 0) * k;
      if (sh.glide) glide = true;
      if (sh.lights) lights += k;
    }
    let shield = 0;
    for (const h of D.HANDS) {
      const made = suit.weapons?.[h] === 'custom' && suit.made?.['w-' + h];
      if (made) {
        const w = F.weigh(made.custom, made, D.mat), a = F.arm(made.custom);
        kg += w.kg; draw += w.draw; supply += w.supply; thrust += w.thrust; if (w.glide) glide = true; if (w.plane) plane = true;
        if (h === 'left' && a.shield) shield = a.shield;
        continue;
      }
      const w = D.weapon(suit.weapons?.[h]); if (!w) continue;
      kg += w.kg; draw += w.draw || 0;
      if (w.kind === 'shield' && h === 'left') shield = w.armor;
    }
    // Short of power, everything runs at the share there is: jets push
    // less and lights dim. A suit that draws nothing runs at full.
    const power = draw > 0 ? Math.min(1, supply / draw) : 1;
    const weight = kg * G, push = thrust * power;
    const lift = push / weight;
    return {
      kg, armor, thrust, push, supply, draw, power, lift, glide, plane, shield, lights,
      canFly: lift > 1, hp: 40 + armor,
      speed: 4.6 * clamp(1.25 - kg / 120, .35, 1),
      jumpV: clamp(7 - kg / 25, 2.5, 6),
    };
  }

  // ---------- The suit in the test hall ----------
  // b: { x, y, z, vx, vy, vz, yaw, ground, hp, t }
  // input: { mx, mz } where to go (-1..1, on the ground plane), jump (held),
  // jumpHit (pressed this frame). world: { size, top }.
  function newBody(st) { return { x: 0, y: 0, z: 6, vx: 0, vy: 0, vz: 0, yaw: Math.PI, ground: true, hp: st.hp, t: 0, jets: 0, wob: 0, gliding: false }; }
  function stepBody(b, input, st, dt, world) {
    const ev = [];
    dt = Math.min(dt, MAXDT);
    let left = dt;
    while (left > 1e-9) {
      const h = Math.min(STEP, left); left -= h; b.t += h;
      const fly = input.jump && st.thrust > 0;
      // walking turns the suit to face where it goes
      const want = Math.hypot(input.mx, input.mz);
      if (want > .1) { const ty = Math.atan2(input.mx, input.mz); let d = ty - b.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); b.yaw += d * Math.min(1, h * 10); }
      const k = b.ground ? 12 : fly ? 3 : 1.5;
      const sp = st.speed * (st.plane && !b.ground ? 1.9 : 1);   // plane wings: in the air he goes like one
      b.vx += (input.mx * sp - b.vx) * Math.min(1, h * k);
      b.vz += (input.mz * sp - b.vz) * Math.min(1, h * k);
      if (b.ground && input.jumpHit) { b.vy = st.jumpV; b.ground = false; input.jumpHit = false; ev.push('jump'); }
      // the jets: thrust over mass, against gravity
      let ay = -G;
      b.jets = fly ? 1 : 0;
      if (fly) {
        ay += st.push / st.kg;
        // the jets climb no faster than the lift allows: a suit that only
        // just lifts creeps up, a light one shoots up. Without a top speed
        // the power suit (lift 2.5) hit the ceiling in under two seconds.
        const climb = 1.5 + 2.5 * clamp(st.lift - 1, 0, 1);
        if (b.vy >= climb) ay = Math.min(ay, (climb - b.vy) / h);
      } else if (!b.ground && st.canFly && st.push > 0) {
        // let go in the air, a suit that can fly sinks gently on its jets
        // instead of dropping like a stone (a hover, so it can be steered)
        const want = -1.6;
        ay = clamp((want - b.vy) * 3, -G, st.push / st.kg - G);
        b.jets = ay > -G + .5 ? .5 : 0;
      }
      b.gliding = !b.ground && input.jump && st.glide && b.vy < 0;
      if (b.gliding) ay += Math.min(G * .85, -b.vy * 4);
      if (!b.ground || ay > 0) { b.vy += ay * h; b.ground = false; }
      if (fly && ay > 0 && !b.ground) b.vy = Math.min(b.vy, Math.max(1.5 + 2.5 * clamp(st.lift - 1, 0, 1), b.vy - ay * h));   // no overshooting that top speed
      if (!b.ground) b.vy *= Math.exp(-.35 * h);   // air drag
      // a suit that only just lifts fights its own weight: it wobbles
      b.wob = fly && !b.ground ? clamp(1.4 - st.lift, 0, .4) : 0;
      b.x += b.vx * h; b.y += b.vy * h; b.z += b.vz * h;
      if (b.y <= 0) {
        if (!b.ground && b.vy < -9) ev.push('thud');
        else if (!b.ground && b.vy < -1) ev.push('land');
        b.y = 0; b.vy = 0; b.ground = true;
      }
      if (world.boxes?.length) C.solid(b, world.boxes, undefined, ev);
      if (world.top && b.y > world.top) { b.y = world.top; b.vy = Math.min(0, b.vy); }
      const s = world.size;
      if (Math.abs(b.x) > s) { b.x = clamp(b.x, -s, s); b.vx = 0; }
      if (Math.abs(b.z) > s) { b.z = clamp(b.z, -s, s); b.vz = 0; }
    }
    return ev;
  }

  // A buddy (d: { x, y, z, yaw, how }) keeps beside its suit, a little behind
  // on its right. With jets or wings it flies up alongside.
  function follow(d, b, flies, dt, world) {
    const f = facing(b.yaw), gx = b.x - f.x * 1.1 - f.z * .9, gz = b.z - f.z * 1.1 + f.x * .9, dx = gx - d.x, dz = gz - d.z, dist = Math.hypot(dx, dz), sp = Math.min(dist * 3, 7);
    if (dist > .05) { d.x += dx / dist * sp * dt; d.z += dz / dist * sp * dt; }
    let q = (d.face ?? (dist > .3 ? Math.atan2(dx, dz) : b.yaw)) - d.yaw; q = Math.atan2(Math.sin(q), Math.cos(q)); d.yaw += q * Math.min(1, dt * 8);
    d.y += ((flies || b.ground ? Math.max(0, b.y) : 0) - d.y) * Math.min(1, dt * (flies ? 3 : 7));
    d.how = d.y > .2 && flies && !b.ground ? 'fly' : dist > .3 ? 'run' : 'stand';
    // round the cover; left behind it, it finds its own way back to him
    if (world.boxes?.length) { const p = { x: d.x, y: d.y, z: d.z, vx: 0, vy: 0, vz: 0, ground: false }; C.solid(p, world.boxes, { r: .3, tall: .7, step: 0 }); d.x = p.x; d.z = p.z; if (Math.hypot(b.x - d.x, b.z - d.z) > 6) { d.x = b.x; d.z = b.z; d.y = b.y; } }
    d.x = clamp(d.x, -world.size, world.size); d.z = clamp(d.z, -world.size, world.size);
  }

  // ---------- Loose things ----------
  // A knocked-off robot piece or a falling target: a ball of radius r that
  // tumbles. It bumps the floor and the walls only; nothing stacks (Randi
  // picked our own simple physics over a library, 22 Dec).
  function loose(x, y, z, vx, vy, vz, r = .25) {
    return { x, y, z, vx, vy, vz, r, rx: 0, ry: 0, rz: 0, wx: (Math.random() - .5) * 12, wy: (Math.random() - .5) * 8, wz: (Math.random() - .5) * 12, still: 0 };
  }
  function stepLoose(o, dt, world) {
    dt = Math.min(dt, MAXDT);
    let left = dt;
    while (left > 1e-9) {
      const h = Math.min(STEP, left); left -= h;
      if (o.still > .5) return;
      o.vy -= G * h;
      o.x += o.vx * h; o.y += o.vy * h; o.z += o.vz * h;
      o.rx += o.wx * h; o.ry += o.wy * h; o.rz += o.wz * h;
      if (o.y <= o.r) {
        o.y = o.r;
        if (o.vy < 0) o.vy = -o.vy * .35;
        if (o.vy < .6) o.vy = 0;
        o.vx *= Math.exp(-6 * h); o.vz *= Math.exp(-6 * h);
        o.wx *= Math.exp(-5 * h); o.wy *= Math.exp(-5 * h); o.wz *= Math.exp(-5 * h);
      }
      const s = world.size;
      if (Math.abs(o.x) > s) { o.x = clamp(o.x, -s, s); o.vx = -o.vx * .5; }
      if (Math.abs(o.z) > s) { o.z = clamp(o.z, -s, s); o.vz = -o.vz * .5; }
      const moving = Math.hypot(o.vx, o.vy, o.vz) > .08 || o.y > o.r + .001;
      o.still = moving ? 0 : o.still + h;
      if (!moving && o.still > .5) { o.vx = o.vy = o.vz = 0; o.wx = o.wy = o.wz = 0; }
    }
  }

  // ---------- Shots ----------
  // { x, y, z, vx, vy, vz, grav, from: 'me' | 'bot', dmg, life, r }
  function shot(x, y, z, vx, vy, vz, o = {}) { return { x, y, z, vx, vy, vz, grav: 0, from: 'me', dmg: 1, life: 4, r: .12, ...o }; }
  function stepShot(s, dt, world) {
    dt = Math.min(dt, MAXDT);
    s.vy -= G * s.grav * dt;
    const a = { x: s.x, y: s.y, z: s.z };
    s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt;
    s.life -= dt;
    // cover stops it; a bomb bursts there
    if (world.boxes?.length) { const k = C.cut(a, s, world.boxes); if (k !== null) { s.x = a.x + (s.x - a.x) * k; s.y = Math.max(.05, a.y + (s.y - a.y) * k); s.z = a.z + (s.z - a.z) * k; s.dead = true; s.wall = true; if (s.lob) s.floor = true; return; } }
    if (s.y <= 0) { s.y = 0; s.dead = true; s.floor = true; }
    if (Math.abs(s.x) > world.size + 1 || Math.abs(s.z) > world.size + 1 || s.life <= 0) s.dead = true;
  }
  // a shot inside the suit's body (a capsule 1.8 m tall), or a robot's
  const touches = (s, x, y, z, r = .45, tall = 1.8) => s.y >= y - .1 && s.y <= y + tall && Math.hypot(s.x - x, s.z - z) <= r + s.r;
  const facing = yaw => ({ x: Math.sin(yaw), z: Math.cos(yaw) });

  // A shot reaching the suit. With the shield up and the shot coming from
  // in front, it bounces back where it came from and is the suit's now (the
  // middle kid tester's side of it: good defense wins too). Otherwise armor
  // takes the hit.
  function hitSuit(b, st, s, shieldUp) {
    const f = facing(b.yaw), l = Math.hypot(s.vx, s.vz) || 1;
    const front = (f.x * -s.vx + f.z * -s.vz) / l > .4;
    if (shieldUp && st.shield > 0 && front) {
      s.vx = -s.vx * .9; s.vz = -s.vz * .9; s.vy = Math.abs(s.vy) * .3 + .5;
      s.from = 'me'; s.life = 3; s.bounced = true;
      return 'block';
    }
    b.hp = Math.max(0, b.hp - HIT * s.dmg);
    s.dead = true;
    return 'hit';
  }

  // ---------- Where it hit, and how that part holds up ----------
  // Randi, 23 Dec: "so we can see how they hold up and how to make them
  // better?" Until then a hit took the same wherever it landed, so moving
  // armor about changed nothing. Now each part of the body has its own: as
  // much as a usual steel suit has there (USUAL, measured on the ready-made
  // ones) takes a hit at its plain size, bare takes half as much again, and
  // heavy armor brings it down, to six tenths at most.
  const REGION = { head: ['helmet', 'hood', 'crest'], chest: ['chest', 'body', 'belt', 'emblem', 'shoulders'], back: ['back'], arms: ['upper', 'elbow', 'forearm', 'gloves'], legs: ['thigh', 'knee', 'shin', 'boots'] };
  const USUAL = { head: 23, chest: 50, back: 15, arms: 23, legs: 38 };
  const partArmor = (pid, x) => !x ? 0 : x.shape === 'custom' ? x.custom ? F.weigh(x.custom, x, D.mat).armor : 0 : (D.shape(pid, x.shape).armor || 0) * D.mat(x.mat).armor;
  function regions(suit) { const o = {}; for (const r in REGION) { const armor = REGION[r].reduce((n, p) => n + partArmor(p, suit.pieces[p]), 0); o[r] = { armor, take: clamp(1.5 - .5 * armor / USUAL[r], .6, 1.5) }; } return o; }
  // at: { x, y, z } where it landed; way: { x, z } which way it was going
  function whereHit(b, at, way) {
    const f = facing(b.yaw), h = at.y - b.y, side = (at.x - b.x) * f.z - (at.z - b.z) * f.x, l = way ? Math.hypot(way.x, way.z) || 1 : 1;
    if (h > 1.45) return 'head'; if (h < .85) return 'legs'; if (way && (f.x * way.x + f.z * way.z) / l > .5) return 'back'; return Math.abs(side) > .24 ? 'arms' : 'chest';
  }

  // ---------- The practice robot ----------
  // It loses a piece a hit: its arms first, so knocking them off stops it
  // shooting; then its head, legs and body, and it falls apart.
  const ROBOT_PARTS = ['armL', 'armR', 'head', 'legL', 'legR', 'chest'];
  function robot(level = 1, x = 0, z = -9) {
    return { x, y: 0, z, yaw: 0, level, parts: ROBOT_PARTS.slice(), down: false, cd: 2, t: 0,
      speed: .8 + .25 * level, every: Math.max(.8, 2.6 - .3 * level), shotSpeed: 8 + 1.5 * level };
  }
  function stepRobot(r, b, dt, world) {
    if (r.down) return null;
    dt = Math.min(dt, MAXDT); r.t += dt;
    const dx = b.x - r.x, dz = b.z - r.z, d = Math.hypot(dx, dz) || 1;
    r.yaw = Math.atan2(dx, dz);
    const legs = r.parts.includes('legL') || r.parts.includes('legR');
    if (legs) {
      const toward = d > 9 ? 1 : d < 5 ? -1 : 0, side = Math.sin(r.t * .7) * .6;
      r.x += (dx / d * toward + dz / d * side) * r.speed * dt;
      r.z += (dz / d * toward - dx / d * side) * r.speed * dt;
      const s = world.size - .5;
      r.x = clamp(r.x, -s, s); r.z = clamp(r.z, -s, s);
    }
    r.cd -= dt;
    if (r.cd > 0 || !(r.parts.includes('armL') || r.parts.includes('armR'))) return null;
    r.cd = r.every;
    // aimed at the middle of the suit, lobbed a little to make the arc
    const sp = r.shotSpeed, tt = d / sp, ty = b.y + 1.1 - 1.4, g = .15;
    return shot(r.x + dx / d * .6, 1.4, r.z + dz / d * .6, dx / d * sp, ty / tt + G * g * tt / 2, dz / d * sp, { from: 'bot', grav: g, r: .16, life: 5 });
  }
  function hitRobot(r, dmg = 1) {
    if (r.down) return [];
    const off = r.parts.splice(0, Math.max(1, dmg));
    if (!r.parts.length) r.down = true;
    return off;
  }

  // A gun's kick shoves him the other way: dir is where it fired (in the
  // hall), push how hard in newton seconds. Heavier suits move less, feet on
  // the floor grip some, and firing straight down lifts him.
  // KICK: at its real size (1) a mortar moved him 3 cm, which nobody would
  // see; at 6 it's a step back, and a mortar pointed at the floor is a hop.
  const KICK = 6;
  function kick(b, st, dir, push) {
    const v = push * KICK / st.kg, grip = b.ground ? .8 : 1.6;
    b.vx -= dir[0] * v * grip; b.vz -= dir[2] * v * grip;
    const up = -dir[1] * v * 1.6; if (up > 0 && (up > 1 || !b.ground)) { b.vy = Math.min(7, b.vy + up); b.ground = false; }
  }

  // ---------- A made weapon's volley ----------
  // Every barrel fires the way it points, each at its own pace, and kicks him
  // the other way; only the ones pointing ahead are helped onto aim ({ x, y,
  // z } or null). m: { guns, c, cd } (FORGE.arm, its design, what's still
  // reloading). The test hall and the arena both fire with this. Returns the
  // shots, the clouds of a fart horn and the whole volley's kick, already
  // given to b.
  function volley(m, hand, b, st, aim, rnd = Math.random) {
    const S_ = Math.sin(b.yaw), C_ = Math.cos(b.yaw), turn = v => [v[0] * C_ + v[2] * S_, v[1], v[2] * C_ - v[0] * S_], out = { shots: [], gas: [] }, shove = [0, 0, 0], o = M.HOLD[hand];
    m.guns.forEach((g, i) => {
      if (m.cd[i] > 0) return; const Q = g.gun; m.cd[i] = Q.every * (.9 + rnd() * .2);
      const l = M.ahead(m.c, g.at), p = turn([o[0] + l[0], o[1] + l[1], o[2] + l[2]]), from = [b.x + p[0], Math.max(.1, b.y + p[1]), b.z + p[2]], ld = M.ahead(m.c, g.dir), d = turn(ld);
      if (Q.gas) { out.gas.push({ x: from[0] + d[0] * Q.range, z: from[2] + d[2] * Q.range, r: Q.radius * Math.min(1.6, g.big), dmg: Q.dmg }); d.forEach((k, n) => { shove[n] += k * Q.kick * g.big; }); return; }
      let v = d.map(k => k * Q.speed); if (Q.lob && ld[2] > .7) v[1] += Q.speed * .4;
      if (aim && ld[2] > .85) { const w = [aim.x - from[0], aim.y - from[1], aim.z - from[2]], tt = Math.hypot(w[0], w[2]) / Q.speed; v = [w[0] / tt, w[1] / tt + G * Q.grav * tt / 2, w[2] / tt]; }
      out.shots.push(shot(...from, ...v, { from: 'me', dmg: Q.dmg + (g.big > 1.4 ? 1 : 0), grav: Q.grav, look: Q.look, lob: !!Q.lob, big: Math.max(.6, g.big), r: .12 * Math.max(1, g.big), life: m.guns.length > 8 ? 1.4 : 3 }));
      d.forEach((k, n) => { shove[n] += k * Q.kick * g.big * g.big; });
    });
    if (shove.some(k => k)) kick(b, st, shove, 1); return out;
  }
  // who to help him hit: the nearest of list ({ x, y, z }) in front of him
  function aimAt(b, list, boxes) {
    const f = facing(b.yaw); let best = 30, aim = null;
    for (const p of list) { const dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz); if (d < 1 || d >= best || (f.x * dx + f.z * dz) / d < .82) continue; if (boxes?.length && C.cut({ x: b.x, y: b.y + 1.3, z: b.z }, p, boxes) !== null) continue; best = d; aim = p; }
    return aim;
  }

  // A swing: which of targets ({ x, y, z, r }) are in reach, in front.
  function melee(b, w, targets) {
    const f = facing(b.yaw), out = [];
    targets.forEach((t, i) => {
      const dx = t.x - b.x, dz = t.z - b.z, d = Math.hypot(dx, dz);
      if (d > w.reach + (t.r || 0) || Math.abs((t.y || 0) - b.y) > 2.2) return;
      if (d < .3 || (f.x * dx + f.z * dz) / d > .3) out.push(i);
    });
    return out;
  }

  return { G, BODY, HIT, ROBOT_PARTS, newSuit, styleSuit, cleanSuit, match, rematch, matches, keep, unfit, petArm, petFire, petTally, PET, canAdd, skin, dogFlies, stats, newBody, stepBody, follow, loose, stepLoose, shot, stepShot, touches, hitSuit, robot, stepRobot, hitRobot, melee, kick, volley, aimAt, facing, clamp, regions, whereHit, REGION };
})();
if (typeof module === 'object') module.exports = AL;
