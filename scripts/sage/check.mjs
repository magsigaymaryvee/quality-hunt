// Sage's daily website check (read-only). Run from the project root:
//   node scripts/sage/check.mjs
// Prints a JSON summary of the website's content for the Quality Hunt Village.
// (The check itself lives in actions.mjs, shared with the free backup Sage.)
import { runCheck } from "./actions.mjs";

console.log(JSON.stringify(await runCheck(), null, 1));
