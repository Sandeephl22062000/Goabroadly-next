// The /visa-types hero in WebGL: the visa passport. A navy leather booklet with a gold-foil cover lies on a desk; it
// opens, and each spread is one of the page's visas: its category, name, summary, emblem and who qualifies on the left;
// a stamp box and the documents we prepare on the right. A wooden rubber stamp inks itself on the pad and stamps the
// page with that visa's mark (never "approved"), then the next page turns over by itself. Drag a page to turn it, tap
// the right page to stamp it, or use the arrow keys and Enter; the buttons under the stage turn straight to a visa or a
// category (components/JourneyPassport.jsx). Built on demand by JourneyPassport.jsx.
import * as THREE from "three";
import { maxPixelRatio } from "@/hooks/useSceneMode";
import { gateStage } from "./stageGate";
import { TAU, makeCanvas, seeded, clamp01, mix, normalFrom, leatherHeight, coverArt, siteFonts, HEAD_FONT, BODY_FONT, drawLeftPage, drawRightPage, stampMark, loadIcons, PW_PX, PH_PX } from "./passportArt";

const D2R = Math.PI / 180;
const PG_W = 1, PG_H = 1.42, COVER_T = .022, STACK_T = .05, HALF = COVER_T + STACK_T, CORNER = .06;
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const dip = s => .03 * Math.exp(-s / .075);               // pages curve down into the spine
const isLight = () => document.documentElement.dataset.gaTheme === "light";
const idle = () => new Promise(r => (window.requestIdleCallback ? requestIdleCallback(() => r(), { timeout: 300 }) : setTimeout(r, 16)));

/* the passport's parts: studio light, leather, gold foil, paper, the booklet itself (pages face up, spine along z at
   x = 0, the front half opens about it) and the wooden stamp. Sizes in world units: one page is PG_W × PG_H.          */
