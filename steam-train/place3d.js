// Where the map's squares are in the 3D world, for all its files: a square is
// U metres, and the middle of the map is the middle of the world.
export const U = 7.2, SUN = [60, 74, 44];
export const wx = x => (x - W / 2) * U, wz = y => (y - H / 2) * U;
