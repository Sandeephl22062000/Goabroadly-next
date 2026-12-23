// The /free-assessment hero in WebGL: the GoAbroadly check-in desk. A split-flap departures board clatters through our
// destinations; in front of it the consultation pass carries the next one, and a rubber stamp marks it FREE each time.
// To the left a desk calendar, to the right an alarm clock, with a paper plane looping round the board. The scene reads
// the booking form as you fill it in: your name goes on the pass, the calendar flips to your date and the clock's hands
// sweep to your slot (until then they show the earliest date and step through the slots). Hover the pass, calendar or
// clock for its name, click to jump to its field. Built on demand by CheckInDesk.jsx.
import * as THREE from "three";
import { TAU, clamp01, easeIO, easeBack, canvas2d, roundedBox, roundedRect, texture, radialTexture, glowStops, discStops, fitView, runLoop, makeStage } from "./kit";

const CYCLE = 4.2;                          // seconds per destination
const CH = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789-:.&";
const AC = 8, AR = Math.ceil(CH.length / AC), CPX = 64, CPY = 88;   // the flap atlas: columns, rows, one glyph's pixels
const COLS = 14, ROWS = 3, FW = .15, FH = .22, FLIP = .085;         // board cells, a flap's size, seconds per flip
const BOARD_AT = new THREE.Vector3(0, 1.72, -.35);
const PASS_W = 1.5, PASS_H = .64;
const TRAIL = 44;
const PAL = light => light
  ? { floor: "#2F6BFF", floorK: .16, ring: "#1F4FD8", ringK: .45, add: false, dust: false, trail: .8 }
  : { floor: "#2F6BFF", floorK: .3, ring: "#6EE7F9", ringK: .55, add: true, dust: true, trail: .95 };
const fontVar = (name, fallback) => getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
const span = (c, a, b) => clamp01((c - a) / (b - a));
const fmtDate = d => d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const slotMins = t => { const m = /^(\d+):(\d+)\s*(AM|PM)$/i.exec(t || ""); if (!m) return null; return ((+m[1] % 12) + (m[3].toUpperCase() === "PM" ? 12 : 0)) * 60 + +m[2]; };

