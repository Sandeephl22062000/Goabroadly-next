"use client";
import { useId, useState } from "react";

/** An accessible accordion: each question is a button (aria-expanded, aria-controls) that opens its answer. */
export default function FaqAccordion({ items }: { items: { question: string; answer: string }[] }) {
  const id = useId();
  const [open, setOpen] = useState<number>(-1);
  return (
    <div className="fq">
      {items.map((f, i) => {
        const on = open === i;
        return (
          <div key={f.question} className={`fq-item rv${on ? " on" : ""}`}>
            <h3>
              <button type="button" id={`${id}-q${i}`} aria-expanded={on} aria-controls={`${id}-a${i}`} onClick={() => setOpen(on ? -1 : i)}>
                <span>{f.question}</span><i aria-hidden="true" />
              </button>
            </h3>
            <div id={`${id}-a${i}`} role="region" aria-labelledby={`${id}-q${i}`} className="fq-a" hidden={!on}>
              <p>{f.answer}</p>
            </div>
          </div>
        );
      })}
    </div>
  );
}
