"use client";
import { useEffect, useState } from "react";
import { officeNow } from "@/lib/site";

// Is the Ahmedabad office open? Monday to Saturday, 9:30 AM to 6:30 PM IST
export function OpenNow() {
  const [yes, setYes] = useState(null);
  useEffect(() => { setYes(officeNow().open); }, []);
  return <p className={`open${yes ? " yes" : ""}`}><i /><span>{yes === null ? "Checking hours…" : yes ? "Office open now" : "Office closed now, we reply within 24 hours"}</span></p>;
}

// Reading progress along the top of a blog post
export function ReadBar() {
  const [k, setK] = useState(0);
  useEffect(() => {
    const f = () => { const a = document.querySelector(".article"); if (!a) return; const r = a.getBoundingClientRect(); setK(Math.min(1, Math.max(0, (innerHeight * 0.4 - r.top) / r.height))); };
    f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f);
  }, []);
  return <div className="readbar" aria-hidden="true" style={{ "--read": k.toFixed(3) }} />;
}
