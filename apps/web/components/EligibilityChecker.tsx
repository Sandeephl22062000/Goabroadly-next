"use client";
import Link from "next/link";
import { useId, useState, type CSSProperties, type FormEvent } from "react";
import { IELTS_BANDS, OFFER, QUALIFICATIONS, checkEligibility, type Answers, type Result } from "@/data/eligibility";
import { trackEvent } from "@/lib/client/track";

/**
 * The home page's eligibility checker (the live site's three questions). Works entirely in the browser with the rule
 * table in data/eligibility.ts: nothing is sent or stored. The result shows on a gauge whose needle swings from
 * -90° to its place in 900 ms (instantly with reduced motion), on a card that tilts in 3D.
 */
export default function EligibilityChecker() {
  const id = useId();
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [run, setRun] = useState(0);              // restarts the needle on every check

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const qualification = String(f.get("qualification") ?? ""), ielts = String(f.get("ielts") ?? ""), offer = String(f.get("offer") ?? "");
    if (!qualification) return setError("Please select your highest qualification.");
    if (!ielts) return setError("Please select your IELTS band.");
    if (!offer) return setError("Please indicate if you have a university offer.");
    setError("");
    const r = checkEligibility({ qualification, ielts, offer } as Answers);
    setResult(r);
    trackEvent("eligibility_submit", { score: Math.round(r.score * 100) });
    setRun(r => r + 1);
  };

  const angle = result ? -90 + result.score * 180 : -90;
  return (
    <div className="el-grid">
      <form className="el-form rv" onSubmit={submit} noValidate aria-describedby={`${id}-note`}>
        <h3>Check your eligibility</h3>
        <label>Highest qualification
          <select name="qualification" defaultValue=""><option value="" disabled>Select your highest qualification</option>{QUALIFICATIONS.map(q => <option key={q}>{q}</option>)}</select>
        </label>
        <label>IELTS overall band
          <select name="ielts" defaultValue=""><option value="" disabled>Select your IELTS band</option>{IELTS_BANDS.map(q => <option key={q}>{q}</option>)}</select>
        </label>
        <label>University offer
          <select name="offer" defaultValue=""><option value="" disabled>Do you have a university offer?</option>{OFFER.map(q => <option key={q}>{q}</option>)}</select>
        </label>
        <button className="btn btn-p" type="submit">Check eligibility</button>
        <p className="el-err" role="alert">{error}</p>
        <p className="el-note" id={`${id}-note`}>We do not store these answers: the check runs on your device. It is a first indication, not a visa decision.</p>
      </form>

      <div className={`el-card tilt rv${result ? " has" : ""}`} data-tilt>
        <svg className="el-gauge" viewBox="0 0 220 128" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-g`} x1="0" x2="1"><stop offset="0" stopColor="#C62828" /><stop offset=".5" stopColor="#FF8A3D" /><stop offset="1" stopColor="#6EE7F9" /></linearGradient>
          </defs>
          <path d="M20 112a90 90 0 0 1 180 0" className="el-track" />
          <path d="M20 112a90 90 0 0 1 180 0" stroke={`url(#${id}-g)`} className="el-arc" />
          {[-90, -45, 0, 45, 90].map(a => <line key={a} x1="110" y1="30" x2="110" y2="38" className="el-tick" transform={`rotate(${a} 110 112)`} />)}
          <g key={run} className="el-needle" style={{ "--a": `${angle}deg` } as CSSProperties}>
            <path d="M107 112 110 36l3 76Z" />
          </g>
          <circle cx="110" cy="112" r="9" className="el-hub" />
        </svg>
        <div className="el-out" aria-live="polite">
          {result ? (
            <>
              <p className="el-label">{result.label}</p>
              <p>{result.text}</p>
              <Link className="btn btn-p" href="/free-assessment">Book Free Consultation</Link>
            </>
          ) : <p className="el-wait">Answer the three questions to see where you stand.</p>}
        </div>
      </div>
    </div>
  );
}
