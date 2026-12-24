// Steam Line's trains in 3D: where each engine and car stands on its rails,
// how it's drawn (in full close to, simply from far off), the steam, and the
// view when you hop in.
//
// Lengths are the models' own, in map pixels (16 to a square of 7.2 m), so
// the rules, which measure in those, know how long a train really is. His
// trains come out 54% as long against the squares as on the flat map. Ours
// were drawn to fill one square there, a third the size of his, and stay
// about as long as they were.
import * as T3 from 'three';
import { U, wx, wz } from './place3d.js';
import { bigBoy, hisCar, LIGHT, CAR_LONG } from './bigboy3d.js';

const PXM = 16 / U, V = (x = 0, y = 0, z = 0) => new T3.Vector3(x, y, z), HIS3 = ['brown', 'red', 'blue'], mix = (a, b, k) => a + (b - a) * k, ease = k => k * k * (3 - 2 * k);
const HISM = .034 / .14, OURS = .5;   // metres to a flat map's pixel: his engines, and ours
const LOADS = { coal: '#1c1d20', logs: '#9a6a3a', grain: '#e8c65a', goods: '#c9a878', stone: '#b9b5ac', fish: '#8fb0c4', people: '#3a6fd0', mail: '#d0453a', crane: '#f2c230' };
const isBoy = tr => tr.kind === 'bigboy';
// each vehicle front first: { what, long } in metres, as placeVehicles lists them
function parts(tr) {
  const E = ENGINES[tr.kind], his = !!E.parts, l = [{ eng: true, long: isBoy(tr) ? 20.3 : E.len * (his ? HISM : OURS) }, ...tenders(tr).map(p => ({ tender: true, long: isBoy(tr) ? 6.6 : p[1] * HISM })), ...realCars(tr).map((c, n) => ({ car: c, kind: his ? HIS3[n % 3] : null, long: his ? CAR_LONG[HIS3[n % 3]] : CAR * OURS }))];
  return tr.rev ? l.reverse() : l;
}

