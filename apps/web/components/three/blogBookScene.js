// The /blog hero in WebGL: a GoAbroadly travel journal. The cover swings open, then the pages turn one spread at a
// time, each spread one guide: its illustration on the left page, its title and summary on the right. Paper planes
// loop round the book trailing the site's colours, and topic words drift up off the pages like paper notes. After the
// last guide the pages riffle back to the first. Hover the book for the guide's name, click to jump to it, drag
// sideways to turn a page yourself. Built on demand by BlogBook.jsx.
import * as THREE from "three";
import { TAU, clamp01, easeIO, canvas2d, iconImage, texture, radialTexture, glowStops, discStops, fitView, runLoop, makeStage } from "./kit";

const W = 1.5, H = 2.0;            // one page, lying flat: x across from the spine, z down the page
const SEG = 32;                    // columns a turning page bends along
const BT = .07, BOARD = .05;       // the paper block on each side, and the cover boards
const READ = 3.4, FLIP = 1.15;     // seconds on each spread, and to turn a page
const WORDS = ["Visa", "SOP", "Budget", "Offer letter", "Campus", "Packing", "Scholarship", "Biometrics", "Culture", "Forex card", "Shortlist", "Orientation"];
const PLANES = [                   // paper planes: orbit size, height, tilt, speed, phase, trail colour
  { rx: 1.95, rz: 1.38, y: .7, tilt: .22, speed: .42, phase: 0, color: "#FF8A3D" },
  { rx: 1.8, rz: 1.5, y: .95, tilt: -.28, speed: -.33, phase: 2.2, color: "#6EE7F9" },
  { rx: 2.05, rz: 1.25, y: .45, tilt: .12, speed: .27, phase: 4.1, color: "#2F6BFF" },
];
const TRAIL = 44;

const PAL = light => light
  ? { floor: "#2F6BFF", floorK: .2, add: false, dust: false, trail: .8 }
  : { floor: "#2F6BFF", floorK: .55, add: true, dust: true, trail: .95 };
const fontVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const wrap = (g, text, max) => {
  const lines = [""];
  text.split(" ").forEach(w => { const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(t).width > max && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; });
  return lines;
};
const clip = (lines, n) => lines.length <= n ? lines : [...lines.slice(0, n - 1), lines[n - 1].replace(/\s+\S*$/, "") + "…"];

