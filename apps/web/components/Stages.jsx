// The 3D object on the right of each page's hero
import Icon, { Plane } from "./Icon";
import LandmarkCanvas from "./LandmarkCanvas";

/** @param {{ country: { name: string, code: string, lm: number, ink: string }, title?: string, sub?: string, foot?: string }} props */
export function PostcardStage({ country, title, sub = "Greetings from", foot = "Your next chapter" }) {
  const { name, code, lm, ink } = country;
  return (
    <div className="p3" aria-hidden="true"><div className="p3-in"><div className="shadow" />
      <div className="float" style={{ inset: 0 }}>
        <div className="pass3"><small>GoAbroadly · journey pass</small><div className="route"><b>AMD</b><i /><b>{code}</b></div><small>Ahmedabad to {name}</small></div>
        <div className="card3" style={{ "--ink": ink }}>
          <LandmarkCanvas lm={lm} ink={ink} priority />
          <span className="pc-t">{title || name}</span><span className="pc-s">{sub}</span><span className="pc-f">{foot}</span>
        </div>
        <div className="stamp3" style={{ "--ink": ink }}><span>NEXT STOP<b>{code}</b>GOABROADLY</span></div>
      </div>
    </div></div>
  );
}

export function DocStage({ name, items, group }) {
  return (
    <div className="p3" aria-hidden="true"><div className="p3-in"><div className="shadow" />
      <div className="float" style={{ inset: 0 }}>
        <div className="doc3"><div className="lines"><i style={{ width: "60%" }} /><i /><i style={{ width: "80%" }} /><i /><i style={{ width: "70%" }} /></div></div>
        <div className="doc3"><div className="lines"><i style={{ width: "40%" }} /><i /><i style={{ width: "90%" }} /><i style={{ width: "75%" }} /></div></div>
        <div className="doc3"><small>{group} visa file</small><h3>{name}</h3><ul>{items.map(i => <li key={i}>{i}</li>)}</ul><div className="seal">GO<br />ABROADLY</div></div>
      </div>
    </div></div>
  );
}

const CHIP_POS = [{ left: 0, top: "12%" }, { right: 0, top: "26%" }, { left: "4%", bottom: "16%" }, { right: "6%", bottom: "8%" }];
export function TileStage({ icon, chips }) {
  return (
    <div className="p3" aria-hidden="true"><div className="p3-in"><div className="shadow" />
      <div className="float" style={{ inset: 0 }}>
        <div className="tile3"><div className="face" /><div className="face" /><div className="face" /><div className="face"><Icon name={icon} /></div><span className="ring3" /><span className="ring3 r2" /></div>
        {chips.slice(0, 4).map((t, i) => <span key={t} className="chip3" style={{ ...CHIP_POS[i], "--i": i, transform: `translateZ(${60 + i * 20}px)` }}><i />{t}</span>)}
        {[0, 1, 2, 3, 4, 5].map(i => <i key={i} className="spark3" style={{ "--i": i }} />)}
      </div>
    </div></div>
  );
}

/** @param {{ pins?: [string, import("react").CSSProperties][] }} props */
export function GlobeStage({ pins = [] }) {
  const rings = [0, 30, 60, 90, 120, 150].map(a => <i key={"y" + a} style={{ transform: `rotateY(${a}deg)` }} />)
    .concat([[0, 1], [-60, 0.94], [60, 0.94], [-110, 0.78], [110, 0.78]].map(([z, s]) => <i key={"x" + z} style={{ transform: `rotateX(90deg) translateZ(${z}px) scale(${s})` }} />));
  return (
    <div className="p3" aria-hidden="true"><div className="p3-in"><div className="shadow" />
      <div className="globe3"><div className="core" />{rings}</div>
      <div className="orbit3"><div className="plane"><Plane /></div></div>
      {pins.map(([t, pos], i) => <span key={t} className="pin3" style={{ ...pos, transform: `translateZ(${60 + i * 15}px)` }}>{t}</span>)}
    </div></div>
  );
}
