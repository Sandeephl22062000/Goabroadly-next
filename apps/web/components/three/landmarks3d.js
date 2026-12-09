// Low-poly landmarks for the /countries page: one small model per destination, built from boxes, cones and tubes.
// Used twice: standing on the spinning planet in the hero (worldScene.js) and on a plinth in each country card
// (dioramaScene.js). Each builder fills a group whose base sits at y = 0 and returns an optional per-frame animation.
// The first ten are ported from the landing page; Sweden and Dubai are new.
import * as THREE from "three";

const TAU = Math.PI * 2;

/** Shape helpers with a shared material cache. Everything they create hangs off the group passed in. */
export function createKit() {
  const mats = new Map();
  const mat = (color, extra) => {
    const key = color + JSON.stringify(extra || {});
    if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: .72, metalness: .05, ...extra }));
    return mats.get(key);
  };
  const glow = color => mat(color, { emissive: color, emissiveIntensity: .85 });
  const twoSided = (color, extra) => { const m = mat(color, extra).clone(); m.side = THREE.DoubleSide; return m; };
  const put = (g, geo, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, typeof m === "string" ? mat(m) : m); o.position.set(x, y, z); g.add(o); return o; };
  const box = (g, w, h, d, m, x = 0, y = 0, z = 0) => put(g, new THREE.BoxGeometry(w, h, d), m, x, y + h / 2, z);   // y is the base
  const cyl = (g, rt, rb, h, m, x = 0, y = 0, z = 0, n = 8) => put(g, new THREE.CylinderGeometry(rt, rb, h, n), m, x, y + h / 2, z);
  const cone = (g, r, h, m, x = 0, y = 0, z = 0, n = 6) => put(g, new THREE.ConeGeometry(r, h, n), m, x, y + h / 2, z);
  const ball = (g, r, m, x = 0, y = 0, z = 0, d = 1) => put(g, new THREE.IcosahedronGeometry(r, d), m, x, y, z);
  const group = (parent, x = 0, y = 0, z = 0) => { const g = new THREE.Group(); g.position.set(x, y, z); parent.add(g); return g; };
  const extrude = (g, shape, depth, m, x, y, z) => put(g, new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), m, x, y, z);
  const pine = (g, x, z, s = 1, c = "#1F7A5A") => {
    cyl(g, .03 * s, .04 * s, .16 * s, "#6B4A36", x, 0, z, 5);
    [[.2, .3, .12], [.16, .26, .3], [.11, .22, .46]].forEach(([r, h, y]) => cone(g, r * s, h * s, c, x, y * s, z, 7));
  };
  const palm = (g, x, z, s = 1) => {
    cyl(g, .025 * s, .045 * s, .55 * s, "#8A6243", x, 0, z, 5);
    for (let k = 0; k < 6; k++) {
      const a = k / 6 * TAU, f = cone(g, .055 * s, .34 * s, "#35B87A", 0, 0, 0, 4);
      f.position.set(x + Math.cos(a) * .13 * s, .55 * s, z + Math.sin(a) * .13 * s); f.rotation.set(Math.sin(a) * 1.75, 0, -Math.cos(a) * 1.75); f.scale.z = .35;
    }
  };
  // a tower face with lit windows
  const windows = (base, lit) => {
    const c = document.createElement("canvas"); c.width = 64; c.height = 128;
    const p = c.getContext("2d"); p.fillStyle = base; p.fillRect(0, 0, 64, 128);
    for (let y = 8; y < 120; y += 12) for (let x = 7; x < 56; x += 13) { p.fillStyle = Math.random() < .6 ? lit : "rgba(10,18,50,.55)"; p.fillRect(x, y, 7, 6); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.NearestFilter;
    return new THREE.MeshStandardMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: .42, roughness: .6 });
  };
  const glass = windows("#3A5BA8", "#FFE3A3"), glass2 = windows("#2C7F95", "#DFF9FF"), brick = windows("#D2A96E", "#FFEBB8");
  return { THREE, mat, glow, twoSided, put, box, cyl, cone, ball, group, extrude, pine, palm, glass, glass2, brick };
}

