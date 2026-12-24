// The /countries cards in WebGL: each card shows its country's landmark (components/three/landmarks3d.js) as a small
// diorama on a plinth. One renderer draws them all: for every card on screen it renders that diorama off-screen and
// copies the pixels into the card's own 2D canvas, so the 3D sits inside the card and moves with its reveal and tilt.
// The models grow out of their plinth when the card scrolls in, turn to follow the pointer, pulse their rim on hover,
// and can be dragged round with a flick. Built on demand by CountryDioramas.jsx.
import * as THREE from "three";
import { createKit, LANDMARKS, TALL, disposeTree } from "./landmarks3d";
import { gateStage } from "./stageGate";
import { maxPixelRatio } from "@/hooks/useSceneMode";

const clamp01 = v => Math.min(1, Math.max(0, v));
const easeBack = k => (k <= 0 ? 0 : 1 + 2.70158 * Math.pow(k - 1, 3) + 1.70158 * Math.pow(k - 1, 2));
const FOV = 30, ELEV = 15 * Math.PI / 180;

/** slots: [{ el: <canvas>, slug, ink, card: <article>, view: the element that takes drags }] */
export function createDioramas({ slots, host, reduced, onLost, onShown }) {
  const isLight = () => document.documentElement.dataset.gaTheme === "light";
  const DPR = maxPixelRatio();
  const ac = new AbortController(), on = (t, ev, fn, o = {}) => t.addEventListener(ev, fn, { ...o, signal: ac.signal });

  const gl = document.createElement("canvas");
  // preserveDrawingBuffer: the picture must still be there when it is copied into a card's canvas; without it some
  // phone browsers (Safari above all) clear it first, and the cards came out blank
  const renderer = new THREE.WebGLRenderer({ canvas: gl, antialias: true, alpha: true, powerPreference: "high-performance", preserveDrawingBuffer: true });
  renderer.setPixelRatio(1); renderer.setClearColor(0x000000, 0);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(FOV, 4 / 3, .1, 80);
  const sky = new THREE.HemisphereLight(0xcfe0ff, 0x243066, 1.6); scene.add(sky);
  const sun = new THREE.DirectionalLight(0xfff0dc, 2.2); sun.position.set(-6, 7, 9); scene.add(sun);
  const rimLight = new THREE.DirectionalLight(0x6ee7f9, 1.1); rimLight.position.set(8, 3, -3); scene.add(rimLight);
  const spot = new THREE.PointLight(0x2f6bff, 10, 8, 1.8); spot.position.set(0, 2.6, 2.6); scene.add(spot);

  const K = createKit(), plinth = K.mat("#182C6E");
  const box = new THREE.Box3();
  const list = slots.map((s, i) => {
    const root = new THREE.Group(); root.visible = false; scene.add(root);
    const body = K.group(root), model = K.group(body, 0, .12, 0);
    K.cyl(body, 1.14, 1.26, .16, plinth, 0, -.04, 0, 32);
    const rim = new THREE.MeshBasicMaterial({ color: s.ink, transparent: true, opacity: .55 });
    K.put(body, new THREE.TorusGeometry(1.17, .028, 8, 64), rim, 0, .12, 0).rotation.x = Math.PI / 2;
    const pulseMat = new THREE.MeshBasicMaterial({ color: s.ink, transparent: true, opacity: 0, depthWrite: false });
    const pulse = K.put(body, new THREE.TorusGeometry(1.17, .022, 6, 64), pulseMat, 0, .1, 0); pulse.rotation.x = Math.PI / 2;
    const move = LANDMARKS[s.slug]?.(model, K) || null;
    const scale = TALL.has(s.slug) ? .91 : 1; model.scale.setScalar(scale);
    box.setFromObject(model);
    return {
      ...s, i, root, body, model, rim, pulse, move, scale, top: Math.max(1.4, box.max.y),
      ctx: s.el.getContext("2d"), w: 0, h: 0, seen: false, born: -1, hot: 0, heat: 0, px: 0, yaw: 0, spin: 0, base: 0, ring: 1, drag: null, dirty: true,
    };
  });

  /* ── sizes and visibility ── */
  const ro = new ResizeObserver(es => es.forEach(e => {
    const it = list.find(d => d.el === e.target); if (!it) return;
    it.w = Math.max(1, Math.round(e.contentRect.width * DPR)); it.h = Math.max(1, Math.round(e.contentRect.height * DPR));
    it.el.width = it.w; it.el.height = it.h; it.dirty = true;
    kick();
  }));
  const io = new IntersectionObserver(es => es.forEach(e => {
    const it = list.find(d => d.el === e.target); if (it) { it.seen = e.isIntersecting; it.dirty = true; }
    kick();
  }), { rootMargin: "120px 0px" });
  list.forEach(it => { ro.observe(it.el); io.observe(it.el); });

  /* ── pointer: hover turns the model towards you, drag spins it ── */
  list.forEach(it => {
    on(it.card, "pointerenter", e => { if (e.pointerType === "mouse" && !reduced) { it.hot = 1; it.ring = 0; kick(); } });
    on(it.card, "pointerleave", () => { it.hot = 0; kick(); });
    on(it.card, "pointermove", e => { const r = it.view.getBoundingClientRect(); it.px = Math.max(-1, Math.min(1, ((e.clientX - r.left) / r.width) * 2 - 1)); });
    on(it.view, "pointerdown", e => {
      if (e.button) return;
      it.drag = { x: e.clientX, t: performance.now(), v: 0 }; it.spin = 0; it.view.setPointerCapture(e.pointerId); it.view.classList.add("drag");
    });
    on(it.view, "pointermove", e => {
      const d = it.drag; if (!d) return;
      const now = performance.now(), turn = (e.clientX - d.x) * .012;
      it.yaw += turn; d.v = d.v * .5 + turn / Math.max(.008, (now - d.t) / 1000) * .5; d.x = e.clientX; d.t = now; it.dirty = true; kick();
    });
    const end = () => { const d = it.drag; if (!d) return; it.drag = null; it.view.classList.remove("drag"); it.spin = performance.now() - d.t > 90 ? 0 : Math.max(-14, Math.min(14, d.v)); };
    on(it.view, "pointerup", end); on(it.view, "pointercancel", end);
  });

  /* ── day or night ── */
  function daylight() {
    const day = isLight();
    sky.color.set(day ? 0xffffff : 0xcfe0ff); sky.groundColor.set(day ? 0x9db8e8 : 0x243066); sky.intensity = day ? 2 : 1.6;
    rimLight.intensity = day ? .35 : 1.1;
    plinth.color.set(day ? "#F4F8FF" : "#182C6E");
    list.forEach(it => { it.dirty = true; });
    kick();
  }
  const mo = new MutationObserver(daylight);
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-ga-theme"] });

  /* ── drawing ── */
  let t = 0, running = false, last = 0, pending = 0;
  const v3 = new THREE.Vector3();
  function render(it) {
    if (gl.width !== it.w || gl.height !== it.h) renderer.setSize(it.w, it.h, false);
    const aspect = it.w / it.h, tan = Math.tan(FOV / 2 * Math.PI / 180);
    const lo = -.25, hi = it.top + .3, ty = (lo + hi) / 2;                 // frame the plinth and the model's top
    const d = Math.max((hi - lo) / 2 / tan, 1.45 / (tan * aspect)) * 1.1 + 1.1;
    camera.aspect = aspect; camera.position.set(0, ty + Math.sin(ELEV) * d, Math.cos(ELEV) * d); camera.lookAt(v3.set(0, ty - .08, 0)); camera.updateProjectionMatrix();
    spot.color.set(it.ink); spot.intensity = isLight() ? 4 : 10;
    it.root.visible = true; renderer.render(scene, camera); it.root.visible = false;
    it.ctx.clearRect(0, 0, it.w, it.h); it.ctx.drawImage(gl, 0, 0, it.w, it.h, 0, 0, it.w, it.h);
    it.dirty = false;
    if (verified === false) check(it);
  }
  // the cards switch from their postcard drawings to the 3D only once a copy has really put pixels in a card (the
  // plinth is always in the picture); if the first few copies come out empty, the postcards stay
  let verified = false, blanks = 0;
  function check(it) {
    const px = it.ctx.getImageData(0, 0, it.w, it.h).data;
    for (let i = 3; i < px.length; i += 4 * 37) if (px[i] > 8) { verified = true; onShown?.(); return; }
    if (++blanks >= 3) { verified = null; onLost?.(); }
  }
  function step(it, dt) {
    if (it.born < 0) it.born = t;
    const ease = 1 - Math.exp(-dt * 7);
    const grow = reduced ? 1 : easeBack(clamp01((t - it.born - .3 - (it.i % 4) * .08) / .9));
    it.heat += (it.hot - it.heat) * ease;
    if (!it.drag && !reduced) { it.spin *= Math.exp(-dt * 2.4); it.yaw += it.spin * dt; }
    const idle = reduced ? 0 : Math.sin(t * .45 + it.i * 1.7) * .38;
    it.base += (idle * (1 - it.heat) + it.px * .7 * it.heat - it.base) * ease;
    it.model.rotation.y = it.base + it.yaw;
    it.model.scale.setScalar(it.scale * Math.max(.001, grow));
    it.body.position.y = it.heat * .14 + (reduced ? 0 : Math.sin(t * 1.6 + it.i) * .03);
    it.rim.opacity = .55 + it.heat * .45;
    it.ring = Math.min(1, it.ring + dt * 1.1);                              // the hover pulse runs out and fades
    it.pulse.scale.setScalar(1 + it.ring * .32); it.pulse.material.opacity = (1 - it.ring) * .85;
    if (it.move && !reduced) it.move(t + it.i * 3.7);
  }
  const shown = it => reduced || it.card.classList.contains("shown");
  function frame(dt) {
    t += dt;
    list.forEach(it => { if (it.seen && it.w && shown(it)) { step(it, dt); render(it); } });
  }
  function still() {                                                        // reduced motion: draw what changed, once
    pending = 0;
    list.forEach(it => { if (it.seen && it.w && it.dirty) { step(it, 0); render(it); } });
  }
  function kick() {
    if (ac.signal.aborted) return;
    if (reduced) { if (!pending) pending = requestAnimationFrame(still); return; }
    const want = gateOn && list.some(it => it.seen);
    if (want === running) return;
    running = want; last = performance.now();
    renderer.setAnimationLoop(want ? now => { const dt = Math.min(.1, (now - last) / 1000 || 0); last = now; frame(dt); } : null);
  }
  // one WebGL scene draws at a time on a page: the grid runs while it is the stage most in view (and the tab is visible)
  let gateOn = false;
  const release = reduced ? () => {} : gateStage(host, v => { gateOn = v; kick(); });
  on(gl, "webglcontextlost", e => { e.preventDefault(); onLost?.(); });
  daylight();

  return {
    dispose() {
      ac.abort(); release(); ro.disconnect(); io.disconnect(); mo.disconnect(); cancelAnimationFrame(pending);
      renderer.setAnimationLoop(null);
      list.forEach(it => it.ctx.clearRect(0, 0, it.el.width, it.el.height));
      disposeTree(scene);
      const lost = renderer.getContext().isContextLost();
      renderer.dispose(); if (!lost) renderer.forceContextLoss();
    },
  };
}
