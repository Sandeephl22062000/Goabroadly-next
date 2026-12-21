// The /visa-types hero in WebGL: the twelve visas as laminated visa cards standing on a turning carousel. One by one
// each card tips back onto the desk, a rubber stamp presses APPROVED onto it, and it stands back up, so the whole set
// gets approved in turn. Hover a card for its name, click it to jump to that visa, drag to turn the carousel.
// Built on demand by VisaDesk.jsx.
import * as THREE from "three";
import { TAU, clamp01, easeIO, easeBack, canvas2d, roundedBox, roundedRect, iconImage, texture, radialTexture, glowStops, discStops, fitView, runLoop, makeStage } from "./kit";

const CW = .86, CH = 1.18, CD = .03;           // card size (a visa page, portrait)
const RR = 1.9;                                // carousel radius; narrow stages pull it in
const TILT = 1.05;                              // how far a card tips back to be stamped (radians)
const CYCLE = 3.9;                              // seconds per card
const INK = "#C93A16";
const FACE = .108;                              // the stamp's rubber sits this far below its centre

const PAL = light => light
  ? { floor: "#2F6BFF", floorK: .2, ring: "#2F6BFF", ringK: .5, add: false, spark: .7, dust: false }
  : { floor: "#2F6BFF", floorK: .5, ring: "#6EE7F9", ringK: .6, add: true, spark: 1, dust: true };

const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const fontVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/* ── card artwork, drawn once per card ── */
function drawFace(s, i, n, icon, HEAD, BODY) {
  const W = 512, H = 704, c = canvas2d(W, H), g = c.getContext("2d");
  g.fillStyle = "#F8F5EC"; g.fillRect(0, 0, W, H);
  g.lineWidth = 1.6; g.strokeStyle = rgba(s.tint, .13);                      // security print: fine waves in the card colour
  for (let k = 0; k < 20; k++) {
    g.beginPath();
    for (let x = 0; x <= W; x += 8) { const y = 140 + k * 26 + Math.sin(x / 38 + k * .8) * 9; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
  g.fillStyle = s.tint; g.fillRect(0, 0, W, 110);
  g.fillStyle = "rgba(255,255,255,.13)";
  for (let x = -110; x < W; x += 34) { g.beginPath(); g.moveTo(x, 110); g.lineTo(x + 110, 0); g.lineTo(x + 124, 0); g.lineTo(x + 14, 110); g.fill(); }
  g.fillStyle = "#fff"; g.textBaseline = "middle"; g.font = `700 44px ${HEAD}`; g.fillText("VISA", 34, 57);
  g.font = `600 22px ${BODY}`; g.textAlign = "right"; g.fillText(s.group.toUpperCase(), W - 34, 57);
  g.textAlign = "center";
  g.beginPath(); g.arc(256, 258, 90, 0, TAU); g.fillStyle = rgba(s.tint, .13); g.fill(); g.lineWidth = 3; g.strokeStyle = rgba(s.tint, .55); g.stroke();
  if (icon) g.drawImage(icon, 256 - 66, 258 - 66, 132, 132);
  g.fillStyle = "#0B1736"; g.font = `600 50px ${HEAD}`;                         // the name, on up to two lines
  const lines = [""];
  s.name.split(" ").forEach(w => { const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(t).width > 440 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; });
  lines.slice(0, 2).forEach((l, k) => g.fillText(l, 256, (lines.length > 1 ? 405 : 432) + k * 56, 460));
  g.font = `500 21px ${BODY}`; g.fillStyle = "#56607E"; g.fillText(`GOABROADLY  ·  No. ${String(i + 1).padStart(2, "0")} / ${n}`, 256, 530);
  g.fillStyle = "rgba(11,23,54,.06)"; g.fillRect(0, 578, W, 126);              // machine-readable lines, as decoration
  g.font = `500 24px ui-monospace, "Cascadia Mono", Consolas, monospace`; g.fillStyle = "#6B7491"; g.textAlign = "left";
  const pad = t => (t + "<".repeat(40)).slice(0, 31);
  g.fillText(pad("V<IND" + s.name.toUpperCase().replace(/[^A-Z]+/g, "<")), 28, 618);
  g.fillText(pad("GOABROADLY<<" + String(i + 1).padStart(2, "0") + "<" + s.group.toUpperCase()), 28, 662);
  return c;
}

function drawBack(tint, group, HEAD, BODY) {
  const W = 512, H = 704, c = canvas2d(W, H), g = c.getContext("2d");
  g.fillStyle = tint; g.fillRect(0, 0, W, H);
  const sh = g.createLinearGradient(0, 0, W, H); sh.addColorStop(0, "rgba(255,255,255,.16)"); sh.addColorStop(1, "rgba(5,11,31,.4)");
  g.fillStyle = sh; g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(255,255,255,.11)"; g.lineWidth = 2;
  for (let r = 40; r < 520; r += 26) { g.beginPath(); g.arc(W / 2, H / 2, r, 0, TAU); g.stroke(); }
  g.strokeStyle = "rgba(255,255,255,.35)"; g.lineWidth = 3; g.beginPath(); g.roundRect(26, 26, W - 52, H - 52, 22); g.stroke();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `600 52px ${HEAD}`; g.fillText("GoAbroadly", W / 2, H / 2 - 14);
  g.font = `600 22px ${BODY}`; g.fillStyle = "rgba(255,255,255,.78)"; g.fillText(`${group.toUpperCase()} VISA`, W / 2, H / 2 + 40);
  return c;
}

function drawMark(HEAD, BODY) {                  // the APPROVED stamp, with worn ink
  const c = canvas2d(256, 256), g = c.getContext("2d");
  g.translate(128, 128); g.strokeStyle = g.fillStyle = INK; g.textAlign = "center"; g.textBaseline = "middle";
  g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 112, 0, TAU); g.stroke();
  g.lineWidth = 3; g.beginPath(); g.arc(0, 0, 94, 0, TAU); g.stroke();
  g.font = `600 19px ${BODY}`; g.fillText("GOABROADLY", 0, -52);
  g.fillRect(-80, -27, 160, 4); g.fillRect(-80, 25, 160, 4);
  g.font = `700 36px ${HEAD}`; g.fillText("APPROVED", 0, 0, 164);
  g.font = `600 19px ${BODY}`; g.fillText("★  VISA  ★", 0, 52);
  g.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 900; k++) { g.globalAlpha = Math.random() * .55; g.beginPath(); g.arc((Math.random() - .5) * 250, (Math.random() - .5) * 250, Math.random() * 2.3, 0, TAU); g.fill(); }
  return c;
}

