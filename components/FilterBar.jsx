"use client";
import { useEffect, useState } from "react";

// Buttons that show only the items whose data-tags contain the chosen key
export default function FilterBar({ target, options, label }) {
  const [k, setK] = useState("");
  const [count, setCount] = useState(null);
  useEffect(() => {
    let n = 0;
    document.querySelectorAll(target).forEach(el => {
      const ok = !k || (el.dataset.tags || "").split(" ").includes(k);
      el.classList.toggle("hide", !ok); if (ok) n++;
    });
    setCount(k ? n : null);
  }, [k, target]);
  return (
    <>
      <div className="filters" role="group" aria-label={label}>
        {[["", "All"], ...options].map(([key, name]) => (
          <button key={name} type="button" aria-pressed={k === key} onClick={() => setK(key)}>{name}</button>
        ))}
      </div>
      <p className="sr" aria-live="polite">{count !== null ? `${count} shown` : ""}</p>
    </>
  );
}
