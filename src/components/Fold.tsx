import type { ReactNode } from "react";

type FoldProps = {
  title: ReactNode; // always visible: tap it to open or close
  children: ReactNode; // hidden until the title is tapped
  boxed?: boolean; // false = no border of its own, for a line inside another box
};

// A line that opens on tap. <details> is built into the browser, so this needs no JavaScript
export function Fold({ title, children, boxed = true }: FoldProps) {
  return (
    // data-fold = a mark, so ExpandAll can find every Fold. The last class turns the arrow when open. ">" = only THIS fold's arrow, not one inside it
    <details data-fold className={`${boxed ? "rounded-xl border border-edge bg-panel" : ""} [&[open]>summary>[data-arrow]]:rotate-90`}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-route [&::-webkit-details-marker]:hidden">
        {title}
        <span data-arrow aria-hidden="true" className="text-dim">
          ›
        </span>
      </summary>
      {children}
    </details>
  );
}
