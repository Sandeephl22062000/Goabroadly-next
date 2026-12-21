// The journey as a flat map: land as dots, Ahmedabad in orange and arcs to the four cities of the journey globe.
// Server component, drawn as one small SVG. It is the globe's poster, and the whole picture in lite and static modes
// (components/JourneySection.tsx).
import { LAND_N, LAND } from "./three/landMask";
import { CITIES, HOME } from "./three/journeyPlaces";

const W = 720, TOP = 75, BOTTOM = -50, H = Math.round((TOP - BOTTOM) * 2), CELL = 6;
const px = (lat: number, lon: number): [number, number] => [(lon + 180) * 2, (TOP - lat) * 2];

// one dot per CELL × CELL block of the map that has land in it (computed once per server)
let dots: string | undefined;
function landPath(): string {
  if (dots) return dots;
  const bits = Uint8Array.from(Buffer.from(LAND, "base64")), GA = Math.PI * (3 - Math.sqrt(5)), seen = new Set<string>();
  let d = "";
  for (let i = 0; i < LAND_N; i++) {
    if (!(((bits[i >> 3] ?? 0) >> (i & 7)) & 1)) continue;
    const y = 1 - (i + .5) * 2 / LAND_N, r = Math.sqrt(1 - y * y), a = i * GA;
    const lat = Math.asin(y) * 180 / Math.PI, lon = Math.atan2(Math.cos(a) * r, Math.sin(a) * r) * 180 / Math.PI;
    if (lat > TOP || lat < BOTTOM) continue;
    const [x, yy] = px(lat, lon), cx = Math.floor(x / CELL), cy = Math.floor(yy / CELL), key = cx + "," + cy;
    if (seen.has(key)) continue;
    seen.add(key); d += `M${cx * CELL + CELL / 2} ${cy * CELL + CELL / 2}h0`;
  }
  return (dots = d);
}

export default function RouteMap({ className }: { className?: string }) {
  const [hx, hy] = px(HOME.lat, HOME.lon);
  return (
    <svg className={`route-map${className ? " " + className : ""}`} viewBox={`0 0 ${W} ${H}`} role="img"
      aria-label="Map of routes from Ahmedabad to London, Toronto, Sydney and Berlin">
      <path d={landPath()} className="rm-land" />
      {CITIES.map((c, i) => {
        const [x, y] = px(c.lat, c.lon), mx = (hx + x) / 2, my = Math.min(hy, y) - Math.abs(x - hx) * .28 - 10;
        return (
          <g key={c.name} className="rm-route" style={{ "--i": i } as React.CSSProperties}>
            <path d={`M${hx} ${hy}Q${mx} ${my} ${x} ${y}`} pathLength={1} />
            <circle cx={x} cy={y} r={4} />
            <text x={x} y={y - 9} textAnchor="middle">{c.name}</text>
          </g>
        );
      })}
      <circle className="rm-home-pulse" cx={hx} cy={hy} r={9} />
      <circle className="rm-home" cx={hx} cy={hy} r={5} />
      <text className="rm-home-t" x={hx} y={hy + 20} textAnchor="middle">Ahmedabad</text>
    </svg>
  );
}
