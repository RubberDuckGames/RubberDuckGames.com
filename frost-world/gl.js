// Frost Runes: our layer on three.js (version 2b, 9 Dec).
// three.js draws the scene; this file holds what it doesn't: the game's
// pixel art turned into textures, the blocky depth blur, and finding where
// a thing lands on the 320 x 180 picture (for the faint corners and glows).
// Randi picked three.js plus our own code for the gaps ("B with A on top"),
// and the add-ons first ("why not use what's out there"). The add-ons'
// own depth of field blurs at screen sharpness with halos round see-through
// pictures; side by side with ours she picked ours, blocky, as the default,
// and kept the smooth one for the crystal lenses later.
// A tile (tx, ty) is three.js x = tx, z = ty; y is up, the floor is y 0.
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPixelatedPass } from 'three/addons/postprocessing/RenderPixelatedPass.js';
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

// WebGL2 or nothing: a probe canvas, thrown away.
const ok = (() => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (e) { return false; } })();

// The renderer draws into its own canvas at the game's size; the view then
// copies that canvas onto the game's 2D picture, so everything drawn over
// the picture (corners, the sting, glows, the sunrise) keeps working.
function create(w = 320, h = 180) {
  const canvas = document.createElement('canvas'); canvas.width = w; canvas.height = h;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: false });
  renderer.setPixelRatio(1); renderer.setSize(w, h, false);
  const target = new THREE.WebGLRenderTarget(w, h, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthTexture: new THREE.DepthTexture(w, h) });
  return { renderer, canvas, target };
}

// A picture from art.js (a canvas, or wallTex's { w, h, d }) as a texture
// with hard pixels. Cached by key, since the same wall is used hundreds of times.
const texCache = new Map();
function tex(src, key) {
  if (key != null && texCache.has(key)) return texCache.get(key);
  let c = src;
  if (!(src instanceof HTMLCanvasElement)) {
    c = document.createElement('canvas'); c.width = src.w; c.height = src.h;
    c.getContext('2d').putImageData(new ImageData(src.d, src.w, src.h), 0, 0);
  }
  const t = new THREE.CanvasTexture(c);
  t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.SRGBColorSpace;
  if (key != null) texCache.set(key, t);
  return t;
}
// After a lost WebGL context the textures have to go up again.
const forget = () => texCache.forEach(t => { t.needsUpdate = true; });

// The blocky blur, from the side-by-side test: each game pixel is sampled
// whole, then softened by a 12-tap disk whose radius grows with how far its
// depth is from the focus, up to 3.5 game pixels.
function blocky(target, camera) {
  const material = new THREE.ShaderMaterial({
    uniforms: { img: { value: target.texture }, dep: { value: target.depthTexture }, res: { value: new THREE.Vector2(target.width, target.height) }, near: { value: camera.near }, far: { value: camera.far }, focus: { value: 1 }, k: { value: .5 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `#include <packing>
      uniform sampler2D img, dep; uniform vec2 res; uniform float near, far, focus, k; varying vec2 vUv;
      float dist(vec2 uv){ return -perspectiveDepthToViewZ(texture2D(dep, uv).x, near, far); }
      void main(){
        vec2 uv = (floor(vUv * res) + .5) / res;
        float r = clamp(abs(dist(uv) - focus) * k, 0., 3.5);
        vec3 a = texture2D(img, uv).rgb; float n = 1.;
        for (int i = 0; i < 12; i++) { float an = float(i) * 2.39996, rr = r * sqrt((float(i) + .5) / 12.);
          a += texture2D(img, uv + vec2(cos(an), sin(an)) * rr / res).rgb; n += 1.; }
        gl_FragColor = vec4(a / n, 1.);
        #include <colorspace_fragment>
      }`,
    depthTest: false, depthWrite: false,
  });
  const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material));
  return {
    material,
    render(renderer, focus, k = (window.FW_WORLD && FW_WORLD.TUNE.blurK) || .5) {
      material.uniforms.focus.value = focus; material.uniforms.k.value = k;
      material.uniforms.near.value = camera.near; material.uniforms.far.value = camera.far;
      renderer.setRenderTarget(null); renderer.render(scene, cam);
    },
  };
}

// The smooth blur, three.js's own add-ons: kept for the lenses, unused in
// build 1. It draws at the renderer's own size.
function smooth(renderer, scene, camera, focus) {
  const s = renderer.getSize(new THREE.Vector2());
  const comp = new EffectComposer(renderer); comp.setPixelRatio(1); comp.setSize(s.x, s.y);
  comp.addPass(new RenderPixelatedPass(1, scene, camera, { normalEdgeStrength: 0, depthEdgeStrength: 0 }));
  comp.addPass(new BokehPass(scene, camera, { focus, aperture: .0016, maxblur: .011 }));
  comp.addPass(new OutputPass());
  return comp;
}

// Where a world box lands on the picture: its 8 corners projected, then the
// rectangle round them, or null when it's behind the camera.
const v = new THREE.Vector3();
function screenRect(camera, x, y, z, w, h, W = 320, H = 180) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity, seen = false;
  for (const dx of [-w / 2, w / 2]) for (const dz of [-w / 2, w / 2]) for (const dy of [0, h]) {
    v.set(x + dx, y + dy, z + dz).project(camera);
    if (v.z < -1 || v.z > 1) continue;
    seen = true;
    const sx = (v.x + 1) / 2 * W, sy = (1 - v.y) / 2 * H;
    x0 = Math.min(x0, sx); y0 = Math.min(y0, sy); x1 = Math.max(x1, sx); y1 = Math.max(y1, sy);
  }
  return seen ? { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } : null;
}

const FWGL = { ok, THREE, create, tex, forget, blocky, smooth, screenRect };
window.FWGL = FWGL;
export { ok, THREE, create, tex, forget, blocky, smooth, screenRect };
export default FWGL;
