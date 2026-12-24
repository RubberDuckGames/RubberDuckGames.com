'use strict';
// Riding your own coaster in first person (Randi, 20 Dec). Loaded after
// game.js and chaos.js.
// Frost Runes' 3D build (the 64-frost-3d branch) uses three.js from
// shared/three, which is only on that branch, and it builds whole rooms. A
// coaster ride is a line of points with heights, the same points the test
// run rolls along, so this projects them by hand: the camera sits in the
// front car, looks a little way down the track, and every rail, tie, post,
// tree and stand is put on the screen by its distance. No library, and the
// ride is the same physics as the test (runStep in game.js).
// Drawn small and blown up with smoothing off, so it stays pixel art.

const rideCv = $('#rideCv'), rg = rideCv.getContext('2d');
let RIDE = null;
function startRide(r) {
  if (!r || !r.tested) return;
  stopTest();
  RIDE = { r, run: newRun(r), back: mode, end: 0, t: 0 };
  mode = 'ride'; $('#ride').hidden = false; buildPanel(); fitRide();
  $('#rideOut').setAttribute('aria-label', t('close')); $('#rideOut').focus();
  (r.k === 'train' ? SFX.whistle : SFX.place)();
}
function stopRide() {
  if (!RIDE) return;
  mode = RIDE.back === 'ride' ? 'build' : RIDE.back; RIDE = null; $('#ride').hidden = true; buildPanel(); hud(); cv.focus();
}
$('#rideOut').addEventListener('click', stopRide);
addEventListener('keydown', e => { if (RIDE && (e.key === 'Escape' || e.key === 'x')) { e.preventDefault(); stopRide(); } });
let RW = 320, RH = 180;
function fitRide() {
  const k = Math.max(2, Math.round(Math.min(innerWidth, innerHeight * 1.6) / 320));
  RW = rideCv.width = Math.ceil(innerWidth / k); RH = rideCv.height = Math.ceil(innerHeight / k);
}
addEventListener('resize', () => { if (RIDE) fitRide(); });

// small vector sums
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = a => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const P3 = p => [p.x, p.y, p.z];

