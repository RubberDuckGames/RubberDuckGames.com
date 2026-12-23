// Armor Lab's icons (round 2, 23 Dec). A kid tester didn't see that the
// helmet could be switched for the chest: the words and small pictures
// didn't read as things to press. Randi: "a helmet or chestplate icon
// outline where possible". One outline each, drawn here on a 24 square;
// every button that shows one has its word as its label for a screen reader
// and as a tip.
const ICON = (() => {
  const P = {
    head: 'M5 21v-10a7 7.5 0 0 1 14 0v10l-4-1v-4.500l1.500-3h-9l1.500 3V20z M12 3.500V12',
    chest: 'M8 3l1.500 2.500h5L16 3l4.500 3-2 6v6L12 21.500 5.500 18v-6l-2-6z M12 9v12 M6.500 13.500c2 1.500 3.500 1.500 5.500 0 2 1.500 3.500 1.500 5.500 0',
    shoulders: 'M2.500 14c0-6 4-9 6.500-9v5c-2 0-3 2-3 5z M21.500 14c0-6-4-9-6.500-9v5c2 0 3 2 3 5z M3 14.500l.5 4H6v-4 M21 14.500l-.5 4H18v-4 M9 7.500h6',
    arms: 'M7 3h10l1 5-2.500 13h-7L6 8z M6.300 8h11.400 M8 16.500h8 M12 8v8',
    hands: 'M7.500 21.500v-6L4 11.500 6 10l3 2.500V4.700a1.300 1.300 0 0 1 2.600 0V10h.4V3.500a1.300 1.300 0 0 1 2.600 0V10h.4V4.700a1.300 1.300 0 0 1 2.600 0V15l-1.500 3v3.500z M7.500 18.500h8.500',
    legs: 'M8 2.500h8l1 8-1.500 11h-7L7 10.500z M8 8l4 3.500L16 8 M8.500 13.500c2 1.500 5 1.500 7 0',
    feet: 'M8 2.500h7v10.500c0 1.500 5.500 2.500 5.500 5.500v3H8z M8 7h7 M8 18.500h12.500 M8 12.500h4',
    back: 'M6 9a6 6 0 0 1 12 0v12H6z M9.500 4V2.500h5V4 M9 21v-6.500h6V21 M4 12.500v6h2 M20 12.500v6h-2',
    weapons: 'M20.500 3.500h-4L8 12l4 4 8.500-8.500z M5.500 11.500l7 7 M8.500 15.500L4 20 M2.800 18.800l2.400 2.400 M18 6l-7 7',
    corgi: 'M12 12c3 0 5.500 3 5.500 5.500 0 3-3 3-5.500 3s-5.500 0-5.500-3C6.500 15 9 12 12 12z M5 8.500a2 2.500 0 1 0 .1 0z M19 8.500a2 2.500 0 1 0 .1 0z M9.300 3a1.800 2.500 0 1 0 .1 0z M14.700 3a1.800 2.500 0 1 0 .1 0z',
    move: 'M6 3l13 8.500-6 1.500-3 6z', plate: 'M3 17V7l5-4h5 M3 17l4 4h9l5-5v-3 M11 13l1-3.500L19 2.500 21.500 5l-7 7z',
    line: 'M3 18c4 3 5-3 8-4 M11 14l1-3.500L19 3.500 21.500 6l-7 7z', cut: 'M4 8V4h4 M16 4h4v4 M20 16v4h-4 M8 20H4v-4 M8 9h8v6H8z',
    pull: 'M2 20c5 0 5-7 10-7s5 7 10 7 M12 9.500V2.500 M8.500 5.500L12 2l3.500 3.500', push: 'M2 13c5 0 5 7.500 10 7.500S17 13 22 13 M12 3v11 M8.500 11l3.500 3.500 3.500-3.500',
    smooth: 'M2 7c3-4 5 4 8 0s5 4 8 0l3 0 M2 17h20 M12 11v3', undo: 'M8 5L3.500 9.500 8 14 M4 9.500h10a6 5 0 0 1 0 10H9', redo: 'M16 5l4.500 4.500L16 14 M20 9.500H10a6 5 0 0 0 0 10h5',
    both: 'M12 2.500v19 M9 6L3 17h6z M15 6l6 11h-6z', one: 'M12 2.500v19 M9 6L3 17h6z', add: 'M12 4v16 M4 12h16', presets: 'M4 4h6v6H4z M14 4h6v6h-6z M4 14h6v6H4z M14 14h6v6h-6z',
    bin: 'M4 6.500h16 M9 6.500V3.500h6v3 M6 6.500l1 14h10l1-14 M10 10.500v6 M14 10.500v6', copy: 'M8 8h12v12H8z M4 16V4h12', back2: 'M14 4l-8 8 8 8', wide: 'M3 12h18 M6 8.500L2.500 12 6 15.500 M18 8.500l3.500 3.500-3.500 3.500', tall: 'M12 3v18 M8.500 6L12 2.500 15.500 6 M8.500 18l3.500 3.500 3.500-3.500',
    deep: 'M3 9l6-4 12 4-6 4z M3 9v7l12 5v-8 M21 9v8l-6 4', boxy: 'M4 12a8 8 0 0 1 8-8h8v8a8 8 0 0 1-8 8H4z', turn: 'M20 12a8 8 0 1 1-3-6.200 M17.500 2v4.500H13', sharp: 'M4 20L12 4l8 16z', round: 'M12 4a8 8 0 1 0 .1 0z', brush: 'M12 6a6 6 0 1 0 .1 0z M12 2v2 M12 20v2 M2 12h2 M20 12h2',
    test: 'M7 4l13 8-13 8z', build: 'M14 6l4 4L8 20l-4-4z M12.500 7.500L16 4l5 5-3.500 3.500', explode: 'M12 9.500a2.500 2.500 0 1 0 .1 0z M12 6V2 M12 22v-4 M6 12H2 M22 12h-4 M7.500 7.500L5 5 M19 19l-2.500-2.500 M16.500 7.500L19 5 M5 19l2.500-2.500', style: 'M12 8V6a2 2 0 1 0-2-2 M12 8l9 7.500c1 1-.5 2.500-2 2.500H5c-1.500 0-3-1.500-2-2.500z M7 18v3h10v-3',
    suit: 'M12 2.500a2.500 2.500 0 1 0 .1 0z M7 9h10l1.500 7H16l-1 6H9l-1-6H5.500z', armor: 'M12 2.500l8 3v6c0 5-3.500 8.500-8 10-4.500-1.500-8-5-8-10v-6z', kg: 'M6 9h12l2.500 12h-17z M9 9a3 3 0 1 1 6 0', lift: 'M12 21V4 M5.500 10.500L12 4l6.500 6.500', power: 'M13.500 2.500L5 13.500h6l-1 8 9-11.500h-6z',
  };
  return Object.assign((k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true"><path d="${P[k]}"/></svg>`, { has: k => !!P[k], path: k => P[k] });
})();
