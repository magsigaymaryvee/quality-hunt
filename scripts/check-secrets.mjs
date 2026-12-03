// scripts/check-secrets.mjs
// Stops a commit if it would put a secret on GitHub (this repo is public).
// Runs by itself before every commit (git pre-commit hook). Install the hook once with:
//   node scripts/check-secrets.mjs --install
// Check by hand:   node scripts/check-secrets.mjs
// It never prints the secret itself, only the file and line number.
import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";

if (process.argv.includes("--install")) {
  const hook = ".git/hooks/pre-commit";
  writeFileSync(hook, "#!/bin/sh\nexec node scripts/check-secrets.mjs\n");
  try { chmodSync(hook, 0o755); } catch {}
  console.log("Installed: every commit is now checked for secrets first.");
  process.exit(0);
}

const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

// Files that must never be committed, whatever is inside them
const FORBIDDEN_FILE = /(^|\/)(\.env(\..+)?|\.dev\.vars|.*\.pem|.*\.key|.*\.p12|id_rsa.*|credentials.*\.json|service-account.*\.json|.*\.sqlite3?|.*\.log|text\.txt?)$/i;
const ALLOWED_FILE = /(^|\/)(\.env\.example|\.dev\.vars\.example)$/i;

// Things that look like secrets or private details
const CHECKS = [
  ["database link with password", /postgres(ql)?:\/\/[^\s"'`<]+:[^\s"'`@<]+@/],
  ["Neon password", /npg_[A-Za-z0-9]{8,}/],
  ["Google / Gemini API key", /AIza[0-9A-Za-z_-]{30,}/],
  ["Anthropic / OpenAI key", /sk-(ant-)?[A-Za-z0-9_-]{30,}/],
  ["GitHub token", /(ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,})/],
  ["Slack token", /xox[abpr]-[A-Za-z0-9-]{10,}/],
  ["Stripe live key", /(sk|rk)_live_[A-Za-z0-9]{10,}/],
  ["private key", /BEGIN (RSA |OPENSSH |EC |DSA )?PRIVATE KEY/],
  ["password hash", /pbkdf2\$\d+\$(?!0+\$)[0-9a-f]{16,}\$[0-9a-f]{16,}/],
  ["secret typed into code", /(api[_-]?key|secret|password|passcode|token)["']?\s*[:=]\s*["'][^"'\s${}]{12,}["']/i],
  ["personal email address", /[A-Za-z0-9._%+-]+@(gmail|yahoo|outlook|hotmail|icloud|proton(mail)?)\.(com|me)/i],
];

const staged = git("diff", "--cached", "--name-only", "--diff-filter=ACMR").split("\n").filter(Boolean);
const problems = [];

for (const file of staged) {
  if (FORBIDDEN_FILE.test(file) && !ALLOWED_FILE.test(file)) {
    problems.push(`${file}: this kind of file must never go on GitHub`);
    continue;
  }
  let text;
  try { text = git("show", `:${file}`); } catch { continue; }
  if (text.includes("\u0000")) continue; // pictures and other binary files
  text.split("\n").forEach((line, i) => {
    for (const [what, re] of CHECKS) if (re.test(line)) problems.push(`${file}:${i + 1}: looks like a ${what}`);
  });
}

// Your own email in the commit itself (GitHub shows it to everyone)
const email = (() => { try { return git("config", "user.email").trim(); } catch { return ""; } })();
if (email && !/noreply\.github\.com$/i.test(email)) {
  problems.push(`your commit email (${email.replace(/^(.).*(@.*)$/, "$1…$2")}) would be public: use your GitHub noreply address`);
}

if (problems.length) {
  console.error("\n🛑 Commit stopped: this would put private things on your public GitHub.\n");
  for (const p of problems) console.error("  • " + p);
  console.error("\nMove secrets into .env.local (never committed), then commit again.");
  console.error("Only if you're 100% sure it's safe: git commit --no-verify\n");
  process.exit(1);
}
if (!process.env.GIT_INDEX_FILE && existsSync(".git/hooks/pre-commit") === false) {
  console.log("No secrets found. (Tip: run with --install so this runs before every commit.)");
}
