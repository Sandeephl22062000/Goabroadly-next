// The visa passport's printed artwork, all drawn on 2D canvases: the two pages of each visa's spread (its category,
// name, summary, emblem and who qualifies; its stamp box and the documents we prepare), the ink mark each stamp leaves
// and the gold-foil cover. Shared by the 3D
// booklet (journeyPassportScene.js) and the flat pages shown where no 3D scene runs (JourneyPassport.jsx). No three.js
// here, so the flat pages never load it. It is deliberately its own object: no national emblem, no document numbers,
// and the stamps never say "approved", "granted" or "entry": a visa file prepared with us, not a decision.
//   a page: { slug, name, group, tag, icon (SVG markup), ink, who: string[], docs: string[] }  (lib/passport.js)

export const TAU = Math.PI * 2;
export let HEAD_FONT = '"Sora","Inter",system-ui,sans-serif', BODY_FONT = '"Inter",system-ui,sans-serif';
/** Draw in the site's own fonts (next/font gives them generated family names, kept in CSS variables). */
export function siteFonts() {
  const css = getComputedStyle(document.documentElement), v = name => css.getPropertyValue(name).trim();
  if (v("--font-sora")) HEAD_FONT = `${v("--font-sora")},"Sora",system-ui,sans-serif`;
  if (v("--font-inter")) BODY_FONT = `${v("--font-inter")},"Inter",system-ui,sans-serif`;
}
export const makeCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
export const seeded = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;
export const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v;
export const mix = (a, b, t) => a + (b - a) * t;

/* ── each visa's line icon (the site's own icon set), as an image stroked in the page's ink ── */
const iconCache = new Map();
/** Loads every page's icon (page.icon: the icon's SVG markup), stroked in its ink; resolves when all are ready. */
export function loadIcons(pages) {
  return Promise.all(pages.map(p => {
    const id = p.slug + p.ink;
    if (!iconCache.has(id)) iconCache.set(id, new Promise(done => {
      const img = new Image();
      img.onload = () => done(img); img.onerror = () => done(null);
      img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2.5 -2.5 29 29" width="512" height="512" fill="none" stroke="${p.ink}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">${p.icon || ""}</svg>`);
    }));
    return iconCache.get(id).then(img => { p.img = img; });
  }));
}
const drawIcon = (g, p, cx, cy, size) => { if (p.img) g.drawImage(p.img, cx - size / 2, cy - size / 2, size, size); };
/** Words wrapped to lines no wider than max at the current font (at most `lines` lines; the last one ends in "…"). */
function wrap(g, str, max, lines) {
  const out = []; let line = "";
  for (const w of str.split(/\s+/)) {
    const t = line ? line + " " + w : w;
    if (g.measureText(t).width <= max || !line) line = t; else { out.push(line); line = w; }
  }
  if (line) out.push(line);
  if (out.length > lines) { out.length = lines; out[lines - 1] = out[lines - 1].replace(/\s*\S+$/, "") + "…"; }
  return out;
}

