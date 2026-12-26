"use client";
import { useEffect, useState } from "react";
import { officeNow } from "@/lib/site";

// Is the Ahmedabad office open? Monday to Saturday, 9:30 AM to 6:30 PM IST
export function OpenNow() {
  const [yes, setYes] = useState(null);
  useEffect(() => { setYes(officeNow().open); }, []);
  return <p className={`open${yes ? " yes" : ""}`}><i /><span>{yes === null ? "Checking hours…" : yes ? "Office open now" : "Office closed now, we reply within 24 hours"}</span></p>;
}

// Reading progress along the top of a blog post: how far down the article the reader is, 0 to 1
export function ReadBar() {
  const [k, setK] = useState(0);
  useEffect(() => {
    const f = () => { const a = document.querySelector(".article"); if (!a) return; const r = a.getBoundingClientRect(); setK(Math.min(1, Math.max(0, (innerHeight * 0.4 - r.top) / r.height))); };
    f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f);
  }, []);
  // a 3 px bar in --accent, and a 24 px paper plane flying along at its tip (styles: .readbar in globals.css)
  return (
    <div className="readbar" aria-hidden="true" style={{ "--read": k.toFixed(3) }}>
      <i className="readbar-fill" />
      <svg className="readbar-plane" viewBox="0 0 24 24" width="24" height="24"><path d="M21 16v-2l-8-5V3.5a1.5 1.5 0 0 0-3 0V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5z" /></svg>
    </div>
  );
}
