"use client";
import { useEffect, useRef, useState } from "react";
import { Plane } from "./Icon";
import { HONEYPOT_FIELD } from "@ga/shared/constants";
import { mailHref, telHref } from "@ga/shared/contact";
import { trackEvent } from "@/lib/client/track";

// Both forms post to the site's API (app/api/contact, app/api/consultation), which checks the fields again, saves the
// request for the admin (Enquiries, Consultation bookings) and answers { ok } or { error }. Their choices come from the
// database through the page (lib/data/forms.ts getFormChoices): the published countries and services, and the time
// slots set in the admin. The API accepts only those same lists.
async function send(url, data) {
  let res;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  } catch {
    throw new Error("Network error. Please try again.");
  }
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(typeof out.error === "string" ? out.error : "Something went wrong. Please try again.");
}

const Star = () => <span className="req-star">*</span>;
// a field people never see: bots fill it in, and the server then drops the request
const Trap = () => <input type="text" name={HONEYPOT_FIELD} tabIndex={-1} autoComplete="off" aria-hidden="true" defaultValue=""
  style={{ position: "absolute", left: "-9999px", width: 1, height: 1, opacity: 0 }} />;

function useDone() {
  const [done, setDone] = useState(false);
  const ref = useRef();
  useEffect(() => { if (done) ref.current?.focus(); }, [done]);
  return [done, setDone, ref];
}

// the line under the button: what happens next, then "sending…", or what went wrong
function useNote(idle) {
  const [note, setNote] = useState({ text: idle, error: false, busy: false });
  return [note, {
    busy: text => setNote({ text, error: false, busy: true }),
    fail: text => setNote({ text, error: true, busy: false }),
    reset: () => setNote({ text: idle, error: false, busy: false }),
  }];
}
const Note = ({ note }) => <p className={`form-note${note.error ? " error" : ""}`} role="status">{note.text}</p>;

/** @param {{ countries: readonly string[], services: readonly string[], contact: { phone: string, email: string } }} props */
export function ContactForm({ countries, services, contact }) {
  const [done, setDone, ref] = useDone();
  const [note, to] = useNote("We reply to every inquiry within 24 hours.");
  // the success moment: the hero's post box raises its flag and takes the letter (contactPostScene.js "ga:sent"),
  // and the mailbox here does the same; the submit itself is unchanged
  useEffect(() => {
    if (!done) return;
    dispatchEvent(new Event("ga:sent"));
    trackEvent("contact_submit");
  }, [done]);
  const submit = async e => {
    e.preventDefault();
    const form = e.currentTarget;
    if (note.busy || !form.reportValidity()) return;
    to.busy("Sending your inquiry…");
    try {
      await send("/api/contact", Object.fromEntries(new FormData(form)));
      to.reset(); setDone(true);
    } catch (err) {
      to.fail(err.message);
    }
  };
  if (done) return (
    <div className="form-done on" role="status" tabIndex={-1} ref={ref}>
      <div className="mbox" aria-hidden="true"><i className="mb-post" /><i className="mb-body"><i className="mb-slot" /><i className="mb-name">GoAbroadly</i></i><i className="mb-letter" /><i className="mb-flag" /></div>
      <h3>Inquiry sent</h3>
      <p className="reply24">We reply within 24 hours</p>
      <p style={{ color: "var(--muted)" }}>Thank you! We reply to every inquiry within 24 hours. To reach our team now, call <a href={telHref(contact.phone)}>{contact.phone}</a> or email <a href={mailHref(contact.email)}>{contact.email}</a>.</p>
      <div className="ctas" style={{ marginTop: 16 }}><button className="btn btn-s" type="button" onClick={() => setDone(false)}>Send another inquiry</button></div>
    </div>
  );
  return (
    <form className="form panel rv" onSubmit={submit} noValidate>
      <Trap />
      <label>Full name <Star /><input name="name" required autoComplete="name" /></label>
      <label>Email <Star /><input name="email" type="email" required autoComplete="email" /></label>
      <label>Phone number <Star /><input name="phone" type="tel" required autoComplete="tel" pattern="[0-9+ ]{10,15}" /></label>
      <label>Interested country <Star /><select name="country" required defaultValue=""><option value="">Choose a country</option>{countries.map(o => <option key={o}>{o}</option>)}</select></label>
      <label className="full">Service type <Star /><select name="service" required defaultValue=""><option value="">Choose a service</option>{services.map(o => <option key={o}>{o}</option>)}</select></label>
      <label className="full">Message <Star /><textarea name="message" required /></label>
      <div className="full"><button className="btn btn-p send" type="submit" disabled={note.busy}>Send Inquiry<span className="fly" aria-hidden="true"><Plane /></span></button></div>
      <Note note={note} />
    </form>
  );
}