/* ── security-style printing: wavy lines and rosettes ── */
export function rosette(g, cx, cy, R, r, d, color, alpha) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = 1; g.beginPath();
  for (let t = 0; t <= TAU * r + .05; t += .035) {
    const x = cx + (R - r) * Math.cos(t) + d * Math.cos((R - r) / r * t), y = cy + (R - r) * Math.sin(t) - d * Math.sin((R - r) / r * t);
    if (t) g.lineTo(x, y); else g.moveTo(x, y);
  }
  g.stroke(); g.restore();
}
export const PW_PX = 700, PH_PX = 994;
export function paper(g, tint, seed) {
  const rnd = seeded(seed);
  g.fillStyle = "#F3ECDB"; g.fillRect(0, 0, PW_PX, PH_PX);
  for (let k = 0; k < 2600; k++) {
    g.strokeStyle = rnd() < .5 ? "rgba(120,100,70,.09)" : "rgba(255,255,255,.35)"; g.lineWidth = rnd() * 1.4;
    const x = rnd() * PW_PX, y = rnd() * PH_PX, a = rnd() * TAU; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); g.stroke();
  }
  g.save(); g.strokeStyle = tint; g.globalAlpha = .13; g.lineWidth = 1;
  for (let y = 12; y < PH_PX; y += 13) {
    g.beginPath();
    for (let x = 0; x <= PW_PX; x += 10) { const v = y + Math.sin(x * .03 + y * .021) * 5 + Math.sin(x * .011 - y * .05) * 3; if (x) g.lineTo(x, v); else g.moveTo(x, v); }
    g.stroke();
  }
  g.restore();
  g.save(); g.strokeStyle = tint; g.globalAlpha = .45; g.lineWidth = 2; g.beginPath(); g.roundRect(26, 26, PW_PX - 52, PH_PX - 52, 20); g.stroke();
  g.lineWidth = .8; g.beginPath(); g.roundRect(34, 34, PW_PX - 68, PH_PX - 68, 14); g.stroke(); g.restore();
}
// the paper darkens where it dives into the spine
export function gutterShade(g, atRight) {
  const gr = g.createLinearGradient(atRight ? PW_PX : 0, 0, atRight ? PW_PX - 90 : 90, 0);
  gr.addColorStop(0, "rgba(60,45,20,.42)"); gr.addColorStop(.3, "rgba(60,45,20,.12)"); gr.addColorStop(1, "rgba(60,45,20,0)");
  g.fillStyle = gr; g.fillRect(atRight ? PW_PX - 90 : 0, 0, 90, PH_PX);
}
export function text(g, str, x, y, size, color, { weight = 400, font = BODY_FONT, align = "left", max = 0, style = "" } = {}) {
  g.textAlign = align; g.textBaseline = "alphabetic"; g.fillStyle = color;
  let px = size; g.font = `${style} ${weight} ${px}px ${font}`;
  if (max) { const w = g.measureText(str).width; if (w > max) g.font = `${style} ${weight} ${px * max / w}px ${font}`; }
  g.fillText(str, x, y);
}
/** The left page of spread k (of n): the visa's category, name and summary, its emblem, and who qualifies. */
export function drawLeftPage(c, p, k, n) {
  const g = c.getContext("2d"), { ink } = p;
  paper(g, ink, 11 + k * 7);
  text(g, "GoAbroadly visa passport", 62, 84, 23, "#6A6250");
  text(g, `${k + 1} of ${n}`, PW_PX - 62, 84, 23, "#6A6250", { align: "right" });
  text(g, `${p.group.toUpperCase()} VISAS`, 64, 146, 24, ink, { weight: 600, font: HEAD_FONT });
  // the name: as large as fits, on one line or two
  g.font = `600 72px ${HEAD_FONT}`;
  const name = wrap(g, p.name, 576, 2), big = name.length > 1 ? 62 : 72;
  name.forEach((l, j) => text(g, l, 62, 220 + j * big * 1.05, big, "#151C36", { weight: 600, font: HEAD_FONT, max: 576 }));
  const y0 = 220 + (name.length - 1) * big * 1.05;
  g.font = `400 25px ${BODY_FONT}`;
  wrap(g, p.tag, 576, 2).forEach((l, j) => text(g, l, 62, y0 + 50 + j * 34, 25, "#3A4160"));
  // the emblem: the visa's icon in an engraved seal
  const cy = 548;
  g.save(); g.beginPath(); g.ellipse(350, cy, 290, 158, 0, 0, TAU); g.clip();
  g.strokeStyle = ink; g.lineWidth = 1.2;
  for (let y = cy - 158; y < cy + 158; y += 6) { g.globalAlpha = .3 * (1 - Math.abs(y - cy) / 170); g.beginPath(); g.moveTo(60, y); g.lineTo(640, y); g.stroke(); }
  g.restore();
  rosette(g, 350, cy, 150, 29, 52, ink, .32);
  g.save(); g.fillStyle = "#F6F0E1"; g.beginPath(); g.arc(350, cy, 104, 0, TAU); g.fill();
  g.strokeStyle = ink; g.lineWidth = 5; g.stroke(); g.lineWidth = 1.5; g.beginPath(); g.arc(350, cy, 92, 0, TAU); g.stroke(); g.restore();
  drawIcon(g, p, 350, cy, 150);
  g.strokeStyle = "rgba(40,40,60,.25)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(62, 726); g.lineTo(638, 726); g.stroke();
  text(g, "Who qualifies", 62, 776, 28, "#151C36", { weight: 600, font: HEAD_FONT });
  p.who.slice(0, 4).forEach((v, j) => {
    const x = 62 + (j % 2) * 300, y = 830 + Math.floor(j / 2) * 52;
    g.fillStyle = ink; g.beginPath(); g.arc(x + 8, y - 10, 7, 0, TAU); g.fill();
    text(g, v, x + 30, y, 28, "#222A45", { max: 250 });
  });
  gutterShade(g, true);
}
/** The right page of spread k: the stamp box, empty or stamped, and the documents we prepare with you. */
export function drawRightPage(c, p, k, stamped) {
  const g = c.getContext("2d"), { ink } = p;
  paper(g, ink, 503 + k * 13);
  text(g, "Visa stamp", 62, 84, 23, "#6A6250");
  text(g, p.group, PW_PX - 62, 84, 23, "#6A6250", { align: "right" });
  rosette(g, 350, 400, 270, 41, 96, ink, .15);
  rosette(g, 350, 400, 170, 23, 40, ink, .12);
  if (stamped) {
    g.save(); g.globalCompositeOperation = "multiply"; g.translate(350, 400); g.rotate([-.13, .09, -.07, .12, -.1, .07, -.12, .1, -.08, .11][k % 10]);
    g.drawImage(stampMark(p, k), -230, -230); g.restore();
  } else {
    g.save(); g.strokeStyle = ink; g.globalAlpha = .55; g.lineWidth = 3; g.setLineDash([12, 12]); g.beginPath(); g.arc(350, 400, 196, 0, TAU); g.stroke(); g.restore();
    text(g, "Your stamp goes here", 350, 410, 30, "#6A6250", { align: "center" });
  }
  g.strokeStyle = "rgba(40,40,60,.25)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(62, 690); g.lineTo(638, 690); g.stroke();
  text(g, "Documents we prepare with you", 62, 740, 28, "#151C36", { weight: 600, font: HEAD_FONT, max: 576 });
  p.docs.slice(0, 6).forEach((v, j) => {
    const x = 62 + (j % 2) * 300, y = 794 + Math.floor(j / 2) * 50;
    g.save(); g.strokeStyle = ink; g.lineWidth = 2.5; g.strokeRect(x, y - 22, 20, 20); g.restore();
    text(g, v, x + 32, y - 2, 26, "#222A45", { max: 250 });
  });
  gutterShade(g, false);
}

