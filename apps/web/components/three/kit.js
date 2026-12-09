// Shared pieces for the hero scenes (serviceGlobeScene.js, visaDeskScene.js): easing, shapes, icon textures,
// camera fitting and a render loop that only runs while the stage is on screen.
import * as THREE from "three";
import { ICON } from "@/lib/site";

export const TAU = Math.PI * 2, D2R = Math.PI / 180;
export const clamp01 = v => Math.min(1, Math.max(0, v));
export const easeIO = k => (k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
export const easeBack = k => (k <= 0 ? 0 : 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2));
export const canvas2d = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };

const roundedShape = (x, y, k) => {
  const s = new THREE.Shape();
  s.moveTo(-x + k, -y); s.lineTo(x - k, -y); s.quadraticCurveTo(x, -y, x, -y + k); s.lineTo(x, y - k); s.quadraticCurveTo(x, y, x - k, y);
  s.lineTo(-x + k, y); s.quadraticCurveTo(-x, y, -x, y - k); s.lineTo(-x, -y + k); s.quadraticCurveTo(-x, -y, -x + k, -y);
  return s;
};
/** A w × h × d slab with rounded corners and bevelled edges, centred, thickness along z. */
export function roundedBox(w, h, d, r) {
  const b = Math.min(.022, d / 3), x = w / 2 - b, y = h / 2 - b;
  const g = new THREE.ExtrudeGeometry(roundedShape(x, y, Math.min(r, x, y)), { depth: d - 2 * b, bevelThickness: b, bevelSize: b, bevelSegments: 4, curveSegments: 10 });
  g.center(); return g;
}
/** A flat rounded rectangle facing +z, with uvs running 0 to 1 across it (for a texture). */
export function roundedRect(w, h, r) {
  const g = new THREE.ShapeGeometry(roundedShape(w / 2, h / 2, Math.min(r, w / 2, h / 2)), 10), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w + .5, p.getY(i) / h + .5);
  return g;
}

/** One of the site's line icons as an image, stroked in any colour. */
export function iconImage(name, stroke = "#fff", size = 256) {
  return new Promise(done => {
    const img = new Image();
    img.onload = () => done(img); img.onerror = () => done(null);
    img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2.5 -2.5 29 29" width="${size}" height="${size}" fill="none" stroke="${stroke}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${ICON[name] || ""}</svg>`);
  });
}
export const texture = (c, keep) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return keep ? keep(t) : t; };
/** The icons white with a soft shadow, as textures (null where an icon failed to load). */
export async function iconTextures(names) {
  const imgs = await Promise.all(names.map(n => iconImage(n)));
  return imgs.map(img => {
    if (!img) return null;
    const c = canvas2d(256, 256), g = c.getContext("2d");
    g.shadowColor = "rgba(5,11,31,.45)"; g.shadowBlur = 12; g.shadowOffsetY = 6; g.drawImage(img, 0, 0, 256, 256);
    return texture(c);
  });
}
export function radialTexture(keep, stops) {
  const c = canvas2d(128, 128), g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, col]) => gr.addColorStop(o, col)); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return texture(c, keep);
}
export const glowStops = [[0, "rgba(255,255,255,1)"], [.22, "rgba(255,255,255,.55)"], [1, "rgba(255,255,255,0)"]];
export const discStops = [[0, "#fff"], [.55, "#fff"], [.72, "rgba(255,255,255,0)"], [1, "rgba(255,255,255,0)"]];

/**
 * Puts the camera as close as it can be while every probe point stays in view, looking at `target` from slightly
 * above, then shifts the lens so the scene sits in the space left under a band at the top (for a caption).
 */
const _v = new THREE.Vector3(), _b = new THREE.Box2(), _p = new THREE.Vector2();
export function fitView(camera, w, h, probes, { elevation = .08, target = new THREE.Vector3(), side = .03 } = {}) {
  const top = Math.min(.3, 90 / h);
  camera.aspect = w / h; camera.clearViewOffset(); camera.updateProjectionMatrix();
  const measure = d => {
    camera.position.set(target.x, target.y + d * elevation, target.z + d); camera.lookAt(target); camera.updateMatrixWorld();
    _b.makeEmpty(); probes.forEach(p => { _v.copy(p).project(camera); _b.expandByPoint(_p.set(_v.x, _v.y)); });
    return _b;
  };
  let lo = 2, hi = 60;
  for (let k = 0; k < 24; k++) {
    const d = (lo + hi) / 2, b = measure(d);
    if (b.max.x - b.min.x <= 2 - 2 * side && b.max.y - b.min.y <= 2 - top - side) hi = d; else lo = d;
  }
  const b = measure(hi);
  camera.setViewOffset(w, h, (b.min.x + b.max.x) / 2 * w / 2, ((side - top) / 2 - (b.min.y + b.max.y) / 2) * h / 2, w, h);
  camera.updateProjectionMatrix();
}

/** Calls frame(dt) every animation frame while the canvas is on screen and the tab is visible (never when reduced). */
export function runLoop(canvas, renderer, frame, reduced) {
  let running = false, seen = true, last = 0;
  const tick = now => { const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; frame(dt); };
  const update = () => {
    const on = !reduced && seen && !document.hidden;
    if (on === running) return;
    running = on; last = performance.now(); renderer.setAnimationLoop(on ? tick : null);
  };
  const io = new IntersectionObserver(([en]) => { seen = en.isIntersecting; update(); }, { rootMargin: "80px" });
  io.observe(canvas); document.addEventListener("visibilitychange", update);
  if (reduced) frame(0); else update();
  return () => { renderer.setAnimationLoop(null); running = false; io.disconnect(); document.removeEventListener("visibilitychange", update); };
}

/** A transparent renderer with sensible defaults, a soft studio environment for reflections, and a disposal list. */
export async function makeStage(canvas) {
  const { RoomEnvironment } = await import("three/addons/environments/RoomEnvironment.js");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;
  const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
  const envRT = pmrem.fromScene(room, .04); scene.environment = envRT.texture; room.dispose(); pmrem.dispose();
  const trash = [envRT], keep = o => (trash.push(o), o);
  const dispose = () => {
    trash.forEach(o => o.dispose());
    const lostAlready = renderer.getContext().isContextLost();
    renderer.dispose(); if (!lostAlready) renderer.forceContextLoss();
  };
  return { renderer, scene, keep, dispose };
}
