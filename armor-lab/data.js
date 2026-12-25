// Armor Lab: every piece, shape, material and weapon, as numbers (22 Dec).
// The shapes themselves are drawn in suit3d.js, by the same ids; this file
// is only what each one does, so the rules can be tested without 3D.
//
// Five styles mix freely (DESIGN.md): knight, soldier (WW2 style), trooper
// (space trooper, our own), power (the flying suit) and foam, the shapes the
// middle kid tester builds for real out of boxes, tubes and slabs.
//
// Per shape: armor (points, before the material), kg (before the material),
// and where it has them: thrust (newtons of jet), supply (power the piece
// makes), draw (power it uses), lights (it glows when powered), glide.
// Every number here is ours. Steel is the yardstick: armor 1, kg 1.
const AL_DATA = (() => {
  const S = (id, style, armor, kg, more = {}) => ({ id, style, armor, kg, ...more });
  const NONE = S('none', null, 0, 0);

  const AREAS = ['head', 'chest', 'shoulders', 'arms', 'hands', 'legs', 'feet', 'back', 'weapons'];

  // layer: under (close to the body), armor (plates over it), extra (on top).
  // more: shown only behind the More button, so the middle kid tester's
  // first look has the pieces that matter.
  // side: a left and right pair, drawn mirrored from one shape.
  const PIECES = [
    { id: 'hood', area: 'head', layer: 'under', shapes: [NONE, S('coif', 'knight', 3, 2), S('cap', 'soldier', 1, .3), S('flighthood', 'power', 1, .3), S('padhood', 'trooper', 1, .3)] },
    { id: 'helmet', area: 'head', layer: 'armor', shapes: [NONE,
      S('greathelm', 'knight', 14, 4), S('visorhelm', 'knight', 12, 3.5), S('tinhat', 'soldier', 8, 1.2),
      S('domehelm', 'trooper', 10, 2), S('facehelm', 'power', 12, 2.5, { draw: 2, lights: 1 }), S('visorpod', 'power', 10, 2, { draw: 2, lights: 1 }),
      S('boxhelm', 'foam', 4, .5), S('bikehelm', 'foam', 5, .8)] },
    { id: 'crest', area: 'head', layer: 'extra', more: true, shapes: [NONE, S('plume', 'knight', 0, .2), S('horns', 'knight', 1, .4), S('headlamp', 'soldier', 0, .3, { draw: 1, lights: 1 }), S('antenna', 'trooper', 0, .2, { draw: 1, lights: 1 }), S('fin', 'power', 1, .3), S('ears', 'corgi', 0, .2), S('bill', 'duck', 0, .2)] },

    { id: 'body', area: 'chest', layer: 'under', shapes: [NONE, S('gambeson', 'knight', 4, 3), S('chainmail', 'knight', 10, 9), S('fatigues', 'soldier', 2, 1.5), S('bodysuit', 'trooper', 3, 1.5), S('flightsuit', 'power', 3, 2)] },
    { id: 'chest', area: 'chest', layer: 'armor', shapes: [NONE,
      S('breastplate', 'knight', 20, 9), S('flakvest', 'soldier', 12, 5), S('trooperplate', 'trooper', 16, 5),
      S('coreplate', 'power', 18, 6, { supply: 100, lights: 1 }), S('ribplate', 'power', 16, 5, { supply: 70, lights: 1 }), S('foamslab', 'foam', 6, 1)] },
    { id: 'belt', area: 'chest', layer: 'extra', more: true, shapes: [NONE, S('swordbelt', 'knight', 0, 1), S('webbing', 'soldier', 1, 2), S('utilbelt', 'trooper', 1, 1.5), S('powerbelt', 'power', 2, 1.5, { draw: 1, lights: 1 })] },
    { id: 'emblem', area: 'chest', layer: 'extra', shapes: [NONE, S('star', null, 0, 0), S('ring', null, 0, 0), S('bolt', null, 0, 0), S('cross', null, 0, 0), S('wing', null, 0, 0), S('crest', null, 0, 0), S('paw', 'corgi', 0, 0), S('duck', 'duck', 0, 0)] },

    { id: 'shoulders', area: 'shoulders', layer: 'armor', side: true, shapes: [NONE, S('pauldron', 'knight', 10, 4), S('epaulet', 'soldier', 4, 1), S('bells', 'trooper', 8, 2), S('pods', 'power', 10, 2.5, { draw: 1, lights: 1 }), S('blocks', 'foam', 3, .6)] },

    { id: 'upper', area: 'arms', layer: 'armor', side: true, shapes: [NONE, S('rerebrace', 'knight', 6, 2), S('armband', 'soldier', 1, .2), S('tarm', 'trooper', 5, 1.2), S('parm', 'power', 6, 1.5, { draw: 1, lights: 1 }), S('tube', 'foam', 2, .3)] },
    { id: 'elbow', area: 'arms', layer: 'armor', side: true, more: true, shapes: [NONE, S('couter', 'knight', 3, .6), S('elbowpad', 'soldier', 2, .3), S('telbow', 'trooper', 3, .4), S('pelbow', 'power', 3, .5)] },
    { id: 'forearm', area: 'arms', layer: 'armor', side: true, shapes: [NONE, S('vambrace', 'knight', 6, 1.6), S('bracer', 'soldier', 2, .4), S('tfore', 'trooper', 5, 1), S('pfore', 'power', 6, 1.4, { draw: 1, lights: 1 }), S('ftube', 'foam', 2, .3)] },

    { id: 'gloves', area: 'hands', layer: 'armor', side: true, shapes: [NONE, S('gauntlet', 'knight', 5, 1.2), S('workglove', 'soldier', 1, .2), S('tglove', 'trooper', 3, .4), S('palmjet', 'power', 4, .8, { thrust: 150, draw: 15, lights: 1 }), S('fingers', 'foam', 1, .2)] },

    { id: 'thigh', area: 'legs', layer: 'armor', side: true, shapes: [NONE, S('cuisse', 'knight', 8, 2.5), S('cargo', 'soldier', 2, .5), S('tthigh', 'trooper', 6, 1.5), S('pthigh', 'power', 7, 1.8, { draw: 1, lights: 1 }), S('fthigh', 'foam', 2, .4)] },
    { id: 'knee', area: 'legs', layer: 'armor', side: true, more: true, shapes: [NONE, S('poleyn', 'knight', 3, .6), S('kneepad', 'soldier', 2, .3), S('tknee', 'trooper', 3, .4), S('pknee', 'power', 3, .5)] },
    { id: 'shin', area: 'legs', layer: 'armor', side: true, shapes: [NONE, S('greave', 'knight', 7, 2), S('gaiter', 'soldier', 2, .4), S('tshin', 'trooper', 6, 1.4), S('pshin', 'power', 7, 1.6, { draw: 1, lights: 1 }), S('fshin', 'foam', 2, .4)] },

    { id: 'boots', area: 'feet', layer: 'armor', side: true, shapes: [NONE, S('sabaton', 'knight', 4, 1.6), S('combat', 'soldier', 2, 1.2), S('tboot', 'trooper', 3, 1), S('jetboot', 'power', 5, 2, { thrust: 260, draw: 20, lights: 1 }), S('boxboot', 'foam', 2, .6)] },

    { id: 'back', area: 'back', layer: 'extra', shapes: [NONE,
      S('cape', 'knight', 0, 1), S('radio', 'soldier', 2, 4, { supply: 2, draw: 1, lights: 1 }), S('tpack', 'trooper', 3, 3, { supply: 20, lights: 1 }),
      // the jet pack carries its own fuel, so it powers itself: a suit with
      // no power core can still fly on one, but not on jet boots alone
      S('jetpack', 'power', 3, 5, { thrust: 650, supply: 60, draw: 60, lights: 1 }), S('wings', 'power', 2, 3, { glide: 1 }), S('boxpack', 'foam', 2, .8), S('tail', 'corgi', 0, .3)] },
  ];

  // Metals and the rest. armor and kg multiply the shape's numbers. look:
  // how it's drawn (colour, metalness, roughness).
  const MATS = [
    { id: 'steel', armor: 1, kg: 1, look: { c: '#b9c0c8', m: .95, r: .3 } },
    { id: 'iron', armor: .9, kg: 1.1, look: { c: '#6d7076', m: .9, r: .5 } },
    { id: 'bronze', armor: .8, kg: 1.1, look: { c: '#c48a4a', m: .95, r: .35 } },
    { id: 'gold', armor: .5, kg: 1.4, look: { c: '#e7bf4f', m: 1, r: .25 } },
    { id: 'titanium', armor: .85, kg: .55, look: { c: '#9aa6b4', m: .85, r: .4 } },
    { id: 'carbon', armor: .9, kg: .4, look: { c: '#2b2e33', m: .3, r: .45 } },
    { id: 'ceramic', armor: .8, kg: .6, look: { c: '#eef0f2', m: .05, r: .35 } },
    { id: 'leather', armor: .4, kg: .5, look: { c: '#7a4e2e', m: 0, r: .8 } },
    { id: 'foam', armor: .25, kg: .15, look: { c: '#e9e9e6', m: 0, r: .95 } },
  ];
  // Paint over the material (or none, the bare material). Paint changes the
  // colour, not the numbers.
  const PAINTS = [
    { id: 'none' }, { id: 'red', c: '#b3261e' }, { id: 'black', c: '#1d1f23' }, { id: 'white', c: '#f1f1ee' },
    { id: 'olive', c: '#5b6236' }, { id: 'navy', c: '#1f2d55' }, { id: 'blue', c: '#2f6fd1' }, { id: 'sky', c: '#7fb8e6' },
    { id: 'green', c: '#2f8a4a' }, { id: 'yellow', c: '#f0c419' }, { id: 'orange', c: '#e2701f' }, { id: 'purple', c: '#6c3fb0' },
    { id: 'grey', c: '#6e737b' }, { id: 'tan', c: '#b89a6a' }, { id: 'corgi', c: '#d98a3a' }, { id: 'duck', c: '#f5cc2a' },
  ];
  const WEARS = ['shiny', 'worn', 'rusty'];
  const BEATS = ['steady', 'pulse', 'blink', 'chase'];   // how a light glows (glow.js)
  const LIGHTS = [{ id: 'cyan', c: '#4fe3ff' }, { id: 'white', c: '#f4f8ff' }, { id: 'red', c: '#ff4040' }, { id: 'amber', c: '#ffb02e' },
    { id: 'green', c: '#55ff7a' }, { id: 'blue', c: '#4f7dff' }, { id: 'purple', c: '#c46bff' }];

  // hand: right (a weapon), left (a weapon or a shield), mount (on the suit).
  // kind: melee (reach in metres), shot (speed m/s, grav: how much it arcs),
  // shield (armor while it's up). Every number ours.
  const WEAPONS = [
    { id: 'sword', style: 'knight', hands: ['right', 'left'], kind: 'melee', reach: 1.8, dmg: 1, kg: 1.5, every: .45 },
    { id: 'axe', style: 'knight', hands: ['right', 'left'], kind: 'melee', reach: 1.6, dmg: 2, kg: 2.5, every: .75 },
    { id: 'spear', style: 'knight', hands: ['right'], kind: 'melee', reach: 2.6, dmg: 1, kg: 2, every: .55 },
    { id: 'kite', style: 'knight', hands: ['left'], kind: 'shield', armor: 8, kg: 4 },
    { id: 'round', style: null, hands: ['left'], kind: 'shield', armor: 8, kg: 3 },
    { id: 'rifle', style: 'soldier', hands: ['right'], kind: 'shot', speed: 34, grav: .1, dmg: 1, kg: 4, every: .5 },
    { id: 'grenade', style: 'soldier', hands: ['right', 'left'], kind: 'shot', speed: 11, grav: 1, dmg: 2, kg: .6, every: 1.2, lob: true },
    { id: 'shovel', style: 'soldier', hands: ['right', 'left'], kind: 'melee', reach: 1.5, dmg: 1, kg: 1.2, every: .5 },
    { id: 'riot', style: 'soldier', hands: ['left'], kind: 'shield', armor: 10, kg: 5 },
    { id: 'blaster', style: 'trooper', hands: ['right', 'left'], kind: 'shot', speed: 30, grav: 0, dmg: 1, kg: 1.5, every: .3, glow: 1 },
    { id: 'longblaster', style: 'trooper', hands: ['right'], kind: 'shot', speed: 42, grav: 0, dmg: 2, kg: 3, every: .8, glow: 1 },
    { id: 'energy', style: 'trooper', hands: ['left'], kind: 'shield', armor: 6, kg: 1, draw: 10, lights: 1 },
    { id: 'darts', style: 'power', hands: ['mount'], kind: 'shot', speed: 24, grav: .3, dmg: 1, kg: 1, every: .25, draw: 5 },
    { id: 'cannon', style: 'power', hands: ['mount'], kind: 'shot', speed: 28, grav: .05, dmg: 2, kg: 3, every: .9, draw: 10, glow: 1 },
    // Randi, 22 Dec: "a way to fight with a fart attack". A green cloud a
    // few metres ahead that knocks over what's in it.
    { id: 'toot', style: null, hands: ['mount'], kind: 'gas', range: 3, radius: 2.4, dmg: 2, kg: 1.5, every: 1.4 },
    { id: 'armshield', style: 'power', hands: ['left'], kind: 'shield', armor: 8, kg: 2, draw: 2, lights: 1 },
  ];
  const HANDS = ['right', 'left', 'mount'];

  // A whole suit of one style, the Style button's starting point. Pieces not
  // named are left off.
  const STYLES = {
    knight: { set: 'knight', mat: 'steel', paint: 'none', light: 'amber', shapes: { hood: 'coif', helmet: 'greathelm', crest: 'plume', body: 'gambeson', chest: 'breastplate', belt: 'swordbelt', shoulders: 'pauldron', upper: 'rerebrace', elbow: 'couter', forearm: 'vambrace', gloves: 'gauntlet', thigh: 'cuisse', knee: 'poleyn', shin: 'greave', boots: 'sabaton', back: 'cape' }, dog: { dhelm: 'dknight', dvest: 'dplate', dboots: 'dpaws', dback: 'dcape' }, arms: { right: 'sword', left: 'kite' }, weapons: { right: 'sword', left: 'kite' } },
    soldier: { set: 'field', soft: ['chest', 'shoulders', 'upper', 'forearm', 'gloves', 'thigh', 'back', 'boots'], mat: 'steel', paint: 'olive', light: 'amber', shapes: { hood: 'cap', helmet: 'tinhat', body: 'fatigues', chest: 'flakvest', belt: 'webbing', shoulders: 'epaulet', upper: 'armband', forearm: 'bracer', gloves: 'workglove', thigh: 'cargo', knee: 'kneepad', shin: 'gaiter', boots: 'combat', back: 'radio' }, dog: { dhelm: 'dsteel', dvest: 'dflak', dback: 'dradio' }, arms: { right: 'rifle', left: 'tower' }, weapons: { right: 'rifle', left: 'riot' } },
    trooper: { set: 'scout', mat: 'ceramic', paint: 'none', light: 'blue', shapes: { hood: 'padhood', helmet: 'domehelm', crest: 'antenna', body: 'bodysuit', chest: 'trooperplate', belt: 'utilbelt', shoulders: 'bells', upper: 'tarm', elbow: 'telbow', forearm: 'tfore', gloves: 'tglove', thigh: 'tthigh', knee: 'tknee', shin: 'tshin', boots: 'tboot', back: 'tpack' }, dog: { dhelm: 'ddome', dvest: 'dtrooper', dboots: 'dpaws' }, arms: { right: 'blaster', left: 'round' }, weapons: { right: 'blaster', left: 'energy' } },
    power: { set: 'ace', mat: 'titanium', paint: 'navy', light: 'cyan', shapes: { hood: 'flighthood', helmet: 'facehelm', body: 'flightsuit', chest: 'coreplate', emblem: 'bolt', shoulders: 'pods', upper: 'parm', elbow: 'pelbow', forearm: 'pfore', gloves: 'palmjet', thigh: 'pthigh', knee: 'pknee', shin: 'pshin', boots: 'jetboot', back: 'jetpack' }, dog: { dhelm: 'dpower', dvest: 'dcore', dboots: 'djets', dback: 'djetpack' }, arms: { mount: 'gatling', left: 'kite' }, weapons: { mount: 'darts', left: 'armshield' } },
    // two more from the part creator's sets (round 3)
    hoplite: { set: 'hoplite', mat: 'bronze', paint: 'none', light: 'amber', shapes: { body: 'gambeson' }, dog: { dhelm: 'dknight', dvest: 'dplate', dback: 'dcape' }, arms: { right: 'spear', left: 'round' }, weapons: { right: 'spear', left: 'round' } },
    dragon: { set: 'dragon', mat: 'steel', paint: 'red', light: 'amber', shapes: { body: 'bodysuit' }, dog: { dhelm: 'dsteel', dvest: 'dtrooper', dback: 'dwings' }, arms: { right: 'axe', left: 'kite' }, weapons: { right: 'axe', left: 'kite' } },
    foam: { set: 'box', mat: 'foam', paint: 'none', light: 'white', shapes: { helmet: 'boxhelm', chest: 'foamslab', shoulders: 'blocks', upper: 'tube', forearm: 'ftube', gloves: 'fingers', thigh: 'fthigh', shin: 'fshin', boots: 'boxboot', back: 'boxpack' }, dog: { dvest: 'dfoam' }, arms: { right: 'ball', left: 'round' }, weapons: { left: 'round' } },
  };

  // The lab corgi's armor (Randi, 22 Dec: "so dog armor?"). Four pieces,
  // in the suit's chest finish so the two match. It doesn't change the
  // suit's numbers; jets let the corgi fly alongside in the test hall.
  const DOG = [
    { id: 'dhelm', shapes: ['none', 'dknight', 'dsteel', 'ddome', 'dpower'] },
    { id: 'dvest', shapes: ['none', 'dplate', 'dflak', 'dtrooper', 'dcore', 'dfoam'] },
    { id: 'dboots', shapes: ['none', 'dpaws', 'djets'] },
    { id: 'dback', shapes: ['none', 'dcape', 'djetpack', 'dwings', 'dradio'] },
    { id: 'dgun', shapes: ['none'] },   // its own weapon, always a made one (24 Dec)
  ];
  const DOG_FLIES = ['djets', 'djetpack', 'dwings'];

  // Skins (Randi, 22 Dec: "armor that can be skinned like a duck or
  // corgi"): the suit he built, repainted, with a few pieces added. Unlike
  // a style it keeps every piece he picked.
  const SKINS = {
    corgi: { paint: 'corgi', light: 'amber', add: { crest: 'ears', emblem: 'paw' }, emblemPaint: 'white', backIfNone: 'tail' },
    duck: { paint: 'duck', light: 'amber', add: { crest: 'bill', emblem: 'duck' }, emblemPaint: 'orange' },
  };

  const piece = id => PIECES.find(p => p.id === id);
  const shape = (pid, sid) => (piece(pid)?.shapes || []).find(s => s.id === sid) || NONE;
  const mat = id => MATS.find(m => m.id === id) || MATS[0];
  const weapon = id => WEAPONS.find(w => w.id === id) || null;
  return { BUDDIES: ['corgi', 'cat', 'dino', 'duck'], DOG, DOG_FLIES, SKINS, AREAS, PIECES, MATS, PAINTS, WEARS, LIGHTS, BEATS, WEAPONS, HANDS, STYLES, piece, shape, mat, weapon };
})();
if (typeof module === 'object') module.exports = AL_DATA;
