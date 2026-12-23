// How a suit's lights glow (23 Dec; Randi: "light and sound flash ? light
// details in the suit? instead of just color?"). Each light has a beat as
// well as a colour, they flare when he fires, blocks or is hit, and come on
// from the boots up when the suit's built. The sums only, so they run under
// node (tests/armor-lab/glow.test.js); lights3d.js puts them on the suit.
//
// The rule that matters: never more than three flashes a second, whatever
// he's holding down. So a blink is one a second, and firing faster than
// that holds the lights up instead of flashing them again.
const GLOW = (() => {
  const BEATS = ['steady', 'pulse', 'blink', 'chase'], TAU = Math.PI * 2, APART = 400;   // ms between two flares
  const clamp = v => Math.max(0, Math.min(1, v)), ease = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
  // how bright, 0 to 1. t: seconds. h: how high on the suit, 0 to 1
  function at(beat, t, h = 0) {
    if (beat === 'pulse') return .3 + .7 * (.5 + .5 * Math.sin(t * 2.6));
    if (beat === 'blink') { const k = t - Math.floor(t); return .08 + .92 * (ease(0, .08, k) - ease(.5, .58, k)); }
    if (beat === 'chase') { const k = t * .75 - h; return .14 + .86 * Math.pow(.5 + .5 * Math.cos((k - Math.floor(k)) * TAU), 5); }
    return 1;
  }
  // the same in the shader's words: beat, t and h as above
  const SHADER = { steady: '1.', pulse: '.3 + .7 * (.5 + .5 * sin(uT * 2.6))', blink: '.08 + .92 * (smoothstep(0., .08, fract(uT)) - smoothstep(.5, .58, fract(uT)))', chase: '.14 + .86 * pow(.5 + .5 * cos(fract(uT * .75 - h) * 6.28318), 5.)' };
  // what sets them off: how bright, and a colour of its own or his
  const FLARE = { fire: { v: .75 }, hit: { v: 1, c: '#ff4a32' }, block: { v: 1, c: '#ffffff' } };
  const start = () => ({ f: 0, c: null, peak: -1e9, hold: 0 });
  // something happened. Returns true for a new flash, false when the last
  // one's only held up (so its sound isn't played again either)
  function flare(s, kind, now) {
    const F = FLARE[kind]; if (!F) return false; const fresh = now - s.peak >= APART; s.hold = now + (fresh ? 90 : APART);
    if (fresh) { s.peak = now; s.f = F.v; s.c = F.c || null; } else { s.f = Math.max(s.f, .6); if (F.c) s.c = F.c; } return fresh;
  }
  function fade(s, now, dt) { if (s.f > 0 && now > s.hold) { s.f *= Math.exp(-dt * 7); if (s.f < .01) s.f = 0; } return s.f; }
  // powering up: how high it's got, seconds in. Past 1 it's all on
  const UP = 1.5, rise = s => s / UP * 1.12;
  return { BEATS, APART, SHADER, FLARE, UP, at, start, flare, fade, rise };
})();
if (typeof module === 'object') module.exports = GLOW;
