// The /contact hero in WebGL: the GoAbroadly post box. A question arrives as a letter (its topic one of the form's
// services), folds itself into a paper plane, loops round the scene and flies into the box; the flag goes up, ripples
// run out across the floor, and a reply envelope slides back out, opens its flap and raises a "within 24 hours" card.
// The ways to reach us (call, email, the office, the hours) orbit the box as tiles; the hours tile is a live clock of
// Ahmedabad time, and the light on the box is green while the office is open. Hover a tile or the box for its name,
// click to jump to it, drag to spin the tiles. Picking a service in the form makes it the next letter's topic.
// Built on demand by ContactPost.jsx.
import * as THREE from "three";
import { TAU, clamp01, easeIO, easeBack, canvas2d, roundedBox, iconTextures, iconImage, texture, radialTexture, glowStops, discStops, fitView, runLoop, makeStage } from "./kit";
import { officeNow } from "@/lib/site";

const CYCLE = 12.4;                         // seconds from one letter to the next
const POST = .72;                           // the post's height: the box sits on it
const BR = .27, BH = .24, BL = .9;          // the box: half its width (the radius of its round top), its straight sides, its length
const TURN = -.6;                           // the box turns its door to the front left
const RX = 1.5, RZ = .95, RY = .98;         // the tile orbit round the post
const W = .25, H = .33;                     // half the letter's size
const EW = .54, EH = .36;                   // the reply envelope
const TRAIL = 46;
const LETTER_AT = new THREE.Vector3(1.0, 1.45, .8), ENV_AT = new THREE.Vector3(-.88, 1.72, .72);
const INK = ["#2F5BE0", "#B4530F", "#0F7C86", "#7A4CC2", "#B02E6B", "#157A4C"];   // topic colours (AA with white text)
const OPEN = "#22C55E", SHUT = "#FFB020";

// the cycle, in seconds: letter in, read, fold, fly; the door, the flag; the reply's own clock starts at REPLY
const T = { in: .7, fold: 2.4, fly: 3.4, land: 6.6, flagUp: 6.8, reply: 8.2, flagDown: 9.6 };
const DOOR = [[5.6, 6.1, 1], [6.75, 7.15, 0], [7.9, 8.3, 1], [9.0, 9.4, 0]];   // [from, to, open?]
const ENV_LIFE = 5;

const PAL = light => light
  ? { floor: "#2F6BFF", floorK: .16, ring: "#1F4FD8", ringK: .45, add: false, dust: false, trail: .8, track: "#2F6BFF", trackK: .35, spark: .8 }
  : { floor: "#2F6BFF", floorK: .32, ring: "#6EE7F9", ringK: .55, add: true, dust: true, trail: .95, track: "#6EE7F9", trackK: .4, spark: 1 };
const fontVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const sineIO = k => .5 - .5 * Math.cos(Math.PI * clamp01(k));
const span = (c, a, b) => clamp01((c - a) / (b - a));

