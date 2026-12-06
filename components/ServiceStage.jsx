// Hero stage for /services/[slug]: the service's icon tile, with its process steps floating around it in 3D
import Icon from "./Icon";

const POS = [
  { left: "-3%", top: "5%", z: 90, ry: 20 }, { right: "-5%", top: "19%", z: 140, ry: -20 }, { left: "-7%", top: "47%", z: 60, ry: 16 },
  { right: "-3%", top: "62%", z: 115, ry: -16 }, { left: "14%", bottom: "0%", z: 160, ry: 8 },
];

export default function ServiceStage({ icon, steps }) {
  return (
    <div className="p3 ss" aria-hidden="true"><div className="p3-in"><div className="shadow" />
      <div className="float" style={{ inset: 0 }}>
        <div className="tile3"><div className="face" /><div className="face" /><div className="face" /><div className="face"><Icon name={icon} /></div><span className="ring3" /><span className="ring3 r2" /></div>
        {steps.slice(0, 5).map((t, i) => {
          const { z, ry, ...pos } = POS[i];
          return <span key={t} className="sstep" style={{ ...pos, "--i": i, transform: `translateZ(${z}px) rotateY(${ry}deg)` }}><b>{i + 1}</b><em>{t}</em></span>;
        })}
        {[0, 1, 2, 3, 4, 5].map(i => <i key={i} className="spark3" style={{ "--i": i }} />)}
      </div>
    </div></div>
  );
}
