// The site's loader: a wireframe globe turning in 3D, a folded paper plane circling it on a tilted orbit with its trail,
// and the logo. Pure CSS 3D (app/loader.css), so it shows at once, before any script or 3D library has loaded.
// `full` covers the screen (the home page while its frame loads); `overlay` covers the page under the header while the
// next page loads (components/RouteLoader.tsx); otherwise it sits in the page. `done` fades it out.
import type { CSSProperties } from "react";
import Image from "next/image";

const MERIDIANS = [0, 30, 60, 90, 120, 150];
// latitude rings: height on the globe (share of its size) and diameter (share of its size)
const PARALLELS = [[0, 1], [0.25, 0.866], [-0.25, 0.866], [0.4, 0.6], [-0.4, 0.6]] as const;
// the cities lit up on the globe: longitude and latitude in degrees
const CITIES = [[0, 20], [70, -10], [140, 35], [210, 5], [285, -30]] as const;

export default function Loader({ full = false, overlay = false, done = false, label = "Preparing your journey" }: {
  full?: boolean; overlay?: boolean; done?: boolean; label?: string;
}) {
  return (
    <div className={`gl${full ? " gl-full" : overlay ? " gl-overlay" : ""}${done ? " is-done" : ""}`} role="status" aria-live="polite" aria-hidden={done || undefined}>
      <div className="gl-stage" aria-hidden="true">
        <div className="gl-world">
          <div className="gl-core" />
          <div className="gl-globe">
            {MERIDIANS.map(a => <i key={`m${a}`} className="gl-m" style={{ "--a": `${a}deg` } as CSSProperties} />)}
            {PARALLELS.map(([y, w]) => <i key={`p${y}`} className={`gl-p${y === 0 ? " gl-eq" : ""}`} style={{ "--y": y, "--w": w } as CSSProperties} />)}
            {CITIES.map(([lon, lat]) => <i key={`c${lon}`} className="gl-c" style={{ "--lon": `${lon}deg`, "--lat": `${lat}deg` } as CSSProperties} />)}
          </div>
          <div className="gl-orbit">
            <div className="gl-ring" />
            <div className="gl-spin">
              <div className="gl-tail" />
              <div className="gl-plane">
                <i className="gl-wing gl-l" /><i className="gl-wing gl-r" /><i className="gl-keel" />
              </div>
            </div>
          </div>
        </div>
        <div className="gl-shadow" />
      </div>
      {full && (
        <p className="gl-logo" aria-hidden="true">
          <Image className="gl-lg-d" src="/logo-d.webp" width={480} height={106} alt="" loading="lazy" />
          <Image className="gl-lg-l" src="/logo-l.webp" width={480} height={106} alt="" loading="lazy" />
        </p>
      )}
      <p className="gl-text">{label}<span className="gl-dots" aria-hidden="true"><i>.</i><i>.</i><i>.</i></span></p>
    </div>
  );
}