/* ── artwork ── */
function drawAtlas(HEAD) {                                                        // every glyph on its own flap tile
  const c = canvas2d(AC * CPX, AR * CPY), g = c.getContext("2d");
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = `600 56px ${HEAD}`;
  [...CH].forEach((ch, k) => {
    const x = (k % AC) * CPX, y = Math.floor(k / AC) * CPY, gr = g.createLinearGradient(0, y, 0, y + CPY);
    gr.addColorStop(0, "#17244F"); gr.addColorStop(.5, "#101A40"); gr.addColorStop(.5, "#0A1233"); gr.addColorStop(1, "#111C46");
    g.fillStyle = gr; g.fillRect(x + 2, y + 2, CPX - 4, CPY - 4);
    g.fillStyle = "#F5F7FF"; g.fillText(ch, x + CPX / 2, y + CPY / 2 + 3);
    g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(x + 2, y + CPY / 2 - 1.5, CPX - 4, 3);   // the hinge
  });
  return c;
}
function drawHeader(HEAD, BODY) {                                                 // the board's title row and column names
  const c = canvas2d(1600, 150), g = c.getContext("2d");
  g.fillStyle = "#FF8A3D"; g.save(); g.translate(46, 52); g.rotate(Math.PI / 4);       // a little airliner
  g.beginPath(); g.moveTo(0, -24); g.lineTo(5, -6); g.lineTo(24, 4); g.lineTo(24, 9); g.lineTo(5, 4); g.lineTo(4, 16); g.lineTo(10, 21); g.lineTo(10, 25);
  g.lineTo(0, 22); g.lineTo(-10, 25); g.lineTo(-10, 21); g.lineTo(-4, 16); g.lineTo(-5, 4); g.lineTo(-24, 9); g.lineTo(-24, 4); g.lineTo(-5, -6); g.closePath(); g.fill(); g.restore();
  g.fillStyle = "#F5F7FF"; g.font = `600 52px ${HEAD}`; g.textBaseline = "middle"; g.fillText("Departures", 90, 54);
  g.fillStyle = "#6EE7F9"; g.font = `600 30px ${BODY}`; g.textAlign = "right"; g.fillText("FREE CONSULTATION · FROM AHMEDABAD", 1570, 56);
  g.textAlign = "left"; g.fillStyle = "#8EA0D0"; g.font = `600 24px ${BODY}`;
  g.fillText("TO", 22, 122); g.fillText("DESTINATION", 375, 122); g.fillText("STATUS", 1320, 122);           // over columns 1, 5 and the status pills
  return c;
}
function drawStatus(text, fill, ink, BODY) {
  const c = canvas2d(256, 96), g = c.getContext("2d");
  g.fillStyle = fill; g.beginPath(); g.roundRect(6, 10, 244, 76, 16); g.fill();
  g.fillStyle = ink; g.font = `700 34px ${BODY}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(text, 128, 50);
  return c;
}
function drawPass(c, s, HEAD, BODY) {                                             // 1024 × 436: the pass, as the form fills it in
  const g = c.getContext("2d"), muted = "#8A90A6";
  g.clearRect(0, 0, 1024, 436);
  g.fillStyle = "#FBF8F1"; g.fillRect(0, 0, 1024, 436);
  g.fillStyle = "#FF8A3D"; g.fillRect(800, 0, 224, 436);
  g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 4; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(800, 0); g.lineTo(800, 436); g.stroke(); g.setLineDash([]);
  g.save(); g.translate(912, 218); g.rotate(Math.PI / 2); g.fillStyle = "#1A0A00"; g.font = `600 40px ${HEAD}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("GOABROADLY", 0, 0); g.restore();
  g.textBaseline = "alphabetic";
  g.fillStyle = "#6A6F85"; g.font = `600 22px ${BODY}`; g.fillText("CONSULTATION PASS", 40, 58);
  g.fillStyle = s.name ? "#0B1736" : muted; g.font = `600 46px ${HEAD}`;
  let name = s.name || "Your name"; while (g.measureText(name).width > 700 && name.length > 3) name = name.slice(0, -2).trimEnd() + "…";
  g.fillText(name, 40, 114);
  g.fillStyle = "#0B1736"; g.font = `600 58px ${HEAD}`; g.fillText("AMD", 40, 214); g.textAlign = "right"; g.fillText(s.code, 760, 214); g.textAlign = "left";
  g.strokeStyle = "#9AA3B9"; g.lineWidth = 4; g.setLineDash([12, 10]); g.beginPath(); g.moveTo(200, 194); g.lineTo(590, 194); g.stroke(); g.setLineDash([]);
  g.save(); g.translate(395, 194); g.rotate(Math.PI / 2); g.fillStyle = "#FF8A3D";
  g.beginPath(); g.moveTo(0, -22); g.lineTo(5, -6); g.lineTo(22, 4); g.lineTo(22, 9); g.lineTo(5, 4); g.lineTo(4, 15); g.lineTo(9, 19); g.lineTo(9, 23); g.lineTo(0, 20);
  g.lineTo(-9, 23); g.lineTo(-9, 19); g.lineTo(-4, 15); g.lineTo(-5, 4); g.lineTo(-22, 9); g.lineTo(-22, 4); g.lineTo(-5, -6); g.closePath(); g.fill(); g.restore();
  g.fillStyle = "#56607E"; g.font = `500 22px ${BODY}`; g.fillText("Ahmedabad", 40, 248); g.textAlign = "right"; g.fillText(s.city, 760, 248); g.textAlign = "left";
  g.fillStyle = "#6A6F85"; g.font = `600 22px ${BODY}`; g.fillText("DATE", 40, 318); g.fillText("TIME", 360, 318);
  g.font = `600 34px ${HEAD}`; g.fillStyle = s.date ? "#0B1736" : muted; g.fillText(s.date || "Choose a date", 40, 360);
  g.fillStyle = s.time ? "#0B1736" : muted; g.fillText(s.time || "Choose a slot", 360, 360);
}
function drawStampMark(HEAD, BODY) {
  const c = canvas2d(256, 256), g = c.getContext("2d"), ink = "rgba(214,58,28,.88)";
  g.translate(128, 128); g.rotate(-.24);
  g.strokeStyle = ink; g.fillStyle = ink; g.lineWidth = 9; g.beginPath(); g.arc(0, 0, 112, 0, TAU); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 94, 0, TAU); g.stroke();
  g.textAlign = "center"; g.textBaseline = "middle"; g.font = `700 70px ${HEAD}`; g.fillText("FREE", 0, 4);
  g.font = `700 19px ${BODY}`; g.fillText("CONSULTATION", 0, -52); g.fillText("GOABROADLY", 0, 58);
  return c;
}
function drawDay(d, label, HEAD, BODY) {                                          // a calendar page
  const c = canvas2d(256, 292), g = c.getContext("2d");
  g.fillStyle = "#FFFDF8"; g.fillRect(0, 0, 256, 292);
  g.fillStyle = "#FF8A3D"; g.fillRect(0, 0, 256, 62);
  g.fillStyle = "#fff"; g.font = `700 30px ${HEAD}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText(d.toLocaleDateString("en-GB", { month: "short", year: "numeric" }).toUpperCase(), 128, 34);
  g.fillStyle = "#0B1736"; g.font = `700 118px ${HEAD}`; g.fillText(String(d.getDate()), 128, 140);
  g.fillStyle = "#56607E"; g.font = `500 26px ${BODY}`; g.fillText(d.toLocaleDateString("en-GB", { weekday: "long" }), 128, 214);
  g.fillStyle = "#2F5BE0"; g.font = `700 19px ${BODY}`; g.fillText(label, 128, 260);
  return c;
}
function drawFace() {                                                             // the clock face: ticks, no hands
  const c = canvas2d(256, 256), g = c.getContext("2d");
  g.fillStyle = "#FFFDF8"; g.beginPath(); g.arc(128, 128, 128, 0, TAU); g.fill();
  g.translate(128, 128); g.strokeStyle = "#0B1736"; g.lineCap = "round";
  for (let k = 0; k < 60; k++) {
    const a = k / 60 * TAU, big = k % 5 === 0; g.lineWidth = big ? 7 : 3;
    g.beginPath(); g.moveTo(Math.sin(a) * (big ? 92 : 102), -Math.cos(a) * (big ? 92 : 102)); g.lineTo(Math.sin(a) * 112, -Math.cos(a) * 112); g.stroke();
  }
  g.fillStyle = "#5B3BD6"; g.font = "700 22px sans-serif"; g.textAlign = "center"; g.fillText("GA", 0, 52);
  return c;
}
function drawSlot(c, time, label, BODY) {
  const g = c.getContext("2d"); g.clearRect(0, 0, 320, 96);
  g.fillStyle = "rgba(11,23,54,.92)"; g.beginPath(); g.roundRect(4, 8, 312, 80, 40); g.fill();
  g.strokeStyle = "rgba(110,231,249,.5)"; g.lineWidth = 3; g.stroke();
  g.fillStyle = "#6EE7F9"; g.font = `700 18px ${BODY}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(label, 160, 32);
  g.fillStyle = "#F5F7FF"; g.font = `700 32px ${BODY}`; g.fillText(time, 160, 62);
}

