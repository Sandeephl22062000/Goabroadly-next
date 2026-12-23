// The home page's journey globe in WebGL: a navy planet dotted with land, Ahmedabad glowing orange, and the route a
// student takes, driven by scroll (setProgress, 0 to 1, from components/JourneySection.tsx):
//   0.00-0.25  Free counselling: the globe turns to Ahmedabad and its pin pulses
//   0.25-0.50  University applications: the arc draws to London and a document appears at its pin
//   0.50-0.75  Visa filing: the paper plane flies the arc and London gets its stamp
//   0.75-1.00  Departure and support: the camera pulls back and the routes to all four cities draw
// Shared pieces from kit.js (renderer, one-stage-at-a-time loop, textures); land dots from landMask.js, the same
// points as the /services globe.
import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { clamp01, easeIO, easeBack, canvas2d, texture, radialTexture, glowStops, discStops, runLoop, makeStage } from "./kit";
import { LAND_N, LAND } from "./landMask";
import { HOME, CITIES } from "./journeyPlaces";

const D2R = Math.PI / 180;
const xyz = (lat, lon, r = 1) => new THREE.Vector3(r * Math.cos(lat * D2R) * Math.sin(lon * D2R), r * Math.sin(lat * D2R), r * Math.cos(lat * D2R) * Math.cos(lon * D2R));
const SEG = 64;                                       // points along each arc
const LIFT = .35;                                     // the arcs' peak above the surface

