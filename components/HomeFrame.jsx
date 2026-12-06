"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

// The home page (3D hero, service ring, booking form, chat bot) is one self-contained page, shown full screen under
// the shared navbar. Its internal links are passed up here so they use the Next.js router: no reload between pages.
export default function HomeFrame() {
  const ref = useRef(null);
  const [src, setSrc] = useState(null);
  const router = useRouter();

  useEffect(() => {
    setSrc("/landing.html?embed=1" + location.hash);   // read on the client so a #service-... deep link reaches the frame
    document.body.classList.add("home-frame-on");
    const onMsg = e => {
      if (e.origin !== location.origin || e.source !== ref.current?.contentWindow || e.data?.ga !== "nav") return;
      router.push(e.data.href);
    };
    const onHash = e => { const w = ref.current?.contentWindow; if (w) w.location.hash = e.detail; };
    addEventListener("message", onMsg);
    addEventListener("ga:hash", onHash);
    return () => { document.body.classList.remove("home-frame-on"); removeEventListener("message", onMsg); removeEventListener("ga:hash", onHash); };
  }, [router]);

  return src ? <iframe ref={ref} className="home-frame" src={src} title="GoAbroadly home" /> : null;
}