const markCache = new Map();
function arcText(g, str, r, middle, size, bottom) {
  g.save(); g.font = `600 ${size}px ${HEAD_FONT}`; g.textAlign = "center"; g.textBaseline = "middle";
  const widths = [...str].map(ch => g.measureText(ch).width + 3), total = widths.reduce((a, b) => a + b, 0) / r;
  let a = bottom ? middle + total / 2 : middle - total / 2;
  [...str].forEach((ch, k) => {
    const step = widths[k] / r, at = bottom ? a - step / 2 : a + step / 2;
    g.save(); g.translate(Math.cos(at) * r, Math.sin(at) * r); g.rotate(at + (bottom ? -Math.PI / 2 : Math.PI / 2)); g.fillText(ch, 0, 0); g.restore();
    a += bottom ? -step : step;
  });
  g.restore();
}
/** The ink mark the stamp leaves for spread k (three shapes in turn), drawn once and kept. */
export function stampMark(p, k) {
  const id = p.slug + k; if (markCache.has(id)) return markCache.get(id);
  const i = k, c = makeCanvas(460, 460), g = c.getContext("2d"), ink = p.ink;
  const title = p.name.toUpperCase(), short = title.replace(/ VISA$/, ""), group = `${p.group.toUpperCase()} VISA`;
  g.translate(230, 230); g.strokeStyle = g.fillStyle = ink; g.lineJoin = "round";
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  const banner = (y, h, w, str) => {
    g.save(); g.globalCompositeOperation = "destination-out"; g.fillRect(-w / 2, y, w, h); g.restore();
    g.lineWidth = 5; g.strokeRect(-w / 2, y, w, h);
    text(g, str, 0, y + h * .72, h * .6, ink, { weight: 600, font: HEAD_FONT, align: "center", max: w - 22 });
  };
  if (i % 3 === 0) {                                       // round
    ring(214, 12); ring(196, 3); ring(144, 4);
    arcText(g, title.length > 18 ? short : title, 170, -Math.PI / 2, title.length > 14 ? 25 : 30);
    arcText(g, "GOABROADLY", 170, Math.PI / 2, 30, true);
    [0, Math.PI].forEach(a => { g.beginPath(); g.arc(Math.cos(a) * 170, Math.sin(a) * 170, 7, 0, TAU); g.fill(); });
    drawIcon(g, p, 0, -40, 150);
    banner(52, 62, 306, "VISA FILE");
  } else if (i % 3 === 1) {                                // box
    g.lineWidth = 12; g.beginPath(); g.roundRect(-212, -170, 424, 340, 34); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.roundRect(-194, -152, 388, 304, 24); g.stroke();
    text(g, "YOUR VISA FILE", 0, -108, 34, ink, { weight: 600, font: HEAD_FONT, align: "center", max: 340 });
    drawIcon(g, p, 0, -20, 130);
    banner(62, 60, 340, short);
    text(g, "GOABROADLY", 0, 148, 17, ink, { weight: 600, font: HEAD_FONT, align: "center" });
  } else {                                                 // oval
    const oval = (rx, ry, w) => { g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke(); };
    oval(218, 184, 12); oval(198, 164, 3);
    text(g, group, 0, -108, 27, ink, { weight: 600, font: HEAD_FONT, align: "center", max: 300 });
    drawIcon(g, p, 0, -30, 120);
    banner(48, 58, 320, short);
    text(g, "GOABROADLY", 0, 146, 22, ink, { weight: 600, font: HEAD_FONT, align: "center" });
  }
  // worn rubber: speckles, and one side pressed a little lighter
  const rnd = seeded(97 + i);
  g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "destination-out";
  for (let k = 0; k < 1700; k++) { g.globalAlpha = .35 + rnd() * .65; g.beginPath(); g.arc(rnd() * 460, rnd() * 460, rnd() * rnd() * 3.4, 0, TAU); g.fill(); }
  const a = rnd() * TAU, fade = g.createLinearGradient(230 - Math.cos(a) * 230, 230 - Math.sin(a) * 230, 230 + Math.cos(a) * 230, 230 + Math.sin(a) * 230);
  fade.addColorStop(0, "rgba(0,0,0,0)"); fade.addColorStop(.55, "rgba(0,0,0,.06)"); fade.addColorStop(1, "rgba(0,0,0,.38)");
  g.globalAlpha = 1; g.fillStyle = fade; g.fillRect(0, 0, 460, 460);
  markCache.set(id, c); return c;
}
/* height field → normal map */
export function normalFrom(height, w, h, strength) {
  const c = makeCanvas(w, h), g = c.getContext("2d"), img = g.createImageData(w, h), d = img.data;
  const at = (x, y) => height[((y + h) % h) * w + ((x + w) % w)];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    let nx = (at(x - 1, y) - at(x + 1, y)) * strength, ny = (at(x, y + 1) - at(x, y - 1)) * strength;
    const len = Math.hypot(nx, ny, 1), k = (y * w + x) * 4;
    d[k] = (nx / len * .5 + .5) * 255; d[k + 1] = (ny / len * .5 + .5) * 255; d[k + 2] = (1 / len * .5 + .5) * 255; d[k + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
/* pebbled leather: raised cells with creases between them */
export function leatherHeight(w, h, cell, seed) {
  const rnd = seeded(seed), cols = Math.max(2, Math.round(w / cell)), rows = Math.max(2, Math.round(h / cell));
  const cw = w / cols, ch = h / rows, px = new Float32Array(cols * rows), py = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { px[j * cols + i] = (i + .12 + rnd() * .76) * cw; py[j * cols + i] = (j + .12 + rnd() * .76) * ch; }
  const out = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    const cj = Math.floor(y / ch);
    for (let x = 0; x < w; x++) {
      const ci = Math.floor(x / cw); let a = 1e9, b = 1e9;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const i = (ci + di + cols) % cols, j = (cj + dj + rows) % rows, n = j * cols + i;
        const dx = x - (px[n] + (ci + di - i) * cw), dy = y - (py[n] + (cj + dj - j) * ch), d = dx * dx + dy * dy;
        if (d < a) { b = a; a = d; } else if (d < b) b = d;
      }
      const crease = clamp01((Math.sqrt(b) - Math.sqrt(a)) / (cell * .42));
      out[y * w + x] = Math.sqrt(crease) + (rnd() - .5) * .14;
    }
  }
  return out;
}