const RIM_VS = `varying vec3 vN; varying vec3 vV;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const RIM_FS = `uniform vec3 uColor; varying vec3 vN; varying vec3 vV;
void main(){
  float i = pow(clamp(-dot(normalize(vN), normalize(vV)) / .5, 0., 1.), 3.) * .9;   // a thin glow just outside the edge
  gl_FragColor = vec4(uColor, i);
  #include <colorspace_fragment>
}`;

/** The great-circle route from a to b, rising LIFT above the surface at its middle. Routes longer than about 63° rise
 *  less (they would leave the canvas over the pole) and hug the globe, passing behind it. A single Bézier, as before,
 *  ballooned far past the far pin once the two places were more than a quarter of the globe apart. */
function arcCurve(a, b) {
  const A = xyz(a.lat, a.lon, 1).normalize(), B = xyz(b.lat, b.lon, 1).normalize();
  const angle = A.angleTo(B), lift = LIFT * Math.min(1, (1.1 / Math.max(angle, .01)) ** 2), pts = [];
  for (let k = 0; k <= 24; k++) {
    const t = k / 24, w = Math.sin(angle) || 1;
    const p = angle < 1e-4 ? A.clone()
      : A.clone().multiplyScalar(Math.sin((1 - t) * angle) / w).add(B.clone().multiplyScalar(Math.sin(t * angle) / w));
    pts.push(p.normalize().multiplyScalar(1.003 + lift * Math.sin(Math.PI * t)));
  }
  return new THREE.CatmullRomCurve3(pts);
}
/** The home page's arc, as it was before the great-circle routes: a quadratic Bézier whose middle rises LIFT above the surface. */
function bezierArc(a, b) {
  const A = xyz(a.lat, a.lon, 1.003), B = xyz(b.lat, b.lon, 1.003);
  const peak = A.clone().add(B).normalize().multiplyScalar(1 + LIFT);
  const C = peak.multiplyScalar(4).sub(A).sub(B).multiplyScalar(.5);   // so that the curve passes through the peak at t = 0.5
  return new THREE.QuadraticBezierCurve3(A, C, B);
}

/** A sheet of paper with lines (the application) and a round ink stamp (the visa), as sprite textures. */
function docCanvas() {
  const c = canvas2d(128, 160), g = c.getContext("2d");
  g.fillStyle = "#F5F7FF"; g.beginPath(); g.roundRect(14, 8, 100, 140, 10); g.fill();
  g.fillStyle = "#2F6BFF"; g.fillRect(30, 30, 52, 10);
  g.fillStyle = "#9AA6C7"; [56, 76, 96, 116].forEach((y, i) => g.fillRect(30, y, i === 3 ? 40 : 68, 7));
  return c;
}
function stampCanvas() {
  const c = canvas2d(160, 160), g = c.getContext("2d");
  g.strokeStyle = g.fillStyle = "#C62828"; g.lineWidth = 7;
  g.beginPath(); g.arc(80, 80, 70, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(80, 80, 56, 0, Math.PI * 2); g.stroke();
  g.font = "700 26px Sora, system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle";
  g.save(); g.translate(80, 80); g.rotate(-.2); g.fillText("VISA", 0, -10); g.font = "600 17px Inter, system-ui, sans-serif"; g.fillText("APPROVED", 0, 16); g.restore();
  return c;
}
/** A folded paper plane pointing along +z, wings in the xz plane. */
function planeGeometry() {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([
    0, 0, 1, -.55, .02, -.6, 0, 0, -.35,               // left wing
    0, 0, 1, 0, 0, -.35, .55, .02, -.6,                // right wing
    0, 0, 1, 0, -.18, -.45, 0, 0, -.35,                // keel
  ], 3));
  g.computeVertexNormals(); g.scale(.05, .05, .05);
  return g;
}

/**
 * Builds the scene on `canvas`. Options: lite (fewer dots), onLost (the GPU dropped the context), and for the
 * /study-abroad hero, explore: every route to `places` drawn, no scroll story; focus(lat, lon) turns the globe to a
 * place in 900 ms. Returns { setProgress(p), focus(lat, lon), dispose() }.
 * @param {HTMLCanvasElement} canvas
 * Pins are one instanced mesh (Ahmedabad first, then `places`); in explore mode each pin pulses once as the globe appears.
 * `orangePins` paints the cities' pins orange like Ahmedabad's (the /about hero). `classic` keeps the home page's globe
 * as it was designed: Bézier arcs and the dark palette in both themes.
 * @param {{ lite?: boolean, onLost?: () => void, explore?: boolean, places?: { name: string, lat: number, lon: number }[], orangePins?: boolean, classic?: boolean }} [opts]
 */
export async function createJourneyGlobe(canvas, { lite = false, onLost, explore = false, places = CITIES, orangePins = false, classic = false } = {}) {
  const stage = await makeStage(canvas), { renderer, scene, keep } = stage;
  const camera = new THREE.PerspectiveCamera(35, 1, .1, 50);
  camera.position.set(0, 0, 3.6);

  scene.add(new THREE.AmbientLight(0xffffff, .6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(-3, 3, 2.5); scene.add(sun);   // from the upper left

  const rig = new THREE.Group(); scene.add(rig);       // floats gently
  const globe = new THREE.Group(); rig.add(globe);     // turns to face the step's place

  const oceanMat = keep(new THREE.MeshStandardMaterial({ color: 0x0B1736, roughness: .78, metalness: .05, envMapIntensity: .35 }));
  globe.add(new THREE.Mesh(keep(new THREE.SphereGeometry(1, lite ? 48 : 96, lite ? 32 : 64)), oceanMat));

  /* land as dots (every other one on lite devices) */
  const bits = Uint8Array.from(atob(LAND), ch => ch.charCodeAt(0)), GA = Math.PI * (3 - Math.sqrt(5)), pts = [];
  for (let i = 0; i < LAND_N; i += lite ? 2 : 1) {
    if (!((bits[i >> 3] >> (i & 7)) & 1)) continue;
    const y = 1 - (i + .5) * 2 / LAND_N, r = Math.sqrt(1 - y * y), a = i * GA;      // same points as scripts/land-mask.mjs
    pts.push(Math.cos(a) * r * 1.004, y * 1.004, Math.sin(a) * r * 1.004);
  }
  const dotGeo = keep(new THREE.BufferGeometry()); dotGeo.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
  const dotMat = keep(new THREE.PointsMaterial({
    color: 0x6EE7F9, size: lite ? .03 : .024, map: radialTexture(keep, discStops), transparent: true, opacity: .6, depthWrite: false, alphaTest: .05,
  }));
  globe.add(new THREE.Points(dotGeo, dotMat));
  // the light theme: a mid-blue ocean with white land, instead of a near-black ball on the pale page
  const applyTheme = () => {
    const light = !classic && document.documentElement.dataset.gaTheme === "light";
    oceanMat.color.set(light ? 0x1E3A8A : 0x0B1736);
    dotMat.color.set(light ? 0xFFFFFF : 0x6EE7F9); dotMat.opacity = light ? 1 : .6;
  };
  const themeWatch = new MutationObserver(applyTheme);
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ga-theme"] });
  applyTheme();

  /* the atmosphere: a thin blue rim */
  rig.add(new THREE.Mesh(keep(new THREE.SphereGeometry(1.06, 64, 48)), keep(new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(0x2F6BFF) } }, vertexShader: RIM_VS, fragmentShader: RIM_FS,
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }))));

  /* pins */
  const glowTex = radialTexture(keep, glowStops);
  const pinAt = [HOME, ...places].map(c => xyz(c.lat, c.lon, 1.006));
  const pinSize = pinAt.map((_, i) => i ? .014 : .022);
  const pinColor = i => !i || orangePins ? 0xFF8A3D : 0xF5F7FF;
  const dots = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(1, 16, 12)), keep(new THREE.MeshBasicMaterial()), pinAt.length);
  const tint = new THREE.Color();
  pinAt.forEach((_, i) => dots.setColorAt(i, tint.set(pinColor(i))));
  globe.add(dots);
  const glows = pinAt.map((at, i) => {
    const glow = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex, color: pinColor(i), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));
    glow.position.copy(at); glow.scale.setScalar(pinSize[i] * 9); globe.add(glow);
    return glow;
  });
  const m4p = new THREE.Matrix4(), q0 = new THREE.Quaternion(), s3 = new THREE.Vector3();
  /** Pin i at `k` times its size; its glow at `glow` (default: in step). */
  const setPin = (i, k, glow = pinSize[i] * 9 * k) => { dots.setMatrixAt(i, m4p.compose(pinAt[i], q0, s3.setScalar(pinSize[i] * k))); glows[i].scale.setScalar(glow); };
  pinAt.forEach((_, i) => setPin(i, 1));
  // the pulse once the globe appears (explore mode): each pin swells and settles in turn
  const born = i => explore ? 1 + 1.3 * Math.sin(Math.PI * clamp01((time - .35 - i * .09) / .55)) : 1;
  const ring = new THREE.Mesh(keep(new THREE.RingGeometry(.03, .036, 48)), keep(new THREE.MeshBasicMaterial({ color: 0xFF8A3D, transparent: true, depthWrite: false, side: THREE.DoubleSide })));
  ring.position.copy(pinAt[0]); ring.lookAt(pinAt[0].clone().multiplyScalar(2)); globe.add(ring);   // the pulse, flat on the ground

  /* routes from Ahmedabad (drawn progressively with instanceCount) */
  const routes = places.map(c => {
    const curve = (classic ? bezierArc : arcCurve)(HOME, c), pos = [];
    curve.getPoints(SEG).forEach(p => pos.push(p.x, p.y, p.z));
    const geo = keep(new LineGeometry()); geo.setPositions(pos);
    const mat = keep(new LineMaterial({ color: 0xFF8A3D, linewidth: 2, transparent: true, depthWrite: false }));
    const line = new Line2(geo, mat); line.computeLineDistances(); globe.add(line);
    return { curve, geo, mat, line };
  });

  /* the paper plane, the document and the stamp */
  const plane = new THREE.Mesh(keep(planeGeometry()), keep(new THREE.MeshStandardMaterial({ color: 0xF5F7FF, side: THREE.DoubleSide, roughness: .5 })));
  globe.add(plane);
  const sprite = (c, w, h) => { const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: texture(c, keep), transparent: true, depthWrite: false }))); s.scale.set(w, h, 1); globe.add(s); return s; };
  const doc = sprite(docCanvas(), .1, .125), stamp = sprite(stampCanvas(), .16, .16);
  const london = xyz(places[0].lat, places[0].lon, 1);
  doc.position.copy(london).multiplyScalar(1.13); stamp.position.copy(london).multiplyScalar(1.1);

  /* where to look, step by step (lat, lon of the point facing the camera) and how far away */
  const mid = (a, b) => { const v = xyz(a.lat, a.lon).add(xyz(b.lat, b.lon)).normalize(); return { lat: Math.asin(v.y) / D2R, lon: Math.atan2(v.x, v.z) / D2R }; };
  const VIEWS = [
    // distances: 3 with a 35° lens would crop the globe (its angular radius at 3 is 19.5°), so 3.4 keeps it whole
    { lat: 18, lon: 40, d: 3.6 },                     // the opening view
    { lat: HOME.lat, lon: HOME.lon, d: 3.4 },         // step 1: Ahmedabad
    { ...mid(HOME, places[0]), d: 3.4 },              // steps 2 and 3: the route to London
    { lat: 24, lon: 45, d: 4.6 },                     // step 4: the camera pulls back over the whole network
  ];
  const lerpView = (a, b, k) => {
    let dl = b.lon - a.lon; dl = ((dl + 540) % 360) - 180;   // the shorter way round
    return { lat: a.lat + (b.lat - a.lat) * k, lon: a.lon + dl * k, d: a.d + (b.d - a.d) * k };
  };
  const viewAt = p => {
    if (p < .12) return lerpView(VIEWS[0], VIEWS[1], easeIO(p / .12));
    if (p < .25) return VIEWS[1];
    if (p < .4) return lerpView(VIEWS[1], VIEWS[2], easeIO((p - .25) / .15));
    if (p < .75) return VIEWS[2];
    return lerpView(VIEWS[2], VIEWS[3], easeIO(clamp01((p - .75) / .15)));
  };

  /* size and resolution */
  const fit = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // keep the whole globe in view on narrow stages: widen the vertical field instead of cropping the sides
    camera.fov = w < h ? 2 * Math.atan(Math.tan(17.5 * D2R) / camera.aspect) / D2R : 35;
    camera.updateProjectionMatrix();
    const res = new THREE.Vector2(); renderer.getDrawingBufferSize(res);
    routes.forEach(r => r.mat.resolution.copy(res));
  };

  /* the animation */
  let target = 0, p = 0, time = 0, view = { ...VIEWS[0] };
  let tween = null, picked = -1;                       // explore mode: the turn to a place, and which place
  const up = new THREE.Vector3(), ahead = new THREE.Vector3(), here = new THREE.Vector3(), m4 = new THREE.Matrix4();
  function exploreFrame(dt) {
    time += dt;
    if (tween) {
      const k = clamp01((performance.now() - tween.t0) / 900);
      view = lerpView(tween.from, tween.to, easeIO(k));
      if (k === 1) tween = null;
    } else view.lon += dt * 2;                         // a slow drift while nothing is picked
    globe.rotation.set(view.lat * D2R, -view.lon * D2R, 0, "XYZ");
    camera.position.set(0, 0, view.d);
    rig.position.y = Math.sin(time * Math.PI * 2 * .2) * .02;
    const beat = (time * .8) % 1;
    ring.scale.setScalar(1 + beat * 2.2); ring.material.opacity = (1 - beat) * .6;
    setPin(0, born(0));
    places.forEach((_, i) => { const on = i === picked, b = born(i + 1); setPin(i + 1, (on ? 1.8 : 1) * b, (on ? .2 : .126) * b); });
    dots.instanceMatrix.needsUpdate = true;
    renderer.render(scene, camera);
  }
  function frame(dt) {
    if (explore) return exploreFrame(dt);
    time += dt;
    p += (target - p) * (dt ? 1 - Math.exp(-dt * 10) : 1);
    view = viewAt(p);
    globe.rotation.set(view.lat * D2R, -view.lon * D2R, 0, "XYZ");
    camera.position.set(0, 0, view.d);
    rig.position.y = Math.sin(time * Math.PI * 2 * .2) * .02;                         // idle float, 0.2 Hz

    // step 1: Ahmedabad pulses (stronger while its step is on)
    const focus = p < .3 ? 1 : .35, beat = (time * .8) % 1;
    ring.scale.setScalar(1 + beat * 2.2 * focus); ring.material.opacity = (1 - beat) * .9 * focus;
    glows[0].scale.setScalar(.2 + Math.sin(time * 4) * .02 * focus);

    // step 2: the first arc draws; the document appears at London
    const k2 = clamp01((p - .27) / .2);
    routes[0].geo.instanceCount = Math.round(k2 * SEG);
    const kd = easeBack(clamp01((p - .42) / .08));
    doc.visible = kd > .01; doc.scale.set(.1 * kd, .125 * kd, 1);
    // step 3: the plane flies it; the stamp lands at the end
    const t = clamp01((p - .5) / .22);
    plane.visible = p > .48;
    routes[0].curve.getPoint(Math.max(t, .001), here);
    routes[0].curve.getPoint(Math.min(1, Math.max(t, .001) + .02), ahead);
    if (ahead.distanceToSquared(here) < 1e-8) ahead.copy(here).add(here.clone().cross(new THREE.Vector3(0, 1, 0)).multiplyScalar(.01));
    up.copy(here).normalize();
    m4.lookAt(ahead, here, up); plane.quaternion.setFromRotationMatrix(m4); plane.position.copy(here);
    const ks = easeBack(clamp01((p - .7) / .06));
    stamp.visible = ks > .01; stamp.scale.setScalar(.16 * (ks > 0 ? 1.6 - .6 * ks : 0));
    stamp.material.rotation = -.2;
    if (p > .78) doc.visible = false;
    // step 4: every route draws
    for (let i = 1; i < routes.length; i++) routes[i].geo.instanceCount = Math.round(clamp01((p - .76 - i * .03) / .14) * SEG);
    places.forEach((_, i) => { const on = i === 0 ? p > .3 : p > .76 + i * .03; setPin(i + 1, on ? 1.3 : .8, pinSize[i + 1] * 9); glows[i + 1].material.opacity = on ? 1 : .35; });
    dots.instanceMatrix.needsUpdate = true;

    renderer.render(scene, camera);
  }

  const resizer = new ResizeObserver(fit);
  let stopLoop = () => {};
  const lost = e => { e.preventDefault(); stopLoop(); onLost?.(); };
  canvas.addEventListener("webglcontextlost", lost);
  if (explore) {                                       // the whole network, from Ahmedabad's side of the world
    view = { lat: 22, lon: 60, d: 3.9 };
    routes.forEach(r => { r.geo.instanceCount = SEG; });
    plane.visible = doc.visible = stamp.visible = false;
  }
  fit(); resizer.observe(canvas);
  stopLoop = runLoop(canvas, renderer, frame, false);

  return {
    setProgress(v) { target = clamp01(v); },
    focus(lat, lon) {
      picked = places.findIndex(c => c.lat === lat && c.lon === lon);
      tween = { from: { ...view }, to: { lat: lat * .6, lon, d: 3.6 }, t0: performance.now() };
    },
    dispose() {
      stopLoop(); resizer.disconnect(); themeWatch.disconnect(); canvas.removeEventListener("webglcontextlost", lost);
      stage.dispose();
    },
  };
}