/* ── page artwork (512 × 683, the page's 3:4) ── */
const PW = 512, PH = 683;
function paper(g, ruled, gutterRight = false) {
  g.fillStyle = "#FBF7EE"; g.fillRect(0, 0, PW, PH);
  const x0 = gutterRight ? PW : 0, edge = g.createLinearGradient(x0, 0, gutterRight ? PW - 40 : 40, 0);
  edge.addColorStop(0, "rgba(120,96,60,.16)"); edge.addColorStop(1, "rgba(120,96,60,0)");
  g.fillStyle = edge; g.fillRect(gutterRight ? PW - 40 : 0, 0, 40, PH);          // shade in the gutter
  if (!ruled) return;
  g.lineWidth = 2; g.strokeStyle = "rgba(47,91,224,.1)";
  for (let y = 132; y < PH - 60; y += 34) { g.beginPath(); g.moveTo(40, y); g.lineTo(PW - 26, y); g.stroke(); }
  g.strokeStyle = "rgba(224,69,123,.25)"; g.beginPath(); g.moveTo(78, 0); g.lineTo(78, PH); g.stroke();
}
function drawText(p, n, HEAD, BODY) {                                            // a guide's right-hand page
  const c = canvas2d(PW, PH), g = c.getContext("2d"), L = 98, max = PW - L - 34;
  paper(g, true);
  g.font = `600 20px ${BODY}`; const cw = g.measureText(p.cat.toUpperCase()).width + 30;
  g.fillStyle = p.color; g.beginPath(); g.roundRect(L, 46, cw, 38, 19); g.fill();
  g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(p.cat.toUpperCase(), L + 15, 66);
  g.save(); g.strokeStyle = "#FF8A3D"; g.lineWidth = 3; g.setLineDash([8, 8]);         // a doodled flight
  g.beginPath(); g.moveTo(340, 96); g.quadraticCurveTo(400, 30, 470, 62); g.stroke(); g.restore();
  g.save(); g.translate(474, 64); g.rotate(.5); g.fillStyle = "#FF8A3D"; g.beginPath(); g.moveTo(14, 0); g.lineTo(-10, -9); g.lineTo(-5, 0); g.lineTo(-10, 9); g.closePath(); g.fill(); g.restore();
  g.fillStyle = "#0B1736"; g.font = `600 40px ${HEAD}`; g.textBaseline = "alphabetic";
  const title = clip(wrap(g, p.title, max), 4);
  title.forEach((l, k) => g.fillText(l, L, 150 + k * 48));
  let y = 150 + title.length * 48 + 22;
  g.fillStyle = "#3A4568"; g.font = `400 24px ${BODY}`;
  clip(wrap(g, p.excerpt, max), 6).forEach((l, k) => g.fillText(l, L, y + k * 34));
  g.fillStyle = p.color; g.font = `600 24px ${BODY}`; g.fillText("Read the guide  ↓", L, PH - 92);
  g.fillStyle = "#56607E"; g.font = `500 21px ${BODY}`; g.textAlign = "right"; g.fillText(`${p.mins} min read`, PW - 34, PH - 92);
  g.textAlign = "center"; g.font = `500 18px ${BODY}`; g.fillStyle = "#8A90A6";
  g.fillText(`GoAbroadly journal  ·  ${String(p.no).padStart(2, "0")} / ${n}`, PW / 2 + 20, PH - 36);
  return c;
}
function drawArt(p, icon, HEAD, BODY) {                                          // a guide's left-hand page
  const c = canvas2d(PW, PH), g = c.getContext("2d");
  paper(g, false, true);                                                          // a left-hand page: the gutter is on its right
  const cx = PW / 2 - 10, cy = 290;
  const wash = g.createRadialGradient(cx, cy, 20, cx, cy, 190); wash.addColorStop(0, rgba(p.color, .26)); wash.addColorStop(1, rgba(p.color, 0));
  g.fillStyle = wash; g.fillRect(0, 60, PW, 460);
  g.strokeStyle = rgba(p.color, .6); g.lineWidth = 3; g.setLineDash([10, 9]); g.beginPath(); g.arc(cx, cy, 150, 0, TAU); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#fff"; g.beginPath(); g.arc(cx, cy, 112, 0, TAU); g.fill();
  g.lineWidth = 6; g.strokeStyle = p.color; g.stroke();
  if (icon) g.drawImage(icon, cx - 78, cy - 78, 156, 156);
  [[70, 40, -.5], [PW - 120, 36, .45]].forEach(([x, y, r]) => {                  // scrapbook tape
    g.save(); g.translate(x, y); g.rotate(r); g.fillStyle = "rgba(255,196,92,.55)"; g.fillRect(-46, -14, 92, 28); g.restore();
  });
  g.save(); g.translate(PW - 110, 520); g.rotate(-.25); g.strokeStyle = rgba(p.color, .55); g.fillStyle = rgba(p.color, .55); g.lineWidth = 3;   // a postmark
  g.beginPath(); g.arc(0, 0, 56, 0, TAU); g.stroke(); g.beginPath(); g.arc(0, 0, 46, 0, TAU); g.stroke();
  g.font = `700 15px ${BODY}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("GOABROADLY", 0, -16); g.font = `700 22px ${HEAD}`; g.fillText(p.stage.toUpperCase(), 0, 12);
  for (let k = 0; k < 4; k++) { g.beginPath(); for (let x = -150; x <= -66; x += 6) { const yy = -24 + k * 14 + Math.sin(x / 9) * 4; if (x === -150) g.moveTo(x, yy); else g.lineTo(x, yy); } g.stroke(); }
  g.restore();
  g.textAlign = "left"; g.textBaseline = "alphabetic";
  g.fillStyle = "#8A90A6"; g.font = `600 19px ${BODY}`; g.fillText(`GUIDE ${String(p.no).padStart(2, "0")}`, 46, 520);
  g.fillStyle = p.color; g.font = `600 42px ${HEAD}`; g.fillText(p.cat, 46, 568);
  g.fillStyle = "#56607E"; g.font = `500 21px ${BODY}`; g.fillText(`Journey stage: ${p.stage}`, 46, 606);
  return c;
}
function drawCover(HEAD, BODY) {                                                 // the outside of the front cover
  const c = canvas2d(PW, PH), g = c.getContext("2d");
  const bg = g.createLinearGradient(0, 0, PW, PH); bg.addColorStop(0, "#1C3375"); bg.addColorStop(1, "#0B1736"); g.fillStyle = bg; g.fillRect(0, 0, PW, PH);
  g.strokeStyle = "rgba(110,231,249,.18)"; g.lineWidth = 2;
  for (let r = 60; r < 420; r += 44) { g.beginPath(); g.arc(PW / 2, PH * .42, r, 0, TAU); g.stroke(); }
  g.fillStyle = "#FF8A3D"; g.fillRect(0, PH - 150, PW, 18);
  g.fillStyle = "#fff"; g.textAlign = "center"; g.font = `600 64px ${HEAD}`; g.fillText("GoAbroadly", PW / 2, PH * .42 + 10);
  g.fillStyle = "#6EE7F9"; g.font = `600 26px ${BODY}`; g.fillText("STUDY ABROAD JOURNAL", PW / 2, PH * .42 + 60);
  return c;
}
function drawNote(word, HEAD) {                                                  // a paper note for a drifting word
  const c = canvas2d(384, 96), g = c.getContext("2d");
  g.font = `600 38px ${HEAD}`; const w = Math.min(376, g.measureText(word).width + 74);
  g.fillStyle = "#FFFDF7"; g.beginPath(); g.roundRect((384 - w) / 2, 10, w, 76, 18); g.fill();
  g.strokeStyle = "rgba(11,23,54,.12)"; g.lineWidth = 2; g.stroke();
  g.fillStyle = "#FF8A3D"; g.beginPath(); g.arc((384 - w) / 2 + 30, 48, 8, 0, TAU); g.fill();
  g.fillStyle = "#0B1736"; g.textBaseline = "middle"; g.fillText(word, (384 - w) / 2 + 48, 50);
  return { c, aspect: 384 / 96 };
}

/**
 * items: [{ slug, name, title, cat, topic, stage, excerpt, mins, color, icon, no }]. Callbacks: onCaption({ name, cat }) for
 * the open spread, onHover(index or -1), onTip(x, y) while the book is hovered, onPick(slug), onLost(). Returns { dispose }.
 * A "ga:topic" window event ({ detail: { name } }, from the /blog topic chips) turns the pages to the first guide of that
 * topic, a quick riffle across the pages between, and keeps the book there for a while.
 */
export async function createBlogBook(canvas, { items, reduced = false, onCaption, onHover, onTip, onPick, onLost }) {
  const stage = await makeStage(canvas), { renderer, scene, keep } = stage;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
  const key = new THREE.DirectionalLight(0xFFF1E0, 1.6); key.position.set(-3, 6, 4);
  scene.add(new THREE.HemisphereLight(0xE4ECFF, 0x1B2B66, 1.05), key);
  const rig = new THREE.Group(); scene.add(rig);                                // leans towards the mouse
  const glowTex = radialTexture(keep, glowStops), discTex = radialTexture(keep, discStops);

  const HEAD = fontVar("--font-sora", "Sora, sans-serif"), BODY = fontVar("--font-inter", "Inter, sans-serif");
  await Promise.race([Promise.all([`600 40px ${HEAD}`, `400 24px ${BODY}`, `600 24px ${BODY}`].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  const icons = await Promise.all(items.map(p => iconImage(p.icon, p.color)));
  const N = items.length;

  /* ── the book: boards, paper blocks, the hinged front half, and the pages ── */
  const book = new THREE.Group(); rig.add(book);
  const boardMat = keep(new THREE.MeshPhysicalMaterial({ color: 0x16285C, roughness: .45, clearcoat: .6, clearcoatRoughness: .3 }));
  const blockMat = keep(new THREE.MeshStandardMaterial({ color: 0xEDE6D3, roughness: .9 }));
  const boardGeo = keep(new THREE.BoxGeometry(W + .1, BOARD, H + .12)), blockGeo = keep(new THREE.BoxGeometry(W - .02, BT, H - .02));
  const add = (parent, geo, mat, x, y, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  add(book, boardGeo, boardMat, (W + .1) / 2, -BOARD / 2);
  add(book, keep(new THREE.BoxGeometry(.14, BOARD, H + .12)), boardMat, 0, -BOARD / 2);           // the spine
  add(book, blockGeo, blockMat, W / 2, BT / 2);
  const pageGeoFlat = keep(new THREE.PlaneGeometry(W, H)); pageGeoFlat.rotateX(-Math.PI / 2);
  const paperMat = map => keep(new THREE.MeshStandardMaterial({ map, roughness: .85 }));

  const C = BT + .03;                                                           // the hinge: closing lays the front half on the pages
  const hinge = new THREE.Group(); hinge.position.y = C; book.add(hinge);
  add(hinge, boardGeo, boardMat, -(W + .1) / 2, -BOARD / 2 - C);
  add(hinge, blockGeo, blockMat, -W / 2, BT / 2 - C);
  const art = items.map((p, i) => texture(drawArt(p, icons[i], HEAD, BODY), keep));
  add(hinge, pageGeoFlat, paperMat(art[0]), -W / 2, BT + .004 - C);           // the first guide's picture, inside the cover
  const coverTex = texture(drawCover(HEAD, BODY), keep); coverTex.center.set(.5, .5); coverTex.rotation = Math.PI;
  const coverGeo = keep(new THREE.PlaneGeometry(W + .06, H + .08)); coverGeo.rotateX(Math.PI / 2);
  add(hinge, coverGeo, keep(new THREE.MeshPhysicalMaterial({ map: coverTex, roughness: .5, clearcoat: .5 })), -(W + .1) / 2, -BOARD - .002 - C);

  // page i: front = guide i's text page; back = guide i+1's picture (seen on the left once i has turned)
  const pages = items.map((p, i) => {
    const geo = keep(new THREE.PlaneGeometry(W, H, SEG, 1)); geo.rotateX(-Math.PI / 2); geo.translate(W / 2, 0, 0);
    const base = geo.attributes.position.array.slice();
    const front = new THREE.Mesh(geo, keep(new THREE.MeshStandardMaterial({ map: texture(drawText(p, N, HEAD, BODY), keep), roughness: .85, side: THREE.FrontSide })));
    const backTex = i < N - 1 ? art[i + 1].clone() : coverTex.clone(); keep(backTex);
    backTex.repeat.x = -1; backTex.offset.x = 1; backTex.center.set(0, 0); backTex.rotation = 0; backTex.needsUpdate = true;
    const back = new THREE.Mesh(geo, keep(new THREE.MeshStandardMaterial({ map: backTex, roughness: .85, side: THREE.BackSide })));
    book.add(front, back);
    return { geo, base, front, back, p: 0, drawn: -1 };
  });
  const colX = new Float32Array(SEG + 1), colY = new Float32Array(SEG + 1), dx = W / SEG;
  function bend(pg, i) {                                                        // lay page i along its turn (0 = right, 1 = left)
    const p = pg.p; if (p === pg.drawn) return; pg.drawn = p;
    const curl = Math.sin(Math.PI * p) * .6 * (1 - 2 * p);                       // the corner leads as it lifts and trails as it lands
    for (let j = 1; j <= SEG; j++) { const a = Math.PI * p + curl * (j - .5) / SEG; colX[j] = colX[j - 1] + Math.cos(a) * dx; colY[j] = colY[j - 1] + Math.sin(a) * dx; }
    const h = BT + .008 + ((N - 1 - i) * (1 - p) + i * p) * .0025 + Math.sin(Math.PI * p) * .02;
    const pos = pg.geo.attributes.position;
    for (let v = 0; v < pos.count; v++) { const j = Math.round(pg.base[v * 3] / dx); pos.setXYZ(v, colX[j], h + colY[j], pg.base[v * 3 + 2]); }
    pos.needsUpdate = true; pg.geo.computeVertexNormals(); pg.geo.computeBoundingSphere();
  }
  const hit = new THREE.Mesh(keep(new THREE.BoxGeometry(2 * W + .2, .3, H + .12)), keep(new THREE.MeshBasicMaterial({ visible: false })));
  hit.position.y = .1; book.add(hit);

  /* ── paper planes with fading trails ── */
  const planeGeo = keep(new THREE.BufferGeometry());
  planeGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, .22, -.15, 0, -.13, .15, 0, -.13, 0, .014, -.11, 0, -.07, -.11], 3));
  planeGeo.setIndex([0, 3, 1, 0, 2, 3, 0, 4, 3]); planeGeo.computeVertexNormals();
  const planeMat = keep(new THREE.MeshStandardMaterial({ color: 0xFFFDF7, roughness: .7, side: THREE.DoubleSide, flatShading: true }));
  const fleet = PLANES.map(o => {
    const mesh = new THREE.Mesh(planeGeo, planeMat); rig.add(mesh);
    const trailGeo = keep(new THREE.BufferGeometry());
    trailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
    trailGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(TRAIL * 4), 4));
    const trail = new THREE.Line(trailGeo, keep(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })));
    trail.frustumCulled = false; rig.add(trail);
    return { ...o, mesh, trail, col: new THREE.Color(o.color), hist: [], tick: 0 };
  });
  const orbit = (o, a, out) => {
    out.set(Math.cos(a) * o.rx, o.y + Math.sin(a * 2) * .16, Math.sin(a) * o.rz);
    const y = out.y, z = out.z; out.y = y * Math.cos(o.tilt) - z * Math.sin(o.tilt) * .35; out.z = z; return out;
  };

  /* ── words drifting up off the pages ── */
  const notes = WORDS.map(w => { const { c, aspect } = drawNote(w, HEAD); return { tex: texture(c, keep), aspect }; });
  const drift = Array.from({ length: 6 }, (_, k) => {
    const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ transparent: true, depthWrite: false, opacity: 0 }))); rig.add(s);
    return { s, t: -k * 1.1, life: 4.6, word: k, x: 0, z: 0, sway: 0 };
  });
  let nextWord = drift.length;
  const launch = d => {
    const n = notes[nextWord++ % notes.length];
    d.s.material.map = n.tex; d.s.material.needsUpdate = true; d.s.scale.set(.34 * n.aspect * .78, .34 * .78, 1);
    d.x = (Math.random() - .5) * 2.6; d.z = -H / 2 - .05 - Math.random() * .2; d.sway = Math.random() * TAU; d.t = 0;   // off the top edge, clear of the text
  };

  /* ── the desk: a pool of light and drifting dust ── */
  const floor = new THREE.Mesh(keep(new THREE.CircleGeometry(2.1, 64)), keep(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false })));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -BOARD - .02; rig.add(floor);
  const dustPos = new Float32Array(90 * 3);
  for (let k = 0; k < 90; k++) { const a = Math.random() * TAU, r = Math.random() * 3; dustPos.set([Math.sin(a) * r, Math.random() * 2.2, Math.cos(a) * r], k * 3); }
  const dustGeo = keep(new THREE.BufferGeometry()); dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, keep(new THREE.PointsMaterial({ size: .06, map: discTex, transparent: true, depthWrite: false, color: 0x9FD8FF, opacity: .6 })));
  rig.add(dust);

  /* ── light or dark ── */
  let pal;
  function applyTheme() {
    const p = pal = PAL(document.documentElement.dataset.gaTheme === "light"), blend = p.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    floor.material.color.set(p.floor); floor.material.blending = blend; dust.visible = p.dust;
    fleet.forEach(f => { f.trail.material.blending = blend; f.trail.material.needsUpdate = true; });
    floor.material.needsUpdate = true;
    if (reduced) frame(0);
  }

  /* ── size: the open book and the planes' loops stay inside the stage ── */
  const probes = [];
  for (const x of [-(W + .1), W + .1]) for (const z of [-(H / 2 + .06), H / 2 + .06]) probes.push(new THREE.Vector3(x, 0, z));
  const v3 = new THREE.Vector3();
  fleet.forEach(o => { for (let k = 0; k < 24; k++) probes.push(orbit(o, k / 24 * TAU, new THREE.Vector3()).clone()); });
  for (const x of [-1.3, 1.3]) probes.push(new THREE.Vector3(x, 1.25, -H / 2 - .4));   // the highest the paper notes float
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    fitView(camera, w, h, probes, { elevation: 1.3 });
    if (reduced) frame(0);
  }

  /* ── turning pages: by itself, or by a sideways drag ── */
  let spread = 0, mode = "read", timer = 0, anim = null;
  const caption = () => onCaption?.({ name: items[spread].name, cat: items[spread].topic || items[spread].cat });
  function turn(dir) {                                                          // +1: next guide, -1: previous
    if (mode !== "read") return false;
    if (dir > 0 && spread < N - 1) anim = { page: spread, from: 0, to: 1, t: 0, dur: FLIP, then: spread + 1 };
    else if (dir < 0 && spread > 0) anim = { page: spread - 1, from: 1, to: 0, t: 0, dur: FLIP * .85, then: spread - 1 };
    else return false;
    mode = "turn"; if (reduced) { pages[anim.page].p = anim.to; spread = anim.then; anim = null; mode = "read"; caption(); }
    return true;
  }

  // to guide `to`, turning every page between (forwards or back), one after another
  function jump(to) {
    if (to < 0 || to === spread) return;
    if (anim && mode === "turn") { pages[anim.page].p = anim.to; spread = anim.then; }
    if (mode === "riffle") { for (let j = 0; j < anim.last; j++) pages[j].p = 0; spread = 0; }
    const fwd = to > spread, list = [];
    if (fwd) for (let j = spread; j < to; j++) list.push(j); else for (let j = spread - 1; j >= to; j--) list.push(j);
    anim = { t: 0, list, to: fwd ? 1 : 0, then: to };
    mode = "jump"; hold = time + 5;
    if (reduced || open < 1) { list.forEach(j => { pages[j].p = anim.to; }); spread = to; anim = null; mode = "read"; timer = 0; caption(); if (reduced) frame(0); }
  }
  const onTopic = e => {
    const name = e.detail?.name;
    if (!name) { hold = time; return; }                                         // "All": carry on turning by itself
    const i = items.findIndex(p => (p.topic || p.cat) === name);
    if (i >= 0) jump(i);
  };
  addEventListener("ga:topic", onTopic);

  /* ── pointer: hover, click, drag, lean ── */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), lean = new THREE.Vector2();
  let hover = -1, inside = false, drag = null, hold = 0;
  const aim = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
  const pick = () => { ray.setFromCamera(ndc, camera); return ray.intersectObject(hit, false).length ? spread : -1; };
  const setHover = i => { if (i === hover) return; hover = i; if (!drag) canvas.style.cursor = i >= 0 ? "pointer" : "grab"; onHover?.(i); };
  const onWindowMove = e => { if (e.pointerType === "mouse") lean.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
  const onMove = e => { aim(e); inside = true; if (drag && Math.abs(e.clientX - drag.x) > 8) drag.moved = true; if (reduced) { setHover(pick()); frame(0); } };
  const onDown = e => { if (e.button) return; aim(e); drag = { x: e.clientX, moved: false }; canvas.setPointerCapture?.(e.pointerId); canvas.style.cursor = "grabbing"; };
  const onUp = e => {
    if (drag?.moved) { if (turn(e.clientX < drag.x ? 1 : -1)) hold = time + 2.5; }
    else if (drag) { aim(e); if (pick() >= 0) onPick?.(items[spread].slug); }
    drag = null; canvas.style.cursor = hover >= 0 ? "pointer" : "grab";
    if (reduced) frame(0);
  };
  const onLeave = () => { inside = false; setHover(-1); if (reduced) frame(0); };
  const onCancel = () => { drag = null; };
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave); canvas.addEventListener("pointercancel", onCancel);
  addEventListener("pointermove", onWindowMove, { passive: true });

  /* ── the animation ── */
  let time = 0, open = reduced ? 1 : 0;
  const pos = new THREE.Vector3(), ahead = new THREE.Vector3();
  caption();

  function frame(dt) {
    time += dt;
    const opening = reduced ? 1 : clamp01((time - .35) / 1.6);
    open = easeIO(opening);
    hinge.rotation.z = -Math.PI * (1 - open);
    const ready = opening >= 1;

    // the pages: read, turn, and after the last guide riffle back to the first
    if (!reduced && ready) {
      if (mode === "read" && !drag && time > hold) {
        timer += dt;
        if (timer > READ && hover < 0) {
          timer = 0;
          if (!turn(1)) { mode = "riffle"; anim = { t: 0, last: spread }; }
        }
      } else if (mode === "turn") {
        anim.t += dt; const k = easeIO(clamp01(anim.t / anim.dur));
        pages[anim.page].p = anim.from + (anim.to - anim.from) * k;
        if (k >= 1) { spread = anim.then; anim = null; mode = "read"; timer = 0; caption(); }
      } else if (mode === "jump") {
        anim.t += dt; let done = true;
        anim.list.forEach((j, n) => {
          const k = easeIO(clamp01((anim.t - n * .12) / .6));
          pages[j].p = anim.to ? k : 1 - k; if (k < 1) done = false;
        });
        if (done) { spread = anim.then; anim = null; mode = "read"; timer = 0; caption(); }
      } else if (mode === "riffle") {
        anim.t += dt; let done = true;
        for (let j = anim.last - 1; j >= 0; j--) {
          const k = easeIO(clamp01((anim.t - (anim.last - 1 - j) * .17) / .75));
          pages[j].p = 1 - k; if (k < 1) done = false;
        }
        if (done) { spread = 0; anim = null; mode = "read"; timer = -1; caption(); }
      }
    }
    pages.forEach((pg, i) => { bend(pg, i); const show = open > .02 || pg.p > 0; pg.front.visible = pg.back.visible = show; });

    // the planes loop round the book, banking, with a trail of their own colour
    fleet.forEach(o => {
      const a = o.phase + time * o.speed * (reduced ? 0 : 1);
      orbit(o, a, pos); orbit(o, a + .03 * Math.sign(o.speed), ahead);
      o.mesh.position.copy(pos); o.mesh.lookAt(ahead); o.mesh.rotateZ(-.35 * Math.sign(o.speed));
      o.mesh.scale.setScalar(reduced ? 1 : clamp01((time - 1.2) / .6));
      if (!reduced && dt) { o.hist.unshift(pos.clone()); if (o.hist.length > TRAIL) o.hist.pop(); }
      const P = o.trail.geometry.attributes.position, Cc = o.trail.geometry.attributes.color;
      for (let k = 0; k < TRAIL; k++) {
        const h = o.hist[Math.min(k, o.hist.length - 1)] || pos;
        P.setXYZ(k, h.x, h.y, h.z); Cc.setXYZW(k, o.col.r, o.col.g, o.col.b, (1 - k / TRAIL) * pal.trail * (k < o.hist.length ? 1 : 0));
      }
      P.needsUpdate = Cc.needsUpdate = true;
    });

    // paper notes rise off the open pages, sway and fade
    drift.forEach(d => {
      if (reduced || !ready) { d.s.visible = false; return; }
      d.t += dt;
      if (d.t < 0) { d.s.visible = false; return; }
      if (d.t >= d.life || !d.s.material.map) launch(d);
      const k = d.t / d.life;
      d.s.visible = true;
      d.s.position.set(d.x + Math.sin(d.sway + d.t * 1.3) * .12, BT + .1 + k * 1.05, d.z - k * .25);
      d.s.material.opacity = Math.min(1, d.t * 2.5, (d.life - d.t) * 1.4) * .95;
      d.s.material.rotation = Math.sin(d.sway + d.t * 1.7) * .12;
    });

    floor.material.opacity = pal.floorK * (reduced ? 1 : clamp01(time / 1.2));
    if (dust.visible && dt) {
      for (let k = 0; k < 90; k++) { let y = dustPos[k * 3 + 1] + dt * (.05 + (k % 7) * .012); if (y > 2.2) y = 0; dustPos[k * 3 + 1] = y; }
      dustGeo.attributes.position.needsUpdate = true;
    }
    if (!reduced) { const kl = 1 - Math.exp(-dt * 3); rig.rotation.x += (lean.y * .06 - rig.rotation.x) * kl; rig.rotation.y += (lean.x * .12 - rig.rotation.y) * kl; }

    if (inside && !reduced) setHover(drag?.moved ? -1 : pick());
    if (hover >= 0) {
      book.localToWorld(v3.set(W / 2, BT, -H / 2)).project(camera);
      onTip?.((v3.x * .5 + .5) * canvas.clientWidth, (-v3.y * .5 + .5) * canvas.clientHeight + 26);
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
      removeEventListener("pointermove", onWindowMove); removeEventListener("ga:topic", onTopic);
      canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("pointercancel", onCancel); canvas.removeEventListener("webglcontextlost", lost);
      stage.dispose();
    },
  };
}
