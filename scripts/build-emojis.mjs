// Builds emojis.json from GitHub's free gemoji database.
//
// The chat picker only needs the list, not a server: a static file serves it
// without a serverless function and without the browser ever talking to
// GitHub. Run this by hand (`npm run build:emojis`) and commit the result, so
// every deploy serves a fixed file and CI never needs network access.
import fs from "node:fs";

const SOURCE = "https://raw.githubusercontent.com/github/gemoji/master/db/emoji.json";
const OUTPUT = "emojis.json";

const response = await fetch(SOURCE, {
  headers: {
    Accept: "application/json",
    "User-Agent": "math-class-hub/1.0 (+https://games.mathclass.uk)",
  },
});
if (!response.ok) throw new Error(`gemoji returned ${response.status}`);

const entries = await response.json();
const seen = new Set();
const emojis = [];

for (const entry of Array.isArray(entries) ? entries : []) {
  const emoji = typeof entry?.emoji === "string" ? entry.emoji : "";
  if (!emoji || seen.has(emoji)) continue;
  seen.add(emoji);
  const aliases = Array.isArray(entry.aliases) ? entry.aliases : [];
  const tags = Array.isArray(entry.tags) ? entry.tags : [];
  emojis.push({
    emoji,
    name: typeof entry.description === "string" && entry.description ? entry.description : emoji,
    category: typeof entry.category === "string" && entry.category ? entry.category : "Other",
    keywords: [...aliases, ...tags].filter(Boolean).join(" "),
  });
}

fs.writeFileSync(OUTPUT, `${JSON.stringify({ ok: true, emojis })}\n`);
console.log(`build-emojis: wrote ${emojis.length} emojis to ${OUTPUT}`);
