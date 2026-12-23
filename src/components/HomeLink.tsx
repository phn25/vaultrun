import NextLink from "next/link";
import type { ReactNode } from "react";

// A small square button with a drawing instead of words
function IconLink({ href, name, children }: { href: string; name: string; children: ReactNode }) {
  return (
    <NextLink
      href={href}
      aria-label={name} // the icon has no words, so screen readers read this instead
      title={name}
      className="inline-grid size-11 place-items-center rounded-lg border border-edge bg-panel text-route hover:bg-edge focus-visible:outline-3 focus-visible:outline-route"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
        {children}
      </svg>
    </NextLink>
  );
}

// The house at the top of every page: one tap back to the home screen
export function HomeLink() {
  return (
    <IconLink href="/" name="Home">
      <path d="M3 11.5 12 4l9 7.5" />
      <path d="M5.5 9.5V20h4.5v-5.5h4V20h4.5V9.5" />
    </IconLink>
  );
}

// Four squares, the usual sign for "show all": back to the list of machines
export function MachinesLink() {
  return (
    <IconLink href="/machines" name="All machines">
      <path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z" />
    </IconLink>
  );
}
