// The /visa-types hero in WebGL: the twelve visas as glossy cards fanned out like a hand of cards, colour-coded by
// category. In turn, each card slides up out of the fan, turns to face you and comes forward, spins once while a
// light sweeps across its gloss, then tucks back into its place and the next one comes out. A soft glow behind the
// fan takes the colour of the card that's out, and bokeh lights drift past. Hover a card to lift it and see its name,
// click it to jump to that visa, drag to swing the fan. Built on demand by VisaDesk.jsx.
import * as THREE from "three";
import { TAU, clamp01, easeIO, easeBack, canvas2d, roundedBox, roundedRect, iconImage, texture, radialTexture, glowStops, discStops, fitView, runLoop, makeStage } from "./kit";

const CW = 1.02, CH = 1.5, CD = .022;            // a card (portrait, like a playing card)
const PIVOT = -2.35, ARM = 2.75;                 // the fan turns about a point this far below its centre
const SPREAD = .118;                             // radians between neighbouring cards
const STEP = 3.6;                                // seconds per card
const OUT = 1.05, SPIN0 = 1.05, SPIN1 = 2.15, BACK = 2.75;   // the sequence: out, spin, back (seconds into a step)
const FW = 512, FH = Math.round(512 * CH / CW);

const PAL = light => light
  ? { glow: .5, bokeh: .35, add: false, edge: 0xE9EDF7, sweep: .55 }
  : { glow: .75, bokeh: .6, add: true, edge: 0xC9D2EA, sweep: .7 };

const shade = (hex, k) => {                        // lighter (k > 0) or darker (k < 0) version of a colour
  const n = parseInt(hex.slice(1), 16), f = c => Math.round(k > 0 ? c + (255 - c) * k : c * (1 + k));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
};
const fontVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/* ── card artwork ── */
function waves(g, W, color, n, y0, gap, amp) {
  g.strokeStyle = color; g.lineWidth = 1.5;
  for (let k = 0; k < n; k++) {
    g.beginPath();
    for (let x = 0; x <= W; x += 6) { const y = y0 + k * gap + Math.sin(x / 40 + k * .6) * amp; if (x) g.lineTo(x, y); else g.moveTo(x, y); }
    g.stroke();
  }
}

function drawFront(s, i, n, icon, HEAD, BODY) {
  const W = FW, H = FH, c = canvas2d(W, H), g = c.getContext("2d");
  const bg = g.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, shade(s.tint, .28)); bg.addColorStop(.55, s.tint); bg.addColorStop(1, shade(s.tint, -.45));
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  waves(g, W, "rgba(255,255,255,.08)", 24, H * .42, 15, 10);
  const shine = g.createRadialGradient(W * .2, H * .1, 10, W * .2, H * .1, W * .9);
  shine.addColorStop(0, "rgba(255,255,255,.28)"); shine.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = shine; g.fillRect(0, 0, W, H);

  g.textBaseline = "middle"; g.fillStyle = "#fff"; g.textAlign = "left";
  g.font = `700 34px ${HEAD}`; g.fillText("GoAbroadly", 40, 62);
  g.font = `600 20px ${BODY}`;                                         // category pill
  const label = s.group.toUpperCase(), lw = g.measureText(label).width + 36;
  g.fillStyle = "rgba(255,255,255,.2)"; g.beginPath(); g.roundRect(W - 40 - lw, 42, lw, 40, 20); g.fill();
  g.fillStyle = "#fff"; g.textAlign = "center"; g.fillText(label, W - 40 - lw / 2, 63);

  const chip = g.createLinearGradient(40, 120, 120, 180);               // a gold chip
  chip.addColorStop(0, "#FFE7A3"); chip.addColorStop(.5, "#E8B44C"); chip.addColorStop(1, "#C98E2B");
  g.fillStyle = chip; g.beginPath(); g.roundRect(40, 118, 86, 66, 12); g.fill();
  g.strokeStyle = "rgba(120,80,20,.5)"; g.lineWidth = 2;
  for (const y of [140, 162]) { g.beginPath(); g.moveTo(40, y); g.lineTo(126, y); g.stroke(); }
  g.beginPath(); g.moveTo(83, 118); g.lineTo(83, 184); g.stroke();

  g.fillStyle = "rgba(255,255,255,.16)"; g.beginPath(); g.arc(W / 2, H * .44, 108, 0, TAU); g.fill();   // the icon, in glass
  g.strokeStyle = "rgba(255,255,255,.45)"; g.lineWidth = 3; g.stroke();
  if (icon) g.drawImage(icon, W / 2 - 70, H * .44 - 70, 140, 140);

  g.fillStyle = "#fff"; g.textAlign = "left"; g.font = `700 52px ${HEAD}`;
  const lines = [""];
  s.name.split(" ").forEach(w => { const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(t).width > W - 80 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; });
  const ls = lines.slice(0, 2), base = H - 170 - (ls.length - 1) * 58;
  ls.forEach((l, k) => g.fillText(l, 40, base + k * 58, W - 80));
  g.font = `500 22px ${BODY}`; g.fillStyle = "rgba(255,255,255,.8)";
  g.fillText(`No. ${String(i + 1).padStart(2, "0")} / ${n}  ·  ${s.group} pathway`, 40, H - 70);
  const holo = g.createLinearGradient(W - 110, H - 110, W - 40, H - 40);  // a small hologram sticker
  ["#FF9ECF", "#9EE7FF", "#B7FFB0", "#FFE59E"].forEach((col, k) => holo.addColorStop(k / 3, col));
  g.fillStyle = holo; g.globalAlpha = .85; g.beginPath(); g.arc(W - 74, H - 74, 30, 0, TAU); g.fill(); g.globalAlpha = 1;
  return c;
}