export function makeTrains(scene, land, track, q) {
  const root = new T3.Group(); scene.add(root);
  const lens = tr => parts(tr).map(p => p.long * PXM);

  // ---------- From far off: one draw for all the same ----------
  const paint = new T3.MeshLambertMaterial({ vertexColors: true }), bins = new Map(), M4 = new T3.Matrix4(), QT = new T3.Quaternion(), UP = V(0, 1, 0), ONE = V(1, 1, 1), P0 = V(), white = new T3.Color('#fff'), tint = new T3.Color();
  function put(key, make, x, y, z, ry, color) {
    let b = bins.get(key); if (!b) bins.set(key, b = { geo: make(), n: 0, cap: 0, mesh: null });
    if (b.n >= b.cap) { const cap = Math.max(12, b.cap * 2), m = new T3.InstancedMesh(b.geo, paint, cap); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(cap * 3).fill(1), 3); if (b.mesh) { m.instanceMatrix.array.set(b.mesh.instanceMatrix.array); m.instanceColor.array.set(b.mesh.instanceColor.array); root.remove(b.mesh); b.mesh.dispose(); } root.add(m); b.mesh = m; b.cap = cap; }
    M4.compose(P0.set(x, y, z), QT.setFromAxisAngle(UP, ry), ONE); b.mesh.setMatrixAt(b.n, M4); if (color) b.mesh.setColorAt(b.n, tint.set(color)); b.n++;
  }

  // ---------- Close to: whole engines and cars, a few kept to hand ----------
  const pool = { boy: [], brown: [], red: [], blue: [] }, used = { boy: 0, brown: 0, red: 0, blue: 0 };
  function full(kind) { const i = used[kind]++; if (!pool[kind][i]) { const m = kind === 'boy' ? bigBoy() : hisCar(kind); m.all = kind === 'boy' ? [m.engine, ...m.sets, m.tender] : [m.body]; root.add(...m.all); pool[kind][i] = m; } return pool[kind][i]; }

  // ---------- Standing on the rails ----------
  // Two points a vehicle rides on; what it faces is the line between them.
  // When the way ahead turns out different (a switch thrown at the last
  // moment) the points move, and `slip` carries the difference away in .4 s.
  const state = new WeakMap();
  function stand(tr, st, key, mid, reach, dt) {
    const a = track.spot(tr, Math.max(0, (mid - reach) * PXM)), b = track.spot(tr, (mid + reach) * PXM), was = st.at.get(key), k = tr.ahead3.key; let s = was ? was.s : [0, 0, 0, 0];
    if (was && was.k !== k && !st.turned) { const d = [was.a[0] - a[0], was.a[1] - a[1], was.b[0] - b[0], was.b[1] - b[1]]; for (const j of [0, 2]) if (Math.hypot(d[j], d[j + 1]) < 9 && Math.hypot(d[j], d[j + 1]) > .02) { const l = Math.hypot(d[j], d[j + 1]), over = Math.max(0, 1 - tr.v * U * dt / l); s[j] = d[j] * over; s[j + 1] = d[j + 1] * over; } }
    const fade = Math.exp(-dt * 7); s = s.map(v => Math.abs(v) < .003 ? 0 : v * fade);
    const A = [a[0] + s[0], a[1] + s[1]], B = [b[0] + s[2], b[1] + s[3]]; st.at.set(key, { a: A, b: B, s, k });
    return { x: (A[0] + B[0]) / 2, z: (A[1] + B[1]) / 2, ry: Math.atan2(-(A[1] - B[1]), A[0] - B[0]), tile: b[2], front: a[2] };
  }
  const seat = (g, p, back) => { g.position.set(p.x, 0, p.z); g.rotation.y = p.ry + (back ? Math.PI : 0); g.visible = true; };

  let bodies = [], eyeAt = V();
  function update(now, dt) {
    for (const b of bins.values()) b.n = 0; for (const k in used) used[k] = 0; bodies = []; let near = q.full ? 3 : 1;
    if (G) {
      const order = [...G.trains]; if (order.length > 1) order.sort((a, b) => (state.get(a)?.far ?? 1e9) - (state.get(b)?.far ?? 1e9));
      for (const tr of order) {
        let st = state.get(tr); if (!st) state.set(tr, st = { at: new Map(), far: 1e9, run: 0, puff: 0, rev: tr.rev }); st.turned = st.rev !== tr.rev || !track.line; st.rev = tr.rev; if (st.turned) st.at.clear(); track.ahead(tr);
        const list = parts(tr), dir = tr.rev ? -1 : 1; st.run += tr.v * U * dt * dir; let off = 0; const E = ENGINES[tr.kind], close = (st.far < 95 && near > 0 || tr.driven); if (close) near--;
        const boy = isBoy(tr) && close ? full('boy') : null; if (boy) for (const g of boy.all) g.visible = false; const eng = list.findIndex(p => p.eng), who = { tr, at: [] }; bodies.push(who);
        list.forEach((p, i) => {
          const mid = off + p.long / 2, at = stand(tr, st, i, mid, p.long * .31, dt); off += p.long + GAP / PXM; at.y = 1.8; at.p = p; who.at.push(at);
          const hid = tunnel(TER[at.tile]) && tunnel(TER[at.front]) || G.sheds.includes(at.tile), back = tr.rev; if (hid) { at.hid = true; return; }
          const fine = close && Math.abs(i - eng) <= (tenders(tr).length ? 3 : 2) && p.long;
          if (boy && p.eng) { const m = boy; seat(m.engine, at, back); m.sets.forEach((s, n) => { const f = s.userData.mid, u = back ? mid + f : mid - f, r = n === 2 ? .6 : 2; seat(s, stand(tr, st, 'w' + n, u, r, dt), back); }); m.turn(st.run); }
          else if (boy && p.tender) { seat(boy.tender, at, back); boy.turn(st.run); }
          else if (p.kind && fine) { const m = full(p.kind); seat(m.body, at, back); m.turn(st.run); }
          else { const ry = at.ry + (back ? Math.PI : 0), col = tr.broken && p.eng ? '#8a8078' : null;
            if (p.eng) { if (isBoy(tr)) put('boy', LIGHT.boy, at.x, 0, at.z, ry, col || '#ffffff'); else { const h = E.his || {}; put('e' + tr.kind, () => LIGHT.plain(p.long, h.body || (h.deco ? '#8d8f92' : E.boiler), h.rear || (h.deco ? '#a5a7aa' : E.cab), h.nose || '#3a3a40', E.horse), at.x, 0, at.z, ry, col || '#ffffff'); } }
            else if (p.tender) isBoy(tr) ? put('boyT', LIGHT.boyTender, at.x, 0, at.z, ry) : put('t' + tr.kind + Math.round(p.long * 10), () => LIGHT.tender(p.long, '#a5a7aa'), at.x, 0, at.z, ry);
            else p.kind ? put('c' + p.kind, () => LIGHT.car(p.kind), at.x, 0, at.z, ry) : put('wagon', () => LIGHT.wagon(p.long), at.x, 0, at.z, ry); }
          if (p.car && (p.car.load || p.car.k === 'crane')) put(p.kind ? 'lh' + p.kind : 'lw', () => LIGHT.load(p.long * (p.kind ? .5 : .84), p.kind ? 1.4 : 2), at.x, p.kind ? 4.0 : 2.05, at.z, at.ry, LOADS[p.car.k] || '#c9a878');
        });
        const e = who.at[eng]; st.far = eyeAt.distanceTo(P0.set(e.x, 2, e.z)); st.at3 = e; steam(tr, st, e, list[eng].long, now, dt);
      }
    }
    for (const b of bins.values()) if (b.mesh) { b.mesh.count = b.n; b.mesh.visible = b.n > 0; b.mesh.instanceMatrix.needsUpdate = b.mesh.instanceColor.needsUpdate = true; }
    for (const k in pool) for (let i = used[k]; i < pool[k].length; i++) for (const g of pool[k][i].all) g.visible = false;
    drift(dt);
  }

  // ---------- Steam ----------
  const puffT = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); let s = 9; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const a = rnd() * 6.283, r = rnd() * 30, x = 64 + Math.cos(a) * r, y = 64 + Math.sin(a) * r, w = 16 + rnd() * 16, k = g.createRadialGradient(x, y, 0, x, y, w); k.addColorStop(0, 'rgba(255,255,255,.2)'); k.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = k; g.fillRect(0, 0, 128, 128); } return new T3.CanvasTexture(c); })();
  const puffs = Array.from({ length: 140 }, () => { const s = new T3.Sprite(new T3.SpriteMaterial({ map: puffT, transparent: true, opacity: 0, depthWrite: false })); s.visible = false; scene.add(s); return { s, t: 9, life: 1, v: V(), size: 1 }; }); let pn = 0; const wind = V(-.6, 0, .5);
  function puff(x, y, z, up, size, life, dark = 0) { const o = puffs[pn++ % puffs.length]; o.s.position.set(x, y, z); o.v.set(-.4, up, .3); o.t = 0; o.life = life; o.size = size; o.s.visible = true; o.s.material.rotation = pn * 2.4; const c = 1 - dark; o.s.material.color.setRGB(c, c, c); }
  function steam(tr, st, e, long, now, dt) {
    if (e.hid || ENGINES[tr.kind].horse) return; st.puff -= dt; const a = e.ry + (tr.rev ? Math.PI : 0), f = isBoy(tr) ? 6.9 : long / 2 - .9, x = e.x + Math.cos(a) * f, z = e.z - Math.sin(a) * f, top = isBoy(tr) ? 4.6 : 4.2;
    if (tr.broken) { if (st.puff <= 0) { st.puff = .3; puff(x, top - 1, z, 2.4, 1.6, 2.4, .8); } return; }
    if (tr.v > .1 && st.puff <= 0) { st.puff = Math.max(.16, .42 / Math.max(.5, tr.v)); if (st.far < 420) puff(x, top, z, 3.2 + tr.v, isBoy(tr) ? 1.9 : 1.4, 2.4, .12 + (pn % 5) * .04); }
  }
  function drift(dt) { for (const o of puffs) if (o.s.visible) { o.t += dt; const k = o.t / o.life; if (k >= 1) { o.s.visible = false; continue; } o.s.position.addScaledVector(o.v, dt); o.v.y *= 1 - dt * .75; o.v.addScaledVector(wind, dt * .5); o.s.scale.setScalar(o.size * (1 + k * 3)); o.s.material.opacity = Math.min(1, k * 8) * (1 - k) ** 1.3 * .8; } }

  // ---------- Hopped in ----------
  // Beside the train, drawing in behind it for a tunnel; or out of the window
  let tuck = 0, was = null, out = false; const want = V(), look = V();
  function ride(tr, eye, aim, dt) {
    const st = state.get(tr), e = st && st.at3; if (!e) return false; const a = e.ry + (tr.rev ? Math.PI : 0), cx3 = Math.cos(a), sx3 = -Math.sin(a), long = parts(tr).find(p => p.eng).long, spot = (f, y, s, o) => o.set(e.x + cx3 * f - sx3 * s, y, e.z + sx3 * f + cx3 * s);
    const path = [...tr.path.slice(-Math.ceil(long / U) - 2), ...track.ahead(tr)], inside = path.some(s => tunnel(TER[s[0]])); tuck += clamp((inside ? 1 : 0) - tuck, -dt * .8, dt * 1.2); const k = ease(tuck);
    if (out) { const b = isBoy(tr) ? -4.2 : -long * .22; spot(b, isBoy(tr) ? 3.6 : 3.0, 1.75, want); spot(26, 2.6, 2.2, look); }
    else { spot(mix(-long * .62, -long * .5, k), mix(6.4, 5.05, k), mix(6.6, 0, k), want); spot(mix(long * .3, long * .7, k), mix(2.4, 3.6, k), mix(-.6, 0, k), look); want.y = Math.max(want.y, mix(land.heightAt(want.x, want.z) + 1.4, 0, k)); }
    const fresh = was !== tr.id + (out ? 'o' : 'b') || eye.distanceTo(want) > 40, s = fresh || out ? 1 : 1 - Math.exp(-dt * 6); was = tr.id + (out ? 'o' : 'b'); eye.lerp(want, s); aim.lerp(look, s); return true;
  }

  // the train under a finger: the nearest body within about a finger's width
  function under(sx, sy, project) {
    let best = null, bd = 1; for (const { tr, at } of bodies) for (const p of at) { if (p.hid) continue; const c = project(p.x / U + W / 2, p.z / U + H / 2, p.y); if (!c) continue; const f = project((p.x + Math.cos(p.ry) * p.p.long / 2) / U + W / 2, (p.z - Math.sin(p.ry) * p.p.long / 2) / U + H / 2, p.y); const ax = f ? f[0] - c[0] : 0, ay = f ? f[1] - c[1] : 0, l = Math.hypot(ax, ay) || 1, u = clamp(((sx - c[0]) * ax + (sy - c[1]) * ay) / l / l, -1, 1), d = Math.hypot(sx - c[0] - ax * u, sy - c[1] - ay * u) / Math.max(22, l * .22); if (d < bd) { bd = d; best = tr; } }
    return best;
  }
  return { root, update, ride, under, lens, parts, see(p) { eyeAt.copy(p); }, bodyAt: tr => bodies.find(b => b.tr === tr), state, look(v) { if (v != null) out = v; return out; }, get bins() { return bins; } };
}