function rideFrame(dt) {
  const R = RIDE, run = R.run;
  if (!run.done && !run.fail) stepRun(run, dt);
  R.t += dt;
  if (run.done || run.fail) { R.end += dt; if (R.end > 1.6) return stopRide(); }
  rideView(rg, RW, RH, R);
  $('#rideRead').textContent = `⚡ ${Math.round(run.v * .6)}`;
  // the wind, louder as it goes faster
  if (Math.random() < dt * 6) tone(80 + run.v * 2, .08, 'sawtooth', 0, Math.min(.03, run.v / 6000));
}
// The view from the front car, on any canvas VW x VH: split out of
// rideFrame (23 Dec) so How to play's last page draws the real ride view on
// its own canvas, with a made-up park, instead of a copy of it.
function rideView(c, VW, VH, R, park = { things: S.things, rides: S.rides }) {
  const run = R.run;
  // the camera: in the front car, eyes above the track, looking ahead
  const h0 = at(run.pts, run.d), h1 = at(run.pts, run.d + 26);
  const eye = [h0.x, h0.y, h0.z + 7];
  let f = norm(sub([h1.x, h1.y, h1.z + 7], eye));
  if (Math.hypot(f[0], f[1]) < .05) f = norm([R.lastF ? R.lastF[0] : 1, R.lastF ? R.lastF[1] : 0, f[2]]);
  // the head tips with the track, but not so far the sky goes off the screen
  { const hz = Math.hypot(f[0], f[1]), pt = clamp(Math.atan2(f[2], hz), -.5, .5); f = [f[0] / hz * Math.cos(pt), f[1] / hz * Math.cos(pt), Math.sin(pt)]; }
  R.lastF = f;
  let right = norm(cross(f, [0, 0, 1])), up = cross(right, f);
  // round a loop the view turns all the way over
  if (run.inLoop) { const a = run.loopT * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); const f2 = [f[0] * c + up[0] * s, f[1] * c + up[1] * s, f[2] * c + up[2] * s]; up = [up[0] * c - f[0] * s, up[1] * c - f[1] * s, up[2] * c - f[2] * s]; f = f2; }
  const F = VW * .75;
  const proj = q => { const v = sub(q, eye), z = dot(v, f); if (z < .6) return null; return [VW / 2 + dot(v, right) / z * F, VH / 2 - dot(v, up) / z * F, z]; };

  // sky and ground: the horizon is where the flat ground meets the distance
  let hd = norm([f[0], f[1], 0]); if (dot(hd, f) < 0) hd = [-hd[0], -hd[1], 0];
  const hf = dot(hd, f) || .001, hy = clamp(VH / 2 - dot(hd, up) / hf * F, -VH * 4, VH * 5), skyUp = up[2] >= 0;
  const sky = '#7cc4f0', grass = '#5d9c4a';
  c.fillStyle = skyUp ? sky : grass; c.fillRect(0, 0, VW, VH);
  c.fillStyle = skyUp ? grass : sky; if (skyUp) c.fillRect(0, hy, VW, VH - hy); else c.fillRect(0, 0, VW, hy);
  // stripes on the ground rush past, so speed shows
  if (skyUp && !run.inLoop) {
    for (let k = 1; k < 40; k++) {
      const dist = k * 16 - (run.d % 32) / 2, gp = proj([eye[0] + hd[0] * dist, eye[1] + hd[1] * dist, 0]);
      if (!gp) continue;
      if (k % 2) { c.fillStyle = '#548f42'; c.fillRect(0, gp[1], VW, Math.max(1, F * 8 / gp[2] * .3)); }
    }
    // far hills along the horizon
    c.fillStyle = '#9cc98a'; const turn = Math.atan2(f[1], f[0]);
    for (let x = 0; x < VW; x += 2) { const hh = 6 + Math.sin(x / 30 + turn * 6) * 4 + Math.sin(x / 11 + turn * 9) * 2; c.fillRect(x, hy - hh, 2, hh); }
  }

  // everything to draw, sorted far to near
  const items = [];
  // the park: trees and stands as pictures standing on the ground
  for (const o of park.things) {
    const s = sizeOf(o.k), q = proj([(o.x + s / 2) * T, (o.y + s / 2) * T, 0]); if (!q || q[2] > 420) continue;
    items.push({ z: q[2], f: () => thing3d(c, o, q, F) });
  }
  for (const r2 of park.rides) if (r2 !== R.r) { for (const p of pointsOf(r2)) if (p.tile != null && p.tile % 2 === 0) { const a = proj([p.x, p.y, p.z]), b = proj([p.x, p.y, 0]); if (a && b && a[2] < 420) items.push({ z: a[2], f: () => { c.fillStyle = '#6b4424'; c.fillRect(a[0], a[1], Math.max(1, 3 * F / a[2] / 3), b[1] - a[1]); } }); } }
  // the track ahead: rails, ties, posts
  const P = run.pts, last = P[P.length - 1].d;
  let prevL = null, prevR = null;
  for (let dd = 4; dd < 300; dd += 3) {
    const d = run.d + dd; if (d > last) break;
    const p = at(P, d), gx = p.b.x - p.a.x, gy = p.b.y - p.a.y, gl = Math.hypot(gx, gy) || 1, nx = -gy / gl * 3, ny = gx / gl * 3;
    const L = proj([p.x + nx, p.y + ny, p.z]), Rr = proj([p.x - nx, p.y - ny, p.z]);
    if (L && Rr) {
      const z = (L[2] + Rr[2]) / 2, pl = prevL, pr = prevR, chain = p.a.chain, i = dd;
      items.push({
        z, f: () => {
          const w2 = clamp(F / z * .9, 1, 3);
          if (i % 6 < 3) { c.strokeStyle = '#8a5a34'; c.lineWidth = clamp(F / z * 1.2, 1, 4); c.beginPath(); c.moveTo(L[0], L[1]); c.lineTo(Rr[0], Rr[1]); c.stroke(); }
          if (pl && pr) { c.strokeStyle = '#dfe5ea'; c.lineWidth = w2; c.beginPath(); c.moveTo(pl[0], pl[1]); c.lineTo(L[0], L[1]); c.moveTo(pr[0], pr[1]); c.lineTo(Rr[0], Rr[1]); c.stroke(); }
          if (chain && i % 4 < 2) { c.fillStyle = '#2b2b2b'; c.fillRect((L[0] + Rr[0]) / 2 - w2 / 2, (L[1] + Rr[1]) / 2 - w2 / 2, w2, w2); }
        },
      });
      if (p.z > 2 && Math.abs((d % 16) - 8) < 1.6) { const gq = proj([p.x, p.y, 0]); if (gq) items.push({ z: z + .1, f: () => { c.fillStyle = '#6b4424'; c.fillRect(Math.round((L[0] + Rr[0]) / 2 - Math.max(1, F / z * .8) / 2), Math.min(L[1], Rr[1]), Math.max(1, F / z * .8), gq[1] - Math.min(L[1], Rr[1])); } }); }
    }
    prevL = L; prevR = Rr;
  }
  items.sort((a, b) => b.z - a.z).forEach(it => it.f());

  // the front of the car, and the riders' hands up on the drops
  const fast = run.v > 90 || run.inLoop || (h0.b.z < h0.a.z - 1 && run.v > 50);
  const ux = VW / 2, uy = VH;
  if (R.r.k === 'train') {
    c.fillStyle = '#2b2b2b'; c.fillRect(ux - VW * .18, uy - VH * .2, VW * .36, VH * .2);
    c.fillStyle = '#c8372d'; c.fillRect(ux - VW * .2, uy - VH * .08, VW * .4, VH * .08);
    c.fillStyle = '#ddd'; for (let i = 0; i < 4; i++) { const sx = ux - VW * .04 + Math.sin(R.t * 3 + i) * 6, sy = uy - VH * .28 - i * 8 - (R.t * 30 % 8); c.beginPath(); c.arc(sx, sy, 4 + i, 0, 7); c.fill(); }
  } else {
    c.fillStyle = D && D.fx.bath === R.r.id ? '#f4f4f4' : '#c8372d'; c.fillRect(ux - VW * .3, uy - VH * .12, VW * .6, VH * .12);
    c.fillStyle = '#f2c14e'; c.fillRect(ux - VW * .3, uy - VH * .09, VW * .6, VH * .025);
    // hands on the bar, or thrown up on the drops
    for (const sx of [-1, 1]) {
      const ax = ux + sx * VW * .2;
      if (fast) { const armY = uy - VH * .42; c.fillStyle = '#3b5fa8'; c.fillRect(ax - 4, armY + 10, 8, uy - armY - 10); c.fillStyle = '#f0c8a0'; c.fillRect(ax - 5, armY, 10, 11); c.fillRect(ax - 6 + (sx < 0 ? 0 : 9), armY + 2, 3, 6); }
      else { c.fillStyle = '#f0c8a0'; c.fillRect(ax - 5, uy - VH * .15, 10, 6); }
    }
  }
  if (run.done && !run.fail) { const tw = RDG.textWidth('WHEEE!', 3); RDG.text(c, 'WHEEE!', VW / 2 - tw / 2, VH * .25, '#fff', 3); }
}
function thing3d(c, o, q, F) {
  const s = F / q[2];
  if (o.k === 'tree') { c.fillStyle = '#5a3a1c'; c.fillRect(q[0] - s, q[1] - s * 7, s * 2, s * 7); c.fillStyle = '#3f7d34'; c.beginPath(); c.arc(q[0], q[1] - s * 12, s * 7, 0, 7); c.fill(); return; }
  if (o.k === 'flowers' || o.k === 'bench') { c.fillStyle = o.k === 'bench' ? '#6b4424' : '#e07ab0'; c.fillRect(q[0] - s * 6, q[1] - s * 3, s * 12, s * 3); return; }
  if (o.k === 'fountain') { c.fillStyle = '#9aa0a6'; c.fillRect(q[0] - s * 7, q[1] - s * 4, s * 14, s * 4); c.fillStyle = '#cfeaff'; c.fillRect(q[0] - s, q[1] - s * 12, s * 2, s * 8); return; }
  const col = { snack: '#c8372d', drink: '#3b5fa8', loo: '#7a8a9a' }[o.k];
  c.fillStyle = '#8a5a34'; c.fillRect(q[0] - s * 13, q[1] - s * 16, s * 26, s * 16);
  c.fillStyle = col; c.fillRect(q[0] - s * 15, q[1] - s * 24, s * 30, s * 8);
}
// game.js's frame draws nothing while riding; this draws the ride
(function rideLoop() {
  let last = performance.now();
  function f(now) {
    requestAnimationFrame(f);
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    if (!RIDE || RDG.menuOpen()) return;
    rg.imageSmoothingEnabled = false;
    try { rideFrame(dt); } catch (e) { console.error(e); stopRide(); }
  }
  requestAnimationFrame(f);
})();
