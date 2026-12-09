"use client";
// Shown when a page fails to load (for example, the database can't be reached). Uses the site's own hero and banner.
import { useEffect } from "react";
import Hero from "@/components/Hero";
import { Cta } from "@/components/Blocks";

export default function PageError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <>
      <Hero solo kicker="Something went wrong" title="This page didn't load"
        lead="Please try again in a moment. If it keeps happening, call us or start with a free consultation."
        ctas={<div className="ctas"><button className="btn btn-p" type="button" onClick={reset}>Try again</button></div>} />
      <Cta />
    </>
  );
}
