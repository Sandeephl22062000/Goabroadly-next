// The journey passport's printed artwork, all drawn on 2D canvases: the two pages of each country's spread (its city,
// landmark and visa options; its stamp box), the ink mark each stamp leaves and the gold-foil cover. Shared by the 3D
// booklet (journeyPassportScene.js) and the flat pages shown where no 3D scene runs (JourneyPassport.jsx). No three.js
// here, so the flat pages never load it. It is deliberately its own object: no national emblem, no document numbers,
// and the stamps say "dream destination", never "approved" or "entry".
//   a page: { slug, name, city, landmark, ink, visas: string[] }  (lib/passport.js)

export const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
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

/* ── the landmarks as line drawings in a 400 × 300 box, one per country slug ── */
function strokePath(g, d) { g.stroke(new Path2D(d)); }
function waves(g, y, x0 = 20, x1 = 380) {
  for (let k = 0; k < 3; k++) {
    let d = `M${x0 + k * 18} ${y + k * 9}`;
    for (let x = x0 + k * 18; x < x1 - k * 18; x += 28) d += ` q7 -4 14 0 t14 0`;
    strokePath(g, d);
  }
}
const DRAW = {
  "uk": g => {                                                   // London
    strokePath(g, "M126 270V100H174V270 M137 100V270 M150 100V270 M163 100V270 M120 100H180V62H120Z M122 62L150 8L178 62 M150 8V0 M120 270H180");
    g.beginPath(); g.arc(150, 81, 15, 0, TAU); g.stroke(); strokePath(g, "M150 81V70 M150 81L159 85");
    for (let y = 124; y < 262; y += 26) strokePath(g, `M126 ${y}H174`);
    strokePath(g, "M184 270V204H330V270 M184 204L190 190L196 204 M214 204L220 186L226 204 M244 204L250 190L256 204 M274 204L280 186L286 204 M304 204L310 190L316 204 M330 270V150H368V270 M330 150L336 130L342 150 M356 150L362 130L368 150 M349 150V112");
    for (let x = 194; x < 326; x += 18) strokePath(g, `M${x} 262V232Q${x + 5} 222 ${x + 10} 232V262`);
    strokePath(g, "M20 270H380"); waves(g, 279);
  },
  "canada": g => {                                                   // Toronto
    strokePath(g, "M188 270L196 124 M212 270L204 124 M200 270V130 M196 108L198 70 M204 108L202 70 M198 54V4 M202 54V30");
    strokePath(g, "M172 112Q200 96 228 112Q224 126 200 128Q176 126 172 112Z M172 112H228 M188 70H212L208 56H192Z");
    strokePath(g, "M60 270Q62 224 108 224Q154 224 156 270 M72 250H144 M108 224V270");
    strokePath(g, "M224 270V196H248V270 M254 270V160H280V270 M286 270V208H312V270 M318 270V182H340V270 M28 270V212H50V270 M346 270V226H372V270");
    for (let y = 172; y < 264; y += 12) strokePath(g, `M258 ${y}H276 ${y > 200 ? `M228 ${y}H244` : ""}`);
    strokePath(g, "M20 270H380"); waves(g, 279);
  },
  "australia": g => {                                                   // Sydney
    strokePath(g, "M62 232C70 160 108 108 168 78C150 130 156 190 178 232Z M128 232C140 176 172 138 224 116C208 156 212 200 232 232Z M190 232C200 196 224 172 266 160C254 184 256 212 272 232Z M62 232C50 204 40 188 24 180C34 200 36 218 40 232Z");
    strokePath(g, "M168 78C140 130 128 180 128 232 M224 116C200 160 190 196 190 232 M266 160C248 186 244 210 246 232");
    strokePath(g, "M26 232H290V252H26Z M44 252V262 M90 252V262 M140 252V262 M196 252V262 M250 252V262");
    strokePath(g, "M270 214Q330 108 394 214 M270 228Q330 138 394 228 M262 214H398");
    for (let x = 288; x < 384; x += 16) strokePath(g, `M${x} 214V${214 - 52 * (1 - ((x - 332) / 62) ** 2) + 8}`);
    waves(g, 272);
  },
  "usa": g => {                                                   // New York
    strokePath(g, "M118 270H282L262 244H138Z M152 244V206H248V244 M162 206V160H238V206 M170 160V150H230V160");
    for (let x = 176; x < 232; x += 16) strokePath(g, `M${x} 168V200`);
    strokePath(g, "M180 150C184 122 186 108 188 96C192 90 208 90 212 96C216 112 218 128 222 150Z M192 100C188 120 192 134 186 150 M204 100C206 122 200 136 208 150");
    g.beginPath(); g.arc(200, 80, 11, 0, TAU); g.stroke();
    for (let k = -3; k <= 3; k++) { const a = k * .42; strokePath(g, `M${200 + Math.sin(a) * 13} ${80 - Math.cos(a) * 13}L${200 + Math.sin(a) * 26} ${80 - Math.cos(a) * 26}`); }
    strokePath(g, "M212 98L232 70L234 42 M218 104L240 74L241 42 M229 42H246L243 32H232Z M237 32C228 22 236 14 238 6C246 16 248 22 237 32 M184 104L166 112L172 140L188 132Z");
    strokePath(g, "M20 270H118 M282 270H380 M40 270V232H56V270 M62 270V214H80V270 M330 270V222H348V270 M354 270V244H370V270"); waves(g, 279);
  },
  "germany": g => {                                                   // Berlin
    strokePath(g, "M58 270H342 M66 262H334 M72 148H328V128H72Z M64 128H336 M140 128V100H260V128 M134 100H266");
    for (let x = 84; x <= 316; x += 46.4) strokePath(g, `M${x - 8} 262L${x - 6} 154M${x + 8} 262L${x + 6} 154M${x} 258V158M${x - 12} 154H${x + 12}`);
    for (let x = 80; x < 326; x += 12) strokePath(g, `M${x} 133V143`);
    for (let k = 0; k < 4; k++) { const x = 156 + k * 27; strokePath(g, `M${x} 100V86C${x} 78 ${x + 4} 76 ${x + 5} 68L${x + 12} 72L${x + 8} 78C${x + 16} 80 ${x + 18} 86 ${x + 16} 100`); }
    strokePath(g, "M200 78V44 M194 58L206 52 M212 74V28"); g.beginPath(); g.arc(212, 22, 7, 0, TAU); g.stroke();
    strokePath(g, "M20 270V232L42 214L64 232V262 M336 262V232L358 214L380 232V270");
  },
  "ireland": g => {                                                   // Dublin
    strokePath(g, "M194 238L200 2L206 238");
    strokePath(g, "M36 252Q200 128 364 252 M36 232Q200 108 364 232 M36 252V262 M364 252V262 M20 262H56V232 M380 262H344V232");
    for (let x = 56; x < 356; x += 20) { const t = (x - 36) / 328, y = 252 - 4 * t * (1 - t) * 62; strokePath(g, `M${x} ${y}V${y - 20}`); }
    [110, 200, 290].forEach(x => { const t = (x - 36) / 328, y = 232 - 4 * t * (1 - t) * 62; strokePath(g, `M${x - 22} ${y + 6}C${x - 22} ${y - 40} ${x + 22} ${y - 40} ${x + 22} ${y + 6}`); g.beginPath(); g.arc(x, y - 31, 5, 0, TAU); g.stroke(); });
    strokePath(g, "M30 224V160H116V196 M30 160L73 140L116 160 M44 168V210 M60 168V206 M76 168V198 M92 168V192"); waves(g, 272);
  },
  "new-zealand": g => {                                                   // Auckland
    strokePath(g, "M192 270L196 124 M208 270L204 124 M170 270L194 220 M230 270L206 220 M196 92V60 M204 92V60 M200 48V4");
    strokePath(g, "M196 124L178 108H222L204 124 M178 108V100H222V108 M186 100V92H214V100 M190 60H210L206 48H194Z");
    strokePath(g, "M14 262Q70 250 96 216Q108 206 122 214Q156 252 190 262 M230 262V220H252V262 M258 262V200H280V262 M286 262V230H306V262 M312 262V210H330V262");
    [60, 300, 348].forEach(x => strokePath(g, `M${x} 282V244C${x + 18} 256 ${x + 20} 270 ${x + 22} 280Z M${x - 8} 284H${x + 28}`));
    strokePath(g, "M14 262H380"); waves(g, 290, 60, 300);
  },
  "france": g => {                                                   // Paris
    strokePath(g, "M106 270C150 222 180 160 193 48 M294 270C250 222 220 160 207 48 M138 270C166 232 188 180 197 60 M262 270C234 232 212 180 203 60 M193 48H207 M196 48V36H204V48 M200 36V2");
    strokePath(g, "M124 222H276V210H124Z M158 160H242V150H158Z M188 76H212V70H188Z M138 270C150 232 250 232 262 270");
    strokePath(g, "M158 210L226 160 M242 210L174 160 M174 150L214 112 M226 150L186 112 M184 112H216 M186 112L208 78 M214 112L192 78");
    for (let x = 136; x < 270; x += 14) strokePath(g, `M${x} 212V220`);
    strokePath(g, "M20 270H380 M30 270V252Q44 234 58 252V270 M70 270V256Q82 240 94 256V270 M306 270V256Q318 240 330 256V270 M342 270V252Q356 234 370 252V270"); waves(g, 280);
  },
  "netherlands": g => {                                                   // Amsterdam
    strokePath(g, "M154 260L174 128H226L246 260Z M174 128C176 104 224 104 226 128 M190 260V232Q200 222 210 232V260 M180 160H220 M172 200H228");
    const hx = 200, hy = 118;
    [-45, 45, 135, 225].forEach(deg => {
      const a = deg * D2R, c = Math.cos(a), s = Math.sin(a), at = (r, o) => `${hx + c * r - s * o} ${hy + s * r + c * o}`;
      let d = `M${hx} ${hy}L${at(112, 0)} M${at(26, 0)}L${at(26, 22)}L${at(112, 22)}L${at(112, 0)} M${at(26, 11)}L${at(112, 11)}`;
      for (let r = 40; r < 112; r += 15) d += `M${at(r, 0)}L${at(r, 22)}`;
      strokePath(g, d);
    });
    g.beginPath(); g.arc(hx, hy, 6, 0, TAU); g.stroke();
    strokePath(g, "M20 260V214L34 198L48 214V260 M48 260V206L64 190L80 206V260 M80 260V222L94 208L108 222V260 M300 260L310 202H334L344 260 M310 202C312 190 332 190 334 202 M300 178L344 222 M344 178L300 222");
    for (let x = 30; x < 376; x += 18) strokePath(g, `M${x} 288V276 M${x - 5} 270C${x - 4} 280 ${x + 4} 280 ${x + 5} 270L${x} 275Z`);
    strokePath(g, "M14 260H386");
  },
  "singapore": g => {                                                   // Singapore
    [128, 206, 284].forEach(x => { strokePath(g, `M${x - 24} 262C${x - 12} 190 ${x - 14} 140 ${x - 14} 82H${x + 14}C${x + 14} 140 ${x + 12} 190 ${x + 24} 262Z M${x} 262V82`); for (let y = 100; y < 252; y += 16) strokePath(g, `M${x - 13} ${y}H${x + 13}`); });
    strokePath(g, "M84 66H318C350 66 366 60 382 52C372 76 344 82 316 82H104C94 80 86 74 84 66Z M96 66C110 58 130 58 142 66 M160 66C176 56 196 56 210 66 M230 66C244 58 266 58 278 66");
    [[40, 168], [72, 196]].forEach(([x, y]) => { let d = `M${x - 4} 262L${x - 2} ${y + 26}M${x + 4} 262L${x + 2} ${y + 26}`; for (let k = -4; k <= 4; k++) d += `M${x} ${y + 26}Q${x + k * 3} ${y + 6} ${x + k * 8} ${y - 6 + Math.abs(k) * 1.6}`; strokePath(g, d + `M${x - 34} ${y}Q${x} ${y - 20} ${x + 34} ${y}`); });
    strokePath(g, "M20 262H380"); waves(g, 272);
  }
};
// a country without its own drawing: a globe, with a paper plane on its way
const GLOBE = g => {
  g.beginPath(); g.arc(200, 150, 110, 0, TAU); g.stroke();
  [.36, .72].forEach(k => { g.beginPath(); g.ellipse(200, 150, 110 * k, 110, 0, 0, TAU); g.stroke(); });
  strokePath(g, "M200 40V260 M90 150H310 M108 92H292 M108 208H292");
  strokePath(g, "M300 60 352 40 332 92 320 76Z M320 76 352 40 M248 110Q290 100 316 76");
  strokePath(g, "M20 270H380"); waves(g, 279);
};
export function drawLandmark(g, slug, x, y, scale, color, width) {
  g.save(); g.translate(x, y); g.scale(scale, scale);
  g.strokeStyle = color; g.lineWidth = width / scale; g.lineCap = "round"; g.lineJoin = "round";
  (DRAW[slug] || GLOBE)(g); g.restore();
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
/** The left page of spread k (of n): the city, the country, its landmark and the visa options we help with. */
export function drawLeftPage(c, p, k, n) {
  const g = c.getContext("2d"), { ink, city } = p;
  paper(g, ink, 11 + k * 7);
  text(g, "GoAbroadly journey passport", 62, 84, 23, "#6A6250");
  text(g, `${k + 1} of ${n}`, PW_PX - 62, 84, 23, "#6A6250", { align: "right" });
  text(g, city, 62, 190, 94, "#151C36", { weight: 600, font: HEAD_FONT, max: 576 });
  text(g, p.name, 64, 244, 36, ink, { weight: 600, font: HEAD_FONT, max: 576 });
  // engraved vignette
  g.save(); g.beginPath(); g.ellipse(350, 484, 292, 214, 0, 0, TAU); g.clip();
  g.strokeStyle = ink; g.lineWidth = 1;
  for (let y = 280; y < 700; y += 7) { g.globalAlpha = .26 * Math.max(0, 1 - (y - 280) / 330); g.beginPath(); g.moveTo(40, y); g.lineTo(660, y); g.stroke(); }
  g.restore();
  rosette(g, 350, 466, 190, 37, 62, ink, .13);
  drawLandmark(g, p.slug, 62, 268, 1.44, ink, 3.8);
  text(g, p.landmark, 350, 724, 26, "#6A6250", { align: "center", style: "italic", max: 560 });
  g.strokeStyle = "rgba(40,40,60,.25)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(62, 750); g.lineTo(638, 750); g.stroke();
  text(g, "Visa options we help with", 62, 800, 28, "#151C36", { weight: 600, font: HEAD_FONT });
  p.visas.slice(0, 4).forEach((v, j) => {
    const x = 62 + (j % 2) * 300, y = 852 + Math.floor(j / 2) * 54;
    g.fillStyle = ink; g.beginPath(); g.arc(x + 8, y - 10, 7, 0, TAU); g.fill();
    text(g, v, x + 30, y, 32, "#222A45", { max: p.visas.length > 1 ? 260 : 546 });
  });
  gutterShade(g, true);
}
/** The right page of spread k: the stamp box, empty or stamped, and who the journey belongs to. */
export function drawRightPage(c, p, k, stamped, name) {
  const g = c.getContext("2d"), { ink } = p;
  paper(g, ink, 503 + k * 13);
  text(g, "Stamps", 62, 84, 23, "#6A6250");
  text(g, p.code, PW_PX - 62, 84, 23, "#6A6250", { align: "right" });
  rosette(g, 350, 430, 270, 41, 96, ink, .15);
  rosette(g, 350, 430, 170, 23, 40, ink, .12);
  if (stamped) {
    g.save(); g.globalCompositeOperation = "multiply"; g.translate(350, 430); g.rotate([-.13, .09, -.07, .12, -.1, .07, -.12, .1, -.08, .11][k % 10]);
    g.drawImage(stampMark(p, k), -230, -230); g.restore();
  } else {
    g.save(); g.strokeStyle = ink; g.globalAlpha = .55; g.lineWidth = 3; g.setLineDash([12, 12]); g.beginPath(); g.arc(350, 430, 196, 0, TAU); g.stroke(); g.restore();
    text(g, "Your stamp goes here", 350, 440, 30, "#6A6250", { align: "center" });
  }
  text(g, "This journey belongs to", 62, 760, 25, "#6A6250");
  text(g, name || "You", 62, 832, 62, "#1B2552", { weight: 500, font: HEAD_FONT, style: "italic", max: 576 });
  g.strokeStyle = "rgba(40,40,60,.35)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(62, 856); g.lineTo(638, 856); g.stroke();
  text(g, `Ahmedabad to ${p.city}`, 62, 912, 28, "#222A45");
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
  const i = k, c = makeCanvas(460, 460), g = c.getContext("2d"), ink = p.ink, city = p.city.toUpperCase();
  g.translate(230, 230); g.strokeStyle = g.fillStyle = ink; g.lineJoin = "round";
  const ring = (r, w) => { g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); };
  const banner = (y, h, w) => {
    g.save(); g.globalCompositeOperation = "destination-out"; g.fillRect(-w / 2, y, w, h); g.restore();
    g.lineWidth = 5; g.strokeRect(-w / 2, y, w, h);
    text(g, city, 0, y + h * .74, h * .72, ink, { weight: 600, font: HEAD_FONT, align: "center", max: w - 22 });
  };
  if (i % 3 === 0) {                                       // round
    ring(214, 12); ring(196, 3); ring(144, 4);
    arcText(g, "DREAM DESTINATION", 170, -Math.PI / 2, 30);
    arcText(g, "GOABROADLY", 170, Math.PI / 2, 30, true);
    [0, Math.PI].forEach(a => { g.beginPath(); g.arc(Math.cos(a) * 170, Math.sin(a) * 170, 7, 0, TAU); g.fill(); });
    drawLandmark(g, p.slug, -124, -126, .62, ink, 5.6);
    banner(52, 62, 306);
  } else if (i % 3 === 1) {                                // box
    g.lineWidth = 12; g.beginPath(); g.roundRect(-212, -170, 424, 340, 34); g.stroke();
    g.lineWidth = 3; g.beginPath(); g.roundRect(-194, -152, 388, 304, 24); g.stroke();
    text(g, "NEXT STOP", 0, -104, 38, ink, { weight: 600, font: HEAD_FONT, align: "center" });
    drawLandmark(g, p.slug, -124, -102, .62, ink, 5.6);
    banner(72, 60, 330);
    text(g, "GOABROADLY", 0, -140 + 288, 17, ink, { weight: 600, font: HEAD_FONT, align: "center" });
  } else {                                                 // oval
    const oval = (rx, ry, w) => { g.lineWidth = w; g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.stroke(); };
    oval(218, 184, 12); oval(198, 164, 3);
    text(g, "DREAM DESTINATION", 0, -108, 27, ink, { weight: 600, font: HEAD_FONT, align: "center" });
    drawLandmark(g, p.slug, -116, -108, .58, ink, 5.6);
    banner(58, 58, 300);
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
  text(f, "JOURNEY PASSPORT", W / 2, 862, 52, "#fff", { weight: 600, font: HEAD_FONT, align: "center", max: 600 });
  text(f, "Study  •  Work  •  Visit  •  PR", W / 2, 934, 31, "#fff", { weight: 500, font: HEAD_FONT, align: "center", max: 560 });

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

