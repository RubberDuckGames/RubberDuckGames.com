// The suit's lights in 3D: glow.js' sums, put on every light, visor and glow
// of one suit. A light's material is shared by every suit that looks the same, so
// a suit gets its own copies, all reading one set of dials (its U): that way
// two suits in the arena flare apart. Anything not on a suit (the part
// creator, the pictures) reads the dials here called LOOSE.
import * as T from 'three';

const CALM = matchMedia('(prefers-reduced-motion: reduce)');
const dials = (H = 1.9) => ({ uT: { value: 0 }, uF: { value: 0 }, uFC: { value: new T.Color('#fff') }, uFK: { value: 0 }, uY: { value: 0 }, uH: { value: H }, uUp: { value: 9 }, uLive: { value: 0 } });
export const LOOSE = dials(.34); LOOSE.uY.value = -.17;
// makes a material a light. beat: how it glows. U: whose dials it reads
export function lit(m, beat = 'steady', U = LOOSE) {
  beat = GLOW.BEATS.includes(beat) ? beat : 'steady'; m.userData.lit = beat; m.customProgramCacheKey = () => 'lit-' + beat;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vLy;').replace('#include <project_vertex>', '#include <project_vertex>\nvLy = (modelMatrix * vec4(transformed, 1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vLy; uniform float uT, uF, uFK, uY, uH, uUp, uLive; uniform vec3 uFC;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float h = clamp((vLy - uY) / uH, 0., 1.); float k = mix(1., ${GLOW.SHADER[beat]}, uLive); k = max(k, uF) * smoothstep(-.03, 0., uUp - h); totalEmissiveRadiance = mix(totalEmissiveRadiance, uFC * 2.6, min(1., uF * uFK)) * k * (1. + uF * 1.5); diffuseColor.rgb *= .35 + .65 * k; }`);
  };
  return m;
}
// gives a suit (or a buddy) its own lights. root is standing at rest, H tall
export function wire(root, sprites, H = 1.9) {
  const U = dials(H), own = new Map(), b = new T.Vector3(); root.updateMatrixWorld(true); const y0 = root.getWorldPosition(b).y;
  root.traverse(o => { if (!o.isMesh || !o.material.userData?.lit) return; const m = o.material; if (!own.has(m)) { const c = m.clone(); c.userData = { ...m.userData, mine: true }; own.set(m, lit(c, m.userData.lit, U)); } o.material = own.get(m); });
  for (const s of sprites) s.userData.h = Math.max(0, Math.min(1, (s.getWorldPosition(b).y - y0) / H));
  // (a visor alone isn't a light: a knight has one, and nothing to flash)
  const bulbs = [...own.values()].filter(m => !m.userData.glass), tint = sprites[0]?.material.color || bulbs[0]?.emissive;
  return { U, s: GLOW.start(), up: 9, last: 0, any: !!tint, tint: tint?.clone(), beat: sprites[0]?.userData.beat || bulbs[0]?.userData.lit, hue: new T.Color(), lum: 0 };
}
// off he goes: from the boots up. Reduced motion: they're just on
export const powerUp = L => { if (L && !CALM.matches) L.up = 0; };
// Returns true for a new flash (glow.js says when), if it has lights to flash
export const flare = (L, kind, now) => !!L?.any && !CALM.matches && GLOW.flare(L.s, kind, now);
const own = new T.Color();
// one moment. y: where its feet are. power: 0 to 1
export function tick(L, sprites, y, power, now) {
  const dt = Math.min(.1, Math.max(0, (now - L.last) / 1000)); L.last = now; const U = L.U, t = now / 1000 % 3600, live = CALM.matches ? 0 : 1, f = GLOW.fade(L.s, now, dt); L.up = Math.min(9, L.up + dt); const up = L.up > GLOW.UP ? 9 : GLOW.rise(L.up);
  U.uT.value = t; U.uF.value = f * Math.min(1, power * 1.5); U.uFK.value = L.s.c ? 1.4 : 0; if (L.s.c) U.uFC.value.set(L.s.c); U.uY.value = y; U.uUp.value = up; U.uLive.value = live;
  // what it throws on what's round it: a colour, and how much
  if (L.any) { L.hue.copy(L.tint); if (L.s.c && f > 0) L.hue.lerp(own.set(L.s.c), Math.min(1, f * 2.2)); L.lum = power * (live ? GLOW.at(L.beat, t, .5) : 1) * (up > .5 ? 1 : 0); }
  for (const s of sprites) { const d = s.userData, k = (live ? GLOW.at(d.beat, t, d.h) : 1) * (up >= d.h ? 1 : 0), g = Math.max(k, f * (up >= d.h ? 1 : 0)); d.own ??= s.material.color.clone(); s.material.color.copy(d.own); if (L.s.c && f > 0) s.material.color.lerp(own.set(L.s.c), Math.min(1, f * 2.2)); s.material.opacity = Math.min(1, (.1 + power * .9) * g); s.scale.setScalar(d.glow * (1 + f * 1.1)); }
}
// all on and steady, for a photo of it
export function still(L, sprites, power) { L.U.uLive.value = L.U.uF.value = 0; L.U.uUp.value = 9; for (const s of sprites) s.material.opacity = Math.min(1, .1 + power * .9); }
export const loose = (now, live = 1) => { LOOSE.uT.value = now / 1000 % 3600; LOOSE.uLive.value = live && !CALM.matches ? 1 : 0; };
