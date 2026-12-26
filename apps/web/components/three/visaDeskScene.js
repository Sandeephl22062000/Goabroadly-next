// The /visa-types hero in WebGL: three floating islands, one world for each kind of visa. Study is a university hall
// with a graduation cap spinning above it, Work a cluster of office towers with a crane, Immigration a family home with
// a picket fence and a golden key. Each island's visas circle it as little cards; in turn, one rises into a beam of
// light above its island while a paper plane loops between the islands and clouds drift past. By day in the light
// theme, by night (lit windows, stars) in the dark one. Hover a card for its name, click a card or an island to jump
// to that visa, drag to swing the world round. Built on demand by VisaDesk.jsx.
import * as THREE from "three";
import { TAU, clamp01, easeIO, easeBack, canvas2d, roundedRect, iconImage, texture, radialTexture, glowStops, discStops, fitView, runLoop, makeStage } from "./kit";

const STEP = 2.9;                               // seconds per visa in the spotlight
const ISLES = [                                 // where each category's island floats, and what stands on it
  { pos: [-2.25, 0, .45], kind: "study" },
  { pos: [2.25, .12, .45], kind: "work" },
  { pos: [0, .62, -1.55], kind: "home" },
];
const ORBIT = 1.42, CARD_W = .5, CARD_H = .34;
const SPOT = 2.55, BEAM0 = 1.05;                  // the spotlit card's height above its island, and where its beam starts

const PAL = light => light
  ? { grass: 0x62C27E, grass2: 0x4FAF6C, rock: 0x9C7A5E, dirt: 0x7A5A44, cloud: 0xFFFFFF, cloudK: .95, glow: .35, beam: .35, add: false, lit: 0, stars: false, trail: 0xF0642D }
  : { grass: 0x3E9B62, grass2: 0x2F8452, rock: 0x6E5644, dirt: 0x584234, cloud: 0xC9D6FF, cloudK: .5, glow: .6, beam: .55, add: true, lit: 1.1, stars: true, trail: 0xFFB07A };

const rgba = (hex, a) => { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const fontVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/* ── artwork ── */
function drawCard(s, icon, HEAD, BODY) {
  const W = 512, H = 348, c = canvas2d(W, H), g = c.getContext("2d");
  g.fillStyle = "#FBF8F1"; g.beginPath(); g.roundRect(0, 0, W, H, 34); g.fill();
  g.save(); g.beginPath(); g.roundRect(0, 0, W, H, 34); g.clip();
  g.fillStyle = s.tint; g.fillRect(0, 0, W, 86);
  g.fillStyle = "rgba(255,255,255,.14)";
  for (let x = -90; x < W; x += 30) { g.beginPath(); g.moveTo(x, 86); g.lineTo(x + 86, 0); g.lineTo(x + 100, 0); g.lineTo(x + 14, 86); g.fill(); }
  g.restore();
  g.fillStyle = "#fff"; g.textBaseline = "middle"; g.font = `700 34px ${HEAD}`; g.textAlign = "left"; g.fillText("VISA", 30, 44);
  g.font = `600 22px ${BODY}`; g.textAlign = "right"; g.fillText(s.group.toUpperCase(), W - 30, 45);
  g.fillStyle = rgba(s.tint, .12); g.beginPath(); g.arc(98, 214, 62, 0, TAU); g.fill();
  if (icon) g.drawImage(icon, 98 - 44, 214 - 44, 88, 88);
  g.fillStyle = "#0B1736"; g.textAlign = "left"; g.font = `700 40px ${HEAD}`;
  const lines = [""];
  s.name.split(" ").forEach(w => { const t = lines.at(-1) ? `${lines.at(-1)} ${w}` : w; if (g.measureText(t).width > 300 && lines.at(-1)) lines.push(w); else lines[lines.length - 1] = t; });
  const ls = lines.slice(0, 2);
  ls.forEach((l, k) => g.fillText(l, 186, 214 + (k - (ls.length - 1) / 2) * 46, 300));
  g.strokeStyle = rgba(s.tint, .5); g.lineWidth = 5; g.beginPath(); g.roundRect(3, 3, W - 6, H - 6, 32); g.stroke();
  return c;
}

function windows(lit) {                         // a tower's facade: the colour map, or (lit) the glowing windows only
  const c = canvas2d(64, 128), g = c.getContext("2d");
  g.fillStyle = lit ? "#000" : "#D7E2F5"; g.fillRect(0, 0, 64, 128);
  let seed = 7;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let y = 6; y < 124; y += 12) for (let x = 6; x < 60; x += 14) {
    const on = rnd() > .45;
    g.fillStyle = lit ? (on ? "#FFD48A" : "#000") : (on ? "#9FB8E0" : "#5E79A8");
    g.fillRect(x, y, 8, 7);
  }
  return c;
}

