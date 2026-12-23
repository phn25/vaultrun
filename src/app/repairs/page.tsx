import NextLink from "next/link";
import { connection } from "next/server";

import { searchRepairs, type RepairHit } from "@/lib/search-repairs";

import { AskClaude } from "./AskClaude";

export default async function RepairsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  await connection(); // wait for a real visitor, so results are always fresh
  const question = ((await searchParams).q ?? "").trim();

  // Only search when there's a question in the address (?q=…)
  let hits: RepairHit[] = [];
  let failed = false;
  if (question) {
    try {
      hits = await searchRepairs(question);
    } catch (err) {
      console.error(err); // shows in the terminal / Vercel logs
      failed = true;
    }
  }

  return (
    <main className="mx-auto min-h-screen w-full max-w-md bg-page p-4 text-ink sm:p-8">
      <NextLink href="/" className="text-sm text-dim hover:underline">
        ← Home
      </NextLink>
      <h1 className="mt-2 text-2xl font-bold">Repair help</h1>
      <p className="mt-1 text-sm text-dim">Type an error code or what the machine is doing. Shows the best manual pages and your own saved fixes, and Claude can answer from them.</p>

      {/* No action = a plain GET form: it just adds ?q=… to this page's address */}
      <form className="mt-6 flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">Question</span>
          <input
            name="q"
            type="search"
            defaultValue={question}
            placeholder="E101 on the screen"
            required
            className="rounded-lg border border-edge bg-panel p-3 text-lg"
          />
        </label>
        <button type="submit" className="rounded-lg bg-go p-3 text-lg font-semibold text-go-ink active:scale-[0.98]">
          Search
        </button>
      </form>

      {failed && <p className="mt-6 text-bad">Search isn&apos;t working right now. Try again in a minute.</p>}

      {question && !failed && hits.length === 0 && <p className="mt-6 text-dim">Nothing to search yet: no manual pages and no saved fixes.</p>}

      {/* key = the question: a new search starts with a fresh box, not the last answer */}
      {hits.length > 0 && (
        <AskClaude
          key={question}
          question={question}
          sourceKeys={hits.map((hit) => hit.key)}
          askPasscode={Boolean(process.env.DEMO_PASSCODE)}
        />
      )}

      {hits.length > 0 && (
        <ol className="mt-6 flex flex-col gap-3">
          {hits.map((hit) => (
            <li key={hit.key} id={hit.key} className="scroll-mt-4 rounded-xl border border-edge bg-panel p-3">
              {hit.kind === "note" && <p className="text-sm font-bold text-route">Your fix</p>}
              <p className="font-semibold break-words">{hit.title}</p>
              <p className="text-sm text-dim">
                {hit.from} · {hit.foundBy.includes("code") ? "Exact code match" : "Similar meaning"}
              </p>
              <p className="mt-2 text-sm break-words whitespace-pre-line">{hit.body}</p>
            </li>
          ))}
        </ol>
      )}
    </main>
  );
}