/* ── the rubber stamp: handle up (+y), rubber face down ── */
function buildStamp(keep) {
  const g = new THREE.Group();
  const mat = (color, extra) => keep(new THREE.MeshPhysicalMaterial({ color, roughness: .32, metalness: .1, clearcoat: .6, clearcoatRoughness: .25, ...extra }));
  const add = (geo, m, y) => { const o = new THREE.Mesh(keep(geo), m); o.position.y = y; g.add(o); return o; };
  const knob = [[0, .1], [.09, .1], [.06, .14], [.07, .24], [.12, .3], [.16, .38], [.15, .44], [.1, .49], [0, .5]];
  add(new THREE.LatheGeometry(knob.map(([r, y]) => new THREE.Vector2(r, y)), 32), mat(0xFF8A3D), 0);
  add(new THREE.CylinderGeometry(.13, .15, .05, 32), mat(0xFFC45A, { metalness: .7, roughness: .28 }), .085);
  add(roundedBox(.46, .46, .15, .07), mat(0x16285C), 0).rotation.x = Math.PI / 2;
  add(roundedBox(.42, .42, .035, .06), keep(new THREE.MeshStandardMaterial({ color: 0xB8361A, roughness: .85 })), -.09).rotation.x = Math.PI / 2;
  return g;
}

/**
 * items: [{ slug, name, group, icon, tint }]. Callbacks: onCaption({ name, group }) for the card at the front,
 * onHover(index or -1), onTip(x, y) while a card is hovered, onPick(slug), onLost(). Returns { focus(i), dispose }.
 */
