// The /visa-types hero in WebGL: a holographic visa inside three orbits. One laminated visa sticker floats in the middle
// and leans towards the mouse, its hologram foil (globe, guilloche rosette, fine waves) shifting through the colours as
// the angle changes. Around it, three rings turn like a gyroscope, one per category (Study, Work, Immigration), each
// carrying its visas as glowing tokens. Every few seconds the next token lights up, a beam joins it to the card, the
// card flips over to that visa and a scanner line runs down it, revealing the hologram. Hover a token for its name,
// click it (or the card) to jump to that visa, drag to swing the whole thing. Built on demand by VisaDesk.jsx.
import * as THREE from "three";
import { TAU, clamp01, easeIO, easeBack, canvas2d, roundedBox, roundedRect, iconImage, texture, radialTexture, glowStops, discStops, fitView, runLoop, makeStage } from "./kit";

const CW = 1.72, CH = 1.16, CD = .034;          // the visa sticker (landscape, as a real one)
const TOKEN = .16;                               // token radius
const CYCLE = 4.8, FLIP = 1, SCAN0 = 1, SCAN1 = 2.3;
const FW = 1024, FH = Math.round(FW * CH / CW);  // face artwork size
// the three orbits: each tipped back (x) or turned (y), then rolled in the picture (z), so they cross in front of the
// card and behind it while their outlines stay clear of its face
// card and behind it while their outlines stay clear of its face; rx, ry: the orbit's radii (an ellipse hugging the card)
const ORBITS = [
  { e: new THREE.Euler(1.05, 0, .3, "ZYX"), rx: 1.5, ry: 1.3 },
  { e: new THREE.Euler(1.05, 0, -.3, "ZYX"), rx: 1.5, ry: 1.3 },
  { e: new THREE.Euler(0, 1.08, .1, "ZYX"), rx: 1.45, ry: 1.24 },
];

const PAL = light => light
  ? { add: false, holo: .5, glow: .32, ring: .62, beam: .75, dust: false, lighten: -.18 }
  : { add: true, holo: .55, glow: .55, ring: .5, beam: .9, dust: true, lighten: .12 };