/**
 * items: [{ slug, name }] for the pass, the calendar and the clock (in that order); dests: [{ code, city, country }];
 * slots: the form's time slots. Callbacks: onCaption({ code, city, country }), onHover(index or -1), onTip(x, y),
 * onPick(slug), onLost(). Returns { dispose }.
 */
export async function createCheckIn(canvas, { items, dests, slots, reduced = false, onCaption, onHover, onTip, onPick, onLost }) {
  const stage = await makeStage(canvas), { renderer, scene, keep } = stage;
  const camera = new THREE.PerspectiveCamera(30, 1, .1, 80);
  const key = new THREE.DirectionalLight(0xFFF1E0, 1.5); key.position.set(3, 6, 5);
  scene.add(new THREE.HemisphereLight(0xE4ECFF, 0x1B2B66, 1.0), key);
  const rig = new THREE.Group(); scene.add(rig);
  const glowTex = radialTexture(keep, glowStops), discTex = radialTexture(keep, discStops);
  const HEAD = fontVar("--font-sora", "Sora, sans-serif"), BODY = fontVar("--font-inter", "Inter, sans-serif");
  await Promise.race([Promise.all([`600 56px ${HEAD}`, `600 22px ${BODY}`].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 1500))]).catch(() => {});
  const add = (parent, geo, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
  const std = o => keep(new THREE.MeshStandardMaterial(o)), basic = o => keep(new THREE.MeshBasicMaterial(o));
  const navy = std({ color: 0x16285C, roughness: .55, metalness: .2 });
  const orange = keep(new THREE.MeshPhysicalMaterial({ color: 0xFF8A3D, roughness: .4, clearcoat: .5 }));
  const hits = [];
  const hitBox = (parent, i, w, h, d, x, y, z) => { const m = add(parent, keep(new THREE.BoxGeometry(w, h, d)), basic({ visible: false }), x, y, z); m.userData.i = i; hits.push(m); return m; };

  /* ── the departures board ── */
  const board = new THREE.Group(); board.position.copy(BOARD_AT); rig.add(board);
  add(board, keep(roundedBox(3.24, 1.34, .12, .07)), keep(new THREE.MeshPhysicalMaterial({ color: 0x14245A, roughness: .35, metalness: .3, clearcoat: .7 })));
  add(board, keep(roundedRect(3.08, 1.2, .04)), basic({ color: 0x060D26 }), 0, 0, .061);
  for (const x of [-1.25, 1.25]) add(rig, keep(new THREE.CylinderGeometry(.035, .045, BOARD_AT.y - .65, 16)), navy, x, (BOARD_AT.y - .65) / 2, BOARD_AT.z - .02);
  const header = add(board, keep(new THREE.PlaneGeometry(3.04, .285)), basic({ map: texture(drawHeader(HEAD, BODY), keep), transparent: true }), 0, .43, .064);
  header.renderOrder = 1;
  const atlas = texture(drawAtlas(HEAD), keep); atlas.generateMipmaps = false; atlas.minFilter = THREE.LinearFilter;
  const flapMat = std({ map: atlas, emissiveMap: atlas, emissive: 0xffffff, emissiveIntensity: .32, roughness: .5 });
  const W_ = AC * CPX, H_ = AR * CPY;
  const setHalf = (mesh, k, top) => {                                            // show the top or bottom half of glyph k
    const uv = mesh.geometry.attributes.uv, col = k % AC, row = Math.floor(k / AC);
    const u0 = (col * CPX + 2.5) / W_, u1 = ((col + 1) * CPX - 2.5) / W_;
    const a = top ? row * CPY + 2.5 : row * CPY + CPY / 2, b = top ? row * CPY + CPY / 2 : (row + 1) * CPY - 2.5;
    uv.setXY(0, u0, 1 - a / H_); uv.setXY(1, u1, 1 - a / H_); uv.setXY(2, u0, 1 - b / H_); uv.setXY(3, u1, 1 - b / H_); uv.needsUpdate = true;
  };
  const half = (parent, y, z = 0) => add(parent, keep(new THREE.PlaneGeometry(FW, FH / 2)), flapMat, 0, y, z);
  const cells = [];
  for (let r = 0; r < ROWS; r++) for (let col = 0; col < COLS; col++) {
    const g = new THREE.Group(); g.position.set(-1.42 + col * .17, .17 - r * .29, .066); board.add(g);
    const top = half(g, FH / 4), bot = half(g, -FH / 4);
    const pivot = new THREE.Group(); pivot.position.z = .004; g.add(pivot);
    const ff = half(pivot, FH / 4), fb = half(pivot, FH / 4); fb.rotation.x = Math.PI;
    pivot.visible = false;
    [top, bot, ff, fb].forEach(m => setHalf(m, 0, m === top || m === ff));
    cells.push({ top, bot, pivot, ff, fb, cur: 0, queue: [], p: -1, wait: 0 });
  }
  const glyph = ch => Math.max(0, CH.indexOf(ch));
  function setRow(r, text, stagger = true) {                                     // queue a row's flaps to spell `text`
    const s = text.toUpperCase().padEnd(COLS).slice(0, COLS);
    for (let col = 0; col < COLS; col++) {
      const c = cells[r * COLS + col], want = glyph(s[col]);
      const last = c.queue.length ? c.queue.at(-1) : c.cur;
      if (want === last) continue;
      if (reduced) { c.queue.length = 0; c.cur = want; setHalf(c.top, want, true); setHalf(c.bot, want, false); continue; }
      const spins = 1 + Math.floor(Math.random() * 3);
      for (let k = 0; k < spins; k++) c.queue.push(1 + Math.floor(Math.random() * 26));
      c.queue.push(want); if (stagger) c.wait = col * .03 + r * .12;
    }
  }
  function stepCells(dt) {
    cells.forEach(c => {
      if (c.p < 0) {
        if (!c.queue.length || (c.wait -= dt) > 0) return;
        c.next = c.queue.shift();
        setHalf(c.top, c.next, true); setHalf(c.ff, c.cur, true); setHalf(c.fb, c.next, false);
        c.p = 0; c.pivot.visible = true;
      }
      c.p += dt / FLIP;
      c.pivot.rotation.x = Math.PI * Math.min(1, c.p * c.p);                     // flaps fall faster as they go
      if (c.p >= 1) { setHalf(c.bot, c.next, false); c.cur = c.next; c.p = -1; c.pivot.visible = false; }
    });
  }
  const statusGeo = keep(new THREE.PlaneGeometry(.44, .165));
  const statuses = [["BOOK NOW", "#FF8A3D", "#1A0A00"], ["OPEN", "#0F7C86", "#F5F7FF"], ["OPEN", "#0F7C86", "#F5F7FF"]]
    .map(([t, f, ink], r) => add(board, statusGeo, basic({ map: texture(drawStatus(t, f, ink, BODY), keep), transparent: true }), 1.2, .17 - r * .29, .067));

  /* ── the consultation pass, and the stamp ── */
  const PASS_Y = .8;
  const passG = new THREE.Group(); passG.position.set(0, PASS_Y, .7); passG.rotation.set(-.34, -.08, .02); passG.scale.setScalar(1.22); rig.add(passG);
  const passC = canvas2d(1024, 436), passTex = texture(passC, keep);
  // the paper itself (with its stamp mark) is a group of its own, so it can print out of the slot when you book; while
  // it prints, a clipping plane along the slot hides the part still inside the printer
  const paper = new THREE.Group(); passG.add(paper);
  const clipLocal = new THREE.Plane(new THREE.Vector3(0, -1, 0), PASS_H / 2 + .004), clip = new THREE.Plane();
  const clipped = o => ({ ...o, clippingPlanes: [clip] });
  add(paper, keep(roundedBox(PASS_W, PASS_H, .014, .05)), std(clipped({ color: 0xF1EADB, roughness: .8 })), 0, 0, -.008);
  add(paper, keep(roundedRect(PASS_W, PASS_H, .05)), std(clipped({ map: passTex, roughness: .7 })), 0, 0, .002);
  const slot = add(passG, keep(roundedBox(PASS_W * 1.08, .055, .07, .025)), keep(new THREE.MeshPhysicalMaterial({ color: 0x0E1A40, roughness: .4, metalness: .4, clearcoat: .6 })), 0, PASS_H / 2 + .012, .01);
  slot.visible = false;
  const MARK = new THREE.Vector3(.231, -.164, .005);                             // over the empty space right of the time
  const mark = add(paper, keep(new THREE.PlaneGeometry(.36, .36)), basic(clipped({ map: texture(drawStampMark(HEAD, BODY), keep), transparent: true, depthWrite: false, opacity: 0 })), MARK.x, MARK.y, MARK.z);
  hitBox(passG, 0, PASS_W, PASS_H, .1, 0, 0, 0);
  const stamp = new THREE.Group(); stamp.rotation.x = Math.PI / 2; passG.add(stamp);   // its axis is the pass's normal
  add(stamp, keep(new THREE.CylinderGeometry(.12, .12, .045, 40)), std({ color: 0xB0301A, roughness: .7 }), 0, .022);
  add(stamp, keep(roundedBox(.26, .26, .07, .03)), keep(new THREE.MeshPhysicalMaterial({ color: 0x2456D6, roughness: .35, clearcoat: .8 })), 0, .08).rotation.x = Math.PI / 2;
  add(stamp, keep(new THREE.CylinderGeometry(.03, .04, .2, 20)), navy, 0, .21);
  add(stamp, keep(new THREE.SphereGeometry(.065, 24, 16)), orange, 0, .34);
  const inkRing = add(paper, keep(new THREE.RingGeometry(.9, 1, 48)), basic({ color: 0xFF8A3D, transparent: true, depthWrite: false, opacity: 0 }), MARK.x, MARK.y, .007);

  /* ── the desk calendar ── */
  const cal = new THREE.Group(); cal.position.set(-1.62, 0, .3); cal.rotation.y = .38; rig.add(cal);
  const easel = new THREE.Group(); easel.position.y = .44; easel.rotation.x = -.28; cal.add(easel);
  add(cal, keep(new THREE.BoxGeometry(.7, .06, .42)), navy, 0, .03, -.05);
  add(easel, keep(roundedBox(.64, .74, .06, .03)), std({ color: 0xEDE6D3, roughness: .9 }));
  const pageGeo = keep(new THREE.PlaneGeometry(.58, .66));
  const under = add(easel, pageGeo, std({ roughness: .85 }), 0, -.01, .032);
  const leafPivot = new THREE.Group(); leafPivot.position.set(0, .32, .036); easel.add(leafPivot);
  const leafFront = add(leafPivot, pageGeo, std({ roughness: .85 }), 0, -.33);
  add(leafPivot, pageGeo, std({ color: 0xF4EEDF, roughness: .9, side: THREE.BackSide }), 0, -.33);
  for (const x of [-.16, .16]) { const t = add(easel, keep(new THREE.TorusGeometry(.04, .009, 10, 24)), keep(new THREE.MeshStandardMaterial({ color: 0xC9D3EE, metalness: .9, roughness: .25 })), x, .35, .03); t.rotation.y = Math.PI / 2; }
  hitBox(easel, 1, .7, .8, .2, 0, 0, 0);
  const dayTex = new Map();
  const dayMap = (d, label) => { const k = d.toDateString() + label; if (!dayTex.has(k)) dayTex.set(k, texture(drawDay(d, label, HEAD, BODY), keep)); return dayTex.get(k); };
  const tomorrow = () => { const t = new Date(); t.setHours(0, 0, 0, 0); t.setDate(t.getDate() + 1); return t; };
  let calShown = null, calFlip = -1, calWait = 0;
  function showDay(d, label, animate = true) {
    const map = dayMap(d, label);
    if (calShown === map) return;
    if (!animate || reduced || !calShown) { under.material.map = leafFront.material.map = map; under.material.needsUpdate = leafFront.material.needsUpdate = true; calShown = map; return; }
    leafFront.material.map = calShown; under.material.map = map; leafFront.material.needsUpdate = under.material.needsUpdate = true;
    calShown = map; calFlip = 0; calWait = time < 1 ? 1.4 : 0;                     // the first turn waits for the intro
  }

  /* ── the alarm clock ── */
  const clockG = new THREE.Group(); clockG.position.set(1.62, 0, .3); clockG.rotation.y = -.38; rig.add(clockG);
  const bodyG = new THREE.Group(); bodyG.position.y = .5; clockG.add(bodyG);
  const violet = keep(new THREE.MeshPhysicalMaterial({ color: 0x5B3BD6, roughness: .3, metalness: .2, clearcoat: .9, clearcoatRoughness: .2 }));
  add(bodyG, keep(new THREE.CylinderGeometry(.33, .33, .16, 56)), violet).rotation.x = Math.PI / 2;
  add(bodyG, keep(new THREE.TorusGeometry(.32, .025, 12, 56)), orange, 0, 0, .08);
  add(bodyG, keep(new THREE.CircleGeometry(.3, 56)), std({ map: texture(drawFace(), keep), roughness: .6 }), 0, 0, .081);
  const hand = (len, wd, z, mat) => { const geo = keep(new THREE.BoxGeometry(wd, len, .012)); geo.translate(0, len / 2 - .03, 0); return add(bodyG, geo, mat, 0, 0, z); };
  const hourHand = hand(.16, .026, .09, navy), minHand = hand(.23, .016, .1, navy);
  add(bodyG, keep(new THREE.CylinderGeometry(.025, .025, .02, 20)), orange, 0, 0, .11).rotation.x = Math.PI / 2;
  const bellGeo = keep(new THREE.SphereGeometry(.11, 28, 14, 0, TAU, 0, Math.PI / 2));
  for (const s of [-1, 1]) {
    const b = add(bodyG, bellGeo, orange, s * .2, .3, -.01); b.rotation.z = -s * .55;
    add(bodyG, keep(new THREE.CylinderGeometry(.03, .03, .16, 12)), navy, s * .19, -.39, 0).rotation.z = s * .45;   // feet
  }
  add(bodyG, keep(new THREE.BoxGeometry(.03, .1, .03)), navy, 0, .38, 0);
  const slotC = canvas2d(320, 96), slotTex = texture(slotC, keep);
  const slotChip = add(clockG, keep(new THREE.PlaneGeometry(.52, .156)), basic({ map: slotTex, transparent: true, depthWrite: false }), 0, .05, .3);
  hitBox(bodyG, 2, .75, .9, .3, 0, .05, 0);
  let clockM = 9 * 60, clockTarget = clockM, slotShown = "", ringT = 9;
  function showSlot(time, label) {
    const m = slotMins(time); if (m === null) return;
    if (slotShown !== time + label) { slotShown = time + label; drawSlot(slotC, time, label, BODY); slotTex.needsUpdate = true; }
    const t = m % 720, d = ((t - (clockTarget % 720)) + 720) % 720;
    clockTarget += d;                                                             // always forwards: the minute hand sweeps round
    if (reduced) clockM = clockTarget;
  }

  /* ── a paper plane looping round the board ── */
  const planeGeo = keep(new THREE.BufferGeometry());
  planeGeo.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, .22, -.15, 0, -.13, .15, 0, -.13, 0, .014, -.11, 0, -.07, -.11], 3));
  planeGeo.setIndex([0, 3, 1, 0, 2, 3, 0, 4, 3]); planeGeo.computeVertexNormals();
  const plane = add(rig, planeGeo, std({ color: 0xFFFDF7, roughness: .7, side: THREE.DoubleSide, flatShading: true }));
  const trailGeo = keep(new THREE.BufferGeometry());
  trailGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(TRAIL * 3), 3));
  trailGeo.setAttribute("color", new THREE.BufferAttribute(new Float32Array(TRAIL * 4), 4));
  const trail = new THREE.Line(trailGeo, keep(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })));
  trail.frustumCulled = false; rig.add(trail);
  const trailCol = new THREE.Color("#6EE7F9"), hist = [];
  const loop = (a, out) => out.set(Math.cos(a) * 2.05, BOARD_AT.y + .2 + Math.sin(a * 2) * .28, BOARD_AT.z + Math.sin(a) * 1.0);

  /* ── the floor ── */
  const floor = add(rig, keep(new THREE.CircleGeometry(1.9, 64)), basic({ map: glowTex, transparent: true, depthWrite: false }), 0, .002, .15);
  floor.rotation.x = -Math.PI / 2;
  const ringGeo = keep(new THREE.RingGeometry(.94, 1, 72));
  const ripples = [0, 1, 2, 3].map(k => { const m = add(rig, ringGeo, basic({ transparent: true, depthWrite: false, side: THREE.DoubleSide }), 0, .006 + k * .001, .4); m.rotation.x = -Math.PI / 2; return m; });
  const burst = ripples.pop(); burst.material.color.set("#FF8A3D");
  const dustPos = new Float32Array(80 * 3);
  for (let k = 0; k < 80; k++) { const a = Math.random() * TAU, r = .4 + Math.random() * 2.6; dustPos.set([Math.sin(a) * r, Math.random() * 2.6, Math.cos(a) * r - .2], k * 3); }
  const dustGeo = keep(new THREE.BufferGeometry()); dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(dustGeo, keep(new THREE.PointsMaterial({ size: .055, map: discTex, transparent: true, depthWrite: false, color: 0x9FD8FF, opacity: .6 })));
  rig.add(dust);

  /* ── the form: name, date and time as you type ── */
  const form = { name: "", date: "", time: "" };
  let dest = 0, idleSlot = 0;
  const passState = () => {
    const d = dests[dest];
    return { name: form.name, code: d.code, city: d.city, date: form.date ? fmtDate(new Date(form.date + "T00:00")) : "", time: form.time };
  };
  const redrawPass = () => { drawPass(passC, passState(), HEAD, BODY); passTex.needsUpdate = true; };
  function readForm(e) {
    const f = e?.target?.form || document.querySelector("#book form");
    if (e && !e.target.closest?.("#book")) return;
    if (!f) return;
    const val = n => f.elements.namedItem(n)?.value || "";
    if (e && booked >= 0) unbook();                                                 // "Book another": the desk starts over
    const was = { ...form };
    form.name = val("name").trim(); form.date = val("date"); form.time = val("time");
    if (form.name !== was.name) redrawPass();
    if (form.date !== was.date) {
      redrawPass();
      const d = form.date && new Date(form.date + "T00:00");
      if (d && !isNaN(d)) showDay(d, "YOUR DATE"); else showDay(tomorrow(), "EARLIEST DATE");
    }
    if (form.time !== was.time) { redrawPass(); if (form.time) { showSlot(form.time, "YOUR TIME"); ringT = 0; } else showSlot(slots[idleSlot], "TIME SLOTS"); }
    if (reduced && pal) frame(0);                                                 // (not before the first applyTheme)
  }
  document.addEventListener("input", readForm); document.addEventListener("change", readForm);

  /* ── booked (the form's "ga:booked", components/Forms.jsx): the pass prints out of the slot with your date and time
     (700 ms), the stamp swings over and thumps down (280 ms), the board's top row turns CONFIRMED in green and flashes,
     and the board stops moving on. Without motion it shows that final state at once. ── */
  let booked = -1, confirmedTex = null, openTex = null;
  function onBooked(e) {
    const d = e.detail || {};
    form.name = String(d.name || form.name).trim(); form.date = d.date || form.date; form.time = d.time || form.time;
    redrawPass();
    confirmedTex ||= texture(drawStatus("CONFIRMED", "#34D399", "#04241A", BODY), keep);
    openTex ||= statuses[0].material.map;
    statuses[0].material.map = confirmedTex; statuses[0].material.needsUpdate = true;
    booked = 0; stamped = false; slot.visible = true;
    cyc = reduced ? 3.4 : .85;                     // the stamp swings over while the pass prints, then presses at .7 s
    if (reduced) { stamped = true; paper.position.y = 0; frame(0); }
  }
  function unbook() {
    booked = -1; slot.visible = false; paper.position.y = 0; renderer.localClippingEnabled = false;
    if (openTex) { statuses[0].material.map = openTex; statuses[0].material.needsUpdate = true; }
  }
  addEventListener("ga:booked", onBooked);

  /* ── light or dark ── */
  let pal;
  function applyTheme() {
    const p = pal = PAL(document.documentElement.dataset.gaTheme === "light"), blend = p.add ? THREE.AdditiveBlending : THREE.NormalBlending;
    floor.material.color.set(p.floor);
    ripples.forEach(r => r.material.color.set(p.ring));
    [floor, ...ripples, burst, trail].forEach(o => { o.material.blending = blend; o.material.needsUpdate = true; });
    dust.visible = p.dust;
    if (reduced) frame(0);
  }

  /* ── size ── */
  const P = (x, y, z) => new THREE.Vector3(x, y, z), probes = [];
  for (const x of [-1.62, 1.62]) for (const y of [-.67, .67]) probes.push(BOARD_AT.clone().add(P(x, y, 0)));
  for (let k = 0; k < 32; k++) { const v = loop(k / 32 * TAU, P(0, 0, 0)); probes.push(v.clone().add(P(0, .12, 0)), v.clone().add(P(Math.sign(v.x) * .18, 0, 0))); }
  for (const x of [-2.05, 2.05]) for (const z of [-.1, .75]) probes.push(P(x, 0, z), P(x, .95, z));
  passG.updateMatrixWorld(true);
  for (const x of [-.8, .8]) for (const y of [-.4, .4]) probes.push(passG.localToWorld(P(x, y, 0)));
  probes.push(passG.localToWorld(P(.5, .5, .95)));                                  // the stamp, waiting above
  for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; probes.push(P(Math.cos(a) * 1.5, 0, .4 + Math.sin(a) * 1.5)); }
  function fit() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    fitView(camera, w, h, probes, { elevation: .28, target: P(0, 1.0, 0) });
    if (reduced) frame(0);
  }

  /* ── pointer: hover, click, lean ── */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), lean = new THREE.Vector2();
  let hover = -1, inside = false;
  const aim = e => { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1); };
  const pick = () => { ray.setFromCamera(ndc, camera); const hit = ray.intersectObjects(hits, false)[0]; return hit ? hit.object.userData.i : -1; };
  const setHover = i => { if (i === hover) return; hover = i; canvas.style.cursor = i >= 0 ? "pointer" : ""; onHover?.(i); };
  const onWindowMove = e => { if (e.pointerType === "mouse") lean.set(e.clientX / innerWidth * 2 - 1, e.clientY / innerHeight * 2 - 1); };
  const onMove = e => { aim(e); inside = true; if (reduced) { setHover(pick()); frame(0); } };
  const onUp = e => { if (e.button) return; aim(e); const i = pick(); if (i >= 0) onPick?.(items[i].slug); };
  const onLeave = () => { inside = false; setHover(-1); if (reduced) frame(0); };
  canvas.addEventListener("pointermove", onMove); canvas.addEventListener("pointerup", onUp); canvas.addEventListener("pointerleave", onLeave);
  addEventListener("pointermove", onWindowMove, { passive: true });

  /* ── the animation ── */
  const tipAt = [P(0, PASS_H / 2 + .05, 0), P(0, .42, 0), P(0, .45, 0)], tipOf = [passG, easel, bodyG];
  const v3 = new THREE.Vector3(), pos = new THREE.Vector3(), ahead = new THREE.Vector3();
  let time = 0, intro = reduced ? 1 : 0, cyc = reduced ? 2.5 : -1.2, ripT = 9, stamped = reduced;
  function board3(n) { for (let r = 0; r < ROWS; r++) { const d = dests[(n + r) % dests.length]; setRow(r, `${d.code} ${d.city}`); } }
  function next() {                                                               // the board moves on to the next destination
    dest = (dest + 1) % dests.length; board3(dest);
    onCaption?.(dests[dest]);
    if (!form.time) { idleSlot = (idleSlot + 1) % slots.length; showSlot(slots[idleSlot], "TIME SLOTS"); }
  }

  function frame(dt) {
    time += dt;
    intro = Math.min(1, intro + dt / 1.6);
    const ki = 1 - Math.pow(1 - intro, 3);
    const prev = cyc;
    if (!reduced) {
      cyc += dt;
      if (booked >= 0) cyc = Math.min(cyc, 3.4);                                   // booked: the board holds still
      else if (cyc >= CYCLE) { cyc -= CYCLE; next(); }
    }
    if (booked >= 0 && !reduced) {
      booked += dt;
      const kp = 1 - Math.pow(1 - clamp01(booked / .7), 3);                       // the pass prints out of the slot
      paper.position.y = PASS_H * (1 - kp);
      renderer.localClippingEnabled = booked < .75;
      passG.updateMatrixWorld(true); clip.copy(clipLocal).applyMatrix4(passG.matrixWorld);
    }
    const c = cyc;
    stepCells(reduced ? 0 : dt);

    // the board settles in; the top row's status blinks
    board.scale.setScalar(.85 + .15 * easeBack(ki));
    statuses[0].material.opacity = reduced ? 1
      : booked >= 0 ? (booked < .9 || booked > 2.4 ? 1 : Math.sin((booked - .9) * 16) > 0 ? 1 : .3)
      : .55 + .45 * (Math.sin(time * 5) > -.3 ? 1 : 0);

    // the pass: the old stamp fades as the route changes, then a fresh one lands
    if (!reduced && prev < .75 && c >= .75) { redrawPass(); stamped = false; }
    // the stamp waits off to the side, swings over the mark, thumps down in 280 ms (at 1.85 s) and lifts away
    const kDown = reduced ? 0 : span(c, 1.57, 1.85), kUp = reduced ? 0 : span(c, 2.0, 2.6);
    const press = kDown * kDown * (1 - easeIO(kUp));
    if (!reduced && prev < 1.85 && c >= 1.85) { stamped = true; ripT = 0; }
    const since = c - 1.85;
    mark.material.opacity = !stamped ? 0 : reduced ? .9 : c < .75 ? .9 * (1 - span(c, .35, .7)) : .9 * clamp01(since / .08);
    mark.scale.setScalar(stamped && !reduced && c >= 1.85 ? 1 + .35 * (1 - easeBack(clamp01(since / .35))) : 1);
    const hoverX = .5, hoverY = .44, hoverZ = .5, aimK = reduced ? 0 : easeIO(span(c, 1.05, 1.55)) * (1 - easeIO(span(c, 2.6, 3.4)));
    stamp.position.set(hoverX + (MARK.x - hoverX) * aimK, hoverY + (MARK.y - hoverY) * aimK + (1 - press) * .06 * aimK,
      .015 + (1 - press) * (hoverZ - .015) + (reduced ? 0 : Math.sin(time * 2) * .02 * (1 - press)));
    stamp.rotation.z = (1 - aimK) * -.35;
    stamp.scale.setScalar(Math.max(1e-4, reduced ? 1 : easeBack(clamp01(intro * 1.6 - .4))));
    passG.position.y = PASS_Y + (reduced ? 0 : Math.sin(time * 1.4) * .025) - press * .025;
    ripT += dt; const kr = clamp01(ripT / .7);
    inkRing.scale.setScalar(.12 + kr * .28); inkRing.material.opacity = ripT < .7 ? (1 - kr) * .9 : 0;

    // the calendar page turns over the top when the date changes
    if (calFlip >= 0 && (calWait -= dt) <= 0) {
      calFlip += dt / .8; const k = easeIO(clamp01(calFlip));
      leafPivot.rotation.x = -(Math.PI + .35) * k;
      if (calFlip >= 1) { calFlip = -1; leafPivot.rotation.x = 0; leafFront.material.map = under.material.map; leafFront.material.needsUpdate = true; }
    }
    cal.position.y = reduced ? 0 : Math.sin(time * 1.2 + 1) * .015;

    // the clock: the hands sweep forward to the slot; it rings when you pick one
    clockM += (clockTarget - clockM) * (dt ? 1 - Math.exp(-dt * 2.6) : 1);
    minHand.rotation.z = -clockM / 60 * TAU; hourHand.rotation.z = -clockM / 720 * TAU;
    ringT += dt;
    bodyG.rotation.z = ringT < 1.2 && !reduced ? Math.sin(time * 48) * .07 * (1 - ringT / 1.2) : 0;
    slotChip.position.y = .05 + (reduced ? 0 : Math.sin(time * 1.5) * .01);

    // the paper plane loops round the board
    const a = time * .45 + 1;
    loop(a, pos); loop(a + .04, ahead);
    plane.position.copy(pos); plane.lookAt(ahead); plane.rotateZ(-.35);
    plane.scale.setScalar(reduced ? 1 : clamp01((time - .8) / .6));
    if (!reduced && dt) { hist.unshift(pos.clone()); if (hist.length > TRAIL) hist.pop(); }
    const PA = trailGeo.attributes.position, CA = trailGeo.attributes.color;
    for (let k = 0; k < TRAIL; k++) {
      const h = hist[Math.min(k, hist.length - 1)] || pos;
      PA.setXYZ(k, h.x, h.y, h.z); CA.setXYZW(k, trailCol.r, trailCol.g, trailCol.b, (1 - k / TRAIL) * pal.trail * (k < hist.length ? 1 : 0));
    }
    PA.needsUpdate = CA.needsUpdate = true;

    // the floor
    ripples.forEach((r, k) => { const kk = reduced ? .3 + k * .25 : ((time * .3 + k / 3) % 1); r.scale.setScalar(.25 + kk * 1.25); r.material.opacity = (1 - kk) * (1 - kk) * pal.ringK * ki; });
    const kb = clamp01(ripT / 1.5); burst.scale.setScalar(.2 + kb * 1.4); burst.material.opacity = ripT < 1.5 && !reduced ? (1 - kb) * .9 : 0;
    floor.material.opacity = pal.floorK * ki;
    if (dust.visible && dt) {
      for (let k = 0; k < 80; k++) { let y = dustPos[k * 3 + 1] + dt * (.05 + (k % 7) * .012); if (y > 2.6) y = 0; dustPos[k * 3 + 1] = y; }
      dustGeo.attributes.position.needsUpdate = true;
    }
    if (!reduced) { const kl = 1 - Math.exp(-dt * 3); rig.rotation.x += (lean.y * .06 - rig.rotation.x) * kl; rig.rotation.y += (lean.x * .14 - rig.rotation.y) * kl; }

    if (inside && !reduced) setHover(pick());
    if (hover >= 0) {
      tipOf[hover].localToWorld(v3.copy(tipAt[hover])).project(camera);
      onTip?.((v3.x * .5 + .5) * canvas.clientWidth, (-v3.y * .5 + .5) * canvas.clientHeight);
    }
    renderer.render(scene, camera);
  }

  /* ── start: fill the board, read whatever the form already holds ── */
  for (let r = 0; r < ROWS; r++) { const d = dests[r % dests.length]; setRow(r, `${d.code} ${d.city}`, true); }
  onCaption?.(dests[0]);
  showDay(new Date(), "TODAY", false); showDay(tomorrow(), "EARLIEST DATE");
  showSlot(slots[0], "TIME SLOTS");
  redrawPass(); readForm();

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
      removeEventListener("pointermove", onWindowMove);
      document.removeEventListener("input", readForm); document.removeEventListener("change", readForm);
      removeEventListener("ga:booked", onBooked);
      canvas.removeEventListener("pointermove", onMove); canvas.removeEventListener("pointerup", onUp); canvas.removeEventListener("pointerleave", onLeave);
      canvas.removeEventListener("webglcontextlost", lost);
      stage.dispose();
    },
  };
}