export async function createVisaDesk(canvas, { items, reduced = false, onCaption, onHover, onTip, onPick, onLost }) {
  const stage = await makeStage(canvas), { renderer, scene, keep } = stage;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
  const key = new THREE.DirectionalLight(0xFFF1E0, 1.5); key.position.set(-3, 5, 4);
  scene.add(new THREE.HemisphereLight(0xE4ECFF, 0x1B2B66, 1.05), key);
  const rig = new THREE.Group(); scene.add(rig);                                // leans towards the mouse
  const glowTex = radialTexture(keep, glowStops), discTex = radialTexture(keep, discStops);
  const glow = color => new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })));

  const HEAD = fontVar("--font-sora", "Sora, sans-serif"), BODY = fontVar("--font-inter", "Inter, sans-serif");
  await Promise.race([Promise.all([`700 44px ${HEAD}`, `600 50px ${HEAD}`, `600 22px ${BODY}`].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  const icons = await Promise.all(items.map(s => iconImage(s.icon, s.tint)));

  /* ── the cards ── */
  const n = items.length, step = TAU / n, floorY = -CH / 2 - .02;
  const ring = new THREE.Group(); rig.add(ring);
  const cardGeo = keep(roundedBox(CW, CH, CD, .07)), faceGeo = keep(roundedRect(CW - .02, CH - .02, .06)), markGeo = keep(new THREE.PlaneGeometry(.44, .44));
  const edge = keep(new THREE.MeshStandardMaterial({ color: 0xEDE6D3, roughness: .6 }));
  const markTex = texture(drawMark(HEAD, BODY), keep), backs = {};
  const cards = items.map((s, i) => {
    const slot = new THREE.Group(); slot.rotation.y = i * step; ring.add(slot);
    const pivot = new THREE.Group(); slot.add(pivot);                          // the card's bottom edge: it tips back around this
    const card = new THREE.Group(); card.position.y = CH / 2; pivot.add(card);
    const body = new THREE.Mesh(cardGeo, edge); card.add(body);
    const front = new THREE.Mesh(faceGeo, keep(new THREE.MeshPhysicalMaterial({ map: texture(drawFace(s, i, n, icons[i], HEAD, BODY), keep), roughness: .42, clearcoat: .55, clearcoatRoughness: .3 })));
    front.position.z = CD / 2 + .002; card.add(front);
    const backTex = backs[s.group] || (backs[s.group] = texture(drawBack(s.tint, s.group, HEAD, BODY), keep));
    const back = new THREE.Mesh(faceGeo, keep(new THREE.MeshStandardMaterial({ map: backTex, roughness: .5 })));
    back.rotation.y = Math.PI; back.position.z = -CD / 2 - .002; card.add(back);
    const mark = new THREE.Mesh(markGeo, keep(new THREE.MeshBasicMaterial({ map: markTex, transparent: true, opacity: 0, depthWrite: false })));
    mark.position.set(.17, -.34, CD / 2 + .005); card.add(mark);
    [body, front, back].forEach(m => { m.userData.i = i; });
    return { s, pivot, card, front, mark, body, focus: 0, tilt: 0, hoverK: 0, scale: 0, ink: 0, inkT: 9 };
  });

  /* ── the desk: a pool of light, a dotted track and some drifting dust ── */
  const floor = new THREE.Mesh(keep(new THREE.CircleGeometry(RR + 1.3, 64)), keep(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, depthWrite: false })));
  floor.rotation.x = -Math.PI / 2; floor.position.y = floorY - .01; rig.add(floor);
  const trackPts = [];
  for (let k = 0; k < 150; k++) { const a = k / 150 * TAU; trackPts.push(Math.sin(a), 0, Math.cos(a)); }
  const track = new THREE.Points(keep(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(trackPts, 3))),
    keep(new THREE.PointsMaterial({ size: .07, map: discTex, transparent: true, depthWrite: false })));
  track.position.y = floorY; rig.add(track);
  const dustPos = new Float32Array(110 * 3);
  for (let k = 0; k < 110; k++) { const a = Math.random() * TAU, r = Math.random() * 3.2; dustPos.set([Math.sin(a) * r, floorY + Math.random() * 2.6, Math.cos(a) * r], k * 3); }
  const dustGeo = keep(new THREE.BufferGeometry()); dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, keep(new THREE.PointsMaterial({ size: .06, map: discTex, transparent: true, depthWrite: false, color: 0x9FD8FF, opacity: .6 })));
  rig.add(dust);

  /* ── the stamp, its ink burst and flash ── */
  const stamp = buildStamp(keep); rig.add(stamp);
  const burst = new THREE.Mesh(keep(new THREE.RingGeometry(.22, .26, 48)), keep(new THREE.MeshBasicMaterial({ color: 0xFF8A3D, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })));
  rig.add(burst);
  const flash = glow(0xFFB27A); flash.scale.setScalar(1.1); flash.material.opacity = 0; rig.add(flash);

  /* ── light or dark ── */
  let pal;
  function applyTheme() {
    const p = pal = PAL(document.documentElement.dataset.gaTheme === "light"), blend = p.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    floor.material.color.set(p.floor); floor.material.opacity = p.floorK; floor.material.blending = blend;
    track.material.color.set(p.ring); track.material.opacity = p.ringK;
    flash.material.blending = blend; dust.visible = p.dust;
    [floor.material, flash.material].forEach(m => { m.needsUpdate = true; });
    if (reduced) frame(0);
  }

  /* ── size: keep the carousel and the waiting stamp inside the stage ── */
  let rr = RR;
  const probes = [];
  const setRadius = r => {
    rr = r; track.scale.set(r + .45, 1, r + .45); probes.length = 0;
    for (let k = 0; k < 48; k++) {                                            // the ring of cards and the dotted track on the desk
      const a = k / 48 * TAU;
      for (const y of [floorY, CH / 2 + .1]) probes.push(new THREE.Vector3(Math.sin(a) * (r + .14), y, Math.cos(a) * (r + .14)));
      probes.push(new THREE.Vector3(Math.sin(a) * (r + .45), floorY, Math.cos(a) * (r + .45)));
    }
    for (const x of [-.5, .5]) for (const y of [floorY, CH / 2 + .2]) probes.push(new THREE.Vector3(x, y, r + .4));   // the front card, stepped forward
    probes.push(new THREE.Vector3(0, CH / 2 + 1.45, r + .55));                 // the stamp waiting above it
  };
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    setRadius(w / h < 1 ? 1.78 : RR);
    fitView(camera, w, h, probes, { elevation: .26 });
    if (reduced) frame(0);
  }

  /* ── pointer: hover, click, drag, lean ── */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), lean = new THREE.Vector2();
  const pickables = cards.flatMap(c => [c.body, c.front]);
  let hover = -1, inside = false, drag = null, hold = 0;
  const aim = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
  const pick = () => { ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(pickables, false)[0]; return hit ? hit.object.userData.i : -1; };
  const setHover = i => { if (i === hover) return; hover = i; if (!drag) canvas.style.cursor = i >= 0 ? "pointer" : "grab"; onHover?.(i); };
  const onWindowMove = e => { if (e.pointerType === "mouse") lean.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
  const onMove = e => {
    aim(e); inside = true;
    if (drag) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) drag.moved = true;
      theta += (e.clientX - drag.lx) * .006; thetaT = theta; drag.lx = e.clientX; hold = time + 1.2;
    }
    if (reduced) { setHover(pick()); frame(0); }
  };
  const onDown = e => { if (e.button) return; aim(e); drag = { x: e.clientX, y: e.clientY, lx: e.clientX, moved: false }; canvas.setPointerCapture?.(e.pointerId); canvas.style.cursor = "grabbing"; };
  const onUp = e => {
    if (drag?.moved) { setFront(Math.round(-theta / step)); }                  // let go: settle on the nearest card
    else if (drag) { aim(e); const i = pick(); if (i >= 0) onPick?.(items[i].slug); }
    drag = null; canvas.style.cursor = hover >= 0 ? "pointer" : "grab";
    if (reduced) frame(0);
  };
  const onLeave = () => { inside = false; setHover(-1); if (reduced) frame(0); };
  const onCancel = () => { if (drag?.moved) setFront(Math.round(-theta / step)); drag = null; };
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave); canvas.addEventListener("pointercancel", onCancel);
  addEventListener("pointermove", onWindowMove, { passive: true });

  /* ── the animation ── */
  const P = new THREE.Vector3(), N = new THREE.Vector3(), X = new THREE.Vector3(), Z = new THREE.Vector3(), v3 = new THREE.Vector3();
  const qRig = new THREE.Quaternion(), qWorld = new THREE.Quaternion(), qIdle = new THREE.Quaternion(), qPress = new THREE.Quaternion(), m4 = new THREE.Matrix4();
  const idle = new THREE.Vector3(), pre = new THREE.Vector3(), contact = new THREE.Vector3(), eIdle = new THREE.Euler();
  let time = 0, intro = reduced ? 1 : 0, cycle = 0, fu = 0, front = 0, theta = reduced ? 0 : step * 3, thetaT = 0, struck = false;
  function setFront(k) {
    fu = k; front = ((k % n) + n) % n; thetaT = -fu * step; cycle = 0; struck = false;
    onCaption?.({ name: items[front].name, group: items[front].group });
  }
  setFront(0);
  if (reduced) { cards[0].ink = 1; cards[0].mark.material.opacity = .92; cards[0].mark.rotation.z = -.22; }

  function frame(dt) {
    time += dt;
    intro = Math.min(1, intro + dt / 1.7);
    const ki = 1 - Math.pow(1 - intro, 3);

    if (!reduced && !drag && time > hold) {
      cycle += dt;
      if (cycle > CYCLE) { if (hover < 0) setFront(fu + 1); else cycle = CYCLE; }   // wait while a card is pointed at
    }
    const c = cycle;
    theta += (thetaT - theta) * (dt ? 1 - Math.exp(-dt * 4.2) : 1);
    ring.rotation.y = theta;

    // the card at the front steps forward, tips back to be stamped, then stands up again
    const tiltK = reduced ? 0 : easeIO(clamp01((c - 1) / .6)) * (1 - easeIO(clamp01((c - 2.6) / .6)));
    cards.forEach((cd, i) => {
      const on = i === front, k = dt ? 1 - Math.exp(-dt * 6) : 1;
      cd.focus += ((on ? 1 : 0) - cd.focus) * k;
      cd.tilt = on ? tiltK : cd.tilt * (dt ? Math.exp(-dt * 6) : 0);
      cd.hoverK += ((i === hover && !on ? 1 : 0) - cd.hoverK) * k;
      cd.pivot.position.set(0, -CH / 2 + cd.focus * .05, rr + cd.focus * .32);
      cd.pivot.rotation.x = -cd.tilt * TILT;
      const target = easeBack(clamp01(intro * 2.2 - i * .07)) * (1 + cd.focus * .06 + cd.hoverK * .06);
      cd.scale += (target - cd.scale) * (dt ? 1 - Math.exp(-dt * 10) : 1);
      cd.card.scale.setScalar(Math.max(1e-4, cd.scale));
      // last round's stamp fades as the card comes back to the front
      if (on && c < 1 && cd.ink > 0 && !reduced) cd.ink = Math.max(0, cd.ink - dt * 1.6);
      cd.inkT += dt;
      const pop = easeIO(clamp01(cd.inkT / .22));
      cd.mark.material.opacity = cd.ink * .92;
      cd.mark.scale.setScalar(cd.inkT < .22 ? 1.3 - .3 * pop : 1);
    });

    // where the stamp waits, and where it presses (the mark on the front card, along the card's face normal)
    rig.updateMatrixWorld(true);
    rig.getWorldQuaternion(qRig).invert();
    const fc = cards[front];
    fc.mark.getWorldPosition(P); rig.worldToLocal(P);
    fc.front.getWorldQuaternion(qWorld).premultiply(qRig);
    N.set(0, 0, 1).applyQuaternion(qWorld); X.set(1, 0, 0).applyQuaternion(qWorld); Z.crossVectors(X, N);
    qPress.setFromRotationMatrix(m4.makeBasis(X, N, Z));
    idle.set(Math.sin(time * .8) * .06, CH / 2 + .82 + Math.sin(time * 1.6) * .05, rr + .55);
    qIdle.setFromEuler(eIdle.set(.32, Math.sin(time * .7) * .35, Math.sin(time * 1.1) * .06));
    pre.copy(P).addScaledVector(N, .62); contact.copy(P).addScaledVector(N, FACE + .004);
    const toPre = easeIO(clamp01((c - 1.55) / .45)), down = clamp01((c - 2) / .14) ** 2, up = clamp01((c - 2.26) / .12), back = easeIO(clamp01((c - 2.38) / .42));
    if (reduced || back >= 1 || c < 1.55) { stamp.position.copy(idle); stamp.quaternion.copy(qIdle); }
    else if (back > 0) { stamp.position.lerpVectors(pre, idle, back); stamp.quaternion.slerpQuaternions(qPress, qIdle, back); }
    else if (up > 0) { stamp.position.lerpVectors(contact, pre, up); stamp.quaternion.copy(qPress); }
    else if (down > 0) { stamp.position.lerpVectors(pre, contact, down); stamp.quaternion.copy(qPress); }
    else { stamp.position.lerpVectors(idle, pre, toPre); stamp.quaternion.slerpQuaternions(qIdle, qPress, toPre); }
    const pressed = !reduced && c >= 2.14 && c < 2.26;
    stamp.scale.set(1, pressed ? .86 : 1, 1);
    stamp.visible = ki > .3;
    if (pressed && !struck) {                                                  // ink on the card, a ring of ink and a flash
      struck = true; fc.ink = 1; fc.inkT = 0; fc.mark.rotation.z = (Math.random() - .5) * .7;
      burst.position.copy(P).addScaledVector(N, .01); burst.quaternion.setFromUnitVectors(v3.set(0, 0, 1), N); burst.userData.t = 0;
      flash.position.copy(P).addScaledVector(N, .05); flash.userData.t = 0;
    }
    const bt = burst.userData.t = (burst.userData.t ?? 9) + dt, ft = flash.userData.t = (flash.userData.t ?? 9) + dt;
    burst.scale.setScalar(1 + bt * 4); burst.material.opacity = Math.max(0, .85 - bt * 1.6);
    flash.material.opacity = Math.max(0, .9 - ft * 3) * pal.spark;

    track.rotation.y = -time * .05; track.material.opacity = pal.ringK * ki; floor.material.opacity = pal.floorK * ki;
    if (dust.visible && dt) {
      for (let k = 0; k < 110; k++) { let y = dustPos[k * 3 + 1] + dt * (.05 + (k % 7) * .012); if (y > floorY + 2.6) y = floorY; dustPos[k * 3 + 1] = y; }
      dustGeo.attributes.position.needsUpdate = true;
    }

    if (!reduced) { const kl = 1 - Math.exp(-dt * 3); rig.rotation.x += (lean.y * .07 - rig.rotation.x) * kl; rig.rotation.y += (lean.x * .12 - rig.rotation.y) * kl; }

    if (inside && !reduced) setHover(drag?.moved ? -1 : pick());
    if (hover >= 0) {
      cards[hover].card.localToWorld(v3.set(0, CH / 2, 0)).project(camera);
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
    /** Turn the carousel (the shorter way) so card i faces the camera, and keep it there for a while. */
    focus(i) {
      const d = ((i - front) % n + n + n / 2) % n - n / 2;   // -n/2 .. n/2 steps from the card at the front
      setFront(fu + Math.round(d)); hold = time + 6;   // the next automatic turn waits a while
      if (reduced) frame(0);
    },
    dispose() {
      stopLoop(); resizer.disconnect(); mo.disconnect();
      removeEventListener("pointermove", onWindowMove);
      canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("pointercancel", onCancel); canvas.removeEventListener("webglcontextlost", lost);
      stage.dispose();
    },
  };
}
