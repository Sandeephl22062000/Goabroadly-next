// At most one WebGL scene draws at a time: of the stages that are on screen, the one that shows the most of itself
// runs; the others hold their last frame. Nothing runs while the tab is hidden. Free of three.js, so the page code
// that owns a loop (WorldHero, the dioramas) can use it without pulling three into the page's first bundle.
const stages = new Set();
let raf = 0, listening = false;

function decide() {
  raf = 0;
  let best = null;
  for (const s of stages) if (s.ratio > 0 && (!best || s.ratio > best.ratio)) best = s;
  for (const s of stages) s.set(s === best && !document.hidden);
}
const schedule = () => { if (!raf) raf = requestAnimationFrame(decide); };

const STEPS = Array.from({ length: 21 }, (_, i) => i / 20);

/**
 * Registers a stage element. onRun(true | false) is called when it may (or may no longer) draw. Returns a release
 * function. rootMargin widens what counts as "on screen" (a little, so a stage starts just before it scrolls in).
 */
export function gateStage(el, onRun, { rootMargin = "80px" } = {}) {
  if (!listening) { listening = true; document.addEventListener("visibilitychange", schedule); }
  const s = { ratio: 0, on: false, set(v) { if (v !== s.on) { s.on = v; onRun(v); } } };
  const io = new IntersectionObserver(([e]) => {
    // a sliver still counts, so a stage that is the only one on screen always runs
    s.ratio = e.isIntersecting ? Math.max(e.intersectionRatio, .001) : 0;
    decide();                                   // straight away: no frame of two scenes drawing together
  }, { rootMargin, threshold: STEPS });
  stages.add(s); io.observe(el);
  return () => { io.disconnect(); stages.delete(s); if (s.on) onRun(false); s.on = false; schedule(); };
}
