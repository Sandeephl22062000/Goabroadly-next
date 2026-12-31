// The /countries hero in WebGL: a little planet whose top you spin, with the twelve destinations' landmarks standing
// round it, and an airliner towing a banner with your name across the sky. Ported from the landing page's hero.
// Built on demand by WorldHero.jsx, which owns the state (`W`: angle, selection, drag, flight, charge) and the clock;
// this file only draws that state. Every destination it shows is also a card further down the page.
import * as THREE from "three";
import { maxPixelRatio } from "@/hooks/useSceneMode";
import { createKit, LANDMARKS, TALL, disposeTree } from "./landmarks3d";

const D2R = Math.PI / 180;
const fontVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;

/**
 * items: [{ slug, short, ink }] in wheel order. Returns the view WorldHero drives:
 * { flies, arm(), pick(e), hover(i), select(i), banner(text), cheer(), burst(), draw(dt), dispose() }
 */
export function createWorld({ canvas, hero, stage, screen, items, W, reduced, onLost }) {
  const N = items.length, STEP = Math.PI * 2 / N;
  const isLight = () => document.documentElement.dataset.gaTheme === "light";
  const HEAD = fontVar("--head", "Sora, system-ui, sans-serif");
  const small = () => innerWidth < 768;
  const ac = new AbortController(), on = (t, ev, fn, o = {}) => t.addEventListener(ev, fn, { ...o, signal: ac.signal });

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(maxPixelRatio());        // a full-screen canvas: 1.5x at most keeps it smooth on laptop GPUs; 1 on phones
  renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, .5, 200);
  const R = 11;                                           // planet radius; its top sits at y = 0
  const BETA = 14 * D2R;                                  // how far apart neighbouring countries stand on the horizon (five fit across a wide screen)

  const sky = new THREE.HemisphereLight(0xcfe0ff, 0x243066, 1.5); scene.add(sky);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.1); sun.position.set(-6, 7, 9); scene.add(sun);
  const rimLight = new THREE.DirectionalLight(0x6ee7f9, 1); rimLight.position.set(8, 3, -3); scene.add(rimLight);
  const spot = new THREE.PointLight(0x2f6bff, 14, 9, 1.8); spot.position.set(0, 2.4, 2.4); scene.add(spot);

  const K = createKit(), { mat, put, cyl, group } = K;

  /* ── the planet ── */
  const wheel = group(scene, 0, -R, 0), world = group(scene, 0, -R, 0);
  const hash = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
  const noise = (x, y, z) => {
    const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z), f = v => v * v * (3 - 2 * v), fx = f(x - ix), fy = f(y - iy), fz = f(z - iz), mix = (a, b, k) => a + (b - a) * k;
    const at = (dx, dy, dz) => hash(ix + dx, iy + dy, iz + dz);
    return mix(mix(mix(at(0, 0, 0), at(1, 0, 0), fx), mix(at(0, 1, 0), at(1, 1, 0), fx), fy), mix(mix(at(0, 0, 1), at(1, 0, 1), fx), mix(at(0, 1, 1), at(1, 1, 1), fx), fy), fz);
  };
  const planetGeo = new THREE.IcosahedronGeometry(R - .04, small() ? 26 : 38), pp = planetGeo.attributes.position;
  planetGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(pp.count * 3), 3));
  const paintPlanet = day => {
    const c = new THREE.Color(), col = planetGeo.attributes.color.array;
    const sea = (day ? ["#2D70D4", "#397DDD"] : ["#10307A", "#153C8F"]).map(v => new THREE.Color(v));
    const land = (day ? ["#2C9E74", "#39AF82"] : ["#1B7580", "#23908A"]).map(v => new THREE.Color(v));
    for (let i = 0; i < pp.count; i += 3) {
      const x = (pp.getX(i) + pp.getX(i + 1) + pp.getX(i + 2)) / 3, y = (pp.getY(i) + pp.getY(i + 1) + pp.getY(i + 2)) / 3, z = (pp.getZ(i) + pp.getZ(i + 1) + pp.getZ(i + 2)) / 3;
      const n = noise(x * .55, y * .55, z * .55) * .7 + noise(x * 1.5, y * 1.5, z * 1.5) * .3;
      c.copy((n > .52 ? land : sea)[hash(x, y, z) > .5 ? 1 : 0]);
      for (let k = 0; k < 3; k++) c.toArray(col, (i + k) * 3);
    }
    planetGeo.attributes.color.needsUpdate = true;
  };
  wheel.add(new THREE.Mesh(planetGeo, new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .85 })));
  const VERT = `varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vN = normalize(normalMatrix*normal); vV = -mv.xyz; gl_Position = projectionMatrix*mv; }`;
  const air = new THREE.Mesh(new THREE.SphereGeometry(R * 1.06, 96, 96), new THREE.ShaderMaterial({
    vertexShader: VERT, side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uC: { value: new THREE.Color("#3C8BFF") } },
    fragmentShader: `varying vec3 vN; varying vec3 vV; uniform vec3 uC;
      void main(){ float d = clamp(-dot(normalize(vN), normalize(vV))/.34, 0., 1.); gl_FragColor = vec4(mix(uC, vec3(.43,.9,.98), d), pow(d,2.4)*.85); }`,
  }));
  air.position.y = -R; scene.add(air);

  // a dashed flight path round the planet, and small trees scattered between the countries
  {
    const pts = Array.from({ length: 361 }, (_, k) => { const a = k / 360 * Math.PI * 2; return new THREE.Vector3(Math.sin(a) * (R + .03), Math.cos(a) * (R + .03), 1.18).setLength(R + .03); });
    const path = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineDashedMaterial({ color: 0xFF8A3D, dashSize: .22, gapSize: .17 }));
    path.computeLineDistances(); wheel.add(path);
    const COUNT = small() ? 80 : 140, trees = new THREE.InstancedMesh(new THREE.ConeGeometry(.09, .28, 6), mat("#2C9C86"), COUNT), d = new THREE.Object3D(), up = new THREE.Vector3(0, 1, 0);
    for (let k = 0; k < COUNT; k++) {
      const a = (k / COUNT) * Math.PI * 2 + hash(k, 1, 2) * .1;
      const between = Math.abs(((a / BETA) % 1) - .5) < .2;
      const z = between ? -2.6 + hash(k, 3, 1) * 5.4 : (hash(k, 5, 7) > .5 ? 2 + hash(k, 2, 9) * 2.4 : -1.6 - hash(k, 8, 4) * 2);
      const n = new THREE.Vector3(Math.sin(a) * Math.sqrt(R * R - z * z), Math.cos(a) * Math.sqrt(R * R - z * z), z).normalize();
      d.position.copy(n).multiplyScalar(R + .06); d.quaternion.setFromUnitVectors(up, n); d.scale.setScalar(.5 + hash(k, 4, 4) * .8); d.updateMatrix(); trees.setMatrixAt(k, d.matrix);
    }
    wheel.add(trees);
  }

  /* ── countries on the wheel ── */
  const label = (text, sel) => {
    const c = document.createElement("canvas"); c.width = 384; c.height = 96;
    const p = c.getContext("2d"); p.font = `600 44px ${HEAD}`;
    const w = Math.min(372, p.measureText(text).width + 52), day = isLight();
    p.fillStyle = sel ? (day ? "#0B1736" : "#FFFFFF") : (day ? "rgba(255,255,255,.94)" : "rgba(8,18,44,.86)"); p.beginPath(); p.roundRect((384 - w) / 2, 12, w, 72, 36); p.fill();
    p.fillStyle = sel ? (day ? "#FFFFFF" : "#0B1736") : (day ? "#1F2A4D" : "#D3D9EE"); p.textAlign = "center"; p.textBaseline = "middle"; p.fillText(text, 192, 51, w - 36);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  const relabel = l => { l.tag.material.map.dispose(); l.tag.material.map = label(l.name, l.on); };
  const hitMat = new THREE.MeshBasicMaterial({ visible: false }), hits = [];
  const lands = items.map(({ slug, short, ink }, i) => {
    const holder = group(world);
    const body = group(holder), model = group(body, 0, .12, 0);
    cyl(body, 1.14, 1.26, .16, "#182C6E", 0, -.04, 0, 24);
    const rim = new THREE.MeshBasicMaterial({ color: ink, transparent: true });
    put(body, new THREE.TorusGeometry(1.17, .028, 8, 48), rim, 0, .12, 0).rotation.x = Math.PI / 2;
    const move = LANDMARKS[slug]?.(model, K) || null;
    if (TALL.has(slug)) model.scale.setScalar(.91);
    const hit = put(holder, new THREE.BoxGeometry(2.1, 2.5, 1.4), hitMat, 0, 1.25, 0); hit.userData.i = i; hits.push(hit);
    const tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: label(short, false), transparent: true, depthTest: false }));
    tag.position.set(0, -.3, 1.4); tag.scale.set(1.5, .375, 1); tag.renderOrder = 3; holder.add(tag);
    return { holder, body, model, rim, move, tag, name: short, ink, on: false, s: reduced ? 1 : 0, lift: 0 };
  });

  /* ── sky: stars and drifting clouds ── */
  const dotTex = (() => {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, "#fff"); r.addColorStop(.35, "rgba(255,255,255,.7)"); r.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
  })();
  const starPos = [];
  for (let k = 0; k < (small() ? 260 : 700); k++) starPos.push((Math.random() - .5) * 60, -6 + Math.random() * 22, -14 - Math.random() * 14);
  const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute("position", new THREE.Float32BufferAttribute(starPos, 3));
  const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ map: dotTex, size: .17, color: 0xCFE0FF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(stars);
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xC9DBFF, flatShading: true, transparent: true, opacity: .3, depthWrite: false, emissive: 0x33508F });
  const clouds = Array.from({ length: 5 }, (_, k) => {
    const c = group(scene);
    [[0, 0, .42], [.45, -.06, .3], [-.45, -.08, .28], [.14, .18, .3]].forEach(([x, y, r]) => put(c, new THREE.IcosahedronGeometry(r, 1), cloudMat, x, y, 0).scale.y = .7);
    c.userData = { x: (k - 2) * 7 + hash(k, 1, 1) * 2, y: .4 + hash(k, 2, 2) * 2.6, z: -3 - hash(k, 3, 3) * 3, s: .6 + hash(k, 4, 4) * .6 };
    c.position.z = c.userData.z; c.scale.setScalar(c.userData.s); return c;
  });

  /* ── the airliner and the banner it tows ── */
  const plane = group(scene), craft = group(plane);
  const white = mat("#F5F7FF", { flatShading: false, roughness: .35 }), orange = "#FF8A3D";
  put(craft, new THREE.CapsuleGeometry(.14, .72, 6, 16), white).rotation.z = Math.PI / 2;
  put(craft, new THREE.SphereGeometry(.105, 16, 10), mat("#1B2A55", { roughness: .2, metalness: .5 }), .38, .045, 0).scale.set(1, .65, 1.05);
  const wing = (span, chord, sweep) => { const s = new THREE.Shape(); s.moveTo(chord / 2, 0); s.lineTo(chord / 2 - sweep, span); s.lineTo(chord / 2 - sweep - chord * .35, span); s.lineTo(-chord / 2, 0); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: .028, bevelEnabled: false }); };
  [1, -1].forEach(side => {
    const w = put(craft, wing(.72, .34, .26), K.twoSided("#C9D6FF"), .06, -.04, 0); w.rotation.x = Math.PI / 2; w.scale.y = side; w.rotation.x -= side * .09;
    const t = put(craft, wing(.28, .18, .14), K.twoSided(orange), -.42, .02, 0); t.rotation.x = Math.PI / 2; t.scale.y = side;
    put(craft, new THREE.CylinderGeometry(.052, .045, .2, 12), orange, .05, -.12, side * .28).rotation.z = Math.PI / 2;
  });
  put(craft, wing(.34, .24, .2), K.twoSided(orange), -.4, .08, -.014);
  put(craft, new THREE.TorusGeometry(.141, .012, 6, 24), orange, .22, 0, 0).rotation.y = Math.PI / 2;
  plane.scale.setScalar(1.05);

  const BW = 3.3, BH = .54;
  const bannerCanvas = document.createElement("canvas"); bannerCanvas.width = 1024; bannerCanvas.height = 168;
  const bannerTex = new THREE.CanvasTexture(bannerCanvas); bannerTex.colorSpace = THREE.SRGBColorSpace; bannerTex.anisotropy = 4;
  const bannerGeo = new THREE.PlaneGeometry(BW, BH, 30, 1), flat = bannerGeo.attributes.position.array.slice();
  const banner = new THREE.Mesh(bannerGeo, new THREE.MeshBasicMaterial({ map: bannerTex, transparent: true, side: THREE.DoubleSide, depthWrite: false }));
  banner.renderOrder = 2; scene.add(banner);
  const ropeGeo = new THREE.BufferGeometry(); ropeGeo.setAttribute("position", new THREE.Float32BufferAttribute(new Float32Array(12), 3));
  const rope = new THREE.LineSegments(ropeGeo, new THREE.LineBasicMaterial({ color: 0xC9D6FF, transparent: true, opacity: .7 })); rope.frustumCulled = false; scene.add(rope);
  let bannerNow = "";
  function drawBanner(text) {
    bannerNow = text;
    const p = bannerCanvas.getContext("2d");
    p.clearRect(0, 0, 1024, 168);
    p.fillStyle = "#FFF7EC"; p.beginPath(); p.roundRect(6, 10, 1012, 148, 26); p.fill();
    if (isLight()) { p.lineWidth = 5; p.strokeStyle = "#E08A4A"; p.stroke(); }
    p.fillStyle = items[Math.max(0, W.sel)].ink; p.fillRect(26, 28, 18, 112); p.fillRect(980, 28, 18, 112);
    let size = 74;
    do { p.font = `600 ${size}px ${HEAD}`; size -= 3; } while (p.measureText(text).width > 890 && size > 36);
    p.fillStyle = "#0B1736"; p.textAlign = "center"; p.textBaseline = "middle"; p.fillText(text, 512, 88, 890);
    bannerTex.needsUpdate = true;
  }

  // exhaust puffs used in flight, and paper confetti on touchdown
  const puffs = Array.from({ length: 36 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, color: 0xDDEBFF, transparent: true, opacity: 0, depthWrite: false })); scene.add(s); return { s, life: 0 }; });
  let puffAt = 0, puffNext = 0;
  const CN = small() ? 90 : 170;
  const confetti = new THREE.InstancedMesh(new THREE.PlaneGeometry(.11, .07), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CN);
  const bits = Array.from({ length: CN }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), s: 0 })), dummy = new THREE.Object3D(), tint = new THREE.Color();
  ["#FF8A3D", "#6EE7F9", "#2F6BFF", "#FFFFFF", "#FFD46B"].forEach((c, k) => { for (let i = k; i < CN; i += 5) confetti.setColorAt(i, tint.set(c)); });
  confetti.frustumCulled = false; confetti.visible = false; scene.add(confetti);
  let party = 0;

  /* ── layout: one number, pixels per world unit, places everything ── */
  let vw = 1, vh = 1, ppu = 80, horizon = 400, planeX = 5, planeY = 2.6, bannerScale = 1;
  let dirty = true, t = 0, hoverI = -1, px = 0, py = 0, mx = 0, my = 0, cheer = 0;
  function resize() {
    const hr = hero.getBoundingClientRect(), sr = stage.getBoundingClientRect(), sc = screen.getBoundingClientRect();
    vw = hr.width; vh = Math.min(hr.height, sc.height + 40);
    canvas.style.height = vh + "px";
    renderer.setSize(vw, vh, false);
    const narrow = small();
    const under = narrow ? 98 : 76;                       // room for the country tag above the controls
    ppu = Math.max(34, Math.min((sr.height - under + (narrow ? -4 : 14)) / (narrow ? 4.6 : 5.5), vw / (narrow ? 6.2 : 15.5), 132));
    // wide screens show five countries: the outer two sit lower on the curve, so the horizon rises to keep their tags in view
    horizon = sr.bottom - hr.top - Math.max(under, ppu * .74) - (narrow ? 0 : ppu * 1.85);
    // wide screens: the open sky to the right; phones: just above the landmark
    planeX = narrow ? 1.8 : Math.min(6.4, vw / 2 / ppu - 1.05); planeY = narrow ? 4.0 : 2.55;
    bannerScale = narrow ? .9 : 1;
    camera.aspect = vw / vh; camera.updateProjectionMatrix();
    dirty = true;
  }
  const ro = new ResizeObserver(resize); ro.observe(stage); on(window, "resize", resize);
  if (matchMedia("(pointer: fine)").matches && !reduced)
    on(window, "pointermove", e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; }, { passive: true });

  /* ── day or night ── */
  let view;
  function daylight() {
    const day = isLight(), tone = (m, night, noon) => m.color.set(day ? noon : night);
    sky.color.set(day ? 0xffffff : 0xcfe0ff); sky.groundColor.set(day ? 0x9db8e8 : 0x243066); sky.intensity = day ? 1.9 : 1.5;
    rimLight.intensity = day ? .35 : 1;
    paintPlanet(day);
    tone(mat("#182C6E"), "#182C6E", "#F4F8FF");
    tone(mat("#2C9C86"), "#2C9C86", "#14663F");
    air.material.blending = day ? THREE.NormalBlending : THREE.AdditiveBlending;
    air.material.uniforms.uC.value.set(day ? "#FFFFFF" : "#3C8BFF");
    stars.visible = !day;
    cloudMat.opacity = day ? .95 : .3; tone(cloudMat, 0xC9DBFF, 0xFFFFFF); cloudMat.emissive.set(day ? 0x8FA6CC : 0x33508F);
    puffs.forEach(p => tone(p.s.material, 0xDDEBFF, 0x8FAAD8));
    rope.material.color.set(day ? 0x454F73 : 0xC9D6FF);
    lands.forEach(relabel);
    if (bannerNow) drawBanner(bannerNow);
    if (W.sel >= 0) view.select(W.sel);
    dirty = true;
  }

  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  view = {
    flies: true,
    arm: () => R * (BETA / STEP) * ppu,                               // pixels of drag per radian
    pick(e) {
      const r = canvas.getBoundingClientRect();
      ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
      ray.setFromCamera(ndc, camera);
      const hit = ray.intersectObjects(hits)[0];
      return hit ? hit.object.userData.i : -1;
    },
    hover(i) { if (i !== hoverI) { hoverI = i; dirty = true; } },
    select(i) {
      lands.forEach((l, k) => { const sel = k === i; if (l.on !== sel) { l.on = sel; relabel(l); } });
      spot.color.set(items[i].ink); spot.intensity = isLight() ? 5 : 14;
      air.material.uniforms.uC.value.set(items[i].ink).lerp(new THREE.Color(isLight() ? "#FFFFFF" : "#3C8BFF"), isLight() ? .72 : .45); dirty = true;
    },
    banner(text) { drawBanner(text); dirty = true; },
    cheer() { cheer = 1; dirty = true; },
    burst() {
      if (reduced) return;
      party = 2.6; confetti.visible = true;
      bits.forEach(b => {
        const a = Math.random() * Math.PI * 2, sp = 1 + Math.random() * 3.2;
        b.p.set((Math.random() - .5) * .8, 1.7, .8); b.v.set(Math.cos(a) * sp, 2 + Math.random() * 4, Math.sin(a) * sp * .45);
        b.r.set(Math.random() * 6, Math.random() * 6, Math.random() * 6); b.s = .6 + Math.random() * .9;
      });
    },
    draw(dt) {
      const moving = Math.abs(W.target - W.phi) > .0005 || W.drag || W.flight || party > 0;
      if (reduced && !dirty && !moving) return;
      dirty = false;
      if (!reduced) t += dt;
      const ease = 1 - Math.exp(-dt * 6);
      px += ((reduced ? 0 : mx) - px) * ease * .6; py += ((reduced ? 0 : my) - py) * ease * .6;
      wheel.rotation.z = W.phi * BETA / STEP;             // the ground turns with the countries

      const dist = (vh / 2) / (Math.tan(14 * D2R) * ppu), yc = (horizon - vh / 2) / ppu;
      camera.position.set(px * .9, yc - py * .5, dist);
      camera.lookAt(0, yc, 0);

      lands.forEach((l, i) => {
        // each country stands BETA apart, nearest copy first, so they loop for ever
        const off = ((((i - W.phi / STEP) % N) + N + N / 2) % N) - N / 2, a = off * BETA;
        l.holder.position.set(Math.sin(a) * R, Math.cos(a) * R, 0); l.holder.rotation.z = -a;
        l.holder.visible = Math.abs(off) < 3.6;             // further round is off screen
        const sel = i === W.sel;
        const goal = sel ? 1.18 : i === hoverI ? .98 : .84;
        const born = reduced || t > .25 + i * .07;
        l.s += ((born ? goal : 0) - l.s) * (reduced ? 1 : ease);
        l.lift += (((i === hoverI && !reduced) ? .16 : 0) - l.lift) * ease;
        l.body.scale.setScalar(Math.max(.001, l.s));
        l.body.position.y = l.lift + (sel && !reduced ? Math.sin(t * 2.2) * .025 : 0);
        l.model.rotation.y = sel && !reduced ? Math.sin(t * .55) * .3 + px * .35 : 0;
        l.rim.opacity = sel ? 1 : .45;
        const tk = Math.min(1, 84 / ppu); l.tag.position.y = -.3 * tk; l.tag.scale.set((sel ? 1.75 : 1.4) * tk, (sel ? .44 : .35) * tk, 1);
        if (l.move && !reduced && l.holder.visible) l.move(t);
      });

      // the plane leans into the spin; in flight it swoops towards you and rolls
      const k = W.flight ? W.flight.t : 0, swoop = Math.sin(Math.PI * k), shake = W.flight ? 0 : W.charge;
      const spin = Math.max(-1, Math.min(1, W.flight ? 0 : W.vel * .22));
      const x = planeX - swoop * (planeX - .6) + (reduced ? 0 : px * .35) + shake * Math.sin(t * 70) * .03 + shake * .18;
      const y = planeY + (reduced ? 0 : Math.sin(t * 1.7) * .07) - swoop * .55 + shake * Math.sin(t * 91) * .025;
      const z = .7 + swoop * 4.2;
      plane.position.set(x, y, z);
      plane.rotation.set(0, -swoop * .5, spin * .16 + shake * .2 + (W.flight ? Math.cos(Math.PI * k) * .28 * swoop : 0) + (reduced ? 0 : Math.sin(t * 1.7 + 1) * .03));
      const roll = k < .3 ? 0 : k > .75 ? 1 : (k - .3) / .45;
      craft.rotation.x = .22 + roll * roll * (3 - 2 * roll) * Math.PI * 2;
      craft.rotation.y = -.12;

      // the banner trails behind, rippling more towards its loose end
      cheer = Math.max(0, cheer - dt * 2);
      banner.position.set(x - .78 - BW / 2 * bannerScale, y - .02, z);
      banner.scale.setScalar(bannerScale * (1 + cheer * .05));
      const pos = bannerGeo.attributes.position;
      for (let v = 0; v < pos.count; v++) {
        const bx = flat[v * 3], by = flat[v * 3 + 1], loose = .25 + (BW / 2 - bx) / BW;
        const wave = reduced ? 0 : Math.sin(bx * 3.4 + t * (W.flight ? 16 : 6)) * loose;
        pos.setXYZ(v, bx, by + wave * .045, wave * .12);
      }
      pos.needsUpdate = true;
      const rp = ropeGeo.attributes.position, tail = x - .5, end = banner.position.x + BW / 2 * banner.scale.x - .02, half = BH * .34 * bannerScale;
      rp.setXYZ(0, tail, y, z); rp.setXYZ(1, end, y + half, z); rp.setXYZ(2, tail, y, z); rp.setXYZ(3, end, y - half, z); rp.needsUpdate = true;

      puffAt -= dt;
      if (W.flight && puffAt <= 0) { puffAt = .04; const p = puffs[puffNext++ % puffs.length]; p.life = 1; p.s.position.set(x - .35, y - .12, z - .1); }
      puffs.forEach(p => { p.life = Math.max(0, p.life - dt * 1.3); p.s.material.opacity = p.life * .5; p.s.scale.setScalar(.15 + (1 - p.life) * .7); p.s.position.x -= dt * 2.4; });

      if (party > 0) {
        party -= dt;
        bits.forEach((b, i) => {
          b.v.y -= dt * 6; b.v.multiplyScalar(1 - dt * 1.1); b.p.addScaledVector(b.v, dt); b.r.x += dt * 7; b.r.y += dt * 5;
          dummy.position.copy(b.p); dummy.rotation.copy(b.r); dummy.scale.setScalar(b.s * Math.min(1, Math.max(0, party))); dummy.updateMatrix(); confetti.setMatrixAt(i, dummy.matrix);
        });
        confetti.instanceMatrix.needsUpdate = true;
        if (party <= 0) confetti.visible = false;
      }

      clouds.forEach((c, i) => {
        const span = 36, drift = c.userData.x + t * .12 - W.phi * 3.2 * (1 + i % 3 * .2);
        c.position.x = ((drift + span / 2) % span + span) % span - span / 2;
        c.position.y = c.userData.y - Math.pow(c.position.x, 2) * .028;
      });
      stars.rotation.z = Math.sin(t * .03) * .04;
      stars.position.x = -px * .5 - Math.sin(W.phi) * 1.2;
      renderer.render(scene, camera);
    },
    dispose() {
      ac.abort(); ro.disconnect(); mo.disconnect();
      disposeTree(scene); dotTex.dispose(); bannerTex.dispose(); hitMat.dispose();
      const lost = renderer.getContext().isContextLost();
      renderer.dispose(); if (!lost) renderer.forceContextLoss();
    },
  };
  on(canvas, "webglcontextlost", e => { e.preventDefault(); onLost?.(); });
  const mo = new MutationObserver(() => { daylight(); view.draw(0); });
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ga-theme"] });
  document.fonts?.ready.then(() => { if (ac.signal.aborted) return; lands.forEach(relabel); if (bannerNow) drawBanner(bannerNow); dirty = true; });
  resize();
  daylight();
  return view;
}
