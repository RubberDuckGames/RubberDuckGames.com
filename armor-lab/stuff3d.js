// What Armor Lab's places are made of (23 Dec; Randi picked "Realistic
// places" after the bad guys): stone, planks, grass, dirt, concrete, sheet
// steel, blow-up vinyl, straw and cardboard. Every one is worked out here as a
// height at each point, then a colour, a roughness and a bump picture from
// that; nothing is loaded. Each is made the first time a place wants it.
//
// Two things keep them from looking like a picture repeated: a slow drift of
// light and dark across the whole place, and a shade where things meet the
// floor. Both are in the shader (real), from where a point is in the world.
import * as T from 'three';

// (a phone gets pictures half the size: a quarter of the work to make them,
// and it can't show the rest)
const N = matchMedia('(pointer: coarse)').matches ? 256 : 512, FINE = N / 512, R = new Float32Array(65536); { let s = 9301; for (let i = 0; i < 65536; i++) { s = (s * 16807) % 2147483647; R[i] = s / 2147483647; } }
const TAU = Math.PI * 2, clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, step = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); }, mix = (a, b, k) => a + (b - a) * k;
// noise that repeats every m cells, x and y in cells
function vn(x, y, mx, my, s) { const X = Math.floor(x), Y = Math.floor(y); let u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const x0 = (X % mx + mx) % mx, x1 = (x0 + 1) % mx, y0 = ((Y % my + my) % my) * 157 + s * 7919, y1 = ((Y + 1) % my + my) % my * 157 + s * 7919, a = R[x0 + y0 & 65535], b = R[x1 + y0 & 65535], c = R[x0 + y1 & 65535], d = R[x1 + y1 & 65535]; return a + (b - a) * u + (c - a + (a - b - c + d) * u) * v; }
const fbm = (u, v, f, oct, s, fy = f) => { let a = 0, k = .5, t = 0; for (let i = 0; i < oct; i++) { a += vn(u * f, v * fy, f, fy, s + i) * k; t += k; f *= 2; fy *= 2; k *= .5; } return a / t; };
// how far the nearest pebble's middle is, and which pebble
function cells(u, v, f, s) { const x = u * f, y = v * f, X = Math.floor(x), Y = Math.floor(y); let best = 9, id = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const cx = ((X + i) % f + f) % f, cy = ((Y + j) % f + f) % f, k = cx + cy * 157 + s * 7919, px = X + i + R[k & 65535], py = Y + j + R[k + 331 & 65535], d = (px - x) ** 2 + (py - y) ** 2; if (d < best) { best = d; id = R[k + 77 & 65535]; } } return [Math.sqrt(best), id]; }
const tex = (d, n, srgb) => { const t = new T.DataTexture(d, n, n, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; if (srgb) t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; return t; };
// fn(u, v, out): out = [height 0..1, r, g, b (0..255), rough]
function bake(fn, bump, n = N) {
  bump *= n / 512; const H = new Float32Array(n * n), c = new Uint8Array(n * n * 4), r = new Uint8Array(n * n * 4), b = new Uint8Array(n * n * 4), o = [0, 0, 0, 0, 0];
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { fn(x / n, y / n, o, i); H[i] = o[0]; const q = i * 4; c[q] = clamp(o[1], 0, 255); c[q + 1] = clamp(o[2], 0, 255); c[q + 2] = clamp(o[3], 0, 255); c[q + 3] = 255; r[q + 1] = clamp(o[4]) * 255; r[q + 3] = 255; }
  for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i++) { const l = H[y * n + (x + n - 1) % n], e = H[y * n + (x + 1) % n], u = H[(y + n - 1) % n * n + x], d = H[(y + 1) % n * n + x], dx = (l - e) * bump, dy = (u - d) * bump, k = 127.5 / Math.sqrt(dx * dx + dy * dy + 1), q = i * 4; b[q] = dx * k + 127.5; b[q + 1] = dy * k + 127.5; b[q + 2] = k + 127.5; b[q + 3] = 255; }
  return { map: tex(c, n, true), normalMap: tex(b, n), roughnessMap: tex(r, n) };
}
// a canvas's pixels, for the ones easier to draw than to work out
const draw = (fn, n = N) => { const c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d', { willReadFrequently: true }); fn(g, n); return g; };
const wrap = (n, fn) => { for (const x of [-n, 0, n]) for (const y of [-n, 0, n]) fn(x, y); };
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const straws = (cols, count, len, wide, lean) => draw((g, n) => { g.fillStyle = cols[0]; g.fillRect(0, 0, n, n); g.lineCap = 'round'; for (let i = 0; i < count; i++) { const x = rnd() * n, y = rnd() * n, a = lean(), l = len * FINE * (.5 + rnd()), k = i / count; g.strokeStyle = cols[1 + Math.floor(rnd() * (cols.length - 1))]; g.globalAlpha = .35 + k * .65; g.lineWidth = wide * FINE * (.6 + rnd() * .8); const dx = Math.cos(a) * l, dy = Math.sin(a) * l, bx = dx * .5 - dy * .2 * (rnd() - .5), by = dy * .5 + dx * .2 * (rnd() - .5); for (const ox of x + dx > n || x + dx < 0 ? [0, x + dx > n ? -n : n] : [0]) for (const oy of y + dy > n || y + dy < 0 ? [0, y + dy > n ? -n : n] : [0]) { g.beginPath(); g.moveTo(x + ox, y + oy); g.quadraticCurveTo(x + bx + ox, y + by + oy, x + dx + ox, y + dy + oy); g.stroke(); } } g.globalAlpha = 1; });
const fromDrawn = (g, bump, rough, twist) => { const p = g.getImageData(0, 0, N, N).data; return bake((u, v, o, i) => { const q = i * 4, l = (p[q] + p[q + 1] + p[q + 2]) / 765; o[0] = l; o[1] = p[q]; o[2] = p[q + 1]; o[3] = p[q + 2]; o[4] = rough; if (twist) twist(u, v, o); }, bump); };

const panels = worn => bake((u, v, o) => { const x = (u * 2) % 1, y = v, e = Math.min(x, 1 - x) / 2, e2 = Math.min(e, y, 1 - y), f = fbm(u, v, 5, 4, 100), g = fbm(u, v, 70, 2, 104), groove = step(.004, .009, e2), rim = step(.03, .036, e2), scr = worn * step(.76, .8, vn(u * 9, v * 160, 9, 160, 107)) * step(.55, .7, f), bolts = [.06, .94].some(a => [.06, .5, .94].some(b => Math.hypot((x - a) / 2, y - b) < .007)), drip = vn(u * 80, v * 3, 80, 3, 109); o[0] = groove * .5 + (rim - 1) * .06 + g * .03 + (bolts ? .2 : 0); const t = (.78 + (f - .5) * .35 - worn * step(.6, .85, drip) * .12) * (.35 + groove * .65) + scr * .2 - (bolts ? .25 : 0); o[1] = 172 * t; o[2] = 182 * t; o[3] = 196 * t; o[4] = .5 + (f - .5) * .5 - scr * .1; }, 9);
const MAKE_ = {
  // cut blocks in rows, each its own size and tone, moss in the cracks. 2 m
  stone: () => {
    const rows = [0, .22, .5, .74, 1], cuts = rows.slice(0, 4).map((_, r) => { const l = [R[r * 13]* .2]; while (l.at(-1) < l[0] + .72) l.push(l.at(-1) + .2 + R[r * 31 + l.length * 7] * .2); return l; });
    return bake((u, v, o) => {
      const wu = u + (fbm(u, v, 8, 2, 40) - .5) * .012, wv = v + (fbm(u, v, 8, 2, 44) - .5) * .012; let r = 0; while (r < 3 && wv > rows[r + 1]) r++; const l = cuts[r]; let x = wu; if (x < l[0]) x += 1; let k = 0; while (k < l.length - 1 && x > l[k + 1]) k++; const a = l[k], b = k < l.length - 1 ? l[k + 1] : l[0] + 1, id = R[r * 71 + k * 17 + 5], e = Math.min(x - a, b - x, wv - rows[r], rows[r + 1] - wv);
      const f = fbm(u, v, 12, 4, 1), g = fbm(u, v, 48, 2, 9), face = step(.004, .024, e + (g - .5) * .012), chip = step(.62, .8, fbm(u, v, 20, 3, 21)) * .25; o[0] = face * (.62 + f * .3 + id * .12 - chip * .3) + g * .06;
      const moss = step(.5, .72, fbm(u, v, 6, 3, 30)) * (1 - face * .75), t = (.72 + id * .3 + (f - .5) * .5 - chip * .3) * (.42 + face * .58) * (.9 + g * .2); o[1] = mix(158 * t, 74, moss * .7); o[2] = mix(153 * t, 84, moss * .7); o[3] = mix(143 * t, 48, moss * .75); o[4] = .84 + g * .14;
    }, 13);
  },
  // sawn boards, five to a picture, nailed at each end. 1.3 m
  wood: () => bake((u, v, o) => {
    const p = Math.floor(v * 5), y = v * 5 - p, id = R[p * 37 + 3], uu = u + id, kn = [R[p * 11 + 60], .3 + R[p * 19 + 9] * .4], kx = Math.abs(((u - kn[0] + 1.5) % 1) - .5) * 5.5, kd = Math.hypot(kx * .8, (y - kn[1]) * 1.25), knot = p % 2 ? 0 : step(.24, .1, kd), bend = (y + Math.exp(-kd * kd * 9) * .22 * Math.sign(y - kn[1] || 1) * (p % 2 ? 0 : 1)), ring = vn(uu * 3, bend * 9 + p * 20, 3, 200, 3), grain = vn(uu * 6, bend * 46 + p * 50, 6, 500, 5) * .6 + vn(uu * 14, bend * 90 + p * 90, 14, 900, 6) * .4;
    const e = Math.min(y, 1 - y) / 5, gap = step(.002, .009, e), wear = fbm(u, v, 7, 3, 12), nx = Math.abs(((u + .47) % 1) - .5) , nail = Math.min(Math.hypot((u - .035), (y - .25) / 5), Math.hypot(u - .035, (y - .75) / 5)) < .006 ? 1 : 0; void nx;
    o[0] = gap * (.6 + grain * .25 + ring * .1) - nail * .15; const t = (.62 + id * .34 + (grain - .5) * .42 + (ring - .5) * .28 - knot * .4) * (.28 + gap * .72) * (.82 + wear * .3); if (nail) { o[1] = 62; o[2] = 60; o[3] = 60; } else { o[1] = 166 * t + 6; o[2] = 126 * t + 4; o[3] = 84 * t + 4; } o[4] = .66 + grain * .24;
  }, 9),
  grass: () => { const g = straws(['#33491f', '#4a6b2a', '#5b7f33', '#6d8f3c', '#557a35', '#7d9446', '#3f5f26', '#8a9450'], 9500, 26, 1.7, () => rnd() * TAU); return fromDrawn(g, 5, .92, (u, v, o) => { const k = .72 + fbm(u, v, 5, 3, 3) * .55; o[1] *= k; o[2] *= k; o[3] *= k; }); },
  // trodden earth with small stones in it. 2 m
  dirt: () => bake((u, v, o) => { const f = fbm(u, v, 6, 5, 50), g = fbm(u, v, 64, 2, 55), [d, id] = cells(u, v, 22, 3), [d2, i2] = cells(u, v, 60, 5), peb = id > .8 ? step(.4 * id, .24 * id, d) : 0, small = i2 > .66 ? step(.4, .22, d2) : 0; o[0] = f * .5 + g * .1 + peb * .35 + small * .12; const t = .62 + (f - .5) * .8 + (g - .5) * .35; o[1] = mix(134 * t, (id * 97 % 1 * 46 + 84) * (.8 + g * .4), peb * .8) + small * 9; o[2] = mix(108 * t, (id * 97 % 1 * 42 + 76) * (.8 + g * .4), peb * .8) + small * 8; o[3] = mix(78 * t, (id * 97 % 1 * 38 + 64) * (.8 + g * .4), peb * .8) + small * 6; o[4] = .95 - peb * .2; }, 9),
  // poured floor: blotches, pits, hairline cracks, old spills. 4 m
  concrete: () => bake((u, v, o) => { const f = fbm(u, v, 4, 5, 60), g = fbm(u, v, 90, 2, 65), w = fbm(u, v, 5, 3, 70), crack = step(.0065, .001, Math.abs(w - .5 + (g - .5) * .016)) * step(.58, .7, fbm(u, v, 3, 2, 74)) * .7, pit = step(.8, .88, vn(u * 120, v * 120, 120, 120, 77)), spill = step(.6, .72, fbm(u, v, 3, 3, 80)); o[0] = .6 + f * .08 + g * .06 - crack * .5 - pit * .22; const t = .74 + (f - .5) * .5 + (g - .5) * .14 - crack * .35 - pit * .16 - spill * .13; o[1] = 146 * t; o[2] = 147 * t; o[3] = 146 * t; o[4] = .66 + (f - .5) * .5 - spill * .24 + pit * .1; }, 7),
  // ribbed sheet steel, rust weeping from the seams. 2 m
  sheet: () => bake((u, v, o) => { const rib = Math.sin(u * TAU * 10), r = step(-.55, .55, rib), f = fbm(u, v, 5, 4, 90), streak = vn(u * 70, v * 3, 70, 3, 95), seam = Math.abs(v - .5) < .004 ? 1 : 0, rust = step(.66, .92, streak * .55 + fbm(u, v, 9, 3, 97) * .5 + (v < .5 ? v * .16 : 0)); const bolt = Math.hypot(((u * 10 + .75) % 1 - .5) / 10, Math.abs(v - .5) - .02) < .006 ? 1 : 0; o[0] = r * .5 + f * .02 - seam * .3 + bolt * .2; const t = .8 + (f - .5) * .45 + (r - .5) * .12 - seam * .4; o[1] = mix(168 * t, 132, rust * .7); o[2] = mix(180 * t, 88, rust * .7); o[3] = mix(186 * t, 58, rust * .7); o[4] = mix(.46 + (f - .5) * .3, .92, rust); }, 14),
  // painted wall panels, two to a picture. 4 m
  // (tile is the same without the drips and scratches, which look like
  // speed lines on a floor)
  panel: () => panels(1), tile: () => panels(0),
  // blow-up vinyl: soft creases, grubby. 1.6 m, white, to be coloured
  vinyl: () => bake((u, v, o) => { const w = fbm(u, v, 3, 3, 120), cr = 1 - Math.abs(fbm(u, v, 5, 3, 124) - .5) * 2, f = fbm(u, v, 6, 4, 128), g = vn(u * 200, v * 200, 200, 200, 130); o[0] = w * .5 + Math.pow(cr, 9) * .3 + g * .008; const t = .86 + (f - .5) * .26 + Math.pow(cr, 14) * .06; o[1] = o[2] = 238 * t; o[3] = 232 * t; o[4] = .34 + (f - .5) * .34; }, 5),
  hay: () => fromDrawn(straws(['#6e531f', '#c9a24a', '#e0c06a', '#b08a3a', '#d8b45c', '#efd68a', '#9a7630'], 7000, 60, 2.2, () => (rnd() - .5) * .9), 6, .95),
  card: () => { const g = draw((g, n) => { g.fillStyle = '#b18a5c'; g.fillRect(0, 0, n, n); for (let i = 0; i < n; i += 5) { g.fillStyle = `rgba(80,50,20,${.03 + rnd() * .05})`; g.fillRect(i, 0, 2, n); } g.fillStyle = 'rgba(214,190,140,.75)'; g.fillRect(0, n * .455, n, n * .09); g.fillStyle = 'rgba(90,60,30,.55)'; g.fillRect(0, n * .498, n, 2); }); return fromDrawn(g, 1.2, .9, (u, v, o) => { const k = .84 + fbm(u, v, 4, 3, 140) * .3; o[1] *= k; o[2] *= k; o[3] *= k; }); },
};
const kept = new Map(); export const stuff = k => { if (!kept.has(k)) kept.set(k, MAKE_[k]()); return kept.get(k); };
// Made ahead, one at a time with a breath between: all at once, the first time
// into a place stood still for a second here and for four on a busy laptop.
// Slower while he's playing (playing() says), when each is a small hitch, but
// the host can change the course at any moment. more: other things to make
export function warm(playing, more, then) { const left = [...Object.keys(MAKE_).map(k => () => { if (kept.has(k)) return true; stuff(k); }), ...more], next = () => { while (left.length && left[0]() === true) left.shift(); left.shift(); if (!left.length) return then?.(); setTimeout(next, playing() ? 900 : 160); }; setTimeout(next, 1200); }

// slow light and dark, for everything
const drift = (() => { let t; return () => { if (t) return t; const n = 128, d = new Uint8Array(n * n * 4); for (let y = 0, i = 0; y < n; y++) for (let x = 0; x < n; x++, i += 4) { d[i] = fbm(x / n, y / n, 4, 4, 150) * 255; d[i + 1] = fbm(x / n, y / n, 7, 4, 155) * 255; d[i + 2] = fbm(x / n, y / n, 16, 3, 160) * 255; d[i + 3] = 255; } return t = tex(d, n); }; })();
// splats of paint, see-through between
const splats = (() => { let t; return () => { if (t) return t; const g = draw((g, n) => { const cols = ['#ff5fa8', '#9be33a', '#ff9a2e', '#38d6e8', '#f7f13c', '#b06bff']; for (let i = 0; i < 26; i++) { const x = rnd() * n, y = rnd() * n, r = (6 + rnd() * 11) * FINE; g.fillStyle = cols[i % 6]; wrap(n, (ox, oy) => { g.beginPath(); g.arc(x + ox, y + oy, r, 0, TAU); g.fill(); }); for (let k = 0; k < 9; k++) { const a = rnd() * TAU, d = r * (1 + rnd() * 1.1), q = r * (.1 + rnd() * .26); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, q, 0, TAU); g.fill(); } g.fillRect(x - r * .16, y - r * (2 + rnd() * 2.4), r * .3, r * 2.4); } }), p = g.getImageData(0, 0, N, N).data; return t = tex(new Uint8Array(p.buffer.slice(0)), N, true); }; })();
const HEAD = '#include <common>\nvarying vec3 vW;', PUT = 'vec4 w4 = vec4(transformed, 1.);\n#ifdef USE_INSTANCING\nw4 = instanceMatrix * w4;\n#endif\nvW = (modelMatrix * w4).xyz;';
// a material that knows where it is. foot: how dark it is at the floor
export function real(kind, o = {}, { foot = .5, vary = .34, splat = 0 } = {}) {
  const m = new T.MeshStandardMaterial({ ...(kind ? stuff(kind) : {}), ...o }); m.customProgramCacheKey = () => 'real' + (splat ? 's' : '');
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { drift: { value: drift() }, foot: { value: foot }, vary: { value: vary } }, splat ? { splats: { value: splats() } } : {}); s.vertexShader = s.vertexShader.replace('#include <common>', HEAD).replace('#include <project_vertex>', '#include <project_vertex>\n' + PUT);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD + '\nuniform sampler2D drift; uniform float foot, vary;' + (splat ? 'uniform sampler2D splats;' : '')).replace('#include <color_fragment>', `#include <color_fragment>
      ${splat ? 'vec4 sp = texture2D(splats, vMapUv * .43 + .17); diffuseColor.rgb = mix(diffuseColor.rgb, sp.rgb, sp.a * .85);' : ''}
      vec3 dr = texture2D(drift, vW.xz * .043 + vW.y * vec2(.05, .031)).rgb; diffuseColor.rgb *= 1. + (dr.r - .5) * vary * 2.; float low = 1. - smoothstep(0., .75, vW.y + (dr.b - .5) * .5); diffuseColor.rgb *= 1. - low * foot;`); }; return m;
}
// the floor: one thing worn through to another by a map of the place (red),
// with shade round what stands on it (green) and painted lines (blue)
export function ground(a, b, plan, { per = 2, line = '#f6f1e6', size = 40, tint = '#ffffff', wearLine = .5, tiles = false } = {}) {
  const A = stuff(a), B = stuff(b), m = new T.MeshStandardMaterial({ ...A, color: tint, roughness: 1 }); m.customProgramCacheKey = () => 'ground' + tiles;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, { drift: { value: drift() }, mapB: { value: B.map }, norB: { value: B.normalMap }, rouB: { value: B.roughnessMap }, plan: { value: plan }, lineC: { value: new T.Color(line) }, per: { value: per }, size: { value: size }, worn: { value: wearLine } }); s.vertexShader = s.vertexShader.replace('#include <common>', HEAD).replace('#include <project_vertex>', '#include <project_vertex>\n' + PUT);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', HEAD + '\nuniform sampler2D drift, mapB, norB, rouB, plan; uniform vec3 lineC; uniform float per, size, worn;')
      .replace('#include <map_fragment>', `vec2 gu = vW.xz / per, gv = vec2(gu.y, -gu.x) * .61 + .37; vec3 dr = texture2D(drift, vW.xz * .031).rgb, d2 = texture2D(drift, vW.xz * .19).rgb; vec2 pu = vW.xz / size + .5; vec4 pl = texture2D(plan, clamp(pu, .002, .998));
        float two = ${tiles ? '0.' : 'smoothstep(.4, .6, dr.g)'}; vec3 ca = mix(texture2D(map, gu).rgb, texture2D(map, gv).rgb, two), cb = texture2D(mapB, gu * .83).rgb; float k = clamp(smoothstep(.35, .62, pl.r * 1.15 + (d2.b - .5) * .8 + (d2.r - .5) * .4) , 0., 1.);
        vec3 gc = mix(ca, cb, k) * (1. + (dr.r - .5) * .7); float ln = pl.b * smoothstep(worn - .22, worn + .1, d2.b * .6 + dr.b * .5 + .12); gc = mix(gc, lineC, ln * .82); gc *= 1. - pl.g * .72; diffuseColor.rgb *= gc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(texture2D(roughnessMap, gu).g, texture2D(rouB, gu * .83).g, k), .55, ln * .7);')
      .replace('#include <normal_fragment_maps>', T.ShaderChunk.normal_fragment_maps.replace('texture2D( normalMap, vNormalMapUv ).xyz', 'mix(mix(texture2D(normalMap, gu).xyz, texture2D(normalMap, gv).xyz, two), texture2D(norB, gu * .83).xyz, k)')); }; return m;
}
// the map of a place for its floor. fn(put): put(colour, blur in metres, draw)
export function planOf(size, fn) {
  const n = 1024, g = draw((g, n) => { g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.globalCompositeOperation = 'lighter'; const k = n / size; fn((col, blur, shape) => { g.save(); if (blur) { g.shadowColor = col; g.shadowBlur = blur * k; g.shadowOffsetX = 4 * n; g.fillStyle = g.strokeStyle = '#000'; g.translate(-4 * n + n / 2, n / 2); } else { g.fillStyle = g.strokeStyle = col; g.translate(n / 2, n / 2); } g.scale(k, k); shape(g); g.restore(); }); }, n), t = new T.CanvasTexture(g.canvas); t.flipY = false; t.anisotropy = 4; return t;
}
// a sky all round: { mesh, set(night) }. sun: which way it is
export function buildSky(o) {
  const u = { drift: { value: drift() }, top: { value: new T.Color() }, low: { value: new T.Color() }, sun: { value: new T.Vector3(...o.sun).normalize() }, glow: { value: new T.Color() }, dark: { value: 0 }, puffs: { value: o.clouds } };
  const mesh = new T.Mesh(new T.SphereGeometry(98, 32, 20), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: u, vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform sampler2D drift; uniform vec3 top, low, sun, glow; uniform float dark, puffs;
      void main() { vec3 n = normalize(d); float h = max(n.y, 0.); vec3 c = mix(low, top, pow(smoothstep(0., .75, h), .6)); float s = max(dot(n, sun), 0.); vec2 q = n.xz / (h + .16);
        float a = texture2D(drift, q * .09).r * .6 + texture2D(drift, q * .21 + .3).g * .28 + texture2D(drift, q * .6).b * .12, a2 = texture2D(drift, q * .09 + sun.xz * .012).r * .6 + texture2D(drift, q * .21 + .3 + sun.xz * .02).g * .28 + texture2D(drift, q * .6).b * .12, cl = smoothstep(1. - puffs, 1.22 - puffs, a) * smoothstep(.02, .2, h);
        if (dark > .5) { vec2 g = floor(n.xz / (h + .3) * 95.); float st = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453); c += vec3(.8, .87, 1.) * step(.9965, st) * (st - .9965) * 210. * smoothstep(.05, .4, h) * (1. - cl); c += glow * (smoothstep(.9988, .9992, s) * 1.6 + pow(s, 60.) * .16); }
        else c += glow * (smoothstep(.9992, .9998, s) * 4. + pow(s, 420.) * .8 + pow(s, 8.) * .13);
        vec3 cc = mix(mix(low, glow, .55) * mix(1.12, .3, dark), mix(top, low, .55) * mix(.86, .6, dark), clamp((a2 - a) * 7. + .42, 0., 1.)); c = mix(c, cc, cl * .9); gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })); mesh.renderOrder = -1; mesh.frustumCulled = false;
  return { mesh, set(night) { const q = night ? o.night : o.day; u.top.value.set(q[0]); u.low.value.set(q[1]); u.glow.value.set(q[2]); u.dark.value = night ? 1 : 0; } };
}
// a branch of needles or a clump of leaves, for trees made of cards
export const leaves = (() => { const k = {}; return pine => k[pine] ??= (() => { const g = draw((g, n) => { g.lineCap = 'round'; if (pine) { const br = (x, y, a, l, w) => { g.strokeStyle = '#4a3826'; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); for (let i = 0; i < l / 1.6; i++) { const t = i / (l / 1.6), px = x + Math.cos(a) * l * t, py = y + Math.sin(a) * l * t, s = i % 2 ? 1 : -1, q = a + s * (.75 + rnd() * .35), m = (15 + rnd() * 9) * (1.1 - t * .55); g.strokeStyle = ['#23431f', '#2f5628', '#3d6a30', '#4b7a38'][Math.floor(rnd() * 4)]; g.lineWidth = 2.1; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(q) * m, py + Math.sin(q) * m); g.stroke(); } }; for (let i = 0; i < 9; i++) for (const s of [-1, 1]) { const t = .08 + i * .1; br(n * t, n / 2, s * (.62 - i * .02), n * .42 * (1 - t * .72), 3); } br(0, n / 2, 0, n * .97, 7); } else for (let i = 0; i < 520; i++) { const a = rnd() * TAU, d = Math.sqrt(rnd()) * n * .43, x = n / 2 + Math.cos(a) * d, y = n / 2 + Math.sin(a) * d, r = 9 + rnd() * 9; g.fillStyle = ['#3d5f27', '#4d7430', '#5f8a3a', '#6f9a44', '#33521f'][Math.floor(rnd() * 5)]; g.beginPath(); g.ellipse(x, y, r, r * .55, rnd() * TAU, 0, TAU); g.fill(); } }, 256), t = new T.CanvasTexture(g.canvas); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; })(); })();
// lit the same whichever side is seen (a card's back faces the ground, and was black)
export const bothSides = m => { m.side = T.DoubleSide; m.customProgramCacheKey = () => 'both'; m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; return m; };
export { fbm, rnd, clamp, step };