async function passportKit(THREE, renderer, { phone = innerWidth < 768 } = {}) {
  const aniso = renderer.capabilities.getMaxAnisotropy();
  const tex = (canvasEl, { srgb = true, repeat } = {}) => {
    const t = new THREE.CanvasTexture(canvasEl); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso;
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat); }
    return t;
  };

  /* ── a photo studio to reflect: soft boxes around a dim room ── */
  const studio = new THREE.Scene();
  studio.add(new THREE.Mesh(new THREE.BoxGeometry(14, 10, 14), new THREE.MeshBasicMaterial({ color: 0x2A2E3A, side: THREE.BackSide })));
  const panel = (w, h, x, y, z, color, power) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(power), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); studio.add(m);
  };
  panel(7, 3.4, -1, 4.6, -3.4, 0xFFF3E2, 3.6); panel(2.4, 5, -6, 1.6, 1, 0xFFD9AE, 2.2); panel(2, 5, 6, 2, -1, 0xCFE0FF, 2); panel(5, .5, 0, 2.4, 6, 0xFFFFFF, 1.4);
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environment = pmrem.fromScene(studio, .02).texture; pmrem.dispose();

  const key = new THREE.DirectionalLight(0xFFF0DC, 1.9); key.position.set(-2.2, 4.2, 1.3); key.castShadow = true;
  key.shadow.mapSize.setScalar(phone ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -2.2, right: 2.2, top: 2.2, bottom: -2.2, near: 1, far: 10 });
  key.shadow.bias = -.0004; key.shadow.normalBias = .012;
  const fill = new THREE.HemisphereLight(0xDCE8FF, 0x3A2E24, .55);

  /* ── materials ── */
  siteFonts();
  await Promise.race([Promise.all([document.fonts?.load(`600 90px ${HEAD_FONT}`), document.fonts?.load(`400 30px ${BODY_FONT}`)]), new Promise(r => setTimeout(r, 2500))]).catch(() => {});
  let logo = Object.assign(new Image(), { src: "/hero/passport-logo.webp" });   // the logo with its cap, for the gold foil
  try { await logo.decode(); } catch { logo = null; }
  const art = coverArt(logo);
  const hideN = tex(normalFrom(leatherHeight(256, 256, 15, 8), 256, 256, 1.5), { srgb: false, repeat: [2.6, 3.7] });
  const coverFace = new THREE.MeshPhysicalMaterial({
    map: tex(art.color), roughnessMap: tex(art.orm, { srgb: false }), metalnessMap: tex(art.orm, { srgb: false }), roughness: 1, metalness: 1,
    normalMap: tex(art.normal, { srgb: false }), clearcoat: .22, clearcoatRoughness: .45, envMapIntensity: 1.15
  });
  const hide = new THREE.MeshPhysicalMaterial({ color: 0x0F1D46, roughness: .55, normalMap: hideN, clearcoat: .22, clearcoatRoughness: .45 });

  const fibre = new Float32Array(128 * 128), fr = seeded(23); for (let k = 0; k < fibre.length; k++) fibre[k] = fr();
  const paperN = tex(normalFrom(fibre, 128, 128, .35), { srgb: false, repeat: [4, 5.6] });
  const pageMat = (side = THREE.FrontSide) => new THREE.MeshStandardMaterial({ roughness: .9, metalness: 0, normalMap: paperN, normalScale: new THREE.Vector2(.5, .5), side, envMapIntensity: .42 });

  const edges = makeCanvas(32, 128), eg = edges.getContext("2d"), er = seeded(41);
  eg.fillStyle = "#E9E0CA"; eg.fillRect(0, 0, 32, 128);
  for (let y = 0; y < 128; y += 4) { eg.fillStyle = `rgba(110,92,60,${.25 + er() * .3})`; eg.fillRect(0, y, 32, 1.4); }
  const edgeMat = new THREE.MeshStandardMaterial({ map: tex(edges, { repeat: [8, 1] }), roughness: .95 });
  const edgeSide = new THREE.MeshStandardMaterial({ color: 0xF1E9D4, roughness: .95 });

  const thread = new THREE.MeshStandardMaterial({ color: 0xC9A45C, roughness: .5, metalness: .3 });
  /* ── slabs with rounded outer corners (covers and page blocks) ── */
  function outline(w, h, r) {
    const pts = [[0, -h / 2], [w - r, -h / 2]];
    for (let k = 1; k <= 8; k++) { const a = -Math.PI / 2 + k / 8 * Math.PI / 2; pts.push([w - r + Math.cos(a) * r, -h / 2 + r + Math.sin(a) * r]); }
    pts.push([w, h / 2 - r]);
    for (let k = 1; k <= 8; k++) { const a = k / 8 * Math.PI / 2; pts.push([w - r + Math.cos(a) * r, h / 2 - r + Math.sin(a) * r]); }
    pts.push([0, h / 2]);
    return pts;
  }
  const mesh = (geo, mat, parent) => { const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = true; parent.add(m); return m; };
  function slab(parent, w, h, y0, y1, top, side, bottom) {
    const pts = outline(w, h, CORNER), shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const cap = (y, up, mat) => {
      const geo = new THREE.ShapeGeometry(shape); geo.rotateX(-Math.PI / 2);
      const p = geo.attributes.position, uv = geo.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / w, 1 - (p.getZ(i) + h / 2) / h);
      if (!up) { const ix = geo.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i + 1], ix[i + 2]] = [ix[i + 2], ix[i + 1]]; geo.computeVertexNormals(); }
      geo.translate(0, y, 0); mesh(geo, mat, parent);
    };
    if (top) cap(y1, true, top);
    if (bottom) cap(y0, false, bottom);
    const pos = [], uvs = []; let run = 0;
    for (let i = 0; i < pts.length; i++) {
      const [ax, az] = pts[i], [bx, bz] = pts[(i + 1) % pts.length], len = Math.hypot(bx - ax, bz - az);
      pos.push(ax, y0, az, ax, y1, az, bx, y1, bz, ax, y0, az, bx, y1, bz, bx, y0, bz);
      uvs.push(run, 0, run, 1, run + len, 1, run, 0, run + len, 1, run + len, 0); run += len;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
    geo.computeVertexNormals(); mesh(geo, side, parent);
  }

  /* ── one sheet of paper: columns from the spine (s = 0) to the outer edge (s = 1) ── */
  const COLS = [];
  for (let k = 0; k <= 8; k++) COLS.push(k / 8 * .18);
  for (let k = 1; k <= 26; k++) COLS.push(.18 + k / 26 * (PG_W - CORNER - .18));
  for (let k = 1; k <= 7; k++) COLS.push(PG_W - CORNER + Math.sin(k / 7 * Math.PI / 2) * CORNER);
  const halfDepth = s => { const d = s - (PG_W - CORNER); return d <= 0 ? PG_H / 2 : PG_H / 2 - CORNER + Math.sqrt(Math.max(0, CORNER * CORNER - d * d)); };
  // u runs 0→1 left to right on the printed page; "flip" is for faces that read from the left side
  function sheetGeo(flipU, reverse) {
    const geo = new THREE.BufferGeometry(), pos = new Float32Array(COLS.length * 2 * 3), uv = [], idx = [];
    COLS.forEach((s, i) => {
      const z = halfDepth(s), u = flipU ? 1 - s / PG_W : s / PG_W;
      uv.push(u, 1 - (-z + PG_H / 2) / PG_H, u, 1 - (z + PG_H / 2) / PG_H);
      pos.set([s, 0, -z, s, 0, z], i * 6);
      if (i < COLS.length - 1) { const a = i * 2; if (reverse) idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); else idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    });
    geo.setAttribute("position", new THREE.BufferAttribute(pos, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
    return geo;
  }
  function lay(geo, place) {                               // place(s) → [x, y]
    const p = geo.attributes.position;
    COLS.forEach((s, i) => { const [x, y] = place(s, i); p.setXY(i * 2, x, y); p.setXY(i * 2 + 1, x, y); });
    p.needsUpdate = true; geo.computeVertexNormals(); geo.computeBoundingSphere();
  }

  function buildBook() {
  /* ── the booklet ── */
    const book = new THREE.Group();
    const CW = PG_W + .022, CH = PG_H + .036;
    slab(book, CW, CH, 0, COVER_T, hide, hide, hide);
    slab(book, PG_W, PG_H, COVER_T, HALF - .031, edgeSide, edgeMat);
    const rightGeo = sheetGeo(false, false); lay(rightGeo, s => [s, HALF - dip(s)]);
    const rightPage = mesh(rightGeo, pageMat(), book); rightPage.castShadow = false;
    const rightEdge = new THREE.Group(); book.add(rightEdge);
    // the fore-edge of the right block, up to the curved page
    const lip = new THREE.BoxGeometry(PG_W - .2, .026, PG_H - .13); mesh(lip, [edgeMat, edgeMat, edgeSide, edgeSide, edgeMat, edgeMat], rightEdge).position.set(.2 + (PG_W - .2) / 2 - .004, HALF - .018, 0);

    const flap = new THREE.Group(); flap.position.y = HALF; book.add(flap);       // front half: opens about the spine
    slab(flap, PG_W, PG_H, .031, STACK_T, null, edgeMat, edgeSide);
    slab(flap, CW, CH, STACK_T, HALF, coverFace, hide, hide);
    const lip2 = new THREE.BoxGeometry(PG_W - .2, .026, PG_H - .13); mesh(lip2, [edgeMat, edgeMat, edgeSide, edgeSide, edgeMat, edgeMat], flap).position.set(.2 + (PG_W - .2) / 2 - .004, .018, 0);
    // inner left page, built as it lies when open, then turned back into the closed book
    const leftGeo = sheetGeo(true, true); lay(leftGeo, s => [-s, -dip(s)]);
    const leftPage = mesh(leftGeo, pageMat(), flap); leftPage.rotation.z = -Math.PI; leftPage.castShadow = false;
    const spine = mesh(new THREE.BoxGeometry(.014, HALF * 2, CH), hide, book); spine.position.set(-.006, HALF, 0);
    // saddle stitching in the gutter
    const stitches = new THREE.Group(); book.add(stitches);
    for (let k = -4; k <= 4; k++) { const st = mesh(new THREE.CylinderGeometry(.0032, .0032, .07, 6), thread, stitches); st.position.set(0, HALF - .0285, k * .15); st.rotation.x = Math.PI / 2; }

    return { book, flap, rightPage, leftPage, spine, stitches, rightEdge };
  }
  /* ── the rubber stamp's turned wood, brass collar and rubber face ── */
  const grainC = makeCanvas(256, 256), wg = grainC.getContext("2d"), wr = seeded(67);
  wg.fillStyle = "#8A4F27"; wg.fillRect(0, 0, 256, 256);
  for (let k = 0; k < 260; k++) { wg.strokeStyle = wr() < .5 ? `rgba(60,28,10,${.12 + wr() * .3})` : `rgba(214,150,88,${.08 + wr() * .2})`; wg.lineWidth = .5 + wr() * 3; const x = wr() * 256; wg.beginPath(); wg.moveTo(x, 0); wg.bezierCurveTo(x + wr() * 18 - 9, 80, x + wr() * 18 - 9, 170, x + wr() * 10 - 5, 256); wg.stroke(); }
  const wood = new THREE.MeshPhysicalMaterial({ map: tex(grainC, { repeat: [2, 1] }), roughness: .38, clearcoat: .85, clearcoatRoughness: .18 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xD9AE5C, metalness: 1, roughness: .24 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x15161A, roughness: .8 });
  function buildStamp() {
  /* ── the rubber stamp: turned wood, brass collar, rubber face ── */
    const stamp = new THREE.Group();
    const lathe = (pts, mat, y = 0) => { const m = mesh(new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 48), mat, stamp); m.position.y = y; return m; };
    lathe([[0, 0], [.232, 0], [.238, .008], [.238, .022], [0, .022]], rubber);
    lathe([[0, 0], [.25, 0], [.262, .012], [.262, .058], [.246, .076], [.2, .082], [0, .082]], wood, .022);
    lathe([[0, 0], [.118, 0], [.126, .008], [.12, .04], [.1, .048], [0, .048]], brass, .102);
    lathe([[0, 0], [.092, 0], [.062, .03], [.05, .1], [.056, .16], [.084, .21], [.128, .25], [.146, .3], [.138, .352], [.108, .39], [.058, .412], [0, .418]], wood, .145);
    lathe([[.052, 0], [.064, .008], [.052, .016]], brass, .235);
    const faceMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: .85 });
    const under = new THREE.Mesh(new THREE.CircleGeometry(.23, 48), faceMat); under.rotation.x = Math.PI / 2; under.position.y = -.0012; stamp.add(under);
    return { stamp, under, faceMat };
  }
  return { tex, environment, key, fill, coverFace, hide, fibre, paperN, pageMat, edgeMat, edgeSide, wood, brass, rubber, thread,
    outline, mesh, slab, COLS, halfDepth, sheetGeo, lay, buildBook, buildStamp };
}


