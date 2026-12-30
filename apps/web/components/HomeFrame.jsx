"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Loader from "./Loader";

// The home page (3D hero, service ring, booking form, WhatsApp button) is one self-contained page, shown full screen under
// the shared navbar. The loader covers the screen from the first paint until the frame has loaded (or, at the latest,
// after LOADER_MAX_MS, so a slow script from a CDN can't keep it up). Its internal links are passed up here so they use the Next.js router: no reload between pages.
// The hand-off: when the frame is ready, the loader's paper plane becomes the page's guide plane (the GUIDE PLANE in
// templates/landing.html). We tell the frame where the loader's plane is and which way it is flying; the frame draws
// its plane there and answers "took-off"; only then the loader starts to fade (its own plane goes at once), and we say
// "fly": the plane leaves from where the loader's plane was, even if the page was busy in between.
const LOADER_MAX_MS = 15000;

export default function HomeFrame() {
  const ref = useRef(null);
  const [src, setSrc] = useState(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLoaded(true), LOADER_MAX_MS); return () => clearTimeout(t); }, []);
  // the loader has started to fade: the frame's plane can fly (it has waited, parked where the loader's plane was)
  useEffect(() => {
    if (!loaded) return;
    const id = requestAnimationFrame(() => ref.current?.contentWindow?.postMessage({ ga: "fly" }, location.origin));
    return () => cancelAnimationFrame(id);
  }, [loaded]);
  const router = useRouter();

  useEffect(() => {
    setSrc("/landing.html?embed=1" + location.hash);   // read on the client so a #service-... deep link reaches the frame
    document.body.classList.add("home-frame-on");
    const onMsg = e => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow) return;
      // the frame scrolled past its first lines: the site's header turns solid over the content
      if (e.data?.ga === "scrolled") { dispatchEvent(new CustomEvent("ga:frame-scroll", { detail: !!e.data.on })); return; }
      if (e.data?.ga !== "nav") return;
      if (new URL(e.data.href, location.href).pathname !== location.pathname) dispatchEvent(new Event("ga:navigating"));
      router.push(e.data.href);
    };
    const onHash = e => { const w = ref.current?.contentWindow; if (w) w.location.hash = e.detail; };
    addEventListener("message", onMsg);
    addEventListener("ga:hash", onHash);
    return () => { document.body.classList.remove("home-frame-on"); removeEventListener("message", onMsg); removeEventListener("ga:hash", onHash); };
  }, [router]);

  function takeOff() {
    const w = ref.current?.contentWindow, el = document.querySelector(".gl-full .gl-plane");
    if (!w || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) { setLoaded(true); return; }
    const at = r => [r.left + r.width / 2, r.top + r.height / 2], [x0, y0] = at(el.getBoundingClientRect());
    requestAnimationFrame(() => {
      // its heading from two frames of its orbit; then the orbit holds still, so it stays where we say it is
      const [x1, y1] = at(el.getBoundingClientRect());
      document.querySelector(".gl-full")?.classList.add("gl-hold");
      const r = el.getBoundingClientRect(), [x, y] = at(r);
      let over = false;
      const finish = () => { if (over) return; over = true; removeEventListener("message", ack); setLoaded(true); };
      const ack = e => { if (e.source === w && e.origin === location.origin && e.data?.ga === "took-off") finish(); };
      addEventListener("message", ack);
      // the frame covers the window from its top left corner, so these are its coordinates too
      w.postMessage({ ga: "takeoff", x, y, vx: x1 - x0, vy: y1 - y0, size: Math.max(r.width, r.height) }, location.origin);
      setTimeout(finish, 400);                            // no answer (motion turned off in there): just go
    });
  }

  return (
    <>
      {src && <iframe ref={ref} className="home-frame" src={src} title="GoAbroadly home" onLoad={takeOff} />}
      <Loader full done={loaded} />
    </>
  );
}
