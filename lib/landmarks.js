// Line drawings of each destination's landmark, drawn on a canvas (ported from the artifact)
/* eslint-disable */
const TAU = Math.PI * 2, D2R = Math.PI / 180;
const LANDMARK = ["Big Ben", "CN Tower", "Sydney Opera House", "Statue of Liberty", "Brandenburg Gate",
  "The Spire and Ha'penny Bridge", "Sky Tower", "Eiffel Tower", "Dutch windmill", "Marina Bay Sands"];
const INK = ["#23469E", "#B12F2B", "#0F6E78", "#2E6B4B", "#8A4B12", "#1F6F43", "#27578F", "#6B2D82", "#B4531A", "#9E2560"];
const HEAD_FONT = '"Sora","Inter",system-ui,sans-serif', BODY_FONT = '"Inter",system-ui,sans-serif';

const makeCanvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const seeded = seed => () => (seed = (seed * 48271) % 2147483647) / 2147483647;

/* ── ten landmarks as line drawings in a 400 × 300 box ── */
function strokePath(g, d) { g.stroke(new Path2D(d)); }
function waves(g, y, x0 = 20, x1 = 380) {
  for (let k = 0; k < 3; k++) {
    let d = `M${x0 + k * 18} ${y + k * 9}`;
    for (let x = x0 + k * 18; x < x1 - k * 18; x += 28) d += ` q7 -4 14 0 t14 0`;
    strokePath(g, d);
  }
}
const DRAW = [
  g => {                                                   // London
    strokePath(g, "M126 270V100H174V270 M137 100V270 M150 100V270 M163 100V270 M120 100H180V62H120Z M122 62L150 8L178 62 M150 8V0 M120 270H180");
    g.beginPath(); g.arc(150, 81, 15, 0, TAU); g.stroke(); strokePath(g, "M150 81V70 M150 81L159 85");
    for (let y = 124; y < 262; y += 26) strokePath(g, `M126 ${y}H174`);
    strokePath(g, "M184 270V204H330V270 M184 204L190 190L196 204 M214 204L220 186L226 204 M244 204L250 190L256 204 M274 204L280 186L286 204 M304 204L310 190L316 204 M330 270V150H368V270 M330 150L336 130L342 150 M356 150L362 130L368 150 M349 150V112");
    for (let x = 194; x < 326; x += 18) strokePath(g, `M${x} 262V232Q${x + 5} 222 ${x + 10} 232V262`);
    strokePath(g, "M20 270H380"); waves(g, 279);
  },
  g => {                                                   // Toronto
    strokePath(g, "M188 270L196 124 M212 270L204 124 M200 270V130 M196 108L198 70 M204 108L202 70 M198 54V4 M202 54V30");
    strokePath(g, "M172 112Q200 96 228 112Q224 126 200 128Q176 126 172 112Z M172 112H228 M188 70H212L208 56H192Z");
    strokePath(g, "M60 270Q62 224 108 224Q154 224 156 270 M72 250H144 M108 224V270");
    strokePath(g, "M224 270V196H248V270 M254 270V160H280V270 M286 270V208H312V270 M318 270V182H340V270 M28 270V212H50V270 M346 270V226H372V270");
    for (let y = 172; y < 264; y += 12) strokePath(g, `M258 ${y}H276 ${y > 200 ? `M228 ${y}H244` : ""}`);
    strokePath(g, "M20 270H380"); waves(g, 279);
  },
  g => {                                                   // Sydney
    strokePath(g, "M62 232C70 160 108 108 168 78C150 130 156 190 178 232Z M128 232C140 176 172 138 224 116C208 156 212 200 232 232Z M190 232C200 196 224 172 266 160C254 184 256 212 272 232Z M62 232C50 204 40 188 24 180C34 200 36 218 40 232Z");
    strokePath(g, "M168 78C140 130 128 180 128 232 M224 116C200 160 190 196 190 232 M266 160C248 186 244 210 246 232");
    strokePath(g, "M26 232H290V252H26Z M44 252V262 M90 252V262 M140 252V262 M196 252V262 M250 252V262");
    strokePath(g, "M270 214Q330 108 394 214 M270 228Q330 138 394 228 M262 214H398");
    for (let x = 288; x < 384; x += 16) strokePath(g, `M${x} 214V${214 - 52 * (1 - ((x - 332) / 62) ** 2) + 8}`);
    waves(g, 272);
  },
  g => {                                                   // New York
    strokePath(g, "M118 270H282L262 244H138Z M152 244V206H248V244 M162 206V160H238V206 M170 160V150H230V160");
    for (let x = 176; x < 232; x += 16) strokePath(g, `M${x} 168V200`);
    strokePath(g, "M180 150C184 122 186 108 188 96C192 90 208 90 212 96C216 112 218 128 222 150Z M192 100C188 120 192 134 186 150 M204 100C206 122 200 136 208 150");
    g.beginPath(); g.arc(200, 80, 11, 0, TAU); g.stroke();
    for (let k = -3; k <= 3; k++) { const a = k * .42; strokePath(g, `M${200 + Math.sin(a) * 13} ${80 - Math.cos(a) * 13}L${200 + Math.sin(a) * 26} ${80 - Math.cos(a) * 26}`); }
    strokePath(g, "M212 98L232 70L234 42 M218 104L240 74L241 42 M229 42H246L243 32H232Z M237 32C228 22 236 14 238 6C246 16 248 22 237 32 M184 104L166 112L172 140L188 132Z");
    strokePath(g, "M20 270H118 M282 270H380 M40 270V232H56V270 M62 270V214H80V270 M330 270V222H348V270 M354 270V244H370V270"); waves(g, 279);
  },
  g => {                                                   // Berlin
    strokePath(g, "M58 270H342 M66 262H334 M72 148H328V128H72Z M64 128H336 M140 128V100H260V128 M134 100H266");
    for (let x = 84; x <= 316; x += 46.4) strokePath(g, `M${x - 8} 262L${x - 6} 154M${x + 8} 262L${x + 6} 154M${x} 258V158M${x - 12} 154H${x + 12}`);
    for (let x = 80; x < 326; x += 12) strokePath(g, `M${x} 133V143`);
    for (let k = 0; k < 4; k++) { const x = 156 + k * 27; strokePath(g, `M${x} 100V86C${x} 78 ${x + 4} 76 ${x + 5} 68L${x + 12} 72L${x + 8} 78C${x + 16} 80 ${x + 18} 86 ${x + 16} 100`); }
    strokePath(g, "M200 78V44 M194 58L206 52 M212 74V28"); g.beginPath(); g.arc(212, 22, 7, 0, TAU); g.stroke();
    strokePath(g, "M20 270V232L42 214L64 232V262 M336 262V232L358 214L380 232V270");
  },
  g => {                                                   // Dublin
    strokePath(g, "M194 238L200 2L206 238");
    strokePath(g, "M36 252Q200 128 364 252 M36 232Q200 108 364 232 M36 252V262 M364 252V262 M20 262H56V232 M380 262H344V232");
    for (let x = 56; x < 356; x += 20) { const t = (x - 36) / 328, y = 252 - 4 * t * (1 - t) * 62; strokePath(g, `M${x} ${y}V${y - 20}`); }
    [110, 200, 290].forEach(x => { const t = (x - 36) / 328, y = 232 - 4 * t * (1 - t) * 62; strokePath(g, `M${x - 22} ${y + 6}C${x - 22} ${y - 40} ${x + 22} ${y - 40} ${x + 22} ${y + 6}`); g.beginPath(); g.arc(x, y - 31, 5, 0, TAU); g.stroke(); });
    strokePath(g, "M30 224V160H116V196 M30 160L73 140L116 160 M44 168V210 M60 168V206 M76 168V198 M92 168V192"); waves(g, 272);
  },
  g => {                                                   // Auckland
    strokePath(g, "M192 270L196 124 M208 270L204 124 M170 270L194 220 M230 270L206 220 M196 92V60 M204 92V60 M200 48V4");
    strokePath(g, "M196 124L178 108H222L204 124 M178 108V100H222V108 M186 100V92H214V100 M190 60H210L206 48H194Z");
    strokePath(g, "M14 262Q70 250 96 216Q108 206 122 214Q156 252 190 262 M230 262V220H252V262 M258 262V200H280V262 M286 262V230H306V262 M312 262V210H330V262");
    [60, 300, 348].forEach(x => strokePath(g, `M${x} 282V244C${x + 18} 256 ${x + 20} 270 ${x + 22} 280Z M${x - 8} 284H${x + 28}`));
    strokePath(g, "M14 262H380"); waves(g, 290, 60, 300);
  },
  g => {                                                   // Paris
    strokePath(g, "M106 270C150 222 180 160 193 48 M294 270C250 222 220 160 207 48 M138 270C166 232 188 180 197 60 M262 270C234 232 212 180 203 60 M193 48H207 M196 48V36H204V48 M200 36V2");
    strokePath(g, "M124 222H276V210H124Z M158 160H242V150H158Z M188 76H212V70H188Z M138 270C150 232 250 232 262 270");
    strokePath(g, "M158 210L226 160 M242 210L174 160 M174 150L214 112 M226 150L186 112 M184 112H216 M186 112L208 78 M214 112L192 78");
    for (let x = 136; x < 270; x += 14) strokePath(g, `M${x} 212V220`);
    strokePath(g, "M20 270H380 M30 270V252Q44 234 58 252V270 M70 270V256Q82 240 94 256V270 M306 270V256Q318 240 330 256V270 M342 270V252Q356 234 370 252V270"); waves(g, 280);
  },
  g => {                                                   // Amsterdam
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
  g => {                                                   // Singapore
    [128, 206, 284].forEach(x => { strokePath(g, `M${x - 24} 262C${x - 12} 190 ${x - 14} 140 ${x - 14} 82H${x + 14}C${x + 14} 140 ${x + 12} 190 ${x + 24} 262Z M${x} 262V82`); for (let y = 100; y < 252; y += 16) strokePath(g, `M${x - 13} ${y}H${x + 13}`); });
    strokePath(g, "M84 66H318C350 66 366 60 382 52C372 76 344 82 316 82H104C94 80 86 74 84 66Z M96 66C110 58 130 58 142 66 M160 66C176 56 196 56 210 66 M230 66C244 58 266 58 278 66");
    [[40, 168], [72, 196]].forEach(([x, y]) => { let d = `M${x - 4} 262L${x - 2} ${y + 26}M${x + 4} 262L${x + 2} ${y + 26}`; for (let k = -4; k <= 4; k++) d += `M${x} ${y + 26}Q${x + k * 3} ${y + 6} ${x + k * 8} ${y - 6 + Math.abs(k) * 1.6}`; strokePath(g, d + `M${x - 34} ${y}Q${x} ${y - 20} ${x + 34} ${y}`); });
    strokePath(g, "M20 262H380"); waves(g, 272);
  }
];
function drawLandmark(g, i, x, y, scale, color, width) {
  g.save(); g.translate(x, y); g.scale(scale, scale);
  g.strokeStyle = color; g.lineWidth = width / scale; g.lineCap = "round"; g.lineJoin = "round";
  DRAW[i](g); g.restore();
}

/* ── security-style printing: wavy lines and rosettes ── */
function rosette(g, cx, cy, R, r, d, color, alpha) {
  g.save(); g.globalAlpha = alpha; g.strokeStyle = color; g.lineWidth = 1; g.beginPath();
  for (let t = 0; t <= TAU * r + .05; t += .035) {
    const x = cx + (R - r) * Math.cos(t) + d * Math.cos((R - r) / r * t), y = cy + (R - r) * Math.sin(t) - d * Math.sin((R - r) / r * t);
    t ? g.lineTo(x, y) : g.moveTo(x, y);
  }
  g.stroke(); g.restore();
}

export { DRAW, drawLandmark, rosette, seeded };