function drawBack(tint, HEAD, BODY) {
  const W = FW, H = FH, c = canvas2d(W, H), g = c.getContext("2d");
  const bg = g.createLinearGradient(0, H, W, 0);
  bg.addColorStop(0, shade(tint, -.5)); bg.addColorStop(1, shade(tint, .05));
  g.fillStyle = bg; g.fillRect(0, 0, W, H);
  g.strokeStyle = "rgba(255,255,255,.09)"; g.lineWidth = 2;
  for (let r = 30; r < 700; r += 22) { g.beginPath(); g.arc(W / 2, H / 2, r, 0, TAU); g.stroke(); }
  g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle";
  g.font = `700 54px ${HEAD}`; g.fillText("GoAbroadly", W / 2, H / 2 - 10);
  g.font = `600 20px ${BODY}`; g.fillStyle = "rgba(255,255,255,.75)"; g.fillText("STUDY  ·  WORK  ·  SETTLE", W / 2, H / 2 + 44);
  return c;
}

// a band of light that sweeps across the gloss
const SWEEP_VERT = `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const SWEEP_FRAG = `
uniform float uPos, uK; varying vec2 vUv;
void main() {
  float d = (vUv.x * .7 + vUv.y * .5) - uPos;
  float band = exp(-d * d * 90.) + exp(-(d - .09) * (d - .09) * 600.) * .5;
  gl_FragColor = vec4(1., 1., 1., band * uK);
}`;

/**
 * items: [{ slug, name, group, icon, tint }]. Callbacks: onCaption({ name, group }) for the card that's out,
 * onHover(index or -1), onTip(x, y) while a card is hovered, onPick(slug), onLost(). Returns { focus(i), dispose }.
 */
export async function createVisaDesk(canvas, { items, reduced = false, lite = false, onCaption, onHover, onTip, onPick, onLost }) {
  const stage = await makeStage(canvas), { renderer, scene, keep } = stage;
  const camera = new THREE.PerspectiveCamera(28, 1, .1, 80);
  const key = new THREE.DirectionalLight(0xFFF4E8, 1.3); key.position.set(-2.5, 3, 5);
  const rim = new THREE.DirectionalLight(0x9FC2FF, .8); rim.position.set(3, 1, -2);
  scene.add(new THREE.HemisphereLight(0xEEF2FF, 0x26326A, .9), key, rim);
  const rig = new THREE.Group(); scene.add(rig);
  const glowTex = radialTexture(keep, glowStops), discTex = radialTexture(keep, discStops);

  const HEAD = fontVar("--font-sora", "Sora, sans-serif"), BODY = fontVar("--font-inter", "Inter, sans-serif");
  await Promise.race([Promise.all([`700 52px ${HEAD}`, `600 20px ${BODY}`].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  const n = items.length;
  const icons = await Promise.all(items.map(s => iconImage(s.icon, "#fff")));

  /* ── the cards ── */
  const fan = new THREE.Group(); rig.add(fan);
  const bodyGeo = keep(roundedBox(CW, CH, CD, .07)), faceGeo = keep(roundedRect(CW - .012, CH - .012, .065));
  const edge = keep(new THREE.MeshStandardMaterial({ color: 0xE9EDF7, roughness: .4, metalness: .3 }));
  const backs = {};
  const hitGeo = keep(new THREE.PlaneGeometry(CW, CH + .24)); hitGeo.translate(0, .12, 0);
  const hitMat = keep(new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false, side: THREE.DoubleSide }));
  const cards = items.map((s, i) => {
    const holder = new THREE.Group(); fan.add(holder);              // placed in the fan (or pulled out of it)
    const card = new THREE.Group(); holder.add(card);              // spins
    const body = new THREE.Mesh(bodyGeo, edge); card.add(body);
    const front = new THREE.Mesh(faceGeo, keep(new THREE.MeshPhysicalMaterial({ map: texture(drawFront(s, i, n, icons[i], HEAD, BODY), keep), roughness: .32, clearcoat: 1, clearcoatRoughness: .12, envMapIntensity: .6 })));
    front.position.z = CD / 2 + .001; card.add(front);
    const backTex = backs[s.tint] || (backs[s.tint] = texture(drawBack(s.tint, HEAD, BODY), keep));
    const back = new THREE.Mesh(faceGeo, keep(new THREE.MeshPhysicalMaterial({ map: backTex, roughness: .35, clearcoat: 1, clearcoatRoughness: .15, envMapIntensity: .6 })));
    back.rotation.y = Math.PI; back.position.z = -CD / 2 - .001; card.add(back);
    const sweep = new THREE.Mesh(faceGeo, keep(new THREE.ShaderMaterial({ uniforms: { uPos: { value: -1 }, uK: { value: 0 } }, vertexShader: SWEEP_VERT, fragmentShader: SWEEP_FRAG, transparent: true, depthWrite: false })));
    sweep.position.z = CD / 2 + .003; card.add(sweep);
    // what the pointer hits: a still, invisible area covering the card and the space it lifts into, so a hovered card
    // doesn't slide out from under the pointer
    const hit = new THREE.Mesh(hitGeo, hitMat); hit.userData.i = i; holder.add(hit);
    return { s, holder, card, front, back, sweep, hit, out: 0, hoverK: 0, pop: 0 };
  });

  /* ── the light behind, and bokeh ── */
  const glow = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false })));
  glow.scale.set(7, 6, 1); glow.position.set(0, .2, -1.6); rig.add(glow);
  const glow2 = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex, transparent: true, depthWrite: false })));
  glow2.scale.set(4, 3, 1); glow2.position.set(0, -1.2, -1); rig.add(glow2);
  const BOKEH = lite ? 10 : 26, bokeh = [];
  for (let k = 0; k < BOKEH; k++) {
    const b = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: discTex, transparent: true, depthWrite: false })));
    b.material.color.set(items[k % n].tint);
    b.userData = { x: (Math.random() - .5) * 6, y: (Math.random() - .5) * 4, z: -2.2 + Math.random() * 1.6, s: .05 + Math.random() * .16, v: .05 + Math.random() * .12, ph: Math.random() * TAU };
    rig.add(b); bokeh.push(b);
  }

  /* ── light or dark ── */
  let pal;
  function applyTheme() {
    pal = PAL(document.documentElement.dataset.gaTheme === "light");
    const blend = pal.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    [glow, glow2, ...bokeh].forEach(s => { s.material.blending = blend; s.material.needsUpdate = true; });
    edge.color.set(pal.edge);
    if (reduced) frame(0);
  }

  /* ── layout: where card i sits in the fan ── */
  const fanAngle = i => (i - (n - 1) / 2) * SPREAD;
  const OUTPOS = new THREE.Vector3(0, .55, 1.15);                 // where the card that's out is shown
  const probes = [];
  for (let i = 0; i < n; i++) {
    const a = fanAngle(i), cx = Math.sin(a) * ARM, cy = PIVOT + Math.cos(a) * ARM;
    for (const [dx, dy] of [[-CW / 2, -CH / 2], [CW / 2, -CH / 2], [-CW / 2, CH / 2 + .3], [CW / 2, CH / 2 + .3]]) {
      probes.push(new THREE.Vector3(cx + dx * Math.cos(a) + dy * Math.sin(a), cy - dx * Math.sin(a) + dy * Math.cos(a), 0));
    }
  }
  for (const [dx, dy] of [[-.7, -.95], [.7, -.95], [-.7, .95], [.7, .95]]) probes.push(new THREE.Vector3(OUTPOS.x + dx * 1.25, OUTPOS.y + dy * 1.15, OUTPOS.z));
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    fitView(camera, w, h, probes, { elevation: .06 });
    if (reduced) frame(0);
  }

  /* ── pointer: hover, click, drag, lean ── */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), lean = new THREE.Vector2();
  const pickables = cards.map(c => c.hit);
  let hover = -1, inside = false, drag = null, hold = 0, swing = 0;
  const aim = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
  const pick = () => { ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(pickables, false)[0]; return hit ? hit.object.userData.i : -1; };
  const setHover = i => { if (i === hover) return; hover = i; if (!drag) canvas.style.cursor = i >= 0 ? "pointer" : "grab"; onHover?.(i); };
  const onWindowMove = e => { if (e.pointerType === "mouse") lean.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
  const onMove = e => {
    aim(e); inside = true;
    if (drag) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) drag.moved = true;
      swing = Math.max(-.5, Math.min(.5, swing - (e.clientX - drag.lx) * .003)); drag.lx = e.clientX; hold = time + 1.5;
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

  /* ── the animation ── */
  let time = 0, intro = reduced ? 1 : 0, clock = reduced ? OUT + .1 : 0, cur = -1;
  const glowCol = new THREE.Color(items[0].tint), tmpCol = new THREE.Color(), v3 = new THREE.Vector3();
  const pIn = new THREE.Vector3(), pUp = new THREE.Vector3();
  function setCur(i) {
    if (i === cur) return;
    cur = i; clock = reduced ? OUT + .1 : 0;
    onCaption?.({ name: items[i].name, group: items[i].group });
  }
  setCur(0);

  function frame(dt) {
    time += dt; intro = Math.min(1, intro + dt / 1.6);
    if (!reduced && !drag && time > hold) {
      clock += dt;
      if (clock > STEP) { if (hover < 0 || hover === cur) setCur((cur + 1) % n); else clock = STEP; }
    }
    const c = clock;
    // how far the current card is out of the fan: up and forward, then back in
    const outK = reduced ? 1 : easeIO(clamp01(c / OUT)) * (1 - easeIO(clamp01((c - BACK) / (STEP - BACK - .1))));
    const spin = reduced ? 0 : easeIO(clamp01((c - SPIN0) / (SPIN1 - SPIN0)));
    const k6 = dt ? 1 - Math.exp(-dt * 7) : 1;

    // the fan opens out from a stack, and sways
    const open = easeBack(clamp01(intro * 1.3));
    fan.rotation.z += ((reduced ? 0 : Math.sin(time * .5) * .025) + swing - fan.rotation.z) * k6;
    if (!drag && dt) swing *= Math.exp(-dt * 1.6);

    cards.forEach((cd, i) => {
      const on = i === cur;
      cd.out += ((on ? outK : 0) - cd.out) * (dt ? 1 - Math.exp(-dt * 14) : 1);
      cd.hoverK += ((i === hover && !on ? 1 : 0) - cd.hoverK) * k6;
      const a = fanAngle(i) * open, u = cd.out;
      // in the fan: on the arc, turned to follow it, lifted a little when pointed at
      pIn.set(Math.sin(a) * ARM, PIVOT + Math.cos(a) * ARM, i * .03);
      // out: up out of the fan first, then to the front
      pUp.copy(pIn).add(v3.set(Math.sin(a), Math.cos(a), 0).multiplyScalar(1.1));
      const u1 = clamp01(u * 2), u2 = clamp01(u * 2 - 1);
      cd.holder.position.copy(pIn).lerp(pUp, easeIO(u1)).lerp(OUTPOS, easeIO(u2));
      cd.holder.rotation.z = -a * (1 - easeIO(u2));
      cd.holder.rotation.x = -.06 * (1 - u) + (reduced ? 0 : lean.y * .18 * u);
      cd.holder.rotation.y = (reduced ? -.18 : lean.x * .3) * u + (1 - u) * .05;
      cd.card.rotation.y = on ? spin * TAU : 0;
      cd.card.position.y = (on && !reduced ? Math.sin(time * 1.6) * .03 * u : 0) + cd.hoverK * .22;   // lifted when pointed at
      cd.pop = clamp01(intro * 1.8 - i * .03);
      cd.holder.scale.setScalar(Math.max(1e-4, (.75 + .25 * easeBack(cd.pop)) * (1 + u * .22)));
      // the light sweep, while the card spins
      const sw = on ? clamp01((c - SPIN0 - .2) / (SPIN1 - SPIN0 + .4)) : 0;
      cd.sweep.material.uniforms.uPos.value = -.3 + sw * 1.9;
      cd.sweep.material.uniforms.uK.value = on && sw > 0 && sw < 1 ? pal.sweep : 0;
    });

    // the glow takes the colour of the card that's out
    glowCol.lerp(tmpCol.set(items[cur].tint), dt ? 1 - Math.exp(-dt * 2.5) : 1);
    glow.material.color.copy(glowCol); glow.material.opacity = pal.glow * (.55 + outK * .45) * clamp01(intro * 2);
    glow2.material.color.copy(glowCol); glow2.material.opacity = pal.glow * .5 * clamp01(intro * 2);
    bokeh.forEach(b => {
      const d = b.userData;
      if (dt && !reduced) { d.y += dt * d.v; if (d.y > 2.4) d.y = -2.4; }
      b.position.set(d.x + Math.sin(time * .3 + d.ph) * .2, d.y, d.z);
      b.scale.setScalar(d.s); b.material.opacity = pal.bokeh * (.5 + .5 * Math.sin(time + d.ph)) * clamp01(intro * 2);
    });

    const kl = dt ? 1 - Math.exp(-dt * 3) : 1;
    rig.rotation.y += ((reduced ? 0 : lean.x * .06) - rig.rotation.y) * kl;
    rig.rotation.x += ((reduced ? 0 : lean.y * .03) - rig.rotation.x) * kl;

    if (inside && !reduced) setHover(drag?.moved ? -1 : pick());
    if (hover >= 0) {
      cards[hover].holder.localToWorld(v3.set(0, CH / 2, 0)).project(camera);
      onTip?.((v3.x * .5 + .5) * canvas.clientWidth, (-v3.y * .5 + .5) * canvas.clientHeight - 6);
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
    /** Bring card i out of the fan, and keep it there for a while. */
    focus(i) { setCur(i); hold = time + 6; if (reduced) frame(0); },
    dispose() {
      stopLoop(); resizer.disconnect(); mo.disconnect();
      removeEventListener("pointermove", onWindowMove);
      canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerdown", onDown); canvas.removeEventListener("pointerup", onUp);
      canvas.removeEventListener("pointerleave", onLeave); canvas.removeEventListener("pointercancel", onCancel); canvas.removeEventListener("webglcontextlost", lost);
      stage.dispose();
    },
  };
}
