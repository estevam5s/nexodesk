'use client';

import { useState } from 'react';

export type FaqItem = { q: string; a: string[] };

export function Faq({ items }: { items: FaqItem[] }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="faq-list">
      {items.map((it, i) => {
        const isOpen = open === i;
        return (
          <div className="faq-item" data-open={isOpen} key={it.q}>
            <button className="faq-question" aria-expanded={isOpen} aria-controls={`faq-${i}`} onClick={() => setOpen(isOpen ? null : i)}>
              <span>{it.q}</span>
              <span className="faq-toggle" aria-hidden>+</span>
            </button>
            <div className="faq-answer" id={`faq-${i}`} role="region">
              <div>{it.a.map((p) => <p key={p}>{p}</p>)}</div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