export async function createVisaDesk(canvas, { items, reduced = false, lite = false, onCaption, onHover, onTip, onPick, onLost }) {
  const stage = await makeStage(canvas), { renderer, scene, keep } = stage;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 120);
  const sun = new THREE.DirectionalLight(0xFFF1DC, 1.6); sun.position.set(-4, 7, 5);
  const hemi = new THREE.HemisphereLight(0xDDE8FF, 0x2B3A70, 1);
  scene.add(sun, hemi);
  const world = new THREE.Group(); scene.add(world);
  const glowTex = radialTexture(keep, glowStops), discTex = radialTexture(keep, discStops);
  const sprite = color => { const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, depthWrite: false }))); return s; };

  /* ── building blocks (flat-shaded, like folded paper) ── */
  const mats = {};
  const mat = (key, color, extra = {}) => mats[key] || (mats[key] = keep(new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .85, ...extra })));
  const geo = g => keep(g);
  const mesh = (g, m, x = 0, y = 0, z = 0, parent) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); parent?.add(o); return o; };
  const box = (w, h, d) => geo(new THREE.BoxGeometry(w, h, d));
  // a roof: a triangular prism w long (x), h high, d deep, its ridge along x and centred on its centroid
  const prism = (w, h, d) => { const r = d / Math.sqrt(3), g = new THREE.CylinderGeometry(r, r, w, 3); g.rotateZ(Math.PI / 2); g.rotateX(-Math.PI / 2); g.scale(1, h / (1.5 * r), 1); return geo(g); };
  const tree = (parent, x, z, k = 1) => {
    const t = new THREE.Group(); t.position.set(x, 0, z); t.scale.setScalar(k); parent.add(t);
    mesh(geo(new THREE.CylinderGeometry(.03, .04, .16, 5)), mat("trunk", 0x7A5236), 0, .08, 0, t);
    mesh(geo(new THREE.ConeGeometry(.15, .3, 6)), mat("leaf", 0x2E8B57), 0, .3, 0, t);
    mesh(geo(new THREE.ConeGeometry(.11, .22, 6)), mat("leaf", 0x2E8B57), 0, .45, 0, t);
    return t;
  };

  /* ── the islands ── */
  const HEAD = fontVar("--font-sora", "Sora, sans-serif"), BODY = fontVar("--font-inter", "Inter, sans-serif");
  await Promise.race([Promise.all([`700 40px ${HEAD}`, `600 22px ${BODY}`].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  const icons = await Promise.all(items.map(s => iconImage(s.icon, s.tint)));
  const groups = [...new Set(items.map(s => s.group))];
  const winMap = texture(windows(false), keep), winLit = texture(windows(true), keep);

  function rock(seed) {
    const g = new THREE.ConeGeometry(1, 1.35, 9, 3); g.rotateX(Math.PI); g.translate(0, -.72, 0);
    const p = g.attributes.position;
    for (let k = 0; k < p.count; k++) {
      const y = p.getY(k); if (y > -.1) continue;                       // keep the top ring round
      const n = Math.sin(k * 12.9898 + seed * 78.233) * 43758.5453, r = n - Math.floor(n);
      p.setX(k, p.getX(k) * (.85 + r * .3)); p.setZ(k, p.getZ(k) * (.85 + (1 - r) * .3)); p.setY(k, y + (r - .5) * .12);
    }
    g.computeVertexNormals(); return geo(g);
  }

  const isles = groups.slice(0, 3).map((name, gi) => {
    const def = ISLES[gi], root = new THREE.Group(), tint = new THREE.Color(items.find(s => s.group === name).tint);
    root.position.set(...def.pos); root.userData.g = gi; world.add(root);
    const body = new THREE.Group(); root.add(body);                    // bobs; the cards stay on root
    mesh(rock(gi + 1), mat("rock", 0x8A6A52), 0, 0, 0, body);
    mesh(geo(new THREE.CylinderGeometry(1.02, .98, .16, 9)), mat("dirt", 0x6E5240), 0, -.06, 0, body);
    const grass = mesh(geo(new THREE.CylinderGeometry(1.06, 1.03, .1, 9)), mat("grass", 0x4FAF6C), 0, .04, 0, body);
    for (const [x, z, r] of [[.5, .55, .12], [-.55, .4, .09], [.2, -.7, .1]]) mesh(geo(new THREE.DodecahedronGeometry(r, 0)), mat("stone", 0xA8A29A), x, .1, z, body);
    // little rocks floating under the island
    const bits = [];
    for (let k = 0; k < 3; k++) { const b = mesh(geo(new THREE.DodecahedronGeometry(.08 + k * .03, 0)), mat("rock", 0x8A6A52), Math.cos(k * 2.2 + gi) * .7, -1.25 - k * .22, Math.sin(k * 2.2 + gi) * .5, root); bits.push(b); }
    const props = { spin: null };
    const top = new THREE.Group(); top.position.y = .09; body.add(top);

    if (def.kind === "study") {                                          // a university hall: steps, columns, pediment
      const cream = mat("cream", 0xF3EBDD), roofM = mat("roofS", 0x3A5BC7);
      mesh(box(1.05, .06, .62), mat("step", 0xD9D0C0), 0, .03, .05, top);
      mesh(box(.95, .05, .55), mat("step", 0xD9D0C0), 0, .085, .05, top);
      mesh(box(.85, .42, .4), cream, 0, .32, -.02, top);
      for (let k = 0; k < 5; k++) mesh(geo(new THREE.CylinderGeometry(.035, .04, .4, 8)), cream, -.36 + k * .18, .31, .24, top);
      mesh(box(.95, .05, .52), cream, 0, .54, .04, top);
      mesh(prism(.98, .24, .56), roofM, 0, .645, .04, top);
      mesh(box(.12, .2, .02), mat("door", 0x6B4A2E), 0, .21, .185, top);
      tree(top, -.68, -.2, 1); tree(top, .7, -.15, .85); tree(top, .62, .5, .7);
      const cap = new THREE.Group(); cap.position.set(0, 1.25, 0); root.add(cap);   // the mortarboard, spinning above
      mesh(box(.46, .03, .46), mat("capTop", 0x16213E), 0, 0, 0, cap);
      mesh(geo(new THREE.CylinderGeometry(.14, .16, .12, 12)), mat("capTop", 0x16213E), 0, -.07, 0, cap);
      mesh(geo(new THREE.CylinderGeometry(.006, .006, .2, 4)), mat("gold", 0xFFC24A, { emissive: 0x4a3000 }), .2, -.09, .2, cap);
      mesh(geo(new THREE.SphereGeometry(.03, 8, 6)), mat("gold", 0xFFC24A, { emissive: 0x4a3000 }), .2, -.2, .2, cap);
      cap.rotation.z = .12; props.spin = cap;
    } else if (def.kind === "work") {                                    // office towers, a crane, a briefcase
      const tower = (x, z, w, h) => {
        const m = keep(new THREE.MeshStandardMaterial({ map: winMap, emissive: 0xFFFFFF, emissiveMap: winLit, emissiveIntensity: 0, roughness: .6, flatShading: true }));
        const t = mesh(box(w, h, w), m, x, h / 2, z, top); t.userData.windows = m;
        mesh(box(w * 1.08, .04, w * 1.08), mat("roofW", 0x3B4A6B), x, h + .02, z, top);
        return t;
      };
      const towers = [tower(-.25, -.1, .32, 1.05), tower(.18, -.25, .28, .78), tower(.12, .25, .24, .55), tower(-.5, .35, .22, .42)];
      props.windows = towers.map(t => t.userData.windows);
      const crane = new THREE.Group(); crane.position.set(.62, 0, .1); top.add(crane);
      const yellow = mat("crane", 0xF5B32A);
      mesh(box(.05, 1.15, .05), yellow, 0, .575, 0, crane);
      const arm = new THREE.Group(); arm.position.y = 1.15; crane.add(arm);
      mesh(box(.75, .04, .04), yellow, -.22, 0, 0, arm);
      mesh(box(.12, .08, .08), mat("roofW", 0x3B4A6B), .14, -.02, 0, arm);
      mesh(geo(new THREE.CylinderGeometry(.004, .004, .4, 4)), mat("cable", 0x333333), -.5, -.2, 0, arm);
      mesh(box(.08, .06, .08), mat("crate", 0xE0457B), -.5, -.42, 0, arm);
      props.arm = arm;
      tree(top, .55, .6, .7); tree(top, -.7, -.35, .75);
      const bag = new THREE.Group(); bag.position.set(0, 1.55, 0); root.add(bag);
      mesh(box(.34, .24, .1), mat("bag", 0x7A4A2A), 0, 0, 0, bag);
      mesh(box(.34, .02, .102), mat("gold", 0xFFC24A, { emissive: 0x4a3000 }), 0, .04, 0, bag);
      mesh(geo(new THREE.TorusGeometry(.06, .015, 6, 16, Math.PI)), mat("bag", 0x7A4A2A), 0, .12, 0, bag);
      props.spin = bag;
    } else {                                                             // a family home, a fence, a garden
      const walls = mat("walls", 0xFFF4E6), roofM = mat("roofH", 0xD9534F);
      mesh(box(.62, .42, .5), walls, 0, .21, 0, top);
      mesh(prism(.74, .32, .62), roofM, 0, .525, 0, top);
      mesh(box(.08, .2, .08), mat("chim", 0x9B4A3A), .18, .66, -.1, top);
      mesh(box(.12, .22, .02), mat("door", 0x6B4A2E), -.12, .11, .255, top);
      const win = keep(new THREE.MeshStandardMaterial({ color: 0xBFE3FF, emissive: 0xFFC46B, emissiveIntensity: 0, flatShading: true }));
      mesh(box(.12, .1, .02), win, .13, .25, .255, top); mesh(box(.02, .1, .12), win, .315, .25, 0, top);
      props.windows = [win];
      const fence = mat("fence", 0xFFFFFF);
      for (let k = 0; k < 9; k++) { const a = -.9 + k * .22; mesh(box(.03, .13, .03), fence, Math.sin(a) * .82, .065, Math.cos(a) * .82, top); }
      tree(top, -.6, -.3, .95); tree(top, .62, -.35, .8);
      for (const [x, z, c] of [[.45, .45, 0xFF7AA8], [.55, .3, 0xFFD24A], [-.45, .5, 0xB48CFF]]) mesh(geo(new THREE.SphereGeometry(.045, 6, 5)), mat("flower" + c, c), x, .06, z, top);
      const key = new THREE.Group(); key.position.set(0, 1.35, 0); root.add(key);
      const gold = mat("gold", 0xFFC24A, { emissive: 0x4a3000, metalness: .4, roughness: .4 });
      mesh(geo(new THREE.TorusGeometry(.09, .03, 8, 20)), gold, -.16, 0, 0, key);
      mesh(box(.3, .04, .04), gold, .07, 0, 0, key);
      mesh(box(.04, .08, .04), gold, .16, -.05, 0, key); mesh(box(.04, .06, .04), gold, .22, -.04, 0, key);
      props.spin = key;
    }
    const ring = new THREE.Mesh(geo(new THREE.RingGeometry(1.1, 1.24, 48)), keep(new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })));
    ring.rotation.x = -Math.PI / 2; ring.position.y = .02; body.add(ring);
    const halo = sprite(tint); halo.scale.setScalar(3.4); halo.position.y = .2; root.add(halo);
    // a beam of light from the island up to the visa in the spotlight
    const beam = new THREE.Mesh(geo(new THREE.CylinderGeometry(.05, .2, 1, 24, 1, true)), keep(new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide })));
    root.add(beam);
    root.traverse(o => { if (o.isMesh && o !== beam && o !== ring) o.userData.pickG = gi; });
    return { name, root, body, grass, bits, props, ring, halo, beam, tint, glow: 0, members: items.map((s, i) => (s.group === name ? i : -1)).filter(i => i >= 0) };
  });

  /* ── the visa cards: they circle their island; the one in the spotlight rises into the beam ── */
  const cardGeo = geo(roundedRect(CARD_W, CARD_H, .04));
  const cards = items.map((s, i) => {
    const isle = isles.find(is => is.name === s.group) || isles[0];
    const m = new THREE.Mesh(cardGeo, keep(new THREE.MeshBasicMaterial({ map: texture(drawCard(s, icons[i], HEAD, BODY), keep), transparent: true, side: THREE.DoubleSide })));
    m.userData.i = i; isle.root.add(m);
    return { m, isle, slot: isle.members.indexOf(i), up: 0, hoverK: 0, pop: 0 };
  });

  /* ── the paper plane and its trail ── */
  const planeGeo = new THREE.BufferGeometry();
  planeGeo.setAttribute("position", new THREE.Float32BufferAttribute([
    0, 0, .34, -.26, .02, -.2, 0, 0, -.16,      0, 0, .34, 0, 0, -.16, .26, .02, -.2,
    0, 0, .34, 0, -.08, -.16, 0, 0, -.16,
  ], 3));
  planeGeo.computeVertexNormals();
  const plane = new THREE.Mesh(geo(planeGeo), keep(new THREE.MeshStandardMaterial({ color: 0xFFFFFF, side: THREE.DoubleSide, flatShading: true, roughness: .5 })));
  world.add(plane);
  const route = new THREE.CatmullRomCurve3(isles.flatMap(is => {
    const p = is.root.position;
    return [new THREE.Vector3(p.x, p.y + 2.05, p.z), new THREE.Vector3(p.x * .55, p.y + 1.1 + (p.z < 0 ? .6 : 0), p.z * .4 + (p.z < 0 ? -.2 : 1.1))];
  }), true, "centripetal");
  const TRAIL = 26, trail = [];
  for (let k = 0; k < TRAIL; k++) { const s = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: discTex, transparent: true, depthWrite: false }))); world.add(s); trail.push(s); }

  /* ── sky: clouds, stars and a soft glow ── */
  const cloudM = keep(new THREE.MeshStandardMaterial({ color: 0xFFFFFF, flatShading: true, roughness: 1, transparent: true }));
  const puff = geo(new THREE.IcosahedronGeometry(.3, 0));
  const clouds = [];
  for (let k = 0; k < (lite ? 3 : 6); k++) {
    const c = new THREE.Group();
    for (let j = 0; j < 4; j++) { const p = mesh(puff, cloudM, (j - 1.5) * .32, Math.sin(j * 1.7) * .08, Math.cos(j * 2.3) * .1, c); p.scale.setScalar(j === 1 || j === 2 ? 1.2 : .85); }
    c.position.set(-5 + k * 2, -1.4 + (k % 3) * 1.5, k % 2 ? -3 : -2.4); c.scale.setScalar(.7 + (k % 3) * .2); world.add(c);
    clouds.push({ c, speed: .12 + (k % 3) * .05 });
  }
  const STARS = lite ? 0 : 160, starPos = new Float32Array(STARS * 3);
  for (let k = 0; k < STARS; k++) starPos.set([(Math.random() - .5) * 16, (Math.random() - .2) * 8, -5 - Math.random() * 4], k * 3);
  const starGeo = geo(new THREE.BufferGeometry()); starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, keep(new THREE.PointsMaterial({ size: .06, map: discTex, transparent: true, depthWrite: false, color: 0xCFE0FF })));
  world.add(stars);
  const backGlow = sprite(0x6E8BFF); backGlow.scale.set(11, 7, 1); backGlow.position.set(0, .6, -3.5); world.add(backGlow);

  /* ── light or dark ── */
  let pal;
  function applyTheme() {
    pal = PAL(document.documentElement.dataset.gaTheme === "light");
    mats.grass?.color.set(pal.grass); mats.rock?.color.set(pal.rock); mats.dirt?.color.set(pal.dirt);
    cloudM.color.set(pal.cloud); cloudM.opacity = pal.cloudK;
    stars.visible = pal.stars && STARS > 0;
    const blend = pal.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    [backGlow, ...isles.map(is => is.halo), ...trail].forEach(s => { s.material.blending = blend; s.material.needsUpdate = true; });
    isles.forEach(is => { is.beam.material.blending = blend; is.beam.material.needsUpdate = true; (is.props.windows || []).forEach(m => { m.emissiveIntensity = pal.lit; }); });
    trail.forEach(s => s.material.color.set(pal.trail));
    sun.intensity = pal.add ? 1.1 : 1.7; hemi.intensity = pal.add ? .75 : 1.05;
    backGlow.material.opacity = pal.glow * .5;
    if (reduced) frame(0);
  }

  /* ── size: every island, its cards and the spotlight inside the stage ── */
  const probes = [];
  isles.forEach(is => {
    const p = is.root.position;
    for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; probes.push(new THREE.Vector3(p.x + Math.cos(a) * (ORBIT + .3), p.y + .9, p.z + Math.sin(a) * (ORBIT + .3)), new THREE.Vector3(p.x + Math.cos(a), p.y, p.z + Math.sin(a))); }
    probes.push(new THREE.Vector3(p.x, p.y - 1.5, p.z), new THREE.Vector3(p.x, p.y + SPOT + .35, p.z));
  });
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    fitView(camera, w, h, probes, { elevation: .32 });
    if (reduced) frame(0);
  }

  /* ── pointer: hover, click, drag, lean ── */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), lean = new THREE.Vector2();
  const pickables = [...cards.map(c => c.m), ...isles.flatMap(is => { const a = []; is.root.traverse(o => { if (o.isMesh && o.userData.pickG !== undefined) a.push(o); }); return a; })];
  let hover = -1, hoverG = -1, inside = false, drag = null, hold = 0, yaw = 0;
  const aim = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
  const pick = () => {                                    // [visa index or -1, island index or -1]
    ray.setFromCamera(ndc, camera);
    const hit = ray.intersectObjects(pickables, false)[0];
    if (!hit) return [-1, -1];
    return hit.object.userData.i !== undefined ? [hit.object.userData.i, -1] : [-1, hit.object.userData.pickG];
  };
  const setHover = ([i, g]) => {
    hoverG = g;
    if (!drag) canvas.style.cursor = i >= 0 || g >= 0 ? "pointer" : "grab";
    if (i !== hover) { hover = i; onHover?.(i); }
  };
  const onWindowMove = e => { if (e.pointerType === "mouse") lean.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
  const onMove = e => {
    aim(e); inside = true;
    if (drag) {
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 6) drag.moved = true;
      yaw = Math.max(-.9, Math.min(.9, yaw + (e.clientX - drag.lx) * .005)); drag.lx = e.clientX; hold = time + 1.5;
    }
    if (reduced) { setHover(pick()); frame(0); }
  };
  const onDown = e => { if (e.button) return; aim(e); drag = { x: e.clientX, y: e.clientY, lx: e.clientX, moved: false }; canvas.setPointerCapture?.(e.pointerId); canvas.style.cursor = "grabbing"; };
  const onUp = e => {
    if (drag && !drag.moved) {
      aim(e); const [i, g] = pick();
      if (i >= 0) onPick?.(items[i].slug);
      else if (g >= 0) { const k = isles[g].members.includes(cur) ? cur : isles[g].members[0]; setCur(k); onPick?.(items[k].slug); }
    }
    drag = null; canvas.style.cursor = hover >= 0 || hoverG >= 0 ? "pointer" : "grab";
    if (reduced) frame(0);
  };
  const onLeave = () => { inside = false; setHover([-1, -1]); if (reduced) frame(0); };
  const onCancel = () => { drag = null; };
  canvas.style.cursor = "grab";
  canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerdown", onDown); canvas.addEventListener("pointerup", onUp);
  canvas.addEventListener("pointerleave", onLeave); canvas.addEventListener("pointercancel", onCancel);
  addEventListener("pointermove", onWindowMove, { passive: true });

  /* ── the animation ── */
  let time = 0, intro = reduced ? 1 : 0, clock = 0, cur = -1, planeU = 0;
  const v3 = new THREE.Vector3(), v4 = new THREE.Vector3(), qInv = new THREE.Quaternion(), qCam = new THREE.Quaternion();
  const history = [];
  function setCur(i) {
    if (i === cur) return;
    cur = i; clock = 0;
    onCaption?.({ name: items[i].name, group: items[i].group });
  }
  setCur(0);

  function frame(dt) {
    time += dt; intro = Math.min(1, intro + dt / 1.8);
    if (!reduced && !drag && time > hold) {
      clock += dt;
      if (clock > STEP) { if (hover < 0) setCur((cur + 1) % items.length); else clock = STEP; }
    }
    const k6 = dt ? 1 - Math.exp(-dt * 5) : 1;
    world.updateMatrixWorld(true);
    camera.getWorldQuaternion(qCam);

    // islands: float in, bob, glow when one of theirs is in the spotlight
    isles.forEach((is, gi) => {
      const on = items[cur].group === is.name, pop = easeBack(clamp01(intro * 1.6 - gi * .18));
      is.glow += ((on ? 1 : 0) + (hoverG === gi ? .4 : 0) - is.glow) * k6;
      is.root.scale.setScalar(Math.max(1e-4, pop));
      is.body.position.y = reduced ? 0 : Math.sin(time * .8 + gi * 2) * .06;
      is.body.rotation.y = reduced ? 0 : Math.sin(time * .25 + gi) * .08;
      is.bits.forEach((b, k) => { b.position.y = -1.25 - k * .22 + (reduced ? 0 : Math.sin(time * 1.3 + k + gi) * .05); b.rotation.y = time * .5 + k; });
      is.ring.material.opacity = is.glow * pal.beam * .9;
      is.halo.material.opacity = (.25 + is.glow * .75) * pal.glow;
      if (is.props.spin) { is.props.spin.rotation.y = time * (on ? 1.4 : .6); is.props.spin.position.y += ((on ? 1.45 : 1.3) + Math.sin(time * 1.6) * .04 - is.props.spin.position.y) * k6; }
      if (is.props.arm) is.props.arm.rotation.y = Math.sin(time * .4) * .9;
    });

    // cards: circle their island, face the camera; the current one rises into the beam
    cards.forEach((c, i) => {
      const on = i === cur, is = c.isle, n = is.members.length;
      c.up += ((on ? 1 : 0) - c.up) * (dt ? 1 - Math.exp(-dt * 3.2) : 1);
      c.hoverK += ((i === hover ? 1 : 0) - c.hoverK) * k6;
      c.pop = easeBack(clamp01(intro * 1.8 - .45 - i * .04));
      const a = c.slot / n * TAU + (reduced ? .6 : time * .32) + is.root.position.x;
      const u = easeIO(c.up);
      c.m.position.set(Math.cos(a) * ORBIT * (1 - u), .82 + Math.sin(time * 1.4 + i) * .04 * (1 - u) + u * (SPOT - .82), Math.sin(a) * ORBIT * (1 - u) + u * .3);
      is.root.getWorldQuaternion(qInv).invert();
      c.m.quaternion.copy(qInv).multiply(qCam);
      c.m.scale.setScalar(Math.max(1e-4, c.pop * (1 + u * 1.9 + c.hoverK * .25)));
    });
    isles.forEach(is => {
      const lit = is.members.includes(cur) ? easeIO(clamp01(cards[cur].up)) : 0;
      is.beam.material.opacity = lit * pal.beam * .55;
      const len = (SPOT - .45 - BEAM0) * Math.max(.01, lit);       // from just above the roofs up to the card
      is.beam.scale.set(1, len, 1); is.beam.position.y = BEAM0 + len / 2;
    });

    // the paper plane loops between the islands, leaving a dotted trail
    if (!reduced) planeU = (planeU + dt * .045) % 1;
    route.getPointAt(planeU, v3); route.getTangentAt(planeU, v4);
    const bank = -v4.x * .5;
    plane.position.copy(v3); plane.lookAt(v4.add(v3)); plane.rotateZ(bank);
    plane.scale.setScalar(Math.max(1e-4, clamp01(intro * 1.5 - .4)));
    if (dt) { history.unshift(v3.clone()); if (history.length > TRAIL * 3) history.pop(); }
    trail.forEach((s, k) => {
      const p = history[k * 3 + 2];
      s.visible = !!p && !reduced;
      if (p) { s.position.copy(p); const f = 1 - k / TRAIL; s.scale.setScalar(.06 * f + .02); s.material.opacity = f * .8; }
    });

    clouds.forEach(({ c, speed }) => { if (dt) { c.position.x += dt * speed; if (c.position.x > 6) c.position.x = -6; } });
    if (stars.visible) stars.material.opacity = .55 + Math.sin(time * 1.5) * .15;

    // drag swings the world; it eases back. The mouse leans it a little.
    if (!drag && dt) yaw *= Math.exp(-dt * 1.8);
    const kl = dt ? 1 - Math.exp(-dt * 3) : 1;
    world.rotation.y += (yaw + (reduced ? 0 : lean.x * .1) - world.rotation.y) * kl;
    world.rotation.x += ((reduced ? 0 : lean.y * .04) - world.rotation.x) * kl;

    if (inside && !reduced) setHover(drag?.moved ? [-1, -1] : pick());
    if (hover >= 0) {
      cards[hover].m.getWorldPosition(v3).project(camera);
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
    /** Put visa i in the spotlight, and keep it there for a while. */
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