const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const fontVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/* ── artwork ── */
function drawFace(c, s, i, n, icon, HEAD, BODY) {
  const g = c.getContext("2d"), W = FW, H = FH;
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.textBaseline = "middle";
  g.fillStyle = "#F7F4EC"; g.fillRect(0, 0, W, H);
  g.lineWidth = 1.4; g.strokeStyle = rgba(s.tint, .12);                       // security print
  for (let k = 0; k < 22; k++) {
    g.beginPath();
    for (let x = 0; x <= W; x += 8) { const y = 150 + k * 20 + Math.sin(x / 44 + k * .7) * 8; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
  g.fillStyle = s.tint; g.fillRect(0, 0, W, 112);                                // header band
  g.fillStyle = "rgba(255,255,255,.12)";
  for (let x = -120; x < W; x += 36) { g.beginPath(); g.moveTo(x, 112); g.lineTo(x + 112, 0); g.lineTo(x + 128, 0); g.lineTo(x + 16, 112); g.fill(); }
  g.fillStyle = "#fff"; g.textAlign = "left"; g.font = `700 50px ${HEAD}`; g.fillText("VISA", 44, 58);
  g.font = `600 28px ${BODY}`; g.fillText(s.group.toUpperCase(), 196, 60);
  g.textAlign = "right"; g.font = `600 30px ${HEAD}`; g.fillText("GoAbroadly", W - 44, 58);

  g.fillStyle = rgba(s.tint, .1); g.strokeStyle = rgba(s.tint, .5); g.lineWidth = 3;   // "photo" box, with the visa's icon
  g.beginPath(); g.roundRect(44, 150, 270, 330, 22); g.fill(); g.stroke();
  if (icon) g.drawImage(icon, 44 + 135 - 92, 150 + 165 - 92, 184, 184);

  g.textAlign = "left";
  const label = (t, y) => { g.font = `600 22px ${BODY}`; g.fillStyle = "#56607E"; g.fillText(t.toUpperCase(), 360, y); };
  label("Visa type", 168);
  g.font = `700 60px ${HEAD}`; g.fillStyle = "#0B1736";
  const lines = [""];
  s.name.split(" ").forEach(w => { const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(t).width > 600 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; });
  lines.slice(0, 2).forEach((l, k) => g.fillText(l, 360, 222 + k * 66, 620));
  const y2 = lines.length > 1 ? 352 : 296;
  label("Category", y2); g.font = `600 34px ${BODY}`; g.fillStyle = s.tint; g.fillText(s.group, 360, y2 + 40);
  label("Pathway", y2 + 96); g.font = `600 34px ${BODY}`; g.fillStyle = "#0B1736"; g.fillText(`${String(i + 1).padStart(2, "0")} of ${n}`, 360, y2 + 136);

  g.fillStyle = "rgba(11,23,54,.06)"; g.fillRect(0, H - 150, W, 150);               // machine-readable lines, as decoration
  g.font = `500 30px ui-monospace, "Cascadia Mono", Consolas, monospace`; g.fillStyle = "#5E6787";
  const pad = t => (t + "<".repeat(60)).slice(0, 44);
  g.fillText(pad("V<IND" + s.name.toUpperCase().replace(/[^A-Z]+/g, "<")), 44, H - 102);
  g.fillText(pad("GOABROADLY<<" + String(i + 1).padStart(2, "0") + "<" + s.group.toUpperCase()), 44, H - 52);
}

// the hologram foil, white on transparent: the shader colours it by viewing angle
function drawFoil() {
  const W = FW, H = FH, c = canvas2d(W, H), g = c.getContext("2d");
  g.strokeStyle = "#fff"; g.fillStyle = "#fff";
  g.globalAlpha = .1; g.lineWidth = 1.2;                                          // fine waves over the whole card
  for (let k = 0; k < 34; k++) {
    g.beginPath();
    for (let x = 0; x <= W; x += 6) { const y = 120 + k * 17 + Math.sin(x / 30 + k * .55) * 6; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
  const cx = W - 190, cy = 300;                                                   // a guilloche rosette around a globe
  g.globalAlpha = .9; g.lineWidth = 1.6;
  for (let k = 0; k < 36; k++) {
    g.beginPath();
    for (let t = 0; t <= TAU + .01; t += .03) {
      const r = 118 + 30 * Math.sin(7 * t + k * TAU / 36);
      const x = cx + r * Math.cos(t), y = cy + r * Math.sin(t);
      if (t) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.globalAlpha = .35; g.stroke();
  }
  g.globalAlpha = 1; g.lineWidth = 4;
  g.beginPath(); g.arc(cx, cy, 70, 0, TAU); g.stroke();
  g.lineWidth = 2.4;
  for (const k of [-.66, -.33, 0, .33, .66]) { g.beginPath(); g.ellipse(cx, cy, 70 * Math.abs(Math.cos(k * 1.4)) + 1, 70, 0, 0, TAU); g.stroke(); }
  for (const k of [-.5, 0, .5]) { const y = cy + k * 70, w = Math.sqrt(1 - k * k) * 70; g.beginPath(); g.moveTo(cx - w, y); g.lineTo(cx + w, y); g.stroke(); }
  g.save(); g.translate(cx + 96, cy - 96); g.rotate(-.5);                            // a paper plane leaving the globe
  g.beginPath(); g.moveTo(-26, 4); g.lineTo(30, -14); g.lineTo(6, 22); g.lineTo(0, 8); g.closePath(); g.fill(); g.restore();
  g.font = `700 22px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";   // microtext ring
  for (let k = 0; k < 40; k++) {
    const a = k / 40 * TAU; g.save(); g.translate(cx + Math.cos(a) * 160, cy + Math.sin(a) * 160); g.rotate(a + Math.PI / 2);
    g.globalAlpha = .55; g.fillText("GA"[k % 2], 0, 0); g.restore();
  }
  g.globalAlpha = .8;                                                             // a band of stars by the header
  for (let k = 0; k < 9; k++) star(g, 400 + k * 52, 132, 9);
  return c;
}
function star(g, x, y, r) {
  g.beginPath();
  for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * .45 : r; g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); }
  g.closePath(); g.fill();
}

function drawToken(tint, icon) {
  const c = canvas2d(256, 256), g = c.getContext("2d");
  const grad = g.createRadialGradient(100, 90, 10, 128, 128, 124);
  grad.addColorStop(0, tint); grad.addColorStop(1, rgba(tint, 1));
  g.fillStyle = grad; g.beginPath(); g.arc(128, 128, 120, 0, TAU); g.fill();
  const sh = g.createLinearGradient(0, 0, 256, 256); sh.addColorStop(0, "rgba(255,255,255,.35)"); sh.addColorStop(.5, "rgba(255,255,255,0)"); sh.addColorStop(1, "rgba(0,0,0,.25)");
  g.fillStyle = sh; g.beginPath(); g.arc(128, 128, 120, 0, TAU); g.fill();
  g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 112, 0, TAU); g.stroke();
  if (icon) g.drawImage(icon, 128 - 66, 128 - 66, 132, 132);
  return c;
}

const HOLO_VERT = `
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
void main() {
  vUv = uv;
  vec4 wp = modelMatrix * vec4(position, 1.0);
  vN = normalize(mat3(modelMatrix) * normal);
  vV = normalize(cameraPosition - wp.xyz);
  gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const HOLO_FRAG = `
uniform sampler2D uFoil; uniform float uTime, uReveal, uScan, uK;
varying vec2 vUv; varying vec3 vN; varying vec3 vV;
vec3 rainbow(float t) { return .42 + .5 * cos(6.2832 * (t + vec3(0., .33, .67))); }
void main() {
  float m = texture2D(uFoil, vUv).a;
  float f = dot(vN, vV);
  float t = vUv.x * .9 + vUv.y * .6 + (1. - f) * 2.6 + vV.x * 1.4 + vV.y * .8 + uTime * .05;
  vec3 c = rainbow(t);
  float y = 1. - vUv.y, edge = uReveal * 1.08;                       // revealed from the top down
  float rev = 1. - smoothstep(edge - .05, edge, y);
  float line = exp(-pow((y - edge + .015) * 70., 2.)) * uScan;
  float glint = pow(max(0., 1. - abs(vUv.x - (.5 + vV.x * 1.2)) * 3.), 6.) * .35;   // a bright band that follows the eye
  float a = clamp(m * rev * uK * (.75 + glint * 2.) + line, 0., 1.);
  gl_FragColor = vec4(mix(c, vec3(.75, .97, 1.), clamp(line, 0., 1.)), a);
}`;

/**
 * items: [{ slug, name, group, icon, tint }]. Callbacks: onCaption({ name, group }) for the visa on the card,
 * onHover(index or -1), onTip(x, y) while a token is hovered, onPick(slug), onLost(). Returns { focus(i), dispose }.
 */
export async function createVisaDesk(canvas, { items, reduced = false, lite = false, onCaption, onHover, onTip, onPick, onLost }) {
  const stage = await makeStage(canvas), { renderer, scene, keep } = stage;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
  const key = new THREE.DirectionalLight(0xFFF1E0, 1.1); key.position.set(-3, 4, 5);
  scene.add(new THREE.HemisphereLight(0xE4ECFF, 0x1B2B66, .8), key);
  const rig = new THREE.Group(); scene.add(rig);
  const glowTex = radialTexture(keep, glowStops), discTex = radialTexture(keep, discStops);
  const glow = () => new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false })));

  const HEAD = fontVar("--font-sora", "Sora, sans-serif"), BODY = fontVar("--font-inter", "Inter, sans-serif");
  await Promise.race([Promise.all([`700 50px ${HEAD}`, `600 54px ${HEAD}`, `600 24px ${BODY}`].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  const n = items.length;
  const [faceIcons, tokenIcons] = await Promise.all([Promise.all(items.map(s => iconImage(s.icon, s.tint))), Promise.all(items.map(s => iconImage(s.icon, "#fff")))]);

  /* ── the card: two faces (one shows while the other is redrawn), each with its hologram ── */
  const card = new THREE.Group(), flipper = new THREE.Group(); card.add(flipper); rig.add(card);
  flipper.add(new THREE.Mesh(keep(roundedBox(CW, CH, CD, .08)), keep(new THREE.MeshPhysicalMaterial({ color: 0xE9E3D2, roughness: .5, clearcoat: .6 }))));
  const faceGeo = keep(roundedRect(CW - .02, CH - .02, .07)), foilTex = texture(drawFoil(), keep);
  const faces = [0, 1].map(k => {
    const cv = canvas2d(FW, FH), tex = texture(cv, keep);
    const mesh = new THREE.Mesh(faceGeo, keep(new THREE.MeshStandardMaterial({ map: tex, roughness: .62, envMapIntensity: .35 })));
    const holo = new THREE.Mesh(faceGeo, keep(new THREE.ShaderMaterial({
      uniforms: { uFoil: { value: foilTex }, uTime: { value: 0 }, uReveal: { value: 0 }, uScan: { value: 0 }, uK: { value: 1 } },
      vertexShader: HOLO_VERT, fragmentShader: HOLO_FRAG, transparent: true, depthWrite: false,
    })));
    const side = new THREE.Group(); side.rotation.y = k * Math.PI; flipper.add(side);
    mesh.position.z = CD / 2 + .002; holo.position.z = CD / 2 + .004; side.add(mesh, holo);
    mesh.userData.card = true;
    return { cv, tex, mesh, holo, u: holo.material.uniforms };
  });
  const paintFace = (f, i) => { drawFace(f.cv, items[i], i, n, faceIcons[i], HEAD, BODY); f.tex.needsUpdate = true; };

  /* ── the orbits and their tokens ── */
  const groups = [...new Set(items.map(s => s.group))];
  const orbits = groups.map((name, g) => {
    const { e, rx, ry } = ORBITS[g % ORBITS.length], q = new THREE.Quaternion().setFromEuler(e);
    const tint = new THREE.Color(items.find(s => s.group === name).tint);
    const line = new THREE.Mesh(keep(new THREE.TorusGeometry(1, .004, 6, 200)), keep(new THREE.MeshBasicMaterial({ color: tint, transparent: true, depthWrite: false })));
    line.scale.set(rx, ry, 1); line.quaternion.copy(q); rig.add(line);
    return { name, q, rx, ry, line, tint, members: items.map((s, i) => (s.group === name ? i : -1)).filter(i => i >= 0), spin: (g % 2 ? -1 : 1) * (.16 + g * .03), phase: g * 1.3 };
  });
  const tokenGeo = keep(new THREE.CircleGeometry(TOKEN, 48));
  const tokens = items.map((s, i) => {
    const o = orbits.find(ob => ob.name === s.group);
    const mesh = new THREE.Mesh(tokenGeo, keep(new THREE.MeshBasicMaterial({ map: texture(drawToken(s.tint, tokenIcons[i]), keep), transparent: true })));
    mesh.userData.i = i; rig.add(mesh);
    const halo = glow(); halo.material.color.set(s.tint); halo.scale.setScalar(.9); rig.add(halo);
    return { mesh, halo, o, slot: o.members.indexOf(i), k: 0, hoverK: 0, pop: 0 };
  });

  /* ── light: a glow behind the card, the beam, the scanner's light, some dust ── */
  const back = glow(); back.scale.setScalar(5.4); back.position.z = -1.2; rig.add(back);
  const beamGeo = keep(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(6), 3)));
  const beam = new THREE.Line(beamGeo, keep(new THREE.LineBasicMaterial({ transparent: true, depthWrite: false })));
  rig.add(beam);
  const scanGlow = glow(); scanGlow.material.color.set(0x9FF3FF); scanGlow.scale.set(2.2, .35, 1); rig.add(scanGlow);
  const DUST = lite ? 0 : 120, dustPos = new Float32Array(DUST * 3);
  for (let k = 0; k < DUST; k++) { const a = Math.random() * TAU, r = 1 + Math.random() * 2.4; dustPos.set([Math.cos(a) * r, (Math.random() - .5) * 3, Math.sin(a) * r * .6 - .4], k * 3); }
  const dustGeo = keep(new THREE.BufferGeometry()); dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, keep(new THREE.PointsMaterial({ size: .045, map: discTex, transparent: true, depthWrite: false, color: 0x9FD8FF, opacity: .55 })));
  rig.add(dust);

  /* ── light or dark ── */
  let pal;
  const additive = [back, scanGlow, ...tokens.map(t => t.halo)].map(s => s.material).concat(beam.material, ...orbits.map(o => o.line.material));
  function applyTheme() {
    pal = PAL(document.documentElement.dataset.gaTheme === "light");
    additive.forEach(m => { m.blending = pal.add ? THREE.AdditiveBlending : THREE.NormalBlending; m.needsUpdate = true; });
    orbits.forEach(o => o.line.material.color.copy(o.tint).offsetHSL(0, 0, pal.lighten));
    dust.visible = pal.dust && DUST > 0;
    if (reduced) frame(0);
  }

  /* ── size: the card, every orbit and its tokens inside the stage ── */
  const probes = [];
  for (const o of orbits) for (let k = 0; k < 40; k++) { const a = k / 40 * TAU; probes.push(new THREE.Vector3(Math.cos(a) * (o.rx + TOKEN), Math.sin(a) * (o.ry + TOKEN), 0).applyQuaternion(o.q)); }
  for (const x of [-1, 1]) for (const y of [-1, 1]) probes.push(new THREE.Vector3(x * CW * .56, y * CH * .58, .2));
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    fitView(camera, w, h, probes, { elevation: .1 });
    if (reduced) frame(0);
  }

  /* ── pointer: hover, click, drag, lean ── */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), lean = new THREE.Vector2();
  const pickables = [...tokens.map(t => t.mesh), ...faces.map(f => f.mesh)];
  let hover = -1, inside = false, drag = null, hold = 0, yaw = 0, yawV = 0;
  const aim = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
  const pick = () => {
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    return !hit ? -1 : hit.object.userData.card ? cur : hit.object.userData.i;
  };
  const setHover = i => { if (i === hover) return; hover = i; if (!drag) canvas.style.cursor = i >= 0 ? "pointer" : "grab"; onHover?.(i); };
  const onWindowMove = e => { if (e.pointerType === "mouse") lean.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
  const onMove = e => {
    aim(e); inside = true;
    if (drag) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) drag.moved = true;
      const dx = (e.clientX - drag.lx) * .006; yaw += dx; yawV = dx * 30; drag.lx = e.clientX; hold = time + 1.5;
      if (reduced) frame(0);
    }
    if (reduced) { setHover(pick()); frame(0); }
  };
  const onDown = e => { if (e.button) return; aim(e); drag = { x: e.clientX, y: e.clientY, lx: e.clientX, moved: false }; canvas.setPointerCapture?.(e.pointerId); canvas.style.cursor = "grabbing"; };
  const onUp = e => {
    if (drag && !drag.moved) { aim(e); const i = pick(); if (i >= 0) onPick?.(items[i].slug); }
    drag = null; canvas.style.cursor = hover >= 0 ? "pointer" : "grab";
    if (reduced) frame(0);
  };
  const onLeave = () => { inside = false; setHover(-1); if (reduced) frame(0); };
  const onCancel = () => { drag = null; };
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave); canvas.addEventListener("pointercancel", onCancel);
  addEventListener("pointermove", onWindowMove, { passive: true });

  /* ── the sequence: light a token, flip the card to its visa, scan the hologram in ── */
  let time = 0, intro = reduced ? 1 : 0, cycle = reduced ? SCAN1 + 1 : 0, flips = 0, cur = 0, first = true, spinT = 0;
  const backTint = new THREE.Color(items[0].tint), tint = new THREE.Color(), v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), qInv = new THREE.Quaternion();
  function setFront(i) {
    if (!first && i === cur) return;
    if (!first) {                                         // draw the visa on the hidden side, then turn the card over
      const hidden = faces[(flips + 1) % 2]; paintFace(hidden, i); hidden.u.uReveal.value = 0; flips++;
    }
    first = false; cur = i; cycle = reduced ? SCAN1 + 1 : 0;
    onCaption?.({ name: items[i].name, group: items[i].group });
  }
  paintFace(faces[0], 0); setFront(0);

  function tokenPos(t, out) {                             // a token's place on its orbit, in the rig's space
    const m = t.o.members.length, a = t.slot / m * TAU + t.o.phase + spinT * t.o.spin;
    return out.set(Math.cos(a) * t.o.rx, Math.sin(a) * t.o.ry, 0).applyQuaternion(t.o.q);
  }

  function frame(dt) {
    time += dt; intro = Math.min(1, intro + dt / 1.6);
    const ki = easeBack(clamp01(intro * 1.2)), kf = 1 - Math.pow(1 - intro, 3);
    if (!reduced && !drag && time > hold) {
      cycle += dt;
      if (cycle > CYCLE) { if (hover < 0) setFront((cur + 1) % n); else cycle = CYCLE; }   // wait while something is pointed at
    }
    const c = cycle;

    // the card: flips over, floats, leans towards the pointer (which is what makes the hologram move)
    const p = flips ? easeIO(clamp01(c / FLIP)) : 1;
    flipper.rotation.y = (flips - 1 + p) * Math.PI;
    const hop = Math.sin(Math.PI * p) * (flips ? 1 : 0);
    card.position.set(0, (reduced ? 0 : Math.sin(time * .9) * .045) + hop * .08, hop * .35);
    card.scale.setScalar(Math.max(1e-4, ki * (1 - hop * .05)));
    const kl = dt ? 1 - Math.exp(-dt * 3) : 1;
    const tx = reduced ? -.06 : lean.y * .22 + Math.sin(time * .6) * .04 - hop * .15, ty = reduced ? .18 : lean.x * .34 + Math.sin(time * .45) * .1;
    card.rotation.x += (tx - card.rotation.x) * kl; card.rotation.y += (ty - card.rotation.y) * kl;
    card.rotation.z = reduced ? 0 : Math.sin(time * .7) * .02 + hop * .06;

    // the scanner reveals the hologram on the side facing us
    const fFront = faces[flips % 2], s = clamp01((c - SCAN0) / (SCAN1 - SCAN0)), sk = easeIO(s);
    fFront.u.uReveal.value = Math.max(fFront.u.uReveal.value, sk);
    fFront.u.uScan.value = s > 0 && s < 1 ? Math.min(1, s * 8, (1 - s) * 8) : 0;
    faces.forEach(f => { f.u.uTime.value = time; f.u.uK.value = pal.holo; });
    const scanY = CH / 2 - sk * 1.08 * CH + .02;
    fFront.mesh.parent.localToWorld(v3.set(0, scanY, CD / 2 + .03)); rig.worldToLocal(v3);
    scanGlow.position.copy(v3); scanGlow.material.opacity = fFront.u.uScan.value * pal.glow * 1.4;

    // orbits turn; each token faces the camera and the visa on the card glows on its ring
    if (!reduced) spinT += dt * (1 + Math.abs(yawV) * .6);
    rig.getWorldQuaternion(qInv).invert();
    tokens.forEach((t, i) => {
      const on = i === cur, k = dt ? 1 - Math.exp(-dt * 6) : 1;
      t.k += ((on ? 1 : 0) - t.k) * k; t.hoverK += ((i === hover ? 1 : 0) - t.hoverK) * k;
      t.pop = easeBack(clamp01(intro * 2.4 - .5 - i * .06));
      tokenPos(t, t.mesh.position); t.mesh.quaternion.copy(qInv).multiply(camera.quaternion);
      t.mesh.scale.setScalar(Math.max(1e-4, t.pop * (1 + t.k * .3 + t.hoverK * .2)));
      t.halo.position.copy(t.mesh.position); t.halo.material.opacity = (t.k * (.7 + Math.sin(time * 5) * .15) + t.hoverK * .4) * pal.glow * t.pop;
      t.halo.scale.setScalar(.7 + t.k * .5);
    });
    orbits.forEach(o => {
      const lit = items[cur].group === o.name;
      o.line.material.opacity = kf * pal.ring * (lit ? 1 : .55);
    });

    // the beam joins the lit token to the card while it flips and scans
    const bk = reduced ? 0 : Math.min(clamp01(c / .25), 1 - clamp01((c - SCAN1) / .5));
    tokenPos(tokens[cur], v4); card.getWorldPosition(v3); rig.worldToLocal(v3);
    beamGeo.attributes.position.setXYZ(0, v4.x, v4.y, v4.z); beamGeo.attributes.position.setXYZ(1, v3.x, v3.y, v3.z); beamGeo.attributes.position.needsUpdate = true;
    beam.material.color.set(items[cur].tint).offsetHSL(0, 0, pal.add ? .2 : -.05); beam.material.opacity = bk * pal.beam;

    backTint.lerp(tint.set(items[cur].tint), dt ? 1 - Math.exp(-dt * 2) : 1);
    back.material.color.copy(backTint); back.material.opacity = pal.glow * kf;

    if (dust.visible && dt) {
      for (let k = 0; k < DUST; k++) { let y = dustPos[k * 3 + 1] + dt * (.04 + (k % 7) * .01); if (y > 1.6) y = -1.6; dustPos[k * 3 + 1] = y; }
      dustGeo.attributes.position.needsUpdate = true;
    }

    // drag swings the rig round, and it eases back
    if (!drag) { yaw *= dt ? Math.exp(-dt * 2.2) : 0; yawV *= dt ? Math.exp(-dt * 3) : 0; }
    rig.rotation.y = yaw + (reduced ? 0 : lean.x * .08);
    rig.rotation.x = reduced ? 0 : lean.y * .05;

    if (inside && !reduced) setHover(drag?.moved ? -1 : pick());
    if (hover >= 0) {
      tokens[hover].mesh.getWorldPosition(v3).project(camera);
      onTip?.((v3.x * .5 + .5) * canvas.clientWidth, (-v3.y * .5 + .5) * canvas.clientHeight + 30);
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
    /** Turn the card over to visa i, and keep it there for a while. */
    focus(i) { setFront(i); hold = time + 6; if (reduced) frame(0); },
    dispose() {
      stopLoop(); resizer.disconnect(); mo.disconnect();
      removeEventListener("pointermove", onWindowMove);
      canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("pointercancel", onCancel); canvas.removeEventListener("webglcontextlost", lost);
      stage.dispose();
    },
  };
}
