// games/config.json is the hand-maintained "More Games" list that feeds the hub,
// separate from catalog.json. The same mistake that put Fireboy on the hub twice
// can happen here too, so it gets the same check as the catalog build.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");

const config = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "games", "config.json"), "utf8"));
const games = Array.isArray(config) ? config : (config.games ?? []);

function nameKey(name) {
  return String(name ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "");
}

test("the hub game list has one entry per game", () => {
  const byName = new Map();
  for (const game of games) {
    const key = nameKey(game.name ?? game.title);
    if (!key) continue;
    if (!byName.has(key)) byName.set(key, []);
    byName.get(key).push(game.subdomain ?? game.url ?? game.id ?? "?");
  }

  const duplicates = [...byName.entries()]
    .filter(([, entries]) => entries.length > 1)
    .map(([name, entries]) => `${name}: ${entries.join(", ")}`);

  assert.deepEqual(duplicates, []);
});
