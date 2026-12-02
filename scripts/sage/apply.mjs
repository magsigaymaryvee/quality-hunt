// Applies ONE approved website change for Sage. Run from the project root:
//   node scripts/sage/apply.mjs links '{"4":"https://amzn.to/abc","5":"https://www.amazon.com/dp/XYZ"}'
//   node scripts/sage/apply.mjs publish-post 3
//   node scripts/sage/apply.mjs plan-articles 2027-01 "C:\path\to\approved-lines.txt"
// Only these three actions exist. Anything else is refused. The checks live in actions.mjs.
//
// plan-articles: Fern's monthly article ideas, after the Mayor approved them. The file holds the
// approved lines, one article per line:   category | YYYY-MM-DD or empty | title | notes
// Each line is checked in code (not by Sage): category must be style/home/money, the date must be in that
// month, titles 3–140 characters. Bad lines are skipped and reported; titles already planned are skipped.
import { readFileSync } from "node:fs";
import { applyLinks, planArticles, publishPost } from "./actions.mjs";

const [action, arg] = process.argv.slice(2);

if (action === "links") {
  console.log(JSON.stringify({ action, ...(await applyLinks(JSON.parse(arg))) }));
} else if (action === "publish-post") {
  console.log(JSON.stringify({ action, done: await publishPost(arg) }));
} else if (action === "plan-articles") {
  const file = process.argv[4];
  if (!file) throw new Error("give the path of the file with the approved lines");
  const lines = readFileSync(file, "utf8").split(/\r?\n/);
  console.log(JSON.stringify({ action, month: arg, ...(await planArticles(arg, lines)) }));
} else {
  console.error("Unknown action. Allowed: links, publish-post, plan-articles");
  process.exit(1);
}
