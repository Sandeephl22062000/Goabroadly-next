"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { Plane } from "./Icon";

/**
 * The /services stage rail: the four stages (Plan, Apply, Visa, Land) as markers on a line. On desktop it sits on the
 * left of the panels and a paper plane flies down the line as you scroll through the stages; on phones and tablets it
 * is a sticky bar under the header with the same markers and no plane. The marker of the stage in view lights up.
 * Each marker is a link to its stage's heading. stages: [{ id, name }], ids of the stage headings' list items.
 */
export default function StageRail({ stages }: { stages: { id: string; name: string }[] }) {
  const [cur, setCur] = useState(0);
  const rail = useRef<HTMLElement>(null);
  const n = stages.length;

  useEffect(() => {
    let raf = 0;
    const els = stages.map(s => document.getElementById(s.id));
    const end = els[0]?.closest("ol");
    const paint = () => {
      raf = 0;
      const mark = innerHeight * .4;
      const tops = els.map(el => (el ? el.getBoundingClientRect().top : Infinity));
      const bottom = end ? end.getBoundingClientRect().bottom : Infinity;
      let i = 0;
      tops.forEach((t, k) => { if (t < mark) i = k; });
      const from = tops[i] ?? 0, to = tops[i + 1] ?? bottom;
      const f = Math.min(1, Math.max(0, (mark - from) / Math.max(1, to - from)));
      const y = tops[0]! > mark ? 0 : Math.min(1, (i + f) / Math.max(1, n - 1));   // marker i to marker i + 1 during stage i
      rail.current?.style.setProperty("--y", y.toFixed(4));
      setCur(prev => (prev === i ? prev : i));
    };
    const on = () => { if (!raf) raf = requestAnimationFrame(paint); };
    paint();
    addEventListener("scroll", on, { passive: true }); addEventListener("resize", on);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", on); removeEventListener("resize", on); };
  }, [stages, n]);

  return (
    <nav ref={rail} className="srail" aria-label="Journey stages" style={{ "--n": n } as CSSProperties}>
      <ol>
        {stages.map((s, i) => (
          <li key={s.id} className={i === cur ? "on" : i < cur ? "done" : undefined} style={{ "--i": i } as CSSProperties}>
            <a href={`#${s.id}`} aria-current={i === cur ? "step" : undefined}><i aria-hidden="true" /><span>{s.name}</span></a>
          </li>
        ))}
      </ol>
      <span className="srail-plane" aria-hidden="true"><Plane /></span>
    </nav>
  );
}
