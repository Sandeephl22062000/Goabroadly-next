"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Loader from "./Loader";

// The home page (3D hero, service ring, booking form, WhatsApp button) is one self-contained page, shown full screen under
// the shared navbar. The loader covers the screen from the first paint until the frame has loaded (or, at the latest,
// after LOADER_MAX_MS, so a slow script from a CDN can't keep it up). Its internal links are passed up here so they use the Next.js router: no reload between pages.
const LOADER_MAX_MS = 15000;

export default function HomeFrame() {
  const ref = useRef(null);
  const [src, setSrc] = useState(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => { const t = setTimeout(() => setLoaded(true), LOADER_MAX_MS); return () => clearTimeout(t); }, []);
  const router = useRouter();

  useEffect(() => {
    setSrc("/landing.html?embed=1" + location.hash);   // read on the client so a #service-... deep link reaches the frame
    document.body.classList.add("home-frame-on");
    const onMsg = e => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow || e.data?.ga !== "nav") return;
      if (new URL(e.data.href, location.href).pathname !== location.pathname) dispatchEvent(new Event("ga:navigating"));
      router.push(e.data.href);
    };
    const onHash = e => { const w = ref.current?.contentWindow; if (w) w.location.hash = e.detail; };
    addEventListener("message", onMsg);
    addEventListener("ga:hash", onHash);
    return () => { document.body.classList.remove("home-frame-on"); removeEventListener("message", onMsg); removeEventListener("ga:hash", onHash); };
  }, [router]);

  return (
    <>
      {src && <iframe ref={ref} className="home-frame" src={src} title="GoAbroadly home" onLoad={() => setLoaded(true)} />}
      <Loader full done={loaded} />
    </>
  );
}
