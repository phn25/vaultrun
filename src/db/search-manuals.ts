// Try the repair search from the terminal: pnpm manuals:search "E101 on the screen"
// Prints the top 3 pages and which search found each one
import { searchManuals } from "../lib/search-manuals";
import { db } from "./index";

async function main() {
  const question = process.argv.slice(2).join(" ");
  if (!question) throw new Error('Give a question: pnpm manuals:search "E101 on the screen"');

  const hits = await searchManuals(question);
  console.log(`Question: ${question}`);
  hits.forEach((hit, i) => {
    const title = hit.content.split("\n")[0]; // "## Page 3: Clearing a cash jam (E101)"
    console.log(`${i + 1}. ${title}  (found by: ${hit.foundBy.join(" + ")})`);
  });

  await db.$client.end(); // close the connection so the script exits
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