export function coverArt(logo) {
  const W = 760, H = 1080, foil = makeCanvas(W, H), f = foil.getContext("2d");
  f.strokeStyle = f.fillStyle = "#fff"; f.lineCap = "round";
  f.lineWidth = 7; f.beginPath(); f.roundRect(46, 46, W - 92, H - 92, 26); f.stroke();
  f.lineWidth = 2.5; f.beginPath(); f.roundRect(64, 64, W - 128, H - 128, 16); f.stroke();
  // the name, in the company's own lettering
  if (logo) {
    const w = 520, h = w * logo.naturalHeight / logo.naturalWidth, tmp = makeCanvas(w, Math.ceil(h)), t = tmp.getContext("2d");
    t.drawImage(logo, 0, 0, w, h); t.globalCompositeOperation = "source-in"; t.fillStyle = "#fff"; t.fillRect(0, 0, w, h + 1);
    f.drawImage(tmp, (W - w) / 2, 150);
  } else text(f, "GoAbroadly", W / 2, 240, 96, "#fff", { weight: 600, font: HEAD_FONT, align: "center" });
  // emblem: a globe, its graticule, and a paper plane in orbit
  const cx = W / 2, cy = 548, R = 168;
  f.lineWidth = 6; f.beginPath(); f.arc(cx, cy, R, 0, TAU); f.stroke();
  f.lineWidth = 3.5;
  [.34, .7].forEach(k => { f.beginPath(); f.ellipse(cx, cy, R * k, R, 0, 0, TAU); f.stroke(); });
  f.beginPath(); f.moveTo(cx, cy - R); f.lineTo(cx, cy + R); f.moveTo(cx - R, cy); f.lineTo(cx + R, cy); f.stroke();
  [-.52, .52].forEach(k => { const half = R * Math.sqrt(1 - k * k); f.beginPath(); f.moveTo(cx - half, cy + R * k); f.lineTo(cx + half, cy + R * k); f.stroke(); });
  f.save(); f.translate(cx, cy); f.rotate(-.42);
  f.lineWidth = 5; f.beginPath(); f.ellipse(0, 0, R * 1.42, R * .5, 0, .25, TAU - .12); f.stroke();
  f.translate(R * 1.4, R * .06); f.rotate(-1.28); f.beginPath(); f.moveTo(34, 0); f.lineTo(-26, -24); f.lineTo(-12, 0); f.lineTo(-26, 24); f.closePath(); f.fill();
  f.restore();
  text(f, "VISA PASSPORT", W / 2, 862, 52, "#fff", { weight: 600, font: HEAD_FONT, align: "center", max: 600 });
  text(f, "Study  •  Work  •  Immigration", W / 2, 934, 31, "#fff", { weight: 500, font: HEAD_FONT, align: "center", max: 560 });

  const mask = f.getImageData(0, 0, W, H).data;
  const color = makeCanvas(W, H), c = color.getContext("2d"), orm = makeCanvas(W, H), o = orm.getContext("2d");
  const ci = c.createImageData(W, H), oi = o.createImageData(W, H), rnd = seeded(5);
  const grain = leatherHeight(W, H, 15, 31), height = new Float32Array(W * H);
  for (let k = 0; k < W * H; k++) {
    const m = mask[k * 4 + 3] / 255, x = k % W, y = (k / W) | 0;
    const wear = 1 + Math.sin(x * .011 + y * .004) * .05 + Math.sin(y * .017 - x * .008) * .04 + (rnd() - .5) * .07;
    const shade = (.78 + .3 * clamp01(grain[k])) * wear;
    ci.data[k * 4] = mix(17 * shade, 232, m); ci.data[k * 4 + 1] = mix(33 * shade, 190, m); ci.data[k * 4 + 2] = mix(78 * shade, 104, m); ci.data[k * 4 + 3] = 255;
    oi.data[k * 4] = 255; oi.data[k * 4 + 1] = mix(150 - grain[k] * 30, 74, m); oi.data[k * 4 + 2] = m * 255; oi.data[k * 4 + 3] = 255;
    height[k] = mix(grain[k], .15 + grain[k] * .18, m) - m * .55;          // the foil is pressed into the hide
  }
  c.putImageData(ci, 0, 0); o.putImageData(oi, 0, 0);
  return { color, orm, normal: normalFrom(height, W, H, 1.5) };
}

