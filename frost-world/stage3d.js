// Frost Runes: the one 3D stage the tangle and the road share (2b build 2).
// Build 1 kept the renderer, scene and camera inside fp3d.js. The road (2b
// build 2) stands in the same space, in front of the tangle, so you can see
// the tangle from the road and the swing between them is one camera move;
// so the stage is its own module, and each view adds its own things to it
// (onBuild) and draws through it (render).
import FWGL from './gl.js';

const T = FWGL.THREE, VW = 320, VH = 180, FOG = 0x1e283e;
let gl = null, scene = null, camera = null, blur = null, lost = false;
const builders = [];

function build() {
  scene = new T.Scene(); scene.background = new T.Color(FOG); scene.fog = new T.Fog(FOG, .5, 5);
  // TUNE.fov is across the picture, as in 2a; three.js wants it up and down
  const vfov = 2 * Math.atan(Math.tan(FW_WORLD.TUNE.fov * Math.PI / 360) * VH / VW) * 180 / Math.PI;
  camera = new T.PerspectiveCamera(vfov, VW / VH, .05, 8); camera.rotation.order = 'YXZ';
  blur = FWGL.blocky(gl.target, camera);
  builders.forEach(fn => fn(scene));
}

const STAGE = {
  ok: false,
  get scene() { if (!scene && gl) build(); return scene; },
  get camera() { return camera; },
  get renderer() { return gl && gl.renderer; },
  get lost() { return lost; },
  // fn(scene) runs whenever the scene is built: at the first draw, and again
  // after a lost 3D context comes back
  onBuild(fn) { builders.push(fn); if (scene) fn(scene); },
  rebuild() { scene = null; },
  // pose: { x, y, z, yaw, pitch }, in tiles and radians (three.js's yaw:
  // 0 looks down -z). view: { fog: [near, far], far }, since the tangle
  // walls off at about 4 tiles and the road sees across its layers.
  // aim the camera without drawing, so a view can ask where things stand on
  // the picture (rect) before it draws
  aim(pose, view = {}) {
    if (!scene) build();
    const f = view.fog || [.5, 5];
    scene.fog.near = f[0]; scene.fog.far = f[1];
    camera.far = view.far || f[1] + 3; camera.updateProjectionMatrix();
    camera.position.set(pose.x, pose.y, pose.z);
    camera.rotation.set(pose.pitch, pose.yaw, 0);
    camera.updateMatrixWorld();
  },
  render(g, pose, focus, view = {}) {
    STAGE.aim(pose, view);
    gl.renderer.setRenderTarget(gl.target); gl.renderer.render(scene, camera);
    blur.render(gl.renderer, focus);
    g.drawImage(gl.canvas, 0, 0);
  },
  // where a thing stands on the 320 x 180 picture (null behind the camera)
  rect(x, y, z, w, h) { return FWGL.screenRect(camera, x, y, z, w, h); },
};

if (FWGL.ok) try { gl = FWGL.create(VW, VH); } catch (e) { gl = null; }
if (gl) {
  STAGE.ok = true;
  gl.renderer.setClearColor(FOG);
  // a phone that puts the tab away can take the 3D away too; when it comes
  // back, everything is built and uploaded again
  gl.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; });
  gl.canvas.addEventListener('webglcontextrestored', () => { lost = false; FWGL.forget(); scene = null; });
}
window.STAGE3D = STAGE;
export default STAGE;
