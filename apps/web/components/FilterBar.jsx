"use client";
import { useEffect, useRef, useState } from "react";

// Buttons that show only the items whose data-tags contain the chosen key.
//   fade: optional selector of the list's container: it fades out, the items change, it fades back in (300 ms in all;
//         instant with reduced motion)
//   event: optional window event to announce the choice with ({ detail: { key, name } }), e.g. "ga:topic", which the
//          /blog journal hero listens to
/** @param {{ target: string, options: [string, string][], label: string, fade?: string | null, event?: string | null }} props */
export default function FilterBar({ target, options, label, fade = null, event = null }) {
  const [k, setK] = useState("");
  const [count, setCount] = useState(null);
  const first = useRef(true);
  useEffect(() => {
    const apply = () => {
      let n = 0;
      document.querySelectorAll(target).forEach(el => {
        const ok = !k || (el.dataset.tags || "").split(" ").includes(k);
        el.classList.toggle("hide", !ok); if (ok) n++;
      });
      setCount(k ? n : null);
    };
    const box = fade && !first.current && !matchMedia("(prefers-reduced-motion: reduce)").matches ? document.querySelector(fade) : null;
    first.current = false;
    if (!box) { apply(); return; }
    box.classList.add("fading");
    const t = setTimeout(() => { apply(); box.classList.remove("fading"); }, 150);
    return () => { clearTimeout(t); box.classList.remove("fading"); };
  }, [k, target, fade]);
  const pick = (key, name) => {
    setK(key);
    if (event) dispatchEvent(new CustomEvent(event, { detail: { key, name: key ? name : "" } }));
  };
  return (
    <>
      <div className="filters" role="group" aria-label={label}>
        {[["", "All"], ...options].map(([key, name]) => (
          <button key={name} type="button" aria-pressed={k === key} onClick={() => pick(key, name)}>{name}</button>
        ))}
      </div>
      <p className="sr" aria-live="polite">{count !== null ? `${count} shown` : ""}</p>
    </>
  );
}
