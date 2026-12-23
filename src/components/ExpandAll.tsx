"use client"; // runs in the browser, because it opens and closes things already on the page

import { useState, type MouseEvent } from "react";

// Two drawings on a 24 × 24 grid: a line with arrows pointing away from it (open up) or toward it (fold up)
const icons = {
  expand: <path d="M5 12h14M9 7l3-3 3 3M9 17l3 3 3-3" />,
  collapse: <path d="M5 12h14M9 4l3 3 3-3M9 20l3-3 3 3" />,
};

// One button that opens or closes every Fold on its page
export function ExpandAll() {
  const [expanded, setExpanded] = useState(false); // false = the button says "Expand all"

  function toggleAll(event: MouseEvent<HTMLButtonElement>) {
    // closest("main") = the page this button sits on. data-fold = the mark every Fold carries
    const folds = event.currentTarget.closest("main")?.querySelectorAll<HTMLDetailsElement>("details[data-fold]") ?? [];
    for (const fold of folds) fold.open = !expanded; // open = the built-in on/off switch of <details>
    setExpanded(!expanded); // flip the icon and the words
  }

  return (
    // Phone: a small square with only the icon (size-11). Computer (lg): the icon and the words
    <button
      type="button"
      onClick={toggleAll}
      className="flex size-11 shrink-0 items-center justify-center gap-2 rounded-lg border border-edge bg-panel font-bold hover:bg-edge focus-visible:outline-3 focus-visible:outline-route lg:size-auto lg:py-2 lg:pr-4 lg:pl-3"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-route stroke-2" strokeLinecap="round" strokeLinejoin="round">
        {expanded ? icons.collapse : icons.expand}
      </svg>
      {/* sr-only: not drawn on a phone, but screen readers (and the tests) still read it */}
      <span className="sr-only lg:not-sr-only">{expanded ? "Collapse all" : "Expand all"}</span>
    </button>
  );
}
