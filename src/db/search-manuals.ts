// Try the repair search from the terminal: pnpm manuals:search "E101 on the screen"
// Prints the best manual pages and repair notes, and which search found each one
import { searchRepairs } from "../lib/search-repairs";
import { db } from "./index";

async function main() {
  const question = process.argv.slice(2).join(" ");
  if (!question) throw new Error('Give a question: pnpm manuals:search "E101 on the screen"');

  const hits = await searchRepairs(question);
  console.log(`Question: ${question}`);
  hits.forEach((hit, i) => {
    console.log(`${i + 1}. [${hit.kind}] ${hit.title}  (found by: ${hit.foundBy.join(" + ")})`);
  });

  await db.$client.end(); // close the connection so the script exits
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