/* ── artwork ── */
function drawLetter(topic, ink, HEAD, BODY) {                                     // 384 × 512, the letter's 3:4
  const c = canvas2d(384, 512), g = c.getContext("2d");
  g.fillStyle = "#FBF7EE"; g.fillRect(0, 0, 384, 512);
  g.strokeStyle = "rgba(47,91,224,.12)"; g.lineWidth = 2;
  for (let y = 178; y < 440; y += 34) { g.beginPath(); g.moveTo(30, y); g.lineTo(354, y); g.stroke(); }
  g.save(); g.translate(312, 62); g.rotate(.1);                                   // an air-mail stamp
  g.fillStyle = rgba(ink, .14); g.fillRect(-32, -38, 64, 76);
  g.strokeStyle = ink; g.lineWidth = 3; g.setLineDash([6, 5]); g.strokeRect(-32, -38, 64, 76); g.setLineDash([]);
  g.fillStyle = ink; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `700 24px ${HEAD}`; g.fillText("GA", 0, -6); g.font = `700 11px ${BODY}`; g.fillText("AIR MAIL", 0, 22);
  g.restore();
  g.fillStyle = "#0B1736"; g.font = `600 30px ${HEAD}`; g.fillText("Dear GoAbroadly,", 30, 72);
  g.font = `600 18px ${BODY}`;
  let label = topic; while (g.measureText(label).width > 290 && label.length > 4) label = label.slice(0, -2).trimEnd() + "…";
  g.fillStyle = ink; g.beginPath(); g.roundRect(30, 98, g.measureText(label).width + 30, 38, 19); g.fill();
  g.fillStyle = "#fff"; g.textBaseline = "middle"; g.fillText(label, 45, 118); g.textBaseline = "alphabetic";
  g.strokeStyle = "rgba(11,23,54,.55)"; g.lineWidth = 3; g.lineCap = "round";     // handwriting
  [300, 262, 318, 236, 290, 170].forEach((len, k) => {
    const y = 170 + k * 34; g.beginPath();
    for (let x = 0; x <= len; x += 4) { const yy = y + Math.sin(x / 5.5 + k) * 3.2 + Math.sin(x / 19 + k * 2) * 1.6; if (x) g.lineTo(34 + x, yy); else g.moveTo(34, yy); }
    g.stroke();
  });
  g.fillStyle = "#8A90A6"; g.font = `600 16px ${BODY}`; g.fillText("TO: GOABROADLY · AHMEDABAD", 30, 482);
  return c;
}
function drawPocket(BODY) {                                                        // the envelope's back, where the flap closes
  const c = canvas2d(480, 320), g = c.getContext("2d");
  g.fillStyle = "#F4EEDF"; g.fillRect(0, 0, 480, 320);
  g.strokeStyle = "rgba(120,96,60,.3)"; g.lineWidth = 3;
  g.beginPath(); g.moveTo(0, 320); g.lineTo(240, 150); g.lineTo(480, 320); g.stroke();
  g.beginPath(); g.moveTo(0, 0); g.lineTo(196, 172); g.moveTo(480, 0); g.lineTo(284, 172); g.stroke();
  g.fillStyle = "#56607E"; g.font = `600 22px ${BODY}`; g.textAlign = "center"; g.fillText("Reply from GoAbroadly", 240, 286);
  return c;
}
function drawCard(HEAD, BODY) {                                                    // the reply card: only its top rises into view
  const c = canvas2d(470, 310), g = c.getContext("2d");
  g.fillStyle = "#FFFFFF"; g.fillRect(0, 0, 470, 310);
  g.fillStyle = "#FF8A3D"; g.fillRect(0, 0, 470, 14);
  g.fillStyle = "#0B1736"; g.font = `600 36px ${HEAD}`; g.fillText("We'll reply", 28, 70);
  g.fillStyle = "#2F5BE0"; g.font = `600 27px ${BODY}`; g.fillText("within 24 hours", 28, 112);
  g.fillStyle = "#1F9D61"; g.beginPath(); g.arc(404, 76, 34, 0, TAU); g.fill();
  g.strokeStyle = "#fff"; g.lineWidth = 7; g.lineCap = "round"; g.lineJoin = "round";
  g.beginPath(); g.moveTo(388, 77); g.lineTo(400, 89); g.lineTo(421, 64); g.stroke();
  g.fillStyle = "rgba(11,23,54,.12)"; [160, 196, 232].forEach((y, k) => g.fillRect(28, y, [380, 330, 250][k], 12));
  return c;
}
function drawSeal(HEAD) {
  const c = canvas2d(128, 128), g = c.getContext("2d"), gr = g.createRadialGradient(48, 44, 6, 64, 64, 64);
  gr.addColorStop(0, "#FFB27A"); gr.addColorStop(.6, "#E2631B"); gr.addColorStop(1, "#A8420C");
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 4; g.beginPath(); g.arc(64, 64, 44, 0, TAU); g.stroke();
  g.fillStyle = "#fff"; g.font = `700 40px ${HEAD}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("GA", 64, 67);
  return c;
}
function drawLabel(HEAD, BODY) {                                                   // the name on the side of the box
  const c = canvas2d(512, 160), g = c.getContext("2d");
  g.fillStyle = "#fff"; g.font = `600 64px ${HEAD}`; g.textBaseline = "middle"; g.fillText("GoAbroadly", 18, 62);
  g.fillStyle = "#FF8A3D"; g.fillRect(20, 104, 150, 8);
  g.fillStyle = "#BFEFFF"; g.font = `600 22px ${BODY}`; g.fillText("AIR MAIL · AHMEDABAD", 188, 109);
  return c;
}
function drawClock(c, { h, m, open }) {                                            // the hours tile: Ahmedabad time, ringed by status
  const g = c.getContext("2d"); g.clearRect(0, 0, 256, 256);
  g.save(); g.translate(128, 128);
  g.shadowColor = "rgba(5,11,31,.45)"; g.shadowBlur = 12; g.shadowOffsetY = 6;
  g.strokeStyle = open ? OPEN : SHUT; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, 104, 0, TAU); g.stroke();
  g.strokeStyle = "#fff"; g.lineCap = "round";
  for (let k = 0; k < 12; k++) {
    const a = k / 12 * TAU, r0 = k % 3 ? 78 : 66; g.lineWidth = k % 3 ? 5 : 8;
    g.beginPath(); g.moveTo(Math.sin(a) * r0, -Math.cos(a) * r0); g.lineTo(Math.sin(a) * 86, -Math.cos(a) * 86); g.stroke();
  }
  const hand = (a, len, wd) => { g.lineWidth = wd; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.sin(a) * len, -Math.cos(a) * len); g.stroke(); };
  hand(((h % 12) + m / 60) / 12 * TAU, 44, 12); hand(m / 60 * TAU, 66, 8);
  g.fillStyle = "#FF8A3D"; g.beginPath(); g.arc(0, 0, 11, 0, TAU); g.fill();
  g.restore();
}
const profile = (r, h) => {                                                        // the box's end: straight sides, round top
  const s = new THREE.Shape(); s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h); s.absarc(0, h, r, 0, Math.PI, false); s.lineTo(-r, 0); return s;
};

/* ── the letter that folds into a paper plane: one fan of six triangles round the nose, flat ↔ dart ── */
const FLAT = { N: [0, H, 0], TL: [-W, H, 0], BL: [-W, -H, 0], BmL: [-W * .3, -H, 0], Bm: [0, -H, 0], BmR: [W * .3, -H, 0], BR: [W, -H, 0], TR: [W, H, 0] };
const DART = { N: [0, .3, 0], TL: [-.09, -.19, .008], BL: [-.21, -.25, .035], BmL: [-.025, -.25, 0], Bm: [0, -.23, -.1], BmR: [.025, -.25, 0], BR: [.21, -.25, .035], TR: [.09, -.19, .008] };
const FAN = ["TL", "BL", "BmL", "Bm", "BmR", "BR", "TR"];
const TRIS = FAN.slice(0, -1).flatMap((v, k) => ["N", v, FAN[k + 1]]);

/**
 * items: [{ slug, name, icon, tint, clock?, box? }]: the tiles, plus one item (box: true) the post box stands for.
 * topics: the letters' subjects. Callbacks: onCaption({ time, open }) each minute, onHover(index or -1), onTip(x, y),
 * onPick(slug), onLost(). Returns { dispose }.
 */
export async function createContactPost(canvas, { items, topics, reduced = false, onCaption, onHover, onTip, onPick, onLost }) {
  const stage = await makeStage(canvas), { renderer, scene, keep } = stage;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
  const key = new THREE.DirectionalLight(0xFFF1E0, 1.5); key.position.set(3, 6, 5);
  scene.add(new THREE.HemisphereLight(0xE4ECFF, 0x1B2B66, 1.0), key);
  const rig = new THREE.Group(); scene.add(rig);                                  // leans towards the mouse
  const glowTex = radialTexture(keep, glowStops), discTex = radialTexture(keep, discStops);
  const HEAD = fontVar("--font-sora", "Sora, sans-serif"), BODY = fontVar("--font-inter", "Inter, sans-serif");
  await Promise.race([Promise.all([`600 30px ${HEAD}`, `600 18px ${BODY}`].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const std = o => keep(new THREE.MeshStandardMaterial(o)), glowMat = color => keep(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false }));

  /* ── the post box ── */
  const box = new THREE.Group(); box.position.y = POST; box.rotation.y = TURN; rig.add(box);
  const blue = keep(new THREE.MeshPhysicalMaterial({ color: 0x2456D6, roughness: .35, metalness: .15, clearcoat: .8, clearcoatRoughness: .25 }));
  const navy = std({ color: 0x16285C, roughness: .55, metalness: .2 });
  const orange = keep(new THREE.MeshPhysicalMaterial({ color: 0xFF8A3D, roughness: .4, clearcoat: .5 }));
  const bodyGeo = keep(new THREE.ExtrudeGeometry(profile(BR, BH), { depth: BL, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 3, curveSegments: 28 }));
  bodyGeo.translate(0, 0, -BL / 2); add(box, bodyGeo, blue);
  add(box, keep(new THREE.BoxGeometry(2 * BR + .08, .04, BL + .08)), navy, 0, -.04);
  add(box, keep(new THREE.BoxGeometry(.11, POST, .11)), navy, 0, -POST / 2);
  add(rig, keep(new THREE.CylinderGeometry(.2, .25, .05, 40)), navy, 0, .025);
  const holeGeo = keep(new THREE.ShapeGeometry(profile(BR * .84, BH * .9), 24));
  add(box, holeGeo, keep(new THREE.MeshBasicMaterial({ color: 0x050B1F })), 0, .035, BL / 2 + .021);
  const door = new THREE.Group(); door.position.set(0, 0, BL / 2 + .025); box.add(door);   // hinged along its bottom edge
  add(door, keep(new THREE.ExtrudeGeometry(profile(BR + .012, BH), { depth: .025, bevelEnabled: false, curveSegments: 28 })),
    keep(new THREE.MeshPhysicalMaterial({ color: 0x2F6BFF, roughness: .3, metalness: .1, clearcoat: .9, clearcoatRoughness: .2 })));
  add(door, keep(new THREE.BoxGeometry(.11, .035, .03)), orange, 0, BH + BR - .07, .035);
  const mailIcon = await iconImage("mail", "#fff");
  if (mailIcon) {
    const ic = canvas2d(256, 256); ic.getContext("2d").drawImage(mailIcon, 0, 0, 256, 256);
    add(door, keep(new THREE.PlaneGeometry(.17, .17)), keep(new THREE.MeshBasicMaterial({ map: texture(ic, keep), transparent: true, depthWrite: false })), 0, BH * .78, .027);
  }
  const flag = new THREE.Group(); flag.position.set(BR + .045, BH * .55, -BL * .3); box.add(flag);   // the flag: down along the side, up when there's mail
  add(flag, keep(new THREE.BoxGeometry(.025, .42, .035)), orange, 0, .21);
  add(flag, keep(new THREE.BoxGeometry(.022, .13, .18)), orange, 0, .355, -.09);
  const label = add(box, keep(new THREE.PlaneGeometry(.5, .156)), keep(new THREE.MeshBasicMaterial({ map: texture(drawLabel(HEAD, BODY), keep), transparent: true, depthWrite: false })), BR + .023, BH * .5, .1);
  label.rotation.y = Math.PI / 2;
  add(box, keep(new THREE.CylinderGeometry(.04, .05, .04, 24)), navy, 0, BH + BR + .035);          // the status light on top
  const lamp = add(box, keep(new THREE.SphereGeometry(.042, 24, 16)), keep(new THREE.MeshBasicMaterial({ color: OPEN })), 0, BH + BR + .08);
  const lampGlow = new THREE.Sprite(glowMat(OPEN)); lampGlow.scale.setScalar(.42); lamp.add(lampGlow);
  const boxHit = add(box, keep(new THREE.BoxGeometry(2 * BR + .12, POST + BH + BR + .1, BL + .12)), keep(new THREE.MeshBasicMaterial({ visible: false })), 0, (BH + BR - POST) / 2);
  boxHit.userData.i = items.findIndex(s => s.box);

  box.updateMatrixWorld(true);
  const doorN = new THREE.Vector3(Math.sin(TURN), 0, Math.cos(TURN)), upY = new THREE.Vector3(0, 1, 0);
  const doorAt = box.localToWorld(new THREE.Vector3(0, BH * .75, BL / 2));
  const _lampAt = box.localToWorld(new THREE.Vector3(0, BH + BR + .08, 0));
  const tipAt = new THREE.Vector3(0, BH + BR + .2, 0);

  /* ── the floor: a pool of light, ripples from the post, and dust ── */
  const floor = add(rig, keep(new THREE.CircleGeometry(1.75, 64)), keep(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false })), 0, .002);
  floor.rotation.x = -Math.PI / 2;
  const ringGeo = keep(new THREE.RingGeometry(.94, 1, 72));
  const ripples = [0, 1, 2, 3].map(k => {
    const m = add(rig, ringGeo, keep(new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide })), 0, .006 + k * .001);
    m.rotation.x = -Math.PI / 2; return m;
  });
  const burst = ripples.pop(); burst.material.color.set("#FF8A3D");             // the fourth runs once, when mail lands
  const dustPos = new Float32Array(80 * 3);
  for (let k = 0; k < 80; k++) { const a = Math.random() * TAU, r = .4 + Math.random() * 2.6; dustPos.set([Math.sin(a) * r, Math.random() * 2.4, Math.cos(a) * r], k * 3); }
  const dustGeo = keep(new THREE.BufferGeometry()); dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, keep(new THREE.PointsMaterial({ size: .055, map: discTex, transparent: true, depthWrite: false, color: 0x9FD8FF, opacity: .6 })));
  rig.add(dust);

  /* ── the ways to reach us: tiles on a dashed orbit ── */
  const orbit = new THREE.Group(); orbit.position.y = RY; rig.add(orbit);
  const trackPts = [];
  for (let k = 0; k <= 128; k++) { const a = k / 128 * TAU; trackPts.push(new THREE.Vector3(Math.cos(a) * RX, 0, Math.sin(a) * RZ)); }
  const track = new THREE.Line(keep(new THREE.BufferGeometry().setFromPoints(trackPts)), keep(new THREE.LineDashedMaterial({ dashSize: .06, gapSize: .05, transparent: true, depthWrite: false })));
  track.computeLineDistances(); orbit.add(track);
  const runners = [[0xFF8A3D, .5], [0x6EE7F9, -.38]].map(([c, speed]) => { const s = new THREE.Sprite(glowMat(c)); s.scale.setScalar(.2); orbit.add(s); return { s, speed }; });
  const icons = (await iconTextures(items.map(s => s.icon))).map(t => t && keep(t));
  const clockC = canvas2d(256, 256), clockTex = texture(clockC, keep);
  const tileGeo = keep(roundedBox(.3, .3, .08, .085)), iconGeo = keep(new THREE.PlaneGeometry(.19, .19)), clockGeo = keep(new THREE.PlaneGeometry(.23, .23));
  const tiles = [];
  items.forEach((s, i) => {
    if (s.box) return;
    const g = new THREE.Group(); orbit.add(g);
    const body = add(g, tileGeo, std({ color: new THREE.Color(s.tint).lerp(new THREE.Color(0x0B1736), .1), roughness: .28, metalness: .2, envMapIntensity: .9 }));
    body.userData.i = i;
    const map = s.clock ? clockTex : icons[i];
    if (map) add(g, s.clock ? clockGeo : iconGeo, keep(new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })), 0, 0, .043);
    tiles.push({ g, body, i, slug: s.slug, a: 0, scale: 0, bump: 0 });
  });
  tiles.forEach((t, k) => { t.a = k / tiles.length * TAU; });
  const mailTile = tiles.find(t => t.slug === "email"), phoneTile = tiles.find(t => t.slug === "call");

  /* ── the letter / paper plane, and its trail ── */
  const letterTex = topics.map((t, k) => texture(drawLetter(t, INK[k % INK.length], HEAD, BODY), keep));
  const sheetGeo = keep(new THREE.BufferGeometry()), sp = new Float32Array(TRIS.length * 3), suv = new Float32Array(TRIS.length * 2);
  TRIS.forEach((v, k) => { suv[k * 2] = FLAT[v][0] / (2 * W) + .5; suv[k * 2 + 1] = FLAT[v][1] / (2 * H) + .5; });
  sheetGeo.setAttribute("position", new THREE.BufferAttribute(sp, 3)); sheetGeo.setAttribute("uv", new THREE.BufferAttribute(suv, 2));
  let folded = -1;
  function fold(k) {                                                             // 0 = a flat letter, 1 = a dart: corners first, then the keel
    if (k === folded) return; folded = k;
    const kc = easeIO(clamp01(k * 1.8)), kw = easeIO(clamp01(k * 1.7 - .7)), lift = Math.sin(Math.PI * kc) * .1;
    TRIS.forEach((v, j) => {
      const a = FLAT[v], b = DART[v], corner = v === "TL" || v === "TR", t = corner ? kc : kw;
      sp[j * 3] = a[0] + (b[0] - a[0]) * t; sp[j * 3 + 1] = a[1] + (b[1] - a[1]) * t; sp[j * 3 + 2] = a[2] + (b[2] - a[2]) * t + (corner ? lift : 0);
    });
    sheetGeo.attributes.position.needsUpdate = true; sheetGeo.computeVertexNormals(); sheetGeo.computeBoundingSphere();
  }
  const letter = add(rig, sheetGeo, std({ map: letterTex[0], roughness: .85, side: THREE.DoubleSide, transparent: true }));
  const trailGeo = keep(new THREE.BufferGeometry());
  trailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
  trailGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(TRAIL * 4), 4));
  const trail = new THREE.Line(trailGeo, keep(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })));
  trail.frustumCulled = false; rig.add(trail);
  const trailCol = new THREE.Color("#FF8A3D"), hist = [];
  const P = (x, y, z) => new THREE.Vector3(x, y, z);
  const path = new THREE.CatmullRomCurve3([
    LETTER_AT.clone(), P(1.55, 1.9, .05), P(.55, 2.1, -.85), P(-.95, 1.95, -.65), P(-1.5, 1.5, .25), P(-1.35, 1.12, 1.05),
    doorAt.clone().addScaledVector(doorN, .9).add(P(0, .06, 0)), doorAt.clone().addScaledVector(doorN, .32), doorAt.clone().addScaledVector(doorN, -.14),
  ], false, "centripetal");

  /* ── sparks where the plane lands ── */
  const SPARKS = 22, sparkPos = new Float32Array(SPARKS * 3), sparkVel = Array.from({ length: SPARKS }, () => new THREE.Vector3());
  const sparkGeo = keep(new THREE.BufferGeometry()); sparkGeo.setAttribute("position", new THREE.BufferAttribute(sparkPos, 3));
  const sparks = new THREE.Points(sparkGeo, keep(new THREE.PointsMaterial({ size: .07, map: discTex, transparent: true, depthWrite: false, color: 0xFFB070, opacity: 0 })));
  sparks.frustumCulled = false; rig.add(sparks);
  let sparkT = 9;
  const pop = () => {
    sparkT = 0;
    for (let k = 0; k < SPARKS; k++) {
      sparkPos.set([doorAt.x, doorAt.y, doorAt.z], k * 3);
      sparkVel[k].copy(doorN).multiplyScalar(.5 + Math.random() * .7).add(P((Math.random() - .5) * 1.2, .4 + Math.random() * 1.1, (Math.random() - .5) * 1.2));
    }
  };

  /* ── the reply envelope ── */
  const env = new THREE.Group(); rig.add(env);
  add(env, keep(new THREE.BoxGeometry(EW, EH, .012)), std({ color: 0xEDE5D1, roughness: .85 }));
  const card = add(env, keep(new THREE.PlaneGeometry(.47, .31)), std({ map: texture(drawCard(HEAD, BODY), keep), roughness: .8 }), 0, 0, .012);
  add(env, keep(new THREE.PlaneGeometry(EW, EH)), std({ map: texture(drawPocket(BODY), keep), roughness: .85 }), 0, 0, .022);
  const flap = new THREE.Group(); flap.position.set(0, EH / 2, .025); env.add(flap);
  const flapShape = new THREE.Shape(); flapShape.moveTo(-EW / 2, 0); flapShape.lineTo(EW / 2, 0); flapShape.lineTo(0, -.21); flapShape.closePath();
  add(flap, keep(new THREE.ShapeGeometry(flapShape)), std({ color: 0xE9DFC8, roughness: .85, side: THREE.DoubleSide }));
  add(flap, keep(new THREE.CircleGeometry(.052, 32)), std({ map: texture(drawSeal(HEAD), keep), roughness: .45 }), 0, -.17, .004);
  const qOut = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(doorN, upY.clone().cross(doorN), upY));   // lying flat, sliding out
  const qShow = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.12, .32, -.05));                                          // turned to the reader
  const qLetter = new THREE.Quaternion().setFromEuler(new THREE.Euler(-.14, -.3, .05));

  /* ── live office status: the light, the clock tile, the caption ── */
  let lastLabel = "", statusCol = OPEN;
  function status() {
    const s = officeNow();
    if (s.label === lastLabel) return; lastLabel = s.label;
    statusCol = s.open ? OPEN : SHUT;
    lamp.material.color.set(statusCol); lampGlow.material.color.set(statusCol);
    drawClock(clockC, s); clockTex.needsUpdate = true;
    onCaption?.({ time: s.label, open: s.open });
    if (reduced) frame(0);
  }

  /* ── light or dark ── */
  let pal;
  function applyTheme() {
    const p = pal = PAL(document.documentElement.dataset.gaTheme === "light"), blend = p.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    floor.material.color.set(p.floor);
    ripples.forEach(r => r.material.color.set(p.ring));
    track.material.color.set(p.track);
    [floor, ...ripples, burst, trail, sparks, lampGlow, ...runners.map(r => r.s)].forEach(o => { o.material.blending = blend; o.material.needsUpdate = true; });
    dust.visible = p.dust;
    if (reduced) frame(0);
  }

  /* ── size: the orbit, the box, the letter, the reply and the flight stay inside the stage ── */
  const probes = [];
  for (let k = 0; k < 40; k++) {
    const a = k / 40 * TAU;
    for (const dy of [-.24, .24]) probes.push(P(Math.cos(a) * (RX + .22), RY + dy, Math.sin(a) * (RZ + .22)));
    probes.push(P(Math.cos(a) * 1.6, 0, Math.sin(a) * 1.6));                       // the widest ripple on the floor
  }
  for (const x of [-.45, .45]) for (const z of [-.6, .6]) probes.push(P(x, 0, z), P(x, POST + BH + BR + .2, z));
  for (const [c, w, up, dn] of [[LETTER_AT, W + .12, H + .14, H + .1], [ENV_AT, EW * .65 + .1, .62, EH * .65 + .1]])
    for (const x of [-w, w]) for (const y of [-dn, up]) probes.push(c.clone().add(P(x, y, 0)));
  for (let k = 0; k <= 24; k++) { const q = path.getPointAt(k / 24); for (const [dx, dz] of [[-.24, 0], [.24, 0], [0, .24]]) probes.push(q.clone().add(P(dx, .12, dz))); }   // room for the plane's wings
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    fitView(camera, w, h, probes, { elevation: .3, target: P(0, 1, 0) });
    if (reduced) frame(0);
  }

  /* ── pointer: hover, click, drag, lean ── */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), lean = new THREE.Vector2(), pickables = [...tiles.map(t => t.body), boxHit];
  let hover = -1, inside = false, drag = null, hold = 0;
  const aim = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
  const pick = () => { ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(pickables, false)[0]; return hit ? hit.object.userData.i : -1; };
  const setHover = i => { if (i === hover) return; hover = i; if (!drag) canvas.style.cursor = i >= 0 ? "pointer" : "grab"; onHover?.(i); };
  const onWindowMove = e => { if (e.pointerType === "mouse") lean.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
  const onMove = e => {
    aim(e); inside = true;
    if (drag) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) drag.moved = true;
      orbitA += (e.clientX - drag.lx) * .008; drag.lx = e.clientX; hold = time + 2.4;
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

  // the service picked in the inquiry form becomes the next letter's topic
  let topic = 0, asked = -1;
  const onChange = e => {
    if (!e.target.matches?.('select[name="service"]')) return;
    const k = topics.indexOf(e.target.value);
    if (k >= 0) { asked = k; if (reduced) { topic = k; letter.material.map = letterTex[k]; letter.material.needsUpdate = true; frame(0); } }
  };
  document.addEventListener("change", onChange);

  // sent (the inquiry form's "ga:sent", components/Forms.jsx): the flag goes up in 400 ms and stays up, a letter drops
  // into the open door in 500 ms (the cycle waits at its landing, door open), then the cycle carries on from there, so
  // the reply envelope comes back out
  let sentT = -1;
  const onSent = () => { sentT = 0; cyc = T.land; if (reduced) frame(0); };
  addEventListener("ga:sent", onSent);

  /* ── the animation ── */
  const pos = new THREE.Vector3(), tan = new THREE.Vector3(), tan2 = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3(), v3 = new THREE.Vector3();
  const m4 = new THREE.Matrix4(), qFly = new THREE.Quaternion(), qRoll = new THREE.Quaternion(), qO = new THREE.Quaternion(), qFace = new THREE.Quaternion(), qSway = new THREE.Quaternion();
  const Yaxis = new THREE.Vector3(0, 1, 0), Zaxis = new THREE.Vector3(0, 0, 1);
  let time = 0, intro = reduced ? 1 : 0, cyc = reduced ? 0 : -.9, rounds = 0, orbitA = .4, ripT = 0;

  function doorAngle(c) {
    let a = 0;
    for (const [from, to, open] of DOOR) { if (c >= from) a = open ? easeIO(span(c, from, to)) : 1 - easeIO(span(c, from, to)); }
    return a * 1.95;
  }

  function frame(dt) {
    time += dt;
    intro = Math.min(1, intro + dt / 1.6);
    const ki = 1 - Math.pow(1 - intro, 3);
    const prev = cyc;
    if (sentT >= 0) sentT += dt;
    const dropping = sentT >= 0 && sentT < .9;
    if (!reduced && !dropping) {
      cyc += dt;
      if (cyc >= CYCLE) {
        cyc -= CYCLE; rounds++;
        topic = asked >= 0 ? asked : (topic + 1) % topics.length; asked = -1;
        letter.material.map = letterTex[topic]; letter.material.needsUpdate = true;
      }
    }
    // in reduced motion one still: the letter waiting to be read, the flag up and the reply open
    const c = reduced ? 1.6 : cyc, cBox = reduced ? 7.5 : cyc;
    const eT = reduced ? 3 : cyc >= T.reply ? cyc - T.reply : rounds > 0 ? cyc + CYCLE - T.reply : -1;

    // the box rises into place; the door and the flag keep the cycle's time
    box.scale.setScalar(.6 + .4 * easeBack(ki));
    door.rotation.x = doorAngle(cBox);
    flag.rotation.x = -Math.PI / 2 * (1 - (cBox < T.flagDown ? easeBack(span(cBox, T.flagUp, T.flagUp + .5)) : 1 - easeIO(span(cBox, T.flagDown, T.flagDown + .5))));
    if (sentT >= 0) flag.rotation.x = -Math.PI / 2 * (1 - (reduced ? 1 : easeBack(clamp01(sentT / .4))));
    if (!reduced && prev < T.land && cyc >= T.land) { pop(); ripT = 0; if (mailTile) mailTile.bump = 1; }
    if (!reduced && sentT - dt < .9 && sentT >= .9) { pop(); ripT = 0; if (mailTile) mailTile.bump = 1; }

    // the letter: in, read, fold, fly into the box
    if (c >= 0 && c < T.land) {
      letter.visible = true;
      const kin = easeBack(span(c, 0, T.in)), kf = span(c, T.fold, T.fly), flying = c >= T.fly;
      fold(easeIO(kf));
      letter.material.opacity = clamp01(c / .35);
      if (!flying) {
        letter.position.copy(LETTER_AT); letter.position.y += Math.sin(time * 1.6) * .03 + kf * .06;
        letter.quaternion.copy(qLetter).multiply(qSway.setFromAxisAngle(Yaxis, Math.sin(time * 1.1) * .1));
        letter.scale.setScalar(Math.max(1e-4, kin));
      } else {
        const u = sineIO((c - T.fly) / (T.land - T.fly));
        path.getPointAt(u, pos); path.getTangentAt(u, tan); path.getTangentAt(Math.min(1, u + .02), tan2);
        right.crossVectors(tan, upY).normalize(); up.crossVectors(right, tan);
        qFly.setFromRotationMatrix(m4.makeBasis(right, tan, up));
        const turnY = tan.x * tan2.z - tan.z * tan2.x;                            // bank into the turns
        qFly.multiply(qRoll.setFromAxisAngle(Yaxis, THREE.MathUtils.clamp(turnY * 14, -.8, .8)));
        letter.quaternion.copy(qLetter).slerp(qFly, easeIO(span(c, T.fly, T.fly + .55)));
        letter.position.copy(pos);
        letter.scale.setScalar(Math.max(1e-4, .8 + .2 * (1 - span(c, T.fly, T.fly + .5)) - .8 * span(u, .86, 1)));
        if (dt) { hist.unshift(pos.clone()); if (hist.length > TRAIL) hist.pop(); }
      }
    } else letter.visible = false;
    if (dropping && !reduced && sentT >= .4) {                                     // your letter, dropping into the door
      const k = clamp01((sentT - .4) / .5), kk = k * k;
      letter.visible = true; fold(0); letter.material.opacity = 1;
      letter.position.copy(doorAt).addScaledVector(upY, (1 - kk) * .9 + .05);
      letter.quaternion.copy(qLetter);
      letter.scale.set(.55, Math.max(1e-4, .55 * (1 - span(k, .78, 1))), .55);
    }
    if (dt && !(c >= T.fly && c < T.land) && hist.length) hist.splice(-2, 2);   // the trail runs into the box after it
    const PA = trailGeo.attributes.position, CA = trailGeo.attributes.color;
    for (let k = 0; k < TRAIL; k++) {
      const h = hist[Math.min(k, hist.length - 1)] || doorAt;
      PA.setXYZ(k, h.x, h.y, h.z); CA.setXYZW(k, trailCol.r, trailCol.g, trailCol.b, (1 - k / TRAIL) * pal.trail * (k < hist.length ? 1 : 0));
    }
    PA.needsUpdate = CA.needsUpdate = true; trail.visible = hist.length > 1;

    // the reply: out of the door, up to the reader, flap open, card up; then away
    if (eT >= 0 && eT < ENV_LIFE) {
      env.visible = true;
      const kOut = 1 - Math.pow(1 - span(eT, 0, .7), 3), kUp = easeIO(span(eT, .7, 1.6)), kGo = easeIO(span(eT, 4.3, ENV_LIFE));
      pos.copy(doorAt).addScaledVector(doorN, -.2 + .62 * kOut);
      v3.copy(pos).lerp(ENV_AT, kUp); v3.y += Math.sin(Math.PI * kUp) * .3;                   // an arc up to the reader
      env.position.copy(v3).add(P(-.35 * kGo, .55 * kGo + (reduced ? 0 : Math.sin(time * 1.5) * .025 * kUp), -.3 * kGo));
      env.quaternion.copy(qOut).slerp(qShow, kUp).multiply(qSway.setFromAxisAngle(Zaxis, kGo * 1.4 + (reduced ? 0 : Math.sin(time * 1.2) * .04 * kUp)));
      env.scale.setScalar(Math.max(1e-4, (.55 + .75 * kUp) * (1 - kGo)));                     // it grows to 1.3 on its way to the reader
      flap.rotation.x = -3.42 * easeIO(span(eT, 1.5, 2.05));
      card.position.y = .19 * easeBack(span(eT, 1.9, 2.5));
    } else env.visible = false;

    // sparks and ripples
    sparkT += dt;
    if (sparkT < 1.2) {
      for (let k = 0; k < SPARKS; k++) { const v = sparkVel[k]; v.y -= dt * 2.2; sparkPos[k * 3] += v.x * dt; sparkPos[k * 3 + 1] += v.y * dt; sparkPos[k * 3 + 2] += v.z * dt; }
      sparkGeo.attributes.position.needsUpdate = true;
    }
    sparks.material.opacity = sparkT < 1.2 ? (1 - sparkT / 1.2) * pal.spark : 0;
    ripples.forEach((r, k) => {
      const kr = reduced ? .3 + k * .25 : ((time * .32 + k / 3) % 1);
      r.scale.setScalar(.25 + kr * 1.3); r.material.opacity = (1 - kr) * (1 - kr) * pal.ringK * ki;
    });
    ripT += dt; const kb = clamp01(ripT / 1.5);
    burst.scale.setScalar(.2 + kb * 1.45); burst.material.opacity = ripT < 1.5 && !reduced ? (1 - kb) * .9 : 0;
    lampGlow.scale.setScalar(.42 * (1 + (reduced ? 0 : .12 * Math.sin(time * 3)) + (ripT < 1 && !reduced ? (1 - ripT) * .8 : 0)));
    floor.material.opacity = pal.floorK * ki;

    // the tiles: a slow orbit that waits while you point at one; the phone rings now and then, mail bumps when it lands
    if (!reduced && hover < 0 && !drag && time > hold) orbitA += dt * (.12 + (1 - ki) * 1.4);
    orbit.getWorldQuaternion(qO); qFace.copy(qO).invert().multiply(camera.quaternion);
    tiles.forEach((t, k) => {
      const a = orbitA + t.a;
      t.g.position.set(Math.cos(a) * RX, Math.sin(time * 1.3 + k * 1.7) * .04, Math.sin(a) * RZ);
      const ring = t === phoneTile && !reduced && c > .9 && c < 1.7 ? Math.sin(time * 38) * .22 * Math.sin(Math.PI * span(c, .9, 1.7)) : 0;
      t.g.quaternion.copy(qFace).multiply(qSway.setFromAxisAngle(Yaxis, Math.sin(time * .9 + k) * .16)).multiply(qRoll.setFromAxisAngle(Zaxis, ring));
      t.bump = Math.max(0, t.bump - dt * 1.6);
      const target = ((t.i === hover ? 1.3 : 1) + Math.sin(Math.PI * t.bump) * .35) * easeBack(clamp01(intro * 2.2 - k * .12));
      t.scale += (target - t.scale) * (dt ? 1 - Math.exp(-dt * 10) : 1);
      t.g.scale.setScalar(Math.max(1e-4, t.scale));
    });
    runners.forEach(r => { const a = time * r.speed; r.s.position.set(Math.cos(a) * RX, 0, Math.sin(a) * RZ); r.s.material.opacity = ki * pal.spark; });
    track.material.opacity = pal.trackK * ki;

    if (dust.visible && dt) {
      for (let k = 0; k < 80; k++) { let y = dustPos[k * 3 + 1] + dt * (.05 + (k % 7) * .012); if (y > 2.4) y = 0; dustPos[k * 3 + 1] = y; }
      dustGeo.attributes.position.needsUpdate = true;
    }
    if (!reduced) { const kl = 1 - Math.exp(-dt * 3); rig.rotation.x += (lean.y * .07 - rig.rotation.x) * kl; rig.rotation.y += (lean.x * .16 - rig.rotation.y) * kl; }

    if (inside && !reduced) setHover(drag?.moved ? -1 : pick());
    if (hover >= 0) {
      const t = tiles.find(x => x.i === hover);
      if (t) t.g.getWorldPosition(v3); else box.localToWorld(v3.copy(tipAt));
      v3.project(camera);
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
  applyTheme(); fold(0); status(); fit(); resizer.observe(canvas);
  const clock = setInterval(status, 15000);
  stopLoop = runLoop(canvas, renderer, frame, reduced);

  return {
    dispose() {
      stopLoop(); resizer.disconnect(); mo.disconnect(); clearInterval(clock);
      removeEventListener("pointermove", onWindowMove); document.removeEventListener("change", onChange);
      removeEventListener("ga:sent", onSent);
      canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("pointercancel", onCancel); canvas.removeEventListener("webglcontextlost", lost);
      stage.dispose();
    },
  };
}
