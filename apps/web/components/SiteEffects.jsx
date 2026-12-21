"use client";
import { usePathname } from "next/navigation";
import { useEffect } from "react";

// Page-wide motion: reveal on scroll, hero lean, card tilt, steps, "on this page" chips, counters.
// Runs again after every client-side navigation and cleans up after itself.
export default function SiteEffects() {
  const path = usePathname();
  useEffect(() => {
    const $$ = s => [...document.querySelectorAll(s)];
    const REDUCED = matchMedia("(prefers-reduced-motion: reduce)").matches, FINE = matchMedia("(hover:hover) and (pointer:fine)").matches;
    const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
    const off = [], on = (t, ev, fn, o) => { t.addEventListener(ev, fn, o); off.push(() => t.removeEventListener(ev, fn, o)); };

    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add("shown"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -8% 0px" });
    $$(".rv").forEach(el => io.observe(el)); off.push(() => io.disconnect());
    const raf = requestAnimationFrame(() => document.querySelector(".ph")?.classList.add("in")); off.push(() => cancelAnimationFrame(raf));

    const p3s = $$(".p3-in"), p3 = p3s[0];
    if (p3 && !REDUCED) {
      on(window, "pointermove", e => {
        if (e.pointerType !== "mouse") return;
        const ry = -14 + (e.clientX / innerWidth - 0.5) * 26 + "deg", rx = 8 - (e.clientY / innerHeight - 0.5) * 18 + "deg";
        p3s.forEach(el => { el.style.setProperty("--ry", ry); el.style.setProperty("--rx", rx); });
      }, { passive: true });
      on(window, "scroll", () => { if (scrollY < innerHeight) p3.style.translate = `0 ${scrollY * 0.12}px`; }, { passive: true });
    }

    if (FINE && !REDUCED) $$("[data-tilt]").forEach(el => {
      on(el, "pointermove", e => {
        const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
        el.style.setProperty("--try", (x - 0.5) * 16 + "deg"); el.style.setProperty("--trx", (0.5 - y) * 16 + "deg");   // at most 8°
        el.style.setProperty("--mx", x * 100 + "%"); el.style.setProperty("--my", y * 100 + "%");
      });
      on(el, "pointerleave", () => { el.style.removeProperty("--try"); el.style.removeProperty("--trx"); });
    });

    const steps = $$(".steps, .jr"); // .jr = the services page spine
    const paintSteps = () => steps.forEach(ol => {
      const r = ol.getBoundingClientRect(), mark = innerHeight * 0.62;
      ol.style.setProperty("--fill", clamp((mark - r.top - 28) / Math.max(1, r.height - 56)).toFixed(3));
      let done = 0;
      [...ol.children].forEach(li => { const hit = li.getBoundingClientRect().top + 28 < mark; li.classList.toggle("on", hit); if (hit) done++; });
      const host = ol.parentElement;
      if (host?.classList.contains("proc")) { host.style.setProperty("--fill", ol.style.getPropertyValue("--fill")); host.style.setProperty("--cur", Math.max(1, done)); }
    });
    if (steps.length) { on(window, "scroll", paintSteps, { passive: true }); on(window, "resize", paintSteps); paintSteps(); }

    const toc = $$(".toc a, .legal-nav a");
    if (toc.length) {
      const targets = toc.map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
      const mark = () => {
        // the last target above the line; targets side by side in a grid row count as one, and the row's pick is the one
        // in the URL hash (just jumped to from the rail) or else its first
        let cur = targets[0], curTop = -Infinity;
        targets.forEach(t => {
          const top = t.getBoundingClientRect().top;
          if (top >= innerHeight * 0.35) return;
          if (top > curTop + 4) { cur = t; curTop = top; } else if (location.hash === "#" + t.id) cur = t;
        });
        toc.forEach(a => { const hit = a.getAttribute("href") === "#" + cur?.id; a.classList.toggle("on", hit); if (hit && a.closest(".toc")) { const ul = a.closest("ul"); if (ul && ul.scrollWidth > ul.clientWidth) ul.scrollLeft = a.offsetLeft - (ul.clientWidth - a.offsetWidth) / 2; } });
      };
      on(window, "scroll", mark, { passive: true }); mark();
    }

    const cio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; cio.unobserve(e.target);
      const el = e.target, to = +el.dataset.count, suf = el.dataset.suf || "", dec = (el.dataset.count.split(".")[1] || "").length;
      if (REDUCED) return;
      const t0 = performance.now(), step = t => {
        const k = clamp((t - t0) / 1400), v = to * (1 - Math.pow(1 - k, 3));
        el.textContent = (dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-IN")) + suf;
        if (k < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }), { threshold: 0.5 });
    $$("[data-count]").forEach(c => cio.observe(c)); off.push(() => cio.disconnect());

    const ticks = $$(".doc3:last-of-type li");
    if (ticks.length) {
      let k = 0; const tick = () => { ticks.forEach((t, i) => t.classList.toggle("on", i < k)); k = (k + 1) % (ticks.length + 2); };
      if (REDUCED) ticks.forEach(t => t.classList.add("on")); else { tick(); const id = setInterval(tick, 900); off.push(() => clearInterval(id)); }
    }
    // Services pages only (.svc): reading progress, stagger delays, hero spotlight, magnetic buttons.
    if (document.querySelector(".svc")) {
      const bar = document.querySelector(".svc-bar");
      if (bar && !REDUCED) {
        const prog = () => bar.style.setProperty("--sp", clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight)).toFixed(4));
        on(window, "scroll", prog, { passive: true }); on(window, "resize", prog); prog();
      }
      $$(".svc .cards, .svc .stats, .svc .phases").forEach(g => [...g.children].forEach((c, i) => c.style.setProperty("--d", (i % 3) * 0.11 + "s")));
      if (FINE && !REDUCED) {
        const ph = document.querySelector(".svc .ph");
        if (ph) {
          on(ph, "pointermove", e => { const r = ph.getBoundingClientRect(); ph.style.setProperty("--hx", e.clientX - r.left + "px"); ph.style.setProperty("--hy", e.clientY - r.top + "px"); });
        }
        $$(".svc .btn").forEach(b => {
          on(b, "pointermove", e => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * 0.18}px ${(e.clientY - r.top - r.height / 2) * 0.3}px`; });
          on(b, "pointerleave", () => { b.style.translate = ""; });
        });
      }
    }
    return () => off.forEach(f => f());
  }, [path]);
  return null;
}
