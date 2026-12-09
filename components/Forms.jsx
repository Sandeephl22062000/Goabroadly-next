"use client";
import { useEffect, useRef, useState } from "react";
import { Plane } from "./Icon";

// Both forms are previews: they check the fields but send nothing.
// To go live, replace the body of `send` with a call to your booking API or email service.
async function send(/* data */) { return { preview: true }; }

const COUNTRY_OPTS = ["United Kingdom", "United States", "Canada", "Australia", "Germany", "Ireland", "New Zealand", "Netherlands"];
export const SERVICE_OPTS = ["Study Abroad Counseling", "University Application", "Visa Assistance", "Scholarship Guidance", "Test Preparation", "Work & Immigration"];
export const TIMES = ["09:00 AM", "10:00 AM", "11:00 AM", "02:00 PM", "03:00 PM", "04:00 PM", "05:00 PM"];
const Star = () => <span className="req-star">*</span>;

function useDone() {
  const [done, setDone] = useState(false);
  const ref = useRef();
  useEffect(() => { if (done) ref.current?.focus(); }, [done]);
  return [done, setDone, ref];
}

export function ContactForm() {
  const [done, setDone, ref] = useDone();
  const submit = async e => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    await send(Object.fromEntries(new FormData(e.currentTarget))); setDone(true);
  };
  if (done) return (
    <div className="form-done on" role="status" tabIndex={-1} ref={ref}>
      <div className="env3" aria-hidden="true"><i className="b" /><i className="l" /><i className="f" /><i className="s">GA</i><span className="p"><Plane /></span></div>
      <h3>Inquiry ready</h3>
      <p style={{ color: "var(--muted)" }}>This preview doesn&apos;t send messages. To reach our team now, call <a href="tel:+917096177568">+91 70961 77568</a> or email <a href="mailto:info@goabroadly.in">info@goabroadly.in</a>.</p>
      <div className="ctas" style={{ marginTop: 16 }}><button className="btn btn-s" type="button" onClick={() => setDone(false)}>Edit my inquiry</button></div>
    </div>
  );
  return (
    <form className="form panel rv" onSubmit={submit} noValidate>
      <label>Full name <Star /><input name="name" required autoComplete="name" /></label>
      <label>Email <Star /><input name="email" type="email" required autoComplete="email" /></label>
      <label>Phone number <Star /><input name="phone" type="tel" required autoComplete="tel" pattern="[0-9+ ]{10,15}" /></label>
      <label>Interested country <Star /><select name="country" required defaultValue=""><option value="">Choose a country</option>{COUNTRY_OPTS.map(o => <option key={o}>{o}</option>)}</select></label>
      <label className="full">Service type <Star /><select name="service" required defaultValue=""><option value="">Choose a service</option>{SERVICE_OPTS.map(o => <option key={o}>{o}</option>)}</select></label>
      <label className="full">Message <Star /><textarea name="message" required /></label>
      <div className="full"><button className="btn btn-p send" type="submit">Send Inquiry<span className="fly" aria-hidden="true"><Plane /></span></button></div>
      <p className="form-note">Preview version: your details are not sent anywhere.</p>
    </form>
  );
}

export function AssessmentForm() {
  const [done, setDone, ref] = useDone();
  const [v, setV] = useState({ name: "", date: "", time: "" });
  const [min, setMin] = useState("");
  useEffect(() => { const t = new Date(); t.setDate(t.getDate() + 1); setMin(t.toISOString().slice(0, 10)); }, []);
  const on = k => e => setV(s => ({ ...s, [k]: e.target.value }));
  const date = v.date ? new Date(v.date + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "";
  const submit = async e => {
    e.preventDefault();
    if (!e.currentTarget.reportValidity()) return;
    await send(Object.fromEntries(new FormData(e.currentTarget))); setDone(true);
  };
  return (
    <div className="two">
      <div>
        {done ? (
          <div className="form-done on" role="status" tabIndex={-1} ref={ref}>
            <h3>Your consultation pass is ready</h3>
            <p style={{ color: "var(--muted)" }}>This preview isn&apos;t connected to the booking system, so nothing has been booked. Call <a href="tel:+917096177568">+91 70961 77568</a> to confirm a slot.</p>
            <div className="ctas" style={{ marginTop: 16 }}><button className="btn btn-s" type="button" onClick={() => setDone(false)}>Edit details</button></div>
          </div>
        ) : (
          <form className="form panel rv" onSubmit={submit} noValidate>
            <label className="full">Full name <Star /><input name="name" required autoComplete="name" value={v.name} onChange={on("name")} /></label>
            <label>Email <Star /><input name="email" type="email" required autoComplete="email" /></label>
            <label>Phone <Star /><input name="phone" type="tel" required autoComplete="tel" pattern="[0-9+ ]{10,15}" /></label>
            <label id="pick-date">Preferred date <Star /><input name="date" type="date" required min={min} value={v.date} onChange={on("date")} /></label>
            <label id="pick-time">Preferred time <Star /><select name="time" required value={v.time} onChange={on("time")}><option value="">Choose a slot</option>{TIMES.map(t => <option key={t}>{t}</option>)}</select></label>
            <label className="full">Notes (optional)<textarea name="notes" placeholder="Your target course, preferred countries or any questions" /></label>
            <div className="full"><button className="btn btn-p send" type="submit">Book Free Consultation<span className="fly" aria-hidden="true"><Plane /></span></button></div>
            <p className="form-note">Preview version: your details are not sent anywhere.</p>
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
        </div>
      </div>
    </div>
  );
}