/**
 * Builds the passport in `canvas`. `stage` is the focusable element around it (arrow keys, Enter, dragging, tapping);
 * `pages` come from lib/passport.js. onChange({ sel, stamped, say }) runs after every turn and stamp, so the page can
 * show the country and speak it (say: text for the live region, or ""). Returns { dispose, go(i) }.
 */
export async function createJourneyPassport(canvas, { stage, pages, reduced = false, lite = false, onChange = () => {}, onLost = () => {} }) {
  const N = pages.length, mod = k => ((k % N) + N) % N, phone = lite || innerWidth < 768;
  const REDUCED = reduced, FINE = matchMedia("(pointer: fine)").matches;
  const P = { sel: 0, stamped: new Set(), auto: !REDUCED, interacted: false, over: false, running: false };
  const report = say => onChange({ sel: P.sel, stamped: [...P.stamped], say: say || "" });
  const sayPage = i => `${pages[i].name}, ${pages[i].group.toLowerCase()} visa ${i + 1} of ${N}. ${pages[i].tag}${P.stamped.has(i) ? " Stamped." : ""}`;

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(maxPixelRatio(lite ? "lite" : "full"));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(27, 1.2, .1, 60);
  const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

  const [K] = await Promise.all([passportKit(THREE, renderer, { phone }), loadIcons(pages)]);
  const { tex, mesh, sheetGeo, lay, pageMat, fibre } = K;
  scene.environment = K.environment;
  const { key, fill } = K; scene.add(key, fill);

  /* ── page textures, made as each page is first seen ── */
  const lefts = [], rights = [];
  const leftTex = i => lefts[i] || (lefts[i] = (() => { const c = makeCanvas(PW_PX, PH_PX); drawLeftPage(c, pages[i], i, N); return tex(c); })());
  const rightTex = i => rights[i] || (rights[i] = (() => { const c = makeCanvas(PW_PX, PH_PX); drawRightPage(c, pages[i], i, P.stamped.has(i)); return tex(c); })());
  const refresh = i => { const t = rights[i]; if (t) { drawRightPage(t.image, pages[i], i, P.stamped.has(i)); t.needsUpdate = true; } };
  const desk = new THREE.Group(); scene.add(desk);
  const { book, flap, rightPage, leftPage, spine, stitches, rightEdge } = K.buildBook(); desk.add(book);
  const { stamp, faceMat } = K.buildStamp(); desk.add(stamp);
  const leafFront = mesh(sheetGeo(false, false), pageMat(), book), leafBack = mesh(sheetGeo(true, false), pageMat(THREE.BackSide), book);
  leafBack.geometry.setAttribute("position", leafFront.geometry.attributes.position);
  leafBack.geometry.setIndex(leafFront.geometry.index);
  leafFront.visible = leafBack.visible = false;
  function bendLeaf(theta, dir) {
    let x = 0, y = 0, prev = 0;
    const curl = .95 * Math.sin(theta);
    lay(leafFront.geometry, s => {
      const ds = s - prev, mid = (s + prev) / 2; prev = s;
      const a = Math.max(0, Math.min(Math.PI, theta - dir * curl * Math.pow(mid / PG_W, 1.5)));
      x += Math.cos(a) * ds; y += Math.sin(a) * ds;
      return [x, HALF + y - dip(s) * (1 - Math.sin(theta)) + .0022];
    });
    leafBack.geometry.computeVertexNormals(); leafBack.geometry.computeBoundingSphere();
  }

  /* ── desk: only shadows, so the page background shows through ── */
  const shadowMat = new THREE.ShadowMaterial({ opacity: .34 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), shadowMat); floor.rotation.x = -Math.PI / 2; floor.position.y = -.002; floor.receiveShadow = true; desk.add(floor);
  const blob = makeCanvas(128, 128), bg = blob.getContext("2d"), grad = bg.createRadialGradient(64, 64, 6, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,.55)"); grad.addColorStop(.6, "rgba(0,0,0,.28)"); grad.addColorStop(1, "rgba(0,0,0,0)"); bg.fillStyle = grad; bg.fillRect(0, 0, 128, 128);
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(2.42, 1.9), new THREE.MeshBasicMaterial({ map: tex(blob), transparent: true, depthWrite: false }));
  contact.rotation.x = -Math.PI / 2; contact.position.set(0, -.001, .06); desk.add(contact);

  /* ── ink pad ── */
  const pad = new THREE.Group(); pad.position.set(.2, 0, -.99); desk.add(pad);
  const roundRect = (w, h, r) => { const s = new THREE.Shape(); s.absarc(w / 2 - r, h / 2 - r, r, 0, Math.PI / 2); s.absarc(-w / 2 + r, h / 2 - r, r, Math.PI / 2, Math.PI); s.absarc(-w / 2 + r, -h / 2 + r, r, Math.PI, Math.PI * 1.5); s.absarc(w / 2 - r, -h / 2 + r, r, Math.PI * 1.5, TAU); return s; };
  const tin = new THREE.ExtrudeGeometry(roundRect(.6, .42, .07), { depth: .05, bevelEnabled: true, bevelSize: .016, bevelThickness: .016, bevelSegments: 4, curveSegments: 10 }); tin.rotateX(-Math.PI / 2);
  mesh(tin, new THREE.MeshStandardMaterial({ color: 0x9AA3B5, metalness: .92, roughness: .3 }), pad).position.y = .016;
  const feltN = tex(normalFrom(fibre, 128, 128, 1.6), { srgb: false, repeat: [8, 8] });
  const felt = new THREE.MeshStandardMaterial({ color: pages[0].ink, roughness: .96, normalMap: feltN });
  const feltGeo = new THREE.ExtrudeGeometry(roundRect(.5, .32, .05), { depth: .012, bevelEnabled: false, curveSegments: 10 }); feltGeo.rotateX(-Math.PI / 2);
  mesh(feltGeo, felt, pad).position.y = .08;

  const REST = V3(.82, 0, -.99), OVER_PAD = V3(.2, .092, -.99), TARGET = V3(PG_W * .5, HALF + .001, -PG_H / 2 + 430 / PH_PX * PG_H);
  stamp.position.copy(REST);
  const faces = [];
  const faceTex = i => faces[i] || (faces[i] = (() => { const c = makeCanvas(460, 460), g = c.getContext("2d"); g.translate(460, 0); g.scale(-1, 1); g.drawImage(stampMark(pages[i], i), 0, 0); return tex(c); })());

  /* ── dust thrown up by the thump ── */
  const puffC = makeCanvas(64, 64), pc = puffC.getContext("2d"), pg = pc.createRadialGradient(32, 32, 0, 32, 32, 32);
  pg.addColorStop(0, "rgba(255,248,232,1)"); pg.addColorStop(1, "rgba(255,248,232,0)"); pc.fillStyle = pg; pc.fillRect(0, 0, 64, 64);
  const motes = [], moteMat = new THREE.SpriteMaterial({ map: tex(puffC), color: 0xFFF3DC, transparent: true, opacity: 0, depthWrite: false });
  for (let k = 0; k < 14; k++) { const s = new THREE.Sprite(moteMat); s.visible = false; desk.add(s); motes.push(s); }

  /* ── state ── */
  let flip = null, seq = null, wanted = null, open = REDUCED ? 1 : 0, opening = REDUCED, shake = 0, puff = 1, press = 0;
  const born = performance.now();
  // drawn only when something changed: a resting booklet costs nothing per frame
  let dirty = true, wasMoving = true, lastMx = NaN, lastMy = NaN, sized = false;
  const sizer = new ResizeObserver(() => { sized = false; dirty = true; }); sizer.observe(canvas);
  function rest(i) {                                       // lay spread i flat
    rightPage.material.map = rightTex(i); leftPage.material.map = leftTex(i); rightPage.material.needsUpdate = leftPage.material.needsUpdate = true;
    felt.color.set(pages[i].ink); faceMat.map = faceTex(i); faceMat.needsUpdate = true;
  }
  rest(0);
  function beginFlip(from, to, dir) {
    endFlip();
    const a = dir > 0 ? rightTex(from) : rightTex(to), b = dir > 0 ? leftTex(to) : leftTex(from);
    leafFront.material.map = a; leafBack.material.map = b; leafFront.material.needsUpdate = leafBack.material.needsUpdate = true;
    if (dir > 0) rightPage.material.map = rightTex(to); else leftPage.material.map = leftTex(to);
    leafFront.visible = leafBack.visible = true;
    flip = { from, to, dir, k: 0, goal: 1, speed: 1 / .95, held: false };
    bendLeaf(dir > 0 ? 0 : Math.PI, dir);
  }
  function endFlip() {                                     // finish whatever is in the air, at once
    if (!flip) return;
    const end = flip.goal === 1 ? flip.to : flip.from; flip = null; leafFront.visible = leafBack.visible = false; rest(end);
  }
  function landStamp() { if (seq && !seq.hit) { seq.hit = true; seq.done(); refresh(seq.i); } }
  function dropStamp() { if (seq) { landStamp(); seq = null; stamp.position.copy(REST); stamp.rotation.set(0, 0, 0); } wanted = null; }

  /* the stamping move: lift, ink on the pad, carry, slam, lift, return */
  const PATH = [
    [0, REST, 0], [.18, V3(.6, .42, -.99), -.12], [.34, V3(.2, .34, -.99), 0], [.43, OVER_PAD, 0], [.52, V3(.22, .36, -.97), 0],
    [.76, V3(TARGET.x, HALF + .56, TARGET.z), .16], [.86, TARGET, 0], [.98, TARGET, 0], [1.16, V3(TARGET.x + .08, HALF + .4, TARGET.z - .1), -.14], [1.5, REST, 0]
  ];
  function moveStamp(t) {
    let k = 0; while (k < PATH.length - 2 && t > PATH[k + 1][0]) k++;
    const [t0, p0, a0] = PATH[k], [t1, p1, a1] = PATH[k + 1];
    let u = clamp01((t - t0) / (t1 - t0));
    u = (k === 5 || k === 2) ? u * u * u : u * u * (3 - 2 * u);        // the two strikes accelerate
    stamp.position.lerpVectors(p0, p1, u); stamp.rotation.set(mix(a0, a1, u) * .8, 0, mix(a0, a1, u));
  }

  /* ── framing: always fit the booklet and its desk things, whatever the stage's shape ── */
  const PTS = [V3(-1.08, 0, .76), V3(1.08, 0, .76), V3(-1.08, HALF, -.74), V3(1.08, .6, -.99), V3(-.1, .1, -1.24)];
  const CLOSED = [V3(-.62, .2, .84), V3(.62, .2, .84), V3(-.62, .4, -.84), V3(.62, .4, -.84)];
  const look = V3(0, 0, -.18), tmp = V3(0, 0, 0);
  let W = 0, H = 0;
  function resize() {
    if (sized) return; sized = true;                       // measured only after the ResizeObserver reports a change
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h || (w === W && h === H)) return;
    W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); dirty = true;
  }
  function frame(elev, azim, points, margin) {
    const dir = V3(Math.sin(azim) * Math.cos(elev), Math.sin(elev), Math.cos(azim) * Math.cos(elev));
    let d = 6;
    look.set(0, 0, -.18);
    for (let pass = 0; pass < 4; pass++) {
      camera.position.copy(look).addScaledVector(dir, d); camera.lookAt(look); camera.updateMatrixWorld();
      let x = 0, lo = 9, hi = -9;
      for (const p of points) { tmp.copy(p).project(camera); x = Math.max(x, Math.abs(tmp.x)); lo = Math.min(lo, tmp.y); hi = Math.max(hi, tmp.y); }
      look.z -= (lo + hi) / 2 * d * Math.tan(camera.fov * D2R / 2) / Math.sin(elev);
      d *= Math.max(x, (hi - lo) / 2) / margin;
    }
    camera.position.copy(look).addScaledVector(dir, d); camera.lookAt(look);
    return d;
  }

  function mood() {
    const day = isLight(); dirty = true;
    renderer.toneMappingExposure = day ? 1.14 : .94;
    key.color.set(day ? 0xFFF6EA : 0xFFE4C0); key.intensity = day ? 1.7 : 2.0;
    fill.intensity = day ? .8 : .4;
    shadowMat.opacity = day ? .22 : .46; contact.material.opacity = day ? .42 : .9;
  }
  mood();
  const themeWatch = new MutationObserver(() => { mood(); draw(0); });
  themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ga-theme"] });

  // the pointer, as -1…1 across the window: the camera leans a little toward it (fine pointers only)
  const ptr = { x: 0, y: 0 };
  const onMove = e => { ptr.x = e.clientX / innerWidth * 2 - 1; ptr.y = e.clientY / innerHeight * 2 - 1; };
  if (FINE && !REDUCED) addEventListener("pointermove", onMove, { passive: true });

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let camK = 0;
  const view = {
    turn(from, to, dir) { dirty = true; dropStamp(); if (REDUCED || open < 1) { endFlip(); rest(to); return; } beginFlip(from, to, dir); },
    // dragging a page by hand: k is how far it has travelled, 0 to 1
    grab(from, to, dir) { dropStamp(); beginFlip(from, to, dir); flip.held = true; },
    pull(k) { if (flip?.held) { flip.k = clamp01(k); dirty = true; } },
    release(commit) { if (!flip?.held) return; flip.held = false; flip.goal = commit ? 1 : 0; flip.speed = 1 / .6; },
    stamp(i, done) {
      dirty = true;
      if (REDUCED) { done(); refresh(i); return; }
      if (seq) { if (seq.i === i) return; dropStamp(); }
      wanted = { i, done };
    },
    busy: () => !!(flip || seq || wanted),
    openNow() { opening = true; },
    isOpen: () => open >= 1,
    // which page is under the pointer
    pick(x, y) {
      const r = canvas.getBoundingClientRect(); ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects([rightPage, leftPage, stamp], true)[0];
      return !hit ? null : hit.object === rightPage ? "right" : hit.object === leftPage ? "left" : "stamp";
    },
  };

  function draw(dt) {
    resize(); if (!W) return;
    const now = performance.now(), t = now / 1000;
    if (!opening && now - born > 1700) opening = true;
    if (opening && open < 1) open = Math.min(1, open + dt / 1.5);
    const o = easeInOut(open);
    flap.rotation.z = Math.PI * o;
    spine.visible = open < .12; stitches.visible = open > .9; rightEdge.visible = true;
    // closed it floats and turns; open it settles on the desk
    const float = 1 - o;
    book.position.set(-PG_W / 2 * float, float * .26 + (REDUCED ? 0 : Math.sin(t * 1.6) * .025 * float), 0);
    book.rotation.set(0, float * (-.2 + (REDUCED ? 0 : Math.sin(t * .8) * .1)), 0);
    pad.visible = stamp.visible = open > .75;
    const arrive = easeInOut(clamp01((open - .75) / .25)); pad.scale.setScalar(.6 + .4 * arrive);
    if (!seq) stamp.scale.setScalar(.6 + .4 * arrive);

    if (flip) {
      if (!flip.held) {
        flip.k += (flip.goal ? 1 : -1) * dt * flip.speed;
        if (flip.k >= 1 && flip.goal === 1) flip.k = 1;
        if (flip.k <= 0 && flip.goal === 0) flip.k = 0;
      }
      const k = flip.held ? flip.k : easeInOut(clamp01(flip.k));
      bendLeaf(flip.dir > 0 ? k * Math.PI : (1 - k) * Math.PI, flip.dir);
      if (!flip.held && ((flip.goal === 1 && flip.k >= 1) || (flip.goal === 0 && flip.k <= 0))) endFlip();
    }
    if (wanted && !flip && !seq && open >= 1) { seq = { ...wanted, t: 0, hit: false, dabbed: false }; wanted = null; felt.color.set(pages[seq.i].ink); faceMat.map = faceTex(seq.i); }
    press = Math.max(0, press - dt * 5);
    if (seq) {
      seq.t += dt * 1.05; moveStamp(Math.min(1.5, seq.t));
      if (!seq.dabbed && seq.t >= .43) { seq.dabbed = true; press = .6; }
      if (!seq.hit && seq.t >= .87) { landStamp(); shake = 1; press = 1; puff = 0; if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(18); }
      if (seq.t >= 1.5) { seq = null; stamp.position.copy(REST); stamp.rotation.set(0, 0, 0); }
    }
    pad.position.y = seq && seq.t < .6 ? -.012 * press : 0;
    shake = Math.max(0, shake - dt * 4.2);
    puff = Math.min(1, puff + dt * 1.8);
    motes.forEach((m, k) => {
      m.visible = puff < 1; const a = k / motes.length * TAU + k, r = .24 + puff * (.22 + (k % 4) * .04);
      m.position.set(TARGET.x + Math.cos(a) * r, HALF + .02 + Math.sin(puff * Math.PI) * (.04 + (k % 3) * .02), TARGET.z + Math.sin(a) * r);
      m.scale.setScalar(.05 + puff * .07);
    });
    moteMat.opacity = .55 * (1 - puff);

    // camera: a gentle lean toward the pointer, and a flatter reading view while the stage is well up the screen
    const top = canvas.getBoundingClientRect().top, close = REDUCED ? 1 : clamp01((innerHeight * .55 - top) / (innerHeight * .4));
    camK += (close - camK) * (REDUCED ? 1 : 1 - Math.exp(-dt * 5));
    if (Math.abs(close - camK) < 1e-4) camK = close;
    const mx = ptr.x, my = ptr.y;
    // anything in motion? If not, and nothing changed, the last picture is still right: skip the frame
    const moving = open < 1 || float > 0 || !!flip || !!seq || !!wanted || press > 0 || shake > 0 || puff < 1 || camK !== close;
    if (!moving && !wasMoving && !dirty && mx === lastMx && my === lastMy) return;
    dirty = false; wasMoving = moving; lastMx = mx; lastMy = my;
    const elev = mix(mix(50, 54, camK) * D2R, 50 * D2R, float) - my * 3.5 * D2R + camK * 8 * D2R;
    const azim = mx * 7 * D2R;
    const pts = float > .001 ? PTS.map((p, i) => CLOSED[i % 4].clone().lerp(p, o)) : PTS;
    frame(elev, azim, pts, mix(.78, mix(.93, .97, camK), o));
    if (shake > 0) camera.position.y += Math.sin(shake * 38) * .028 * shake;
    desk.position.y = shake > .6 ? -(shake - .6) * .012 : 0;
    renderer.render(scene, camera);
  }

  /* ═══ controls ═══ */
  function go(to, dir, say) {
    to = mod(to); if (to === P.sel) return;
    const from = P.sel; P.sel = to; view.turn(from, to, dir || (to > from ? 1 : -1)); report(say ? sayPage(to) : "");
    setTimeout(ahead, 1400);
  }
  function stampIt(mine) {
    const i = P.sel;
    view.stamp(i, () => { P.stamped.add(i); report(mine ? `${pages[i].name} stamped.` : ""); });
  }
  const hint = stage.querySelector(".jp-hint");
  function touched() { P.auto = false; P.interacted = true; hint?.classList.add("off"); view.openNow(); }

  const onKey = e => {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); touched(); const d = e.key === "ArrowRight" ? 1 : -1; go(P.sel + d, d, true); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); touched(); stampIt(true); }
  };
  /* drag a page over by hand; tap the right page to stamp it, the left one to turn back */
  let drag = null;
  const onDown = e => { if (!e.button) drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false, k: 0, at: performance.now() }; };
  const onStageMove = e => {
    if (!drag) { if (FINE) stage.style.cursor = view.pick(e.clientX, e.clientY) ? "pointer" : ""; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved) {
      if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(dy) || !view.isOpen()) return;
      drag.moved = true; drag.dir = dx < 0 ? 1 : -1; drag.from = P.sel; drag.to = mod(P.sel + drag.dir);
      touched(); stage.setPointerCapture?.(drag.id); stage.classList.add("drag"); view.grab(drag.from, drag.to, drag.dir);
    }
    drag.k = clamp01(-dx * drag.dir / (stage.clientWidth * .52)); view.pull(drag.k);
  };
  function drop(e, cancelled) {
    const d = drag; drag = null; stage.classList.remove("drag"); if (!d) return;
    if (d.moved) {
      const flicked = d.k > .08 && performance.now() - d.at < 280, commit = !cancelled && (d.k > .32 || flicked);
      view.release(commit); if (commit) { P.sel = d.to; report(sayPage(d.to)); setTimeout(ahead, 1400); }
      return;
    }
    if (cancelled || Math.hypot(e.clientX - d.x, e.clientY - d.y) > 8) return;
    const was = view.isOpen(), side = view.pick(e.clientX, e.clientY);
    touched();
    if (!was) return;
    if (side === "right" || side === "stamp") stampIt(true);
    else if (side === "left") go(P.sel - 1, -1, true);
  }
  const onUp = e => drop(e, false), onCancel = e => drop(e, true);
  const onEnter = () => { P.over = true; }, onLeave = () => { P.over = false; };
  stage.addEventListener("keydown", onKey);
  stage.addEventListener("pointerdown", onDown);
  stage.addEventListener("pointermove", onStageMove);
  stage.addEventListener("pointerup", onUp);
  stage.addEventListener("pointercancel", onCancel);
  stage.addEventListener("pointerenter", onEnter); stage.addEventListener("pointerleave", onLeave);

  // left alone, it turns a page and stamps it; it waits while pointed at or focused, and stops for good once someone
  // turns or stamps a page themselves
  const auto = setInterval(() => {
    if (!P.auto || !P.running || P.over || drag || document.hidden || !view.isOpen() || view.busy()) return;
    if (stage.contains(document.activeElement)) return;
    if (P.stamped.has(P.sel)) go(P.sel + 1, 1);
    stampIt(false);
  }, 5200);
  // the first stamp lands by itself once the booklet has opened
  let firstT = 0;
  const first = setInterval(() => {
    if (P.interacted || P.stamped.size) return clearInterval(first);
    if (view.isOpen()) { clearInterval(first); firstT = setTimeout(() => { if (!P.interacted && !P.stamped.size) stampIt(false); }, REDUCED ? 0 : 700); }
  }, 300);

  /* ── the loop: only while this stage is the one in view (stageGate.js); a resting booklet skips its frames ── */
  let last = 0;
  const tick = now => { const dt = Math.max(0, Math.min(.06, (now - last) / 1000 || .016)); last = now; draw(dt); };
  const release = gateStage(canvas, on => { P.running = on; last = performance.now(); renderer.setAnimationLoop(on ? tick : null); });

  // page artwork is drawn and sent to the GPU ahead of time, in quiet moments, so turning to a new spread never waits for
  // it: the next two spreads (every spread on wide screens, which turn through them faster)
  let gone = false;
  const warmQueue = new Set(); let pumping = false;
  const warm = async i => { for (const make of [leftTex, rightTex, faceTex]) { if (gone) return; renderer.initTexture?.(make(i)); await idle(); } };
  async function pump() { if (pumping) return; pumping = true; for (const i of warmQueue) { await idle(); if (gone) break; await warm(i); warmQueue.delete(i); } pumping = false; }
  function ahead() { if (gone) return; for (let k = 1; k <= (innerWidth >= 1024 ? N - 1 : 2); k++) warmQueue.add(mod(P.sel + k)); pump(); }
  const aheadT = setTimeout(ahead, 2500);

  const lost = e => { e.preventDefault(); onLost(); };
  canvas.addEventListener("webglcontextlost", lost);

  draw(0); report("");
  return {
    go(i) { touched(); go(i, i > P.sel ? 1 : -1, true); },
    dispose() {
      gone = true;
      clearInterval(auto); clearInterval(first); clearTimeout(firstT); clearTimeout(aheadT);
      release(); renderer.setAnimationLoop(null); sizer.disconnect(); themeWatch.disconnect();
      removeEventListener("pointermove", onMove);
      stage.removeEventListener("keydown", onKey);
      stage.removeEventListener("pointerdown", onDown);
      stage.removeEventListener("pointermove", onStageMove);
      stage.removeEventListener("pointerup", onUp);
      stage.removeEventListener("pointercancel", onCancel);
      stage.removeEventListener("pointerenter", onEnter); stage.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", lost);
      const seen = new Set();
      scene.traverse(o => {
        o.geometry?.dispose();
        for (const m of [].concat(o.material || [])) {
          if (seen.has(m)) continue; seen.add(m);
          for (const v of Object.values(m)) if (v?.isTexture) v.dispose();
          m.dispose();
        }
      });
      [...lefts, ...rights, ...faces].forEach(t => t?.dispose());
      K.environment.dispose();
      const lostAlready = renderer.getContext().isContextLost();
      renderer.dispose(); if (!lostAlready) renderer.forceContextLoss();
    },
  };
}
