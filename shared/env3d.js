// The room Armor Lab's metal reflects: a dark sphere with a few bright
// panels, blurred into a light probe. In a file of its own since round 2,
// so the lab, the hall and the helmet test sheet share it. In shared/ since
// Steam Line went 3D the same day.
import * as THREE from 'three';
const T = THREE;
export function roomEnv(renderer, top = '#1b2436', bottom = '#05070c', panels = [[0, 14, 0, 12, 4, '#ffffff', 3], [-14, 4, 6, 4, 8, '#9fd8ff', 2], [14, 5, -4, 4, 10, '#ffffff', 2.2], [0, 3, -15, 16, 2, '#4fe3ff', 1.6], [6, -6, 12, 6, 2, '#ffb36b', .8]]) {
  const pm = new T.PMREMGenerator(renderer), sc = new T.Scene(), g = new T.SphereGeometry(20, 32, 16), cols = [], ct = new T.Color(top), cb = new T.Color(bottom);
  for (let i = 0; i < g.attributes.position.count; i++) { const c = cb.clone().lerp(ct, (g.attributes.position.getY(i) / 20 + 1) / 2); cols.push(c.r, c.g, c.b); }
  g.setAttribute('color', new T.Float32BufferAttribute(cols, 3));
  sc.add(new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, side: T.BackSide })));
  for (const [x, y, z, w, h, c, k] of panels) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); }
  return pm.fromScene(sc, .035).texture;
}
