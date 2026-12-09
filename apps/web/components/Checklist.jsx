"use client";
import { useEffect, useState } from "react";

// Tick documents off as you gather them; remembered in this browser only
export default function Checklist({ storageKey, items, intro }) {
  const key = "ga-check:" + storageKey;
  const [done, setDone] = useState([]);
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(key) || "[]")); } catch (e) {} }, [key]);
  const save = next => { setDone(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch (e) {} };
  const toggle = i => save(done.includes(i) ? done.filter(x => x !== i) : [...done, i]);
  const p = Math.round((done.length / items.length) * 100);
  return (
    <div className="check">
      <div>
        <p style={{ color: "var(--muted)", marginBottom: 16 }}>{intro}</p>
        <ul>
          {items.map(([t, d], i) => (
            <li key={t}><label>
              <input type="checkbox" checked={done.includes(i)} onChange={() => toggle(i)} />
              <span className="box" aria-hidden="true" />
              <span><b>{t}</b>{d && <small>{d}</small>}</span>
            </label></li>
          ))}
        </ul>
      </div>
      <div className="ring" aria-live="polite" style={{ "--p": p }}>
        <svg viewBox="0 0 120 120" aria-hidden="true"><circle className="bg" cx="60" cy="60" r="50" pathLength="100" /><circle className="fg" cx="60" cy="60" r="50" pathLength="100" /></svg>
        <b>{p}%</b>
        <small>{done.length === items.length ? "Your file is ready to review with a counsellor" : `${done.length} of ${items.length} documents ready`}</small>
        <button type="button" onClick={() => save([])}>Clear ticks</button>
      </div>
    </div>
  );
}
