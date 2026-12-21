"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Fragment, useEffect, useRef } from "react";
import { detectSceneMode } from "@/hooks/useSceneMode";
import { gateStage } from "./three/stageGate";

// The /countries hero, ported from the landing page: a little world you spin to choose a destination. Type a name and
// it flies on the banner behind the plane; hold the button to take off and land in the country at the top.
// This file owns the state and the controls (drag, flick, tap, arrow keys, sideways trackpad, hold to take off,
// auto-spin); components/three/worldScene.js draws it, loaded only after the page is interactive. Without WebGL 2 a
// flat dial of airport codes stands in. Everything here is also reachable as a link in the cards below the hero.
//   items: [{ slug, name, short, city, code, ink, visa }] in wheel order; stats: [[value, suffix, label]]
const LINES = ["Spin the world.", "Pick your country.", "We'll get you there."];

export default function WorldHero({ items, stats }) {
  const router = useRouter();
  const R = useRef({});
  const ref = k => el => { R.current[k] = el; };

  useEffect(() => {
    const $ = R.current, N = items.length, STEP = Math.PI * 2 / N;
    const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const ac = new AbortController(), on = (t, ev, fn, o = {}) => t.addEventListener(ev, fn, { ...o, signal: ac.signal });
    const mod = k => ((k % N) + N) % N;
    const W = { phi: 0, target: 0, vel: 0, sel: -1, drag: null, auto: !REDUCED, charge: 0, charging: false, flight: null, over: false, seen: false, say: false };
    let view = null, dead = false, raf = 0, last = 0, pressedAt = 0, nudge = 0;
    const { hero, stage, dock, play, go, input, card, hint } = $;
    const who = () => input.value.trim().replace(/\s+/g, " ");
    const HOLD = REDUCED ? "Take off" : "Hold to take off";
    $.hold.textContent = HOLD;
    requestAnimationFrame(() => hero.classList.add("in"));

    // headline: shrink to fit, and one continuous gradient across the last line
    const fit = () => {
      const h1 = $.h1; h1.style.fontSize = "";
      const [a, b, g] = h1.querySelectorAll(".ln");
      const first = innerWidth >= 1024 ? a.offsetWidth + b.offsetWidth + 20 : Math.max(a.offsetWidth, b.offsetWidth);
      const widest = Math.max(first, g.offsetWidth), room = $.copy.clientWidth - 4;
      if (widest > room) h1.style.fontSize = parseFloat(getComputedStyle(h1).fontSize) * room / widest + "px";
      g.style.setProperty("--gw", g.offsetWidth * 1.6 + "px");
      g.querySelectorAll(".w>span").forEach(s => s.style.setProperty("--o", s.parentElement.offsetLeft - g.offsetLeft + "px"));
    };
    fit(); on(window, "resize", fit); document.fonts?.ready.then(() => !dead && fit());

    const paintPlay = () => { play.textContent = W.auto ? "❚❚" : "▶"; play.setAttribute("aria-label", W.auto ? "Pause the spinning" : "Start the spinning"); play.hidden = REDUCED; };
    paintPlay();
    const touched = () => { W.auto = false; paintPlay(); hint.classList.add("off"); };
    const bannerText = () => who() ? `${who()}, next stop ${items[W.sel].city}!` : `Next stop: ${items[W.sel].city}`;
    function paint(i, say) {
      W.sel = i;
      const { name, city } = items[i];
      if (say) $.say.textContent = `${city === name ? name : `${city}, ${name}`}.`;
      view?.select(i); view?.banner(bannerText());
    }

    // turn to destination i by the shorter way round
    const turnTo = i => { const k = Math.round(W.target / STEP), d = mod(i - mod(k) + N / 2) - N / 2; W.target = (k + d) * STEP; };
    const stepBy = dir => { W.target = (Math.round(W.target / STEP) + dir) * STEP; };
    const snap = phi => Math.round(phi / STEP) * STEP;
    const closeCard = () => { card.hidden = true; };
    const userTurn = fn => { if (W.flight) return; touched(); closeCard(); fn(); W.say = true; };

    on(dock, "click", e => { const b = e.target.closest("[data-step]"); if (b) userTurn(() => stepBy(+b.dataset.step)); });
    on(play, "click", () => { W.auto = !W.auto; paintPlay(); });
    on(input, "input", () => { touched(); if (W.sel >= 0) view?.banner(bannerText()); view?.cheer(); });
    on(input, "keydown", e => { if (e.key === "Enter") { e.preventDefault(); takeOff(); } });

    /* drag, flick, tap, arrow keys, sideways trackpad */
    on(stage, "pointerdown", e => {
      if (e.button || e.target.closest(".wh-land") || W.flight) return;
      W.drag = { last: e.clientX, t: performance.now(), v: 0, moved: 0 };
      W.vel = 0; stage.setPointerCapture(e.pointerId); stage.classList.add("drag");
    });
    on(stage, "pointermove", e => {
      const d = W.drag;
      if (!d) { const i = view?.pick(e) ?? -1; view?.hover(i); stage.style.cursor = i >= 0 ? "pointer" : ""; return; }
      const now = performance.now(), dx = e.clientX - d.last, turn = -dx / (view?.arm() || 400);
      d.moved += Math.abs(dx);
      if (d.moved > 6) { touched(); closeCard(); W.phi += turn; W.target = W.phi; d.v = d.v * .5 + turn / Math.max(.008, (now - d.t) / 1000) * .5; }
      d.last = e.clientX; d.t = now;
    });
    const release = e => {
      const d = W.drag; if (!d) return;
      W.drag = null; stage.classList.remove("drag");
      if (d.moved <= 6) {                                   // a tap: bring that landmark to the top
        const i = e.type === "pointerup" ? view?.pick(e) ?? -1 : -1;
        if (i >= 0) userTurn(() => turnTo(i));
        return;
      }
      const speed = performance.now() - d.t > 90 ? 0 : Math.max(-9, Math.min(9, d.v));
      W.target = snap(W.phi + speed * .22); W.vel = speed; W.say = true;
    };
    on(stage, "pointerup", release); on(stage, "pointercancel", release);
    on(stage, "pointerleave", () => view?.hover(-1));
    let wheelSum = 0, wheelAt = 0;
    on(stage, "wheel", e => {
      if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;  // vertical scrolling stays with the page
      e.preventDefault(); wheelSum += e.deltaX;
      if (Math.abs(wheelSum) > 60 && performance.now() - wheelAt > 260) { userTurn(() => stepBy(wheelSum > 0 ? 1 : -1)); wheelSum = 0; wheelAt = performance.now(); }
    }, { passive: false });
    on(stage, "keydown", e => {
      if (e.target !== stage) return;
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") { e.preventDefault(); userTurn(() => stepBy(e.key === "ArrowRight" ? 1 : -1)); }
      else if (e.key === "Enter") { e.preventDefault(); takeOff(); }
      else if (e.key === " ") {                             // Space pauses (or restarts) the auto-spin
        e.preventDefault(); if (REDUCED) return;
        W.auto = !W.auto; paintPlay(); hint.classList.add("off");
        $.say.textContent = W.auto ? "Spinning resumed." : `Spinning paused on ${items[W.sel].name}.`;
      }
    });
    [stage, dock].forEach(el => { on(el, "pointerenter", () => { W.over = true; }); on(el, "pointerleave", () => { W.over = false; }); });
    const auto = setInterval(() => {
      if (!W.auto || W.over || W.drag || W.flight || !card.hidden || !W.seen || document.hidden || scrollY > 80) return;
      if (hero.contains(document.activeElement)) return;
      stepBy(1); W.say = false;
    }, 3800);

    /* hold to take off */
    on(go, "pointerdown", e => {
      if (e.button || W.flight || REDUCED) return;
      touched(); closeCard(); W.charging = true; pressedAt = performance.now(); go.setPointerCapture?.(e.pointerId);
    });
    const stopCharge = () => {
      if (!W.charging) return;
      W.charging = false;
      if (!W.flight && performance.now() - pressedAt < 450) {
        clearTimeout(nudge); $.hold.textContent = "Keep holding…";
        nudge = setTimeout(() => { $.hold.textContent = HOLD; }, 1400);
      }
    };
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(t => on(go, t, stopCharge));
    on(go, "contextmenu", e => e.preventDefault());
    on(go, "click", e => { if (e.detail === 0 || REDUCED) takeOff(); });   // keyboard and assistive tech: no holding needed

    function takeOff() {
      if (W.flight || W.sel < 0) return;
      touched(); closeCard(); W.charging = false; W.charge = 0;
      const i = mod(Math.round(W.target / STEP)), end = Math.round(W.target / STEP) * STEP;
      if (REDUCED || !view?.flies) { W.phi = W.target = end; paint(i); return landed(i); }
      go.disabled = true; go.style.setProperty("--charge", 1);
      const sr = stage.getBoundingClientRect();
      if (sr.top < 60 || sr.top > innerHeight * .5) scrollBy({ top: sr.top - 80, behavior: "smooth" });
      W.flight = { t: 0, at: performance.now(), from: W.phi, to: end + Math.PI * 2, i };
    }
    function landed(i) {
      const { slug, short, city, visa } = items[i];
      $.landTitle.textContent = `Touchdown in ${city}${who() ? ", " + who() : ""}!`;
      $.landText.textContent = `That was the quick trip. Let's plan the real one, starting with your ${visa}.`;
      $.explore.href = `/countries/${slug}`; $.explore.textContent = `Explore ${short}`;
      card.hidden = false; go.disabled = false; go.style.setProperty("--charge", 0);
      view?.burst();
      if (hero.getBoundingClientRect().bottom > innerHeight * .5) $.landTitle.focus({ preventScroll: true });
      const r = card.getBoundingClientRect();
      if (r.top < 90 || r.bottom > innerHeight) card.scrollIntoView({ block: "center", behavior: REDUCED ? "auto" : "smooth" });
    }
    on($.again, "click", () => { closeCard(); stage.focus({ preventScroll: true }); });
    on(card, "keydown", e => { if (e.key === "Escape") { closeCard(); stage.focus({ preventScroll: true }); } });

    /* the one clock: physics here, drawing in the view */
    function tick(now) {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(.05, (now - last) / 1000 || .016); last = now;
      if (W.flight) {
        const f = W.flight; f.t = Math.min(1, (performance.now() - f.at) / 3000);
        const k = f.t < .5 ? 4 * f.t ** 3 : 1 - (-2 * f.t + 2) ** 3 / 2;
        W.phi = f.from + (f.to - f.from) * k;
        if (f.t === 1) { W.phi = W.target = f.to; W.vel = 0; W.flight = null; paint(f.i); landed(f.i); }
      } else if (!W.drag) {
        if (REDUCED) W.phi = W.target;
        else { W.vel += ((W.target - W.phi) * 46 - W.vel * 11) * dt; W.phi += W.vel * dt; }   // a soft spring: a touch of overshoot
      }
      if (W.charging && !W.flight) { W.charge = Math.min(1, (performance.now() - pressedAt) / 1100); if (W.charge >= 1) takeOff(); }
      else if (!W.flight) W.charge = Math.max(0, W.charge - dt * 3);
      if (!W.flight) go.style.setProperty("--charge", W.charge.toFixed(3));
      const top = mod(Math.round(W.phi / STEP));
      if (!W.flight && top !== W.sel) paint(top, W.say && !W.drag);
      view?.draw(dt);
    }
    const run = () => {
      const should = W.seen && !document.hidden && !dead;
      if (should && !raf) { last = performance.now(); raf = requestAnimationFrame(tick); }
      else if (!should && raf) { cancelAnimationFrame(raf); raf = 0; }
    };
    // one WebGL scene draws at a time on a page (the hero, or the country cards' dioramas further down)
    const ungate = gateStage(hero, v => { W.seen = v; run(); }, { rootMargin: "0px" });

    /* flat fallback: a dial of airport codes (no WebGL 2, or the GPU dropped the context) */
    function flatWorld() {
      view?.dispose?.(); view = null;
      $.gl.hidden = true; W.flight = null; go.disabled = false;
      const el = document.createElement("div"); el.className = "wh-fb"; el.setAttribute("aria-hidden", "true");
      el.innerHTML = `<p></p><div class="disc"></div>` + items.map(it => `<b style="--c:${it.ink}">${it.code}</b>`).join("");
      stage.prepend(el);
      const marks = [...el.querySelectorAll("b")], caption = el.querySelector("p"); let seen = null;
      view = {
        flies: false, arm: () => 332, pick: () => -1, hover() {}, banner() {}, cheer() {}, burst() {}, select() { seen = null; },
        draw() {
          const key = W.phi.toFixed(3) + W.sel;
          if (key === seen) return; seen = key;
          if (W.sel >= 0) caption.textContent = items[W.sel].name;
          marks.forEach((m, i) => { m.style.transform = `rotate(${i * STEP - W.phi}rad)`; m.classList.toggle("on", i === W.sel); });
        },
        dispose() { el.remove(); },
      };
      if (W.sel >= 0) view.select(W.sel);
    }

    paint(0); run();
    // static mode (reduced motion, Save-Data, no WebGL 2, a low-end phone): the flat dial of airport codes
    if (detectSceneMode() === "static") flatWorld();
    else import("./three/worldScene")
      .then(m => {
        if (dead) return;
        view = m.createWorld({ canvas: $.gl, hero, stage, screen: $.screen, items, W, reduced: REDUCED, onLost: flatWorld });
        view.select(W.sel); view.banner(bannerText());
        hero.classList.add("ready");
      })
      .catch(err => { console.warn("Hero: using the flat world.", err); if (!dead) flatWorld(); });

    return () => {
      dead = true; ac.abort(); ungate(); clearInterval(auto); clearTimeout(nudge); cancelAnimationFrame(raf);
      view?.dispose?.(); view = null;
    };
  }, [items]);

  // the landing card's links change with the country, so they are plain anchors that route on the client
  const route = e => { e.preventDefault(); router.push(e.currentTarget.getAttribute("href")); };
  let k = 0;
  return (
    <section className="wh" ref={ref("hero")} aria-labelledby="wh-title">
      <div className="wh-aurora" aria-hidden="true" />
      <canvas className="wh-gl" ref={ref("gl")} aria-hidden="true" />

      <div className="wh-screen" ref={ref("screen")}>
        <div className="wh-copy" ref={ref("copy")}>
          <h1 id="wh-title" ref={ref("h1")} aria-label={LINES.join(" ")}>
            {LINES.map((line, i) => (
              <Fragment key={line}>
                {i > 0 && " "}
                <span className={`ln${i === 2 ? " grad" : ""}`} aria-hidden="true">
                  {line.split(" ").map((w, j) => <Fragment key={j}>{j > 0 && " "}<span className="w"><span style={{ "--k": k++ }}>{w}</span></span></Fragment>)}
                </span>
              </Fragment>
            ))}
          </h1>
          <div className="wh-actions wh-intro">
            <Link className="btn btn-p" href="/free-assessment">Book Free Consultation
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 9h12m-5-5 5 5-5 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></Link>
          </div>
        </div>

        <div className="wh-stage" ref={ref("stage")} tabIndex={0} role="group"
          aria-label="Spin the world to choose a destination. Drag it, or use the left and right arrow keys. Press Enter to take off, Space to pause the spinning.">
          <p className="wh-hint" ref={ref("hint")}>
            <svg viewBox="0 0 30 16" aria-hidden="true"><path d="M2 8h26M7 3 2 8l5 5M23 3l5 5-5 5" fill="none" stroke="#6EE7F9" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            <span>Drag the world to spin it</span>
          </p>
          <div className="wh-land" ref={ref("card")} hidden>
            <h2 tabIndex={-1} ref={ref("landTitle")} />
            <p ref={ref("landText")} />
            <div>
              <a className="btn btn-p" href="/free-assessment" onClick={route}>Book Free Consultation</a>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- routed by onClick (route), href changes at run time */}
              <a className="btn btn-s" href="/countries" ref={ref("explore")} onClick={route}>Explore</a>
            </div>
            <button type="button" className="wh-again" ref={ref("again")}>Keep exploring</button>
          </div>
          <p className="sr" aria-live="polite" ref={ref("say")} />
        </div>

        <div className="wh-dock wh-intro" ref={ref("dock")}>
          <div className="wh-bar wh-glass">
            <button type="button" className="wh-arrow" data-step="-1" aria-label="Previous destination">‹</button>
            <label className="wh-field"><span>Your name</span>
              <input ref={ref("input")} type="text" maxLength={18} autoComplete="given-name" spellCheck={false} placeholder="It flies behind the plane" /></label>
            <button type="button" className="wh-go" ref={ref("go")}><i aria-hidden="true" />
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 3 3 10.5l7 2.5 2.5 7L21 3ZM10 13l5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span ref={ref("hold")}>Hold to take off</span></button>
            <button type="button" className="wh-arrow" data-step="1" aria-label="Next destination">›</button>
            <button type="button" className="wh-play" ref={ref("play")} aria-label="Pause the spinning">❚❚</button>
          </div>
        </div>
      </div>

      <ul className="wh-stats wh-glass wh-intro" aria-label="GoAbroadly in numbers">
        {stats.map(([n, suf, label, note]) => (
          <li key={label}><b><span data-count={n} data-suf={suf}>{Number(n).toLocaleString("en-IN") + suf}</span>{note && <em aria-hidden="true">{note}</em>}</b><span>{label}</span></li>
        ))}
      </ul>
      <a className="wh-cue" href="#destinations" aria-label="Scroll to the destinations" />
      <div className="wh-grain" aria-hidden="true" />
    </section>
  );
}
