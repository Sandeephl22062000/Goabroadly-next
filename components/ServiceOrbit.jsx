// Hero stage for /services: all services on a slowly turning 3D ring around a glowing core
import Icon from "./Icon";

export default function ServiceOrbit({ icons }) {
  const step = 360 / icons.length;
  return (
    <div className="p3 orb" aria-hidden="true"><div className="p3-in"><div className="shadow" />
      <div className="orb-tilt">
        <div className="orb-core"><i /><i /><span /></div>
        <div className="orb-track" /><div className="orb-track t2" />
        <div className="orb-ring">
          {icons.map((n, i) => <span key={n} className={`orb-tile${i % 4 === 1 ? " hot" : ""}`} style={{ "--a": i * step + "deg", "--i": i }}><Icon name={n} /></span>)}
        </div>
      </div>
    </div></div>
  );
}
