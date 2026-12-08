// The /services hero in WebGL: a dotted Earth with India lit up, flights from Ahmedabad to the destinations we cover
// (a little airliner rides each one), and the twelve services orbiting as glossy tiles. Hover a tile for its name,
// click it to jump to that service. Drag to spin the globe. Built on demand by ServiceGlobe.jsx.
import * as THREE from "three";
import { TAU, D2R, clamp01, easeIO, easeBack, roundedBox, iconTextures, radialTexture, glowStops, discStops, fitView, runLoop, makeStage } from "./kit";
import { LAND_N, LAND, INDIA } from "./landMask";

const HOME = [23.03, 72.58];                 // Ahmedabad (the home page uses the same point)
// the home page's destinations, in its order: city, country, lat, lon
const ROUTES = [
  ["London", "United Kingdom", 51.5, -0.12], ["Toronto", "Canada", 43.65, -79.38], ["Sydney", "Australia", -33.87, 151.21],
  ["New York", "USA", 40.71, -74.0], ["Berlin", "Germany", 52.52, 13.4], ["Dublin", "Ireland", 53.35, -6.26],
  ["Auckland", "New Zealand", -36.85, 174.76], ["Paris", "France", 48.86, 2.35], ["Amsterdam", "Netherlands", 52.37, 4.9],
  ["Singapore", "Singapore", 1.35, 103.82],
];
const RO = 1.7;                             // orbit radius of the service tiles (the globe's radius is 1)
const CYCLE = 5.4;                           // seconds per flight

const PAL = light => light
  ? { base: "#D9E4FB", rim: "#FFFFFF", dotA: "#2F6BFF", dotB: "#173A9E", india: "#EA6A1C", grid: "#2F6BFF", gridK: .16, glow: "#2F6BFF", glowK: .5,
      track: "#2F6BFF", trackK: .45, ring2: "#E2631B", arcA: "#2F6BFF", arcB: "#E2631B", plane: "#2456D6", dest: "#1F4FD8", spark: .7, add: false, stars: false }
  : { base: "#0B1A45", rim: "#2F63E0", dotA: "#6EE7F9", dotB: "#2F6BFF", india: "#FF8A3D", grid: "#6EE7F9", gridK: .1, glow: "#3C8CFF", glowK: .78,
      track: "#6EE7F9", trackK: .5, ring2: "#FF8A3D", arcA: "#6EE7F9", arcB: "#FF8A3D", plane: "#F5F7FF", dest: "#6EE7F9", spark: 1, add: true, stars: true };

const xyz = (lat, lon, r = 1) => new THREE.Vector3(r * Math.cos(lat * D2R) * Math.sin(lon * D2R), r * Math.sin(lat * D2R), r * Math.cos(lat * D2R) * Math.cos(lon * D2R));
const wrap = d => ((d + 540) % 360) - 180;