/** @param {{ times: readonly string[] }} props */
export function AssessmentForm({ times }) {
  const [done, setDone, ref] = useDone();
  const [v, setV] = useState({ name: "", date: "", time: "" });
  const [sent, setSent] = useState({ name: "", phone: "" });
  const [min, setMin] = useState("");
  const [note, to] = useNote("A senior study abroad advisor will connect with you.");
  useEffect(() => { const t = new Date(); t.setDate(t.getDate() + 1); setMin(t.toISOString().slice(0, 10)); }, []);
  const on = k => e => setV(s => ({ ...s, [k]: e.target.value }));
  // the success moment: the hero's pass prints with your date and time, its board row says CONFIRMED and the stamp
  // lands (checkInScene.js "ga:booked"); the pass beside the form does the same (data-done). The submit is unchanged.
  useEffect(() => {
    if (!done) return;
    dispatchEvent(new CustomEvent("ga:booked", { detail: { name: sent.name, date: v.date, time: v.time } }));
    trackEvent("free_assessment_submit");
  }, [done, sent.name, v.date, v.time]);
  const date = v.date ? new Date(v.date + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
  const submit = async e => {
    e.preventDefault();
    const form = e.currentTarget;
    if (note.busy || !form.reportValidity()) return;
    // the field names the check-in desk scene listens to (name, date, time) are mapped to the booking API's names
    const f = Object.fromEntries(new FormData(form));
    to.busy("Booking your consultation…");
    try {
      await send("/api/consultation", { fullName: f.name, email: f.email, phone: f.phone, preferredDate: f.date, preferredTime: f.time, notes: f.notes, [HONEYPOT_FIELD]: f[HONEYPOT_FIELD] });
      setSent({ name: String(f.name).trim(), phone: String(f.phone).trim() });
      to.reset(); setDone(true);
    } catch (err) {
      to.fail(err.message);
    }
  };
  const again = () => { setV({ name: "", date: "", time: "" }); setDone(false); };
  return (
    <div className="two">
      <div>
        {done ? (
          <div className="form-done on" role="status" tabIndex={-1} ref={ref}>
            <h3>Consultation Booked!</h3>
            <p style={{ color: "var(--muted)" }}>Thank you, {sent.name}! Your free 1-on-1 counseling slot has been confirmed. Our senior study abroad counselor will call you at {sent.phone} on your selected date.</p>
            <div className="ctas" style={{ marginTop: 16 }}><button className="btn btn-s" type="button" onClick={again}>Book another</button></div>
          </div>
        ) : (
          <form className="form panel rv" onSubmit={submit} noValidate>
            <Trap />
            <label className="full">Full name <Star /><input name="name" required autoComplete="name" value={v.name} onChange={on("name")} /></label>
            <label>Email <Star /><input name="email" type="email" required autoComplete="email" /></label>
            <label>Phone <Star /><input name="phone" type="tel" required autoComplete="tel" pattern="[0-9+ ]{10,15}" /></label>
            <label id="pick-date">Preferred date <Star /><input name="date" type="date" required min={min} value={v.date} onChange={on("date")} /></label>
            <label id="pick-time">Preferred time <Star /><select name="time" required value={v.time} onChange={on("time")}><option value="">Choose a slot</option>{times.map(t => <option key={t}>{t}</option>)}</select></label>
            <label className="full">Notes (optional)<textarea name="notes" placeholder="Your target course, preferred countries or any questions" /></label>
            <div className="full"><button className="btn btn-p send" type="submit" disabled={note.busy}>Book Free Consultation<span className="fly" aria-hidden="true"><Plane /></span></button></div>
            <Note note={note} />
          </form>
        )}
      </div>
      <div>
        {/* the stamp and the torn stub are data attributes: changing className would drop the reveal's "shown" class */}
        <div className="bpass rv" data-ok={v.name.trim() && v.date && v.time ? "" : undefined} data-done={done ? "" : undefined} aria-hidden="true">
          <div className="m"><small>Consultation pass</small><b>{v.name.trim() || "Your name"}</b>
            <div className="route"><b>AMD</b><i /><b>Your dream country</b></div>
            <div className="row"><div><small>Date</small><b style={{ fontSize: 16 }}>{date || "Choose a date"}</b></div><div><small>Time</small><b style={{ fontSize: 16 }}>{v.time || "Choose a slot"}</b></div></div>
          </div>
          <div className="stub">GOABROADLY</div>
          <span className="pstamp">FREE<small>Consultation</small></span>
          <i className="bp-slot" />
          <span className="bp-conf">Confirmed</span>
        </div>
      </div>
    </div>
  );
}
