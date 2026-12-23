import NextLink from "next/link";

// The drawings for each row. Each one is a few lines on a 24 × 24 grid
const icons = {
  swap: (
    <>
      <path d="M4 8h15M15 4l4 4-4 4" />
      <path d="M20 16H5M9 12l-4 4 4 4" />
    </>
  ),
  receipt: (
    <>
      <path d="M5 3h14v18l-2.33-1.6L14.33 21 12 19.4 9.67 21l-2.34-1.6L5 21z" />
      <path d="M9 8h6M9 12h6" />
    </>
  ),
  chart: (
    <>
      <path d="M3.5 20.5h17" />
      <path d="M7 16.5v-3M12 16.5V5M17 16.5V9.5" strokeWidth="3" />
    </>
  ),
  search: (
    <>
      <circle cx="10.5" cy="10.5" r="6.5" />
      <path d="m15.5 15.5 5 5" />
    </>
  ),
};

type HomeRowProps = {
  href: string; // where a tap goes
  icon: keyof typeof icons; // "swap", "receipt", "chart" or "search"
  title: string; // the big text: an amount or a name
  label: string; // the small text under it
};

// One box on the home screen: an icon, then the title. The whole box is the link
export function HomeRow({ href, icon, title, label }: HomeRowProps) {
  return (
    <NextLink
      href={href}
      className="mt-3 flex items-center gap-3 rounded-xl border border-edge bg-panel px-3 py-2 active:bg-edge focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-route"
    >
      <span className="grid size-12 shrink-0 place-items-center rounded-lg border border-edge bg-page text-route">
        <svg viewBox="0 0 24 24" aria-hidden="true" className="size-7 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
          {icons[icon]}
        </svg>
      </span>
      <span>
        <span className="block font-num text-2xl font-bold">{title}</span>
        <span className="text-sm text-dim">{label}</span>
      </span>
    </NextLink>
  );
}