/* ── shaders ── */
const FRESNEL_VS = `varying vec3 vN; varying vec3 vV;
void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`;
const BASE_FS = `uniform vec3 uBase, uRim; varying vec3 vN; varying vec3 vV;
void main(){
  vec3 n = normalize(vN); float f = 1. - max(dot(n, normalize(vV)), 0.);
  float l = dot(n, normalize(vec3(-.5, .6, .65))) * .5 + .5;      // soft light from the top left
  gl_FragColor = vec4(uBase * (.6 + .52 * l) + uRim * pow(f, 3.) * .62, 1.);
  #include <colorspace_fragment>
}`;
const ATMO_FS = `uniform vec3 uColor; uniform float uK; varying vec3 vN; varying vec3 vV;
void main(){
  float i = pow(clamp(-dot(normalize(vN), normalize(vV)) / .55, 0., 1.), 3.4) * uK;   // brightest at the globe's edge
  gl_FragColor = vec4(uColor, i);
  #include <colorspace_fragment>
}`;
const DOTS_VS = `attribute float aIndia; attribute float aSeed;
uniform float uScale, uSize, uTime;
varying float vFace; varying float vIndia; varying float vTw; varying float vY;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  vFace = dot(normalize(normalMatrix * position), normalize(-mv.xyz));
  vIndia = aIndia; vY = position.y;
  vTw = .72 + .28 * sin(uTime * 1.7 + aSeed * 50.);
  gl_PointSize = uSize * (1. + aIndia * .45) * uScale / -mv.z;
  gl_Position = projectionMatrix * mv;
}`;
const DOTS_FS = `uniform vec3 uA, uB, uIndia; uniform float uOpacity;
varying float vFace; varying float vIndia; varying float vTw; varying float vY;
void main(){
  float d = length(gl_PointCoord - .5); if (d > .5) discard;
  float a = smoothstep(.5, .28, d) * smoothstep(.02, .4, vFace) * uOpacity;      // fade towards the rim
  vec3 c = mix(mix(uB, uA, smoothstep(-.7, .8, vY)) * vTw, uIndia, vIndia);
  gl_FragColor = vec4(c, a);
  #include <colorspace_fragment>
}`;
const ARC_VS = `varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
const ARC_FS = `uniform vec3 uA, uB; uniform float uHead, uFade; varying float vU;
void main(){
  if (vU > uHead) discard;
  float k = smoothstep(uHead - .24, uHead, vU);                     // a bright comet just behind the plane
  gl_FragColor = vec4(mix(uA, uB, vU) + k * k * k * .3, (.38 + .62 * k * k) * uFade);
  #include <colorspace_fragment>
}`;

/* ── the airliner ── */
function buildPlane(keep) {                     // the home page's airliner, in miniature: nose along +z, 1 unit long
  const g = new THREE.Group();
  const mat = color => keep(new THREE.MeshStandardMaterial({ color, roughness: .35, metalness: .12 }));
  const white = mat(0xF5F7FF), orange = mat(0xFF8A3D), blue = mat(0x2F6BFF);
  const add = (geo, m) => { const o = new THREE.Mesh(keep(geo), m); g.add(o); return o; };
  const body = [[0, -.5], [.03, -.48], [.07, -.32], [.095, -.08], [.1, .2], [.088, .36], [.055, .46], [0, .5]].map(([r, y]) => new THREE.Vector2(r, y));
  add(new THREE.LatheGeometry(body, 24), white).rotation.x = Math.PI / 2;
  const flat = (pts, depth, m) => {               // an outline in the x/z plane, extruded downwards
    const geo = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z))), { depth, bevelEnabled: false });
    geo.rotateX(Math.PI / 2); return add(geo, m);
  };
  flat([[-.62, -.12], [-.62, -.05], [-.08, .16], [.08, .16], [.62, -.05], [.62, -.12], [.08, -.02], [-.08, -.02]], .025, white).position.y = -.03;
  flat([[-.64, -.12], [-.64, -.05], [-.56, -.04], [-.56, -.115]], .03, orange).position.y = -.025;      // wing tips
  flat([[.56, -.115], [.56, -.04], [.64, -.05], [.64, -.12]], .03, orange).position.y = -.025;
  flat([[-.25, -.44], [-.25, -.39], [-.03, -.31], [.03, -.31], [.25, -.39], [.25, -.44]], .02, blue).position.y = .02;
  const fin = new THREE.ExtrudeGeometry(new THREE.Shape([[-.5, .02], [-.34, .02], [-.43, .3], [-.5, .3]].map(([z, y]) => new THREE.Vector2(z, y))), { depth: .02, bevelEnabled: false });
  fin.rotateY(-Math.PI / 2); fin.translate(-.01, 0, 0); add(fin, orange);
  for (const s of [-1, 1]) { const e = add(new THREE.CylinderGeometry(.045, .038, .16, 16), blue); e.rotation.x = Math.PI / 2; e.position.set(s * .27, -.075, .07); }
  g.userData.body = white;
  return g;
}

/**
 * items: [{ slug, name, icon, tint }] in journey order. Callbacks: onCaption({ city, country }), onHover(index or -1),
 * onTip(x, y) while a tile is hovered, onPick(slug), onLost(). Returns { dispose }.
 */
export async function createServiceGlobe(canvas, { items, reduced = false, onCaption, onHover, onTip, onPick, onLost }) {
  const stage = await makeStage(canvas), { renderer, scene, keep } = stage;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 60);
  const key = new THREE.DirectionalLight(0xFFF1E0, 1.4); key.position.set(-3, 4, 5);
  scene.add(new THREE.HemisphereLight(0xE4ECFF, 0x1B2B66, 1.1), key);
  const rig = new THREE.Group(); scene.add(rig);                    // leans towards the mouse
  const glowTex = radialTexture(keep, glowStops), discTex = radialTexture(keep, discStops);
  const glowMat = color => keep(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));

  /* ── the globe ── */
  const globe = new THREE.Group(); rig.add(globe);
  const base = new THREE.Mesh(keep(new THREE.SphereGeometry(1, 96, 64)),
    keep(new THREE.ShaderMaterial({ uniforms: { uBase: { value: new THREE.Color() }, uRim: { value: new THREE.Color() } }, vertexShader: FRESNEL_VS, fragmentShader: BASE_FS })));
  globe.add(base);

  const bits = Uint8Array.from(atob(LAND), ch => ch.charCodeAt(0)), india = new Set(INDIA), GA = Math.PI * (3 - Math.sqrt(5));
  const P = [], F = [], S = [];
  for (let i = 0; i < LAND_N; i++) {
    if (!((bits[i >> 3] >> (i & 7)) & 1)) continue;
    const y = 1 - (i + .5) * 2 / LAND_N, r = Math.sqrt(1 - y * y), a = i * GA;      // same points as scripts/land-mask.mjs
    P.push(Math.cos(a) * r * 1.004, y * 1.004, Math.sin(a) * r * 1.004); F.push(india.has(i) ? 1 : 0); S.push(Math.random());
  }
  const dotGeo = keep(new THREE.BufferGeometry());
  dotGeo.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  dotGeo.setAttribute("aIndia", new THREE.Float32BufferAttribute(F, 1));
  dotGeo.setAttribute("aSeed", new THREE.Float32BufferAttribute(S, 1));
  const dots = new THREE.Points(dotGeo, keep(new THREE.ShaderMaterial({
    uniforms: { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uIndia: { value: new THREE.Color() }, uScale: { value: 500 }, uSize: { value: .0105 }, uTime: { value: 0 }, uOpacity: { value: 0 } },
    vertexShader: DOTS_VS, fragmentShader: DOTS_FS, transparent: true, depthWrite: false,
  })));
  globe.add(dots);

  const gridPts = [];                                                 // a light graticule every 30°
  for (let lat = -60; lat <= 60; lat += 30) for (let k = 0; k < 96; k++) gridPts.push(xyz(lat, k / 96 * 360, 1.001), xyz(lat, (k + 1) / 96 * 360, 1.001));
  for (let lon = 0; lon < 180; lon += 30) for (let k = 0; k < 96; k++) gridPts.push(xyz(k / 96 * 360 - 180, lon, 1.001), xyz((k + 1) / 96 * 360 - 180, lon, 1.001));   // past ±90° the circle comes back down the far side
  const grid = new THREE.LineSegments(keep(new THREE.BufferGeometry().setFromPoints(gridPts)), keep(new THREE.LineBasicMaterial({ transparent: true, depthWrite: false })));
  globe.add(grid);

  const atmo = new THREE.Mesh(keep(new THREE.SphereGeometry(1.2, 64, 48)), keep(new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color() }, uK: { value: 1 } }, vertexShader: FRESNEL_VS, fragmentShader: ATMO_FS,
    side: THREE.BackSide, transparent: true, depthWrite: false,
  })));
  rig.add(atmo);
  const halo = new THREE.Sprite(glowMat(0x2F6BFF)); halo.scale.setScalar(3.6); halo.position.z = -1.4; rig.add(halo);

  /* ── places: Ahmedabad and the destinations ── */
  const onSurface = (lat, lon) => { const g = new THREE.Group(), v = xyz(lat, lon, 1.006); g.position.copy(v); g.lookAt(v.clone().multiplyScalar(2)); globe.add(g); return g; };
  const ringGeo = keep(new THREE.RingGeometry(.03, .038, 48)), discGeo = keep(new THREE.CircleGeometry(1, 32));
  const flatMat = (color, opacity = 1) => keep(new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide }));

  const home = onSurface(...HOME);
  const homeDot = new THREE.Mesh(discGeo, flatMat(0xFF8A3D)); homeDot.scale.setScalar(.024); home.add(homeDot);
  const homePulse = [0, 1].map(() => { const m = new THREE.Mesh(ringGeo, flatMat(0xFF8A3D, 0)); home.add(m); return m; });
  const beam = new THREE.Mesh(keep(new THREE.CylinderGeometry(.004, .004, .18, 8)), flatMat(0xFFB27A, .9)); beam.rotation.x = Math.PI / 2; beam.position.z = .09; home.add(beam);
  const beacon = new THREE.Sprite(glowMat(0xFF8A3D)); beacon.scale.setScalar(.24); beacon.position.z = .18; home.add(beacon);

  const hv = xyz(...HOME).normalize(), qI = new THREE.Quaternion(), qt = new THREE.Quaternion();
  const arcs = ROUTES.map(([city, country, lat, lon]) => {
    const dv = xyz(lat, lon).normalize(), q = new THREE.Quaternion().setFromUnitVectors(hv, dv), lift = .05 + hv.angleTo(dv) * .17, pts = [];
    for (let k = 0; k <= 48; k++) { qt.slerpQuaternions(qI, q, k / 48); pts.push(hv.clone().applyQuaternion(qt).multiplyScalar(1.008 + lift * Math.sin(Math.PI * k / 48))); }
    const curve = new THREE.CatmullRomCurve3(pts);
    const mat = keep(new THREE.ShaderMaterial({
      uniforms: { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uHead: { value: 0 }, uFade: { value: 0 } },
      vertexShader: ARC_VS, fragmentShader: ARC_FS, transparent: true, depthWrite: false,
    }));
    globe.add(new THREE.Mesh(keep(new THREE.TubeGeometry(curve, 140, .0078, 8, false)), mat));
    const spot = onSurface(lat, lon);
    const dot = new THREE.Mesh(discGeo, flatMat(0x6EE7F9)); dot.scale.setScalar(.014); spot.add(dot);
    const ring = new THREE.Mesh(ringGeo, flatMat(0x6EE7F9, 0)); spot.add(ring);
    const mid = hv.clone().applyQuaternion(qt.slerpQuaternions(qI, q, .5));
    return { city, country, curve, mat, dot, ring, fade: 0, pulse: 9, arrived: false, lat: Math.asin(mid.y) / D2R, lon: Math.atan2(mid.x, mid.z) / D2R };
  });

  const plane = buildPlane(keep); globe.add(plane);
  const trail = new THREE.Sprite(glowMat(0xFF9A4D)); trail.scale.setScalar(.2); globe.add(trail);

  /* ── the services in orbit ── */
  const orbit = new THREE.Group(); orbit.rotation.set(.46, 0, -.15); rig.add(orbit);
  const trackMat = keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false }));
  const track = new THREE.Mesh(keep(new THREE.TorusGeometry(RO, .0042, 8, 256)), trackMat); track.rotation.x = Math.PI / 2; orbit.add(track);
  const outer = new THREE.Group(); outer.rotation.set(1.18, 0, .52); rig.add(outer);
  const ringPts = [];
  for (let k = 0; k < 120; k++) { const a = k / 120 * TAU; ringPts.push(Math.cos(a) * 1.3, 0, Math.sin(a) * 1.3); }
  const dotted = new THREE.Points(keep(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(ringPts, 3))),
    keep(new THREE.PointsMaterial({ size: .075, map: discTex, transparent: true, depthWrite: false })));
  outer.add(dotted);
  const runners = [[orbit, 0, 0x6EE7F9, .5], [outer, 1.3, 0xFF8A3D, -.55]].map(([parent, r, color, speed]) => {
    const s = new THREE.Sprite(glowMat(color)); s.scale.setScalar(.22); parent.add(s); return { s, r, speed };
  });

  const icons = (await iconTextures(items.map(s => s.icon))).map(t => t && keep(t));
  const tileGeo = keep(roundedBox(.28, .28, .08, .08)), iconGeo = keep(new THREE.PlaneGeometry(.18, .18));
  const tiles = items.map((s, i) => {
    const g = new THREE.Group(); orbit.add(g);
    const body = new THREE.Mesh(tileGeo, keep(new THREE.MeshStandardMaterial({ color: new THREE.Color(s.tint).lerp(new THREE.Color(0x0B1736), .12), roughness: .28, metalness: .2, envMapIntensity: .9 })));
    body.userData.i = i; g.add(body);
    if (icons[i]) { const ic = new THREE.Mesh(iconGeo, keep(new THREE.MeshBasicMaterial({ map: icons[i], transparent: true, depthWrite: false }))); ic.position.z = .043; g.add(ic); }
    return { g, body, a: i / items.length * TAU, scale: 0 };
  });

  const starPos = [];
  for (let k = 0; k < 260; k++) starPos.push((Math.random() - .5) * 15, (Math.random() - .5) * 10, -3 - Math.random() * 6);
  const stars = new THREE.Points(keep(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3))),
    keep(new THREE.PointsMaterial({ size: .1, map: discTex, transparent: true, depthWrite: false, color: 0xBFD3FF, opacity: .7 })));
  rig.add(stars);

  /* ── light or dark ── */
  let pal;
  function applyTheme() {
    const p = pal = PAL(document.documentElement.dataset.gaTheme === "light"), blend = p.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    base.material.uniforms.uBase.value.set(p.base); base.material.uniforms.uRim.value.set(p.rim);
    const du = dots.material.uniforms; du.uA.value.set(p.dotA); du.uB.value.set(p.dotB); du.uIndia.value.set(p.india);
    grid.material.color.set(p.grid); grid.material.opacity = p.gridK;
    atmo.material.uniforms.uColor.value.set(p.glow); atmo.material.uniforms.uK.value = p.glowK; atmo.material.blending = blend;
    halo.material.color.set(p.glow); halo.material.opacity = p.add ? .32 : .18; halo.material.blending = blend;
    trackMat.color.set(p.track); trackMat.opacity = p.trackK; trackMat.blending = blend;
    dotted.material.color.set(p.ring2); dotted.material.opacity = p.add ? .7 : .55;
    arcs.forEach(a => { a.mat.uniforms.uA.value.set(p.arcA); a.mat.uniforms.uB.value.set(p.arcB); a.mat.blending = blend; a.dot.material.color.set(p.dest); a.ring.material.color.set(p.dest); });
    [beacon, trail, ...runners.map(r => r.s)].forEach(o => { o.material.blending = blend; o.material.needsUpdate = true; });
    plane.userData.body.color.set(p.plane);
    [base, atmo, halo, grid, dotted, ...arcs.map(a => a.mat)].forEach(o => { (o.material || o).needsUpdate = true; });
    stars.visible = p.stars;
    if (reduced) frame(0);
  }

  /* ── size: keep the orbit inside the stage ── */
  // points that must stay in view: the tile orbit (with room for a hovered tile), the dotted ring and the globe
  let ro = RO;                                                         // narrower stages pull the orbit in
  const probes = [];
  const setOrbit = r => {
    ro = r; track.scale.setScalar(r / RO); probes.length = 0;
    orbit.updateMatrix(); outer.updateMatrix();
    for (let k = 0; k < 48; k++) {
      const a = k / 48 * TAU;
      for (const dy of [-.24, .24]) probes.push(new THREE.Vector3(Math.cos(a) * (r + .24), dy, Math.sin(a) * (r + .24)).applyMatrix4(orbit.matrix));
      probes.push(new THREE.Vector3(Math.cos(a) * 1.34, 0, Math.sin(a) * 1.34).applyMatrix4(outer.matrix));
      probes.push(new THREE.Vector3(Math.cos(a) * 1.08, Math.sin(a) * 1.08, 0));
    }
  };
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    setOrbit(w / h < 1 ? 1.46 : RO);
    fitView(camera, w, h, probes);
    dots.material.uniforms.uScale.value = renderer.domElement.height / (2 * Math.tan(camera.fov * D2R / 2));
    if (reduced) frame(0);
  }

  /* ── pointer: hover, click, drag, lean ── */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), lean = new THREE.Vector2(), pickables = [base, ...tiles.map(t => t.body)];
  let hover = -1, inside = false, drag = null, hold = 0;
  const aim = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
  const pick = () => { ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(pickables, false)[0]; return hit && hit.object !== base ? hit.object.userData.i : -1; };
  const setHover = i => { if (i === hover) return; hover = i; if (!drag) canvas.style.cursor = i >= 0 ? "pointer" : "grab"; onHover?.(i); };
  const onWindowMove = e => { if (e.pointerType === "mouse") lean.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
  const onMove = e => {
    aim(e); inside = true;
    if (drag) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) drag.moved = true;
      lonC -= (e.clientX - drag.lx) * .32; drag.lx = e.clientX; hold = time + 2.6;
    }
    if (reduced) { setHover(pick()); frame(0); }
  };
  const onDown = e => { if (e.button) return; aim(e); drag = { x: e.clientX, y: e.clientY, lx: e.clientX, moved: false }; canvas.setPointerCapture?.(e.pointerId); canvas.style.cursor = "grabbing"; };
  const onUp = e => {
    if (drag && !drag.moved) { aim(e); const i = pick(); if (i >= 0) onPick?.(items[i].slug); }
    drag = null; canvas.style.cursor = hover >= 0 ? "pointer" : "grab";
  };
  const onLeave = () => { inside = false; setHover(-1); if (reduced) frame(0); };
  const onCancel = () => { drag = null; };
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave); canvas.addEventListener("pointercancel", onCancel);
  addEventListener("pointermove", onWindowMove, { passive: true });

  /* ── the animation ── */
  const v3 = new THREE.Vector3(), pos = new THREE.Vector3(), tan = new THREE.Vector3(), up = new THREE.Vector3(), right = new THREE.Vector3(), fwd = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), qO = new THREE.Quaternion(), qFace = new THREE.Quaternion(), qSway = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0);
  let time = 0, intro = reduced ? 1 : 0, cycle = 0, route = 0, orbitA = -.8, latC = arcs[0].lat * .7, lonC = arcs[0].lon + (reduced ? 0 : 50);
  onCaption?.({ city: arcs[0].city, country: arcs[0].country });

  function frame(dt) {
    time += dt;
    intro = Math.min(1, intro + dt / 1.9);
    const ki = 1 - Math.pow(1 - intro, 3);

    if (!reduced) {
      cycle += dt;
      if (cycle > CYCLE) { cycle -= CYCLE; route = (route + 1) % arcs.length; onCaption?.({ city: arcs[route].city, country: arcs[route].country }); }
    }
    const fly = reduced ? .62 : clamp01((cycle - .8) / 2.9), e = easeIO(fly), cur = arcs[route];

    // turn the globe so the current flight sits in the middle
    if (time > hold && !drag) { const k = 1 - Math.exp(-dt * 1.3); latC += (cur.lat * .7 - latC) * k; lonC += wrap(cur.lon + Math.sin(time * .25) * 4 - lonC) * k; }
    globe.rotation.set(latC * D2R, -lonC * D2R, 0);
    globe.scale.setScalar(.82 + .18 * ki);
    dots.material.uniforms.uTime.value = time; dots.material.uniforms.uOpacity.value = ki;

    arcs.forEach((a, k) => {
      const on = k === route;
      a.fade = reduced ? +on : a.fade + ((on ? 1 : 0) - a.fade) * (1 - Math.exp(-dt * (on ? 6 : 1.8)));
      if (on) a.mat.uniforms.uHead.value = e * 1.002;               // finished flights stay drawn while they fade
      a.mat.uniforms.uFade.value = a.fade * ki;
      a.dot.scale.setScalar(on ? .019 : .013);
      if (on && fly >= 1 && !a.arrived) { a.arrived = true; a.pulse = 0; }
      if (on && fly < 1) a.arrived = false;
      a.pulse += dt; const kp = clamp01(a.pulse / 1.3);
      a.ring.scale.setScalar(1 + kp * 3); a.ring.material.opacity = a.pulse < 1.3 ? (1 - kp) * .9 : 0;
    });

    // the airliner rides the head of the flight
    if (fly > 0 && fly < 1 || reduced) {
      cur.curve.getPointAt(e, pos); cur.curve.getTangentAt(e, tan);
      up.copy(pos).normalize(); right.crossVectors(up, tan).normalize(); fwd.crossVectors(right, up);
      plane.quaternion.setFromRotationMatrix(m4.makeBasis(right, up, fwd));
      plane.position.copy(pos).addScaledVector(up, .02);
      plane.scale.setScalar(.17 * (reduced ? 1 : clamp01(Math.min(fly, 1 - fly) * 10)));
      trail.position.copy(plane.position); trail.material.opacity = .85 * pal.spark * plane.scale.x / .17;
      plane.visible = trail.visible = true;
    } else plane.visible = trail.visible = false;

    homePulse.forEach((m, i) => { const k = (time * .55 + i * .5) % 1; m.scale.setScalar(1 + k * 3.4); m.material.opacity = (1 - k) * .85 * ki; });
    beacon.material.opacity = (.75 + .25 * Math.sin(time * 3)) * ki * pal.spark;

    // services: spin up on arrival, then a slow orbit that waits while you point at a tile
    if (!reduced && hover < 0 && !drag) orbitA += dt * (.1 + (1 - ki) * 1.6);
    orbit.getWorldQuaternion(qO); qFace.copy(qO).invert().multiply(camera.quaternion);
    tiles.forEach((t, i) => {
      const a = orbitA + t.a;
      t.g.position.set(Math.cos(a) * ro, Math.sin(time * 1.4 + i * 1.7) * .035, Math.sin(a) * ro);
      t.g.quaternion.copy(qFace).multiply(qSway.setFromAxisAngle(Y, Math.sin(time * .9 + i) * .16));
      const target = (i === hover ? 1.32 : 1) * easeBack(clamp01(intro * 2.2 - i * .07));
      t.scale += (target - t.scale) * (dt ? 1 - Math.exp(-dt * 10) : 1);
      t.g.scale.setScalar(Math.max(1e-4, t.scale));
    });
    runners.forEach(r => { const a = time * r.speed, rr = r.r || ro; r.s.position.set(Math.cos(a) * rr, 0, Math.sin(a) * rr); r.s.material.opacity = ki * pal.spark; });
    trackMat.opacity = pal.trackK * ki;

    // lean towards the mouse
    if (!reduced) { const kl = 1 - Math.exp(-dt * 3); rig.rotation.x += (lean.y * .09 - rig.rotation.x) * kl; rig.rotation.y += (lean.x * .14 - rig.rotation.y) * kl; }

    if (inside && !reduced) setHover(drag?.moved ? -1 : pick());
    if (hover >= 0) {
      tiles[hover].g.getWorldPosition(v3).project(camera);
      onTip?.((v3.x * .5 + .5) * canvas.clientWidth, (-v3.y * .5 + .5) * canvas.clientHeight);
    }
    renderer.render(scene, camera);
  }

  /* ── run only while visible ── */
  const resizer = new ResizeObserver(fit), mo = new MutationObserver(applyTheme);
  let stopLoop = () => {};
  const lost = e => { e.preventDefault(); stopLoop(); onLost?.(); };
  canvas.addEventListener("webglcontextlost", lost);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ga-theme"] });
  applyTheme(); fit(); resizer.observe(canvas);
  stopLoop = runLoop(canvas, renderer, frame, reduced);

  return {
    dispose() {
      stopLoop(); resizer.disconnect(); mo.disconnect();
      removeEventListener("pointermove", onWindowMove);
      canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("pointercancel", onCancel); canvas.removeEventListener("webglcontextlost", lost);
      stage.dispose();
    },
  };
}