/** Frees every geometry, material and texture under an object. */
export function disposeTree(root) {
  root.traverse(o => {
    o.geometry?.dispose();
    [].concat(o.material || []).forEach(m => { m.map?.dispose(); m.emissiveMap?.dispose(); m.dispose(); });
  });
}

/** Models taller than the rest, scaled down a touch so they line up with their neighbours. */
export const TALL = new Set(["uk", "canada", "france", "dubai"]);

/** A soft ribbon of light (Sweden's northern lights) with a gradient that fades at both ends. */
function auroraTexture() {
  const c = document.createElement("canvas"); c.width = 256; c.height = 64;
  const g = c.getContext("2d"), v = g.createLinearGradient(0, 0, 0, 64);
  v.addColorStop(0, "rgba(155,92,246,0)"); v.addColorStop(.35, "rgba(110,231,249,.55)"); v.addColorStop(.8, "rgba(92,242,176,.95)"); v.addColorStop(1, "rgba(92,242,176,0)");
  g.fillStyle = v; g.fillRect(0, 0, 256, 64);
  const h = g.createLinearGradient(0, 0, 256, 0);
  h.addColorStop(0, "rgba(0,0,0,0)"); h.addColorStop(.2, "#000"); h.addColorStop(.8, "#000"); h.addColorStop(1, "rgba(0,0,0,0)");
  g.globalCompositeOperation = "destination-in"; g.fillStyle = h; g.fillRect(0, 0, 256, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/* ── one builder per destination, keyed by the slug in lib/site.js ── */
export const LANDMARKS = {
  uk(g, { THREE, box, cyl, cone, put, group, mat, glow, brick }) {                    // Big Ben and a red bus
    box(g, .46, 1.55, .46, brick, 0, 0, 0);
    box(g, .6, .5, .6, "#E3C185", 0, 1.55, 0);
    put(g, new THREE.CircleGeometry(.2, 28), mat("#F4E3B4", { emissive: "#F4E3B4", emissiveIntensity: .45 }), 0, 1.8, .305);
    put(g, new THREE.TorusGeometry(.2, .022, 6, 28), "#3F6485", 0, 1.8, .31);
    for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; box(g, .018, .018, .01, "#17224A", Math.sin(a) * .155, 1.791 + Math.cos(a) * .155, .312); }
    const hand = (len, w) => { const h = group(g, 0, 1.8, .315); box(h, w, len, .01, "#17224A", 0, 0, 0); return h; };
    const hr = hand(.11, .03), mn = hand(.16, .02);
    cone(g, .43, .55, "#3F6485", 0, 2.05, 0, 4).rotation.y = Math.PI / 4;
    cyl(g, .012, .02, .28, "#FFD46B", 0, 2.58, 0);
    box(g, .78, .55, .5, brick, -.66, 0, -.12);
    [-.96, -.66, -.36].forEach(x => cone(g, .07, .26, "#3F6485", x, .55, -.12, 4));
    const bus = group(g, .72, 0, .42);
    box(bus, .62, .4, .3, "#E0383E", 0, .08, 0);
    box(bus, .56, .09, .31, glow("#FFE9B0"), 0, .34, 0); box(bus, .56, .09, .31, glow("#BDEBFF"), 0, .17, 0);
    [-.2, .2].forEach(x => put(bus, new THREE.CylinderGeometry(.075, .075, .34, 10), "#11162E", x, .08, 0).rotation.x = Math.PI / 2);
    mn.rotation.z = -1.05; hr.rotation.z = 1.05;
    return t => { mn.rotation.z = -1.05 - t * .5; hr.rotation.z = 1.05 - t * .04; bus.position.x = .72 + Math.sin(t * .9) * .12; };
  },

  canada(g, { THREE, cyl, ball, extrude, pine, glow, glass2 }) {                       // CN Tower, pines and a turning maple leaf
    cyl(g, .07, .2, 1.65, "#D5DCEF", 0, 0, 0, 6);
    cyl(g, .3, .2, .16, "#B9C4E4", 0, 1.45, 0, 16); cyl(g, .25, .3, .13, glass2, 0, 1.61, 0, 16); cyl(g, .12, .25, .1, "#D5DCEF", 0, 1.74, 0, 16);
    cyl(g, .045, .06, .3, "#D5DCEF", 0, 1.84, 0); cyl(g, .012, .028, .55, "#E0383E", 0, 2.14, 0);
    const beacon = ball(g, .035, glow("#FF5A4F"), 0, 2.72, 0);
    [[-.78, .1, 1.25], [-.5, .4, .85], [.62, .28, 1.1], [.9, -.1, .8], [-.95, -.2, .8], [.42, -.4, 1]].forEach(([x, z, s]) => pine(g, x, z, s));
    const leaf = new THREE.Shape();
    [[50, 8], [58, 26], [69, 20], [65, 44], [80, 36], [76, 50], [90, 54], [68, 68], [72, 78], [53, 74], [54, 94], [46, 94], [47, 74], [28, 78], [32, 68], [10, 54], [24, 50], [20, 36], [35, 44], [31, 20], [42, 26]]
      .forEach(([x, y], i) => leaf[i ? "lineTo" : "moveTo"]((x - 50) / 150, (50 - y) / 150));
    const l = extrude(g, leaf, .05, glow("#E8434F"), .66, 1.45, 0);
    return t => { l.rotation.y = Math.sin(t * 1.1) * .75; l.position.y = 1.45 + Math.sin(t * 1.6) * .07; beacon.visible = Math.sin(t * 5) > -.3; };
  },

  australia(g, { THREE, box, cyl, cone, group, extrude, mat, twoSided }) {              // Sydney Opera House and a sailing boat
    cyl(g, 1.02, 1.02, .06, mat("#1C8FB0", { roughness: .25, metalness: .3 }), 0, .005, 0, 24);
    box(g, 1.55, .17, .72, "#C99C75", -.05, .04, 0);
    const sail = (x, s, flip, z) => {
      const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(.04 * s, .78 * s, .62 * s, 1.1 * s); sh.quadraticCurveTo(.56 * s, .5 * s, .56 * s, 0); sh.closePath();
      const m = extrude(g, sh, .26 * s, "#F4F2EC", x, .21, z - .13 * s);
      if (flip) { m.scale.x = -1; m.material = twoSided("#E7E6E0", { flatShading: false }); }
      return m;
    };
    sail(-.72, 1.18, false, .02); sail(-.36, 1.0, false, .1); sail(0, .78, false, .16); sail(.72, .9, true, -.08);
    const boat = group(g, .6, .06, .66);
    box(boat, .3, .08, .12, "#E0383E", 0, 0, 0); const jib = cone(boat, .13, .34, "#FFFFFF", 0, .09, 0, 3); jib.scale.z = .15;
    return t => { boat.position.x = Math.sin(t * .5) * .62; boat.rotation.z = Math.sin(t * 2) * .07; };
  },

  usa(g, { box, cyl, cone, ball, glow, glass, glass2 }) {                              // Statue of Liberty and Manhattan
    box(g, .66, .22, .66, "#B7A489", -.12, 0, .1); box(g, .46, .46, .46, "#CBB99C", -.12, .22, .1);
    const green = "#6FD0B4";
    cyl(g, .12, .24, .78, green, -.12, .68, .1, 7);
    ball(g, .12, green, -.12, 1.58, .1);
    for (let k = 0; k < 7; k++) { const a = -1.2 + k * .4; const s = cone(g, .022, .17, green, 0, 0, 0, 4); s.position.set(-.12 + Math.sin(a) * .16, 1.62 + Math.cos(a) * .16, .1); s.rotation.z = -a; }
    const arm = cyl(g, .04, .055, .55, green, 0, 0, 0); arm.position.set(.07, 1.6, .1); arm.rotation.z = -.36;
    cyl(g, .07, .035, .12, "#FFD46B", .17, 1.84, .1);
    const flame = cone(g, .07, .2, glow("#FFB04A"), .17, 1.96, .1, 5);
    box(g, .13, .22, .05, green, -.32, 1.1, .2).rotation.z = .35;
    box(g, .34, 1.35, .3, glass, -.82, 0, -.35); box(g, .28, 1.0, .28, glass2, .55, 0, -.3); box(g, .26, 1.7, .26, glass, .9, 0, -.45); box(g, .3, .7, .3, glass2, -.5, 0, -.55);
    cyl(g, .01, .02, .3, "#D5DCEF", .9, 1.7, -.45);
    return t => { flame.scale.set(1, 1 + Math.sin(t * 9) * .18, 1); };
  },

  germany(g, { THREE, box, cyl, cone, ball, put, group, mat, glow, pine }) {            // Brandenburg Gate and its quadriga
    const stone = "#E8CF9C";
    box(g, 1.7, .08, .6, "#BFA574", 0, 0, 0);
    for (let k = 0; k < 6; k++) { const x = -.7 + k * .28; [-.17, .17].forEach(z => cyl(g, .055, .065, .9, stone, x, .08, z, 10)); }
    box(g, 1.7, .22, .56, stone, 0, .98, 0); box(g, 1.78, .06, .62, "#D6B87E", 0, 1.2, 0); box(g, .8, .22, .4, stone, 0, 1.26, 0);
    const q = group(g, 0, 1.48, 0), bronze = mat("#5FBFA0", { metalness: .4, roughness: .4 });
    box(q, .52, .05, .24, bronze, 0, 0, 0);
    [-.18, -.06, .06, .18].forEach(x => { box(q, .06, .12, .17, bronze, x, .09, .03); box(q, .05, .13, .06, bronze, x, .17, .12); });
    box(q, .06, .28, .06, bronze, 0, .07, -.07); ball(q, .05, bronze, 0, .4, -.07); cyl(q, .009, .009, .34, bronze, .09, .14, -.07);
    put(q, new THREE.TorusGeometry(.06, .012, 6, 16), glow("#FFD46B"), .09, .52, -.07);
    [-1.02, 1.02].forEach(x => { box(g, .3, .62, .44, stone, x, 0, 0); cone(g, .27, .24, "#B9633F", x, .62, 0, 4).rotation.y = Math.PI / 4; });
    pine(g, -1.0, .45, .75); pine(g, 1.0, .45, .75);
  },

  ireland(g, { THREE, box, cyl, cone, ball, put, group, glow }) {                       // round tower, high cross and hopping sheep
    const hill = ball(g, .92, "#2FA86A", 0, -.02, -.1, 2); hill.scale.set(1.15, .3, .8);
    cyl(g, .19, .25, 1.45, "#B4BDCD", -.35, .18, -.15, 10); cone(g, .25, .4, "#7D879C", -.35, 1.63, -.15, 10);
    [.7, 1.05, 1.4].forEach((y, k) => box(g, .07, .12, .03, glow("#FFE3A3"), -.35 + (k % 2 ? .06 : -.03), y, .06));
    const x = .42, stone = "#C9D0DE";
    box(g, .13, .95, .1, stone, x, .2, .12); box(g, .46, .13, .1, stone, x, .82, .12);
    put(g, new THREE.TorusGeometry(.17, .035, 6, 20), stone, x, .885, .12);
    const sheep = [[.0, .45, .24], [.72, .35, .14], [-.72, .35, .18]].map(([sx, sz, sy]) => {
      const s = group(g, sx, sy, sz); ball(s, .11, "#F4F6FF", 0, .08, 0).scale.set(1.3, 1, 1); ball(s, .055, "#1B2140", .15, .12, 0);
      [-.07, .07].forEach(lx => box(s, .025, .09, .025, "#1B2140", lx, -.06, 0)); return s;
    });
    return t => sheep.forEach((s, k) => { s.position.y = [.24, .14, .18][k] + Math.max(0, Math.sin(t * 2.4 + k * 2)) * .07; });
  },

  "new-zealand"(g, { THREE, box, cyl, cone, ball, put, group, mat, pine }) {             // snowy peaks, a lake and a hot-air balloon
    const peak = (x, z, r, h) => {
      cone(g, r, h, "#5C7396", x, 0, z, 6);
      cone(g, r * .4, h * .4, "#F2F7FF", x, h * .6, z, 6).scale.set(1.03, 1, 1.03);
    };
    peak(-.15, -.35, .72, 1.85); peak(-.72, -.05, .52, 1.15); peak(.58, -.15, .6, 1.4);
    cyl(g, .55, .55, .05, mat("#2BA9C4", { roughness: .2, metalness: .35 }), .12, .01, .55, 20);
    pine(g, -.75, .5, .8); pine(g, -.5, .66, .6); pine(g, .85, .4, .75); pine(g, 1.02, .15, .6);
    const air = group(g, .72, 1.75, .25);
    ball(air, .2, "#FF8A3D", 0, .1, 0, 2).scale.y = 1.15; put(air, new THREE.TorusGeometry(.2, .018, 6, 22), "#FFF1D6", 0, .1, 0).rotation.x = Math.PI / 2;
    box(air, .09, .07, .09, "#8A5A34", 0, -.3, 0); [-.04, .04].forEach(x => box(air, .006, .17, .006, "#D5DCEF", x, -.23, 0));
    return t => { air.position.y = 1.75 + Math.sin(t * .9) * .14; air.position.x = .72 + Math.sin(t * .4) * .12; };
  },

  france(g, { THREE, box, cyl, ball, put, mat, glow, pine }) {                          // Eiffel Tower with sparkling lights
    const iron = mat("#E0B36A", { metalness: .35, roughness: .45, emissive: "#8A5A14", emissiveIntensity: .45 });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([sx, sz]) => {
      const path = new THREE.CatmullRomCurve3([[.62, 0], [.35, .55], [.2, 1.05], [.1, 1.6], [.045, 2.3]].map(([r, y]) => new THREE.Vector3(sx * r, y, sz * r)));
      put(g, new THREE.TubeGeometry(path, 24, .038, 5), iron);
    });
    box(g, .92, .08, .92, iron, 0, .5, 0); box(g, .52, .07, .52, iron, 0, 1.05, 0); box(g, .24, .06, .24, iron, 0, 1.75, 0);
    box(g, .13, .16, .13, glow("#FFE3A3"), 0, 2.26, 0); cyl(g, .008, .016, .34, iron, 0, 2.42, 0);
    const lace = [];
    [[.08, .55, .5, .35], [.55, .35, 1.05, .2], [1.1, .2, 1.75, .09]].forEach(([y0, r0, y1, r1]) =>
      [1, -1].forEach(s => lace.push(-r0, y0, s * r0, r1, y1, s * r1, r0, y0, s * r0, -r1, y1, s * r1, s * r0, y0, -r0, s * r1, y1, r1, s * r0, y0, r0, s * r1, y1, -r1)));
    const lg = new THREE.BufferGeometry(); lg.setAttribute("position", new THREE.Float32BufferAttribute(lace, 3));
    g.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: 0xFFD992, transparent: true, opacity: .55 })));
    [.43, -.43].forEach(z => put(g, new THREE.TorusGeometry(.33, .028, 6, 20, Math.PI), iron, 0, .08, z));
    const sparks = Array.from({ length: 12 }, () => ball(g, .022, glow("#FFFFFF"), 0, 0, 0, 0));
    [-.85, .85].forEach(x => { pine(g, x, .35, .7, "#3C9B66"); pine(g, x * 1.18, -.15, .55, "#3C9B66"); });
    return t => sparks.forEach((s, k) => {
      const n = Math.floor(t * 6 + k * 1.7), y = (n * .377 + k * .21) % 1 * 2.1, r = Math.max(.07, .55 - y * .34);
      s.position.set(Math.sin(n * 12.9 + k) * r, y, Math.abs(Math.cos(n * 7.3 + k)) * r); s.visible = (n + k) % 3 > 0;
    });
  },

  netherlands(g, { box, cyl, cone, ball, group, glow }) {                               // windmill and tulip rows
    cyl(g, .27, .45, 1.15, "#C4603F", -.1, 0, -.1, 8);
    cyl(g, .31, .31, .06, "#F2E8D5", -.1, 1.13, -.1, 8); cone(g, .36, .42, "#3A2F4E", -.1, 1.19, -.1, 8);
    box(g, .16, .27, .06, "#5A3622", -.1, 0, .31); [.55, .85].forEach(y => box(g, .1, .12, .05, glow("#FFE3A3"), -.1, y, .27 - (y - .5) * .1));
    const hub = group(g, -.1, 1.27, .34);
    for (let k = 0; k < 4; k++) {
      const arm = group(hub); arm.rotation.z = k * Math.PI / 2;
      box(arm, .035, .95, .03, "#6B4A36", 0, 0, 0);
      box(arm, .2, .66, .015, "#FFF4E0", .115, .26, 0);
      [.36, .52, .68, .84].forEach(y => box(arm, .2, .014, .025, "#8C6A4F", .115, y, 0));
    }
    ball(hub, .06, "#3A2F4E", 0, 0, .02);
    const hues = ["#FF4F5E", "#FFC93C", "#FF86C8", "#FF8A3D"];
    for (let r = 0; r < 3; r++) for (let k = 0; k < 9; k++) {
      const x = -.95 + k * .235 + (r % 2) * .1, z = .5 + r * .19;
      cyl(g, .009, .009, .15, "#2F9C5C", x, 0, z, 4); ball(g, .05, hues[(r + k) % 4], x, .18, z, 0).scale.y = 1.35;
    }
    return t => { hub.rotation.z = -t * .9; };
  },

  singapore(g, { THREE, box, cone, ball, put, group, glow, palm, glass, glass2 }) {      // skyline and the Singapore Flyer
    box(g, .26, 1.9, .26, glass2, -.55, 0, -.3); box(g, .24, 1.45, .24, glass, -.22, 0, -.45); box(g, .3, 1.15, .26, glass2, -.86, 0, -.15);
    cone(g, .19, .22, "#D5DCEF", -.55, 1.9, -.3, 4).rotation.y = Math.PI / 4;
    const wheel = group(g, .52, .95, .05);
    put(wheel, new THREE.TorusGeometry(.68, .025, 6, 40), "#E9EEFF");
    const cabins = Array.from({ length: 12 }, (_, k) => {
      const a = k / 12 * TAU;
      const spoke = box(wheel, .008, .68, .008, "#AAB6DA", 0, 0, 0); spoke.position.set(Math.cos(a) * .34, Math.sin(a) * .34, 0); spoke.rotation.z = a - Math.PI / 2;
      return ball(wheel, .062, glow(["#6EE7F9", "#FF8A3D"][k % 2]), Math.cos(a) * .68, Math.sin(a) * .68, 0, 0);
    });
    ball(wheel, .07, "#E9EEFF");
    [-.22, .22].forEach(x => { const leg = box(g, .05, 1.0, .05, "#C6CEE8", .52 + x / 2, 0, -.06); leg.rotation.z = x; });
    [[-.9, .45], [.02, .5], [1.1, .4]].forEach(([x, z]) => palm(g, x, z));
    return t => { wheel.rotation.z = t * .22; cabins.forEach(c => c.rotation.z = -wheel.rotation.z); };
  },

  sweden(g, { THREE, box, cyl, cone, ball, put, group, glow, pine }) {                   // Stockholm City Hall, a red cottage and the northern lights
    const red = "#B24A35", copper = "#5FBFA0", stone = "#D9C089", lit = glow("#FFE3A3"), white = "#F4F1E8";
    box(g, 1.0, .52, .5, red, -.38, 0, -.3);                                              // the long hall
    box(g, 1.04, .05, .54, stone, -.38, .52, -.3);
    [-.74, -.56, -.38, -.2, -.02].forEach(x => box(g, .07, .17, .02, lit, x, .2, -.04));
    const tx = .36, tz = -.3;                                                             // the corner tower
    box(g, .36, 1.45, .36, red, tx, 0, tz);
    [.55, .9, 1.22].forEach(y => box(g, .07, .14, .02, lit, tx, y, tz + .181));
    box(g, .42, .07, .42, stone, tx, 1.45, tz);
    cyl(g, .13, .16, .24, copper, tx, 1.52, tz, 8);
    cone(g, .14, .3, copper, tx, 1.76, tz, 8);
    cyl(g, .01, .016, .16, "#FFD46B", tx, 2.06, tz, 6);
    const crowns = group(g, tx, 2.3, tz), gold = glow("#FFD46B");                         // the three crowns
    [[-.07, 0], [.07, 0], [0, .12]].forEach(([x, y]) => put(crowns, new THREE.TorusGeometry(.042, .013, 6, 14), gold, x, y, 0));
    const cot = group(g, -.5, 0, .45); cot.rotation.y = .25;                              // falu-red cottage with white trim
    box(cot, .5, .28, .32, "#A8322B");
    const tri = new THREE.Shape(); tri.moveTo(-.2, 0); tri.lineTo(.2, 0); tri.lineTo(0, .2); tri.closePath();
    put(cot, new THREE.ExtrudeGeometry(tri, { depth: .56, bevelEnabled: false }), "#2E3344", -.28, .28, 0).rotation.y = Math.PI / 2;
    box(cot, .08, .16, .02, white, 0, 0, .165);
    [-.15, .15].forEach(x => box(cot, .08, .08, .02, lit, x, .12, .165));
    [-.25, .25].forEach(x => [-.16, .16].forEach(z => box(cot, .025, .28, .025, white, x, 0, z)));
    const birch = (x, z, s = 1) => { cyl(g, .022 * s, .03 * s, .5 * s, "#EDEBE4", x, 0, z, 5); ball(g, .17 * s, "#7DBA5A", x, .58 * s, z, 1).scale.y = 1.25; };
    birch(.95, .25); birch(.12, .6, .8); pine(g, -1.0, -.15, .8, "#2E7D5B");
    const geo = new THREE.PlaneGeometry(2.3, .62, 36, 1), flat = geo.attributes.position.array.slice();
    const aurora = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: auroraTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    aurora.position.set(-.1, 1.95, -.85); aurora.rotation.x = -.12; g.add(aurora);
    return t => {
      const p = geo.attributes.position;
      for (let v = 0; v < p.count; v++) {
        const x = flat[v * 3], y = flat[v * 3 + 1];
        p.setXYZ(v, x, y + Math.sin(x * 3.1 - t * .9) * .05, Math.sin(x * 2.2 + t * 1.2) * .18);
      }
      p.needsUpdate = true;
      aurora.material.opacity = .78 + Math.sin(t * .7) * .18;
      crowns.rotation.y = Math.sin(t * .8) * .45;
    };
  },

  dubai(g, { THREE, box, cyl, ball, group, extrude, mat, glow, twoSided, palm, glass2 }) { // Burj Khalifa, dunes and a dhow
    const dune = (x, z, r, sx, sy) => ball(g, r, "#E2B979", x, -.04, z, 1).scale.set(sx, sy, 1);
    dune(-.72, -.5, .55, 1.3, .38); dune(.82, -.55, .48, 1.2, .32);
    cyl(g, .5, .5, .05, mat("#2BA9C4", { roughness: .2, metalness: .35 }), .42, .005, .5, 20);
    const X = -.2, Z = -.2;
    let y = 0;
    [[.27, .42], [.22, .36], [.18, .32], [.145, .28], [.115, .24], [.088, .2], [.064, .17], [.045, .14]].forEach(([r, h], i) => {
      cyl(g, r * .9, r, h, glass2, X, y, Z, 6).rotation.y = i * .26; y += h;
    });
    cyl(g, .006, .03, .5, "#D5DCEF", X, y, Z, 6);
    const beacon = ball(g, .028, glow("#FF5A4F"), X, y + .52, Z);
    const dhow = group(g, .42, .05, .5);
    box(dhow, .34, .07, .11, "#8A5A34", 0, 0, 0);
    cyl(dhow, .008, .01, .34, "#6B4A36", .02, .07, 0, 4);
    const sail = new THREE.Shape(); sail.moveTo(-.12, 0); sail.lineTo(.15, 0); sail.lineTo(.02, .3); sail.closePath();
    extrude(dhow, sail, .006, twoSided("#FFF4E0"), 0, .11, 0);
    palm(g, 1.02, -.05, .9); palm(g, -.82, .48, .85);
    return t => {
      dhow.position.x = .42 + Math.sin(t * .45) * .22; dhow.position.y = .05 + Math.sin(t * 1.7) * .01; dhow.rotation.z = Math.sin(t * 2) * .06;
      beacon.visible = Math.sin(t * 5) > -.3;
    };
  },
};
