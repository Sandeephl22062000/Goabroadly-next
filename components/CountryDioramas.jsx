"use client";
import { useEffect, useRef } from "react";

// Brings the country cards' landmark windows to life (components/three/dioramaScene.js), loaded once the grid is
// close to the screen. Until then, and wherever WebGL 2 is missing or the GPU drops the context, each card keeps
// its postcard drawing. Renders nothing visible itself: it finds the cards around it.
export default function CountryDioramas() {
  const ref = useRef(null);
  useEffect(() => {
    const host = ref.current?.closest(".ca");
    if (!host) return;
    const gl = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
    if (!gl) return;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let alive = true, scene = null;
    const slots = [...host.querySelectorAll("canvas[data-diorama]")].map(el => ({ el, slug: el.dataset.diorama, ink: el.dataset.ink, card: el.closest(".cc"), view: el.parentElement }));
    const onLost = () => { host.classList.remove("d3"); scene?.dispose(); scene = null; };
    const load = () => import("./three/dioramaScene")
      .then(m => (alive ? m.createDioramas({ slots, reduced, onLost }) : null))
      .then(s => { if (!s) return; if (!alive) { s.dispose(); return; } scene = s; host.classList.add("d3"); })
      .catch(err => console.warn("Country cards: keeping the postcards.", err));
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); load(); } }, { rootMargin: "600px 0px" });
    io.observe(host);
    return () => { alive = false; io.disconnect(); scene?.dispose(); scene = null; host.classList.remove("d3"); };
  }, []);
  return <span ref={ref} hidden />;
}
