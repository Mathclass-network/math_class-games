// Imports browser games from the FreeToGame API into the catalog.
//
// The API (https://www.freetogame.com/api-doc) needs no key or account. Only
// entries whose platform includes "Web Browser" are imported: every card in this
// hub opens in a browser tab, and the Windows-only entries in the same feed only
// lead to a download page. FreeToGame asks for attribution with an active
// hyperlink, which the Settings > About credits carry.
//
// Each entry keeps the feed's own https://www.freetogame.com/open/<slug> player
// link, so the games run on their publishers' sites and nothing is copied into
// this repo. Their thumbnails are saved under ./covers so the cards keep working
// when the image host is blocked.
//
// Usage: node scripts/import-freetogame.mjs
//   FTG_REFRESH=1   rebuild the whole list from the live feed
//
// Runs are incremental: the entries already in src/data/freetogameGames.ts are
// kept (and skipped by name, URL and id), so a refresh only adds the games that
// appeared since the last run. After importing, run `npm run build:catalog` and
// then `npm run build:covers` so catalog.json and src/lib/gameCovers.ts pick the
// new games and their artwork up.

import fs from "node:fs";
import path from "node:path";

const API_URL = "https://www.freetogame.com/api/games?platform=browser";
const CATALOG_PATH = "catalog.json";
const OUT_PATH = "src/data/freetogameGames.ts";
const COVER_DIR = "covers";
const COVER_CONCURRENCY = 4;
const DESCRIPTION_LIMIT = 220;
const ID_PREFIX = "ftg-";

const normalize = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

function decodeEntities(value) {
  return String(value || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#0?39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&hellip;/gi, "…")
    .replace(/&mdash;/gi, "—")
    .replace(/&ndash;/gi, "–")
    .replace(/&rsquo;|&lsquo;/gi, "'")
    .replace(/&ldquo;|&rdquo;/gi, '"')
    .replace(/&middot;/gi, "·")
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/\s+/g, " ")
    .trim();
}

function trimDescription(value) {
  const text = decodeEntities(value);
  if (text.length <= DESCRIPTION_LIMIT) return text;
  const cut = text.slice(0, DESCRIPTION_LIMIT);
  const lastSpace = cut.lastIndexOf(" ");
  return `${cut.slice(0, lastSpace > 80 ? lastSpace : DESCRIPTION_LIMIT).replace(/[.,;:\s]+$/, "")}…`;
}

function slugFor(title) {
  return String(title || "")
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/['’]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

function isBrowserGame(entry) {
  return /web browser/i.test(String(entry.platform || ""));
}

// The feed's genre is the only tag it ships. It leads the card's tag list and is
// mapped onto the vocabulary the catalog's genre shelves read (see
// matchesCategory in GameCatalog.tsx), the same way the GameMonetize importer
// turns "Hypercasual" into "Casual": an MMORPG is a multiplayer RPG, a card game
// belongs with strategy, and a social hangout is multiplayer too.
function tagsFor(entry) {
  const tags = [];
  const add = (tag) => {
    const clean = String(tag || "").trim();
    if (!clean) return;
    const key = clean.toLowerCase();
    if (tags.some((existing) => existing.toLowerCase() === key)) return;
    tags.push(clean);
  };

  const genre = decodeEntities(entry.genre);
  add(genre);
  if (/mmorpg|mmoarpg|arpg|^mmo$/i.test(genre)) {
    add("Multiplayer");
    add("RPG");
  }
  if (/card/i.test(genre)) add("Card");
  if (/social/i.test(genre)) add("Multiplayer");
  add("Browser");
  return tags;
}

async function fetchGames() {
  const response = await fetch(API_URL, {
    headers: { Accept: "application/json", "User-Agent": "polytrack-catalog-import/1.0" },
  });
  if (!response.ok) throw new Error(`FreeToGame returned ${response.status}`);
  const entries = await response.json();
  if (!Array.isArray(entries)) throw new Error("FreeToGame did not return a game list");
  return entries;
}

async function downloadCover(game) {
  const thumb = game.thumbnail;
  if (!thumb) return "";
  fs.mkdirSync(COVER_DIR, { recursive: true });
  const existing = fs.readdirSync(COVER_DIR).find((file) => file.startsWith(`${game.id}.`));
  if (existing) return `/covers/${existing}`;
  try {
    const response = await fetch(thumb, {
      headers: { Accept: "image/*", "User-Agent": "polytrack-catalog-import/1.0" },
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length < 1024) throw new Error("file too small");
    const type = response.headers.get("content-type") || "";
    const extension = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
    const file = `${game.id}.${extension}`;
    fs.writeFileSync(path.join(COVER_DIR, file), buffer);
    return `/covers/${file}`;
  } catch (error) {
    console.warn(`  ! cover for ${game.name}: ${error.message}`);
    return "";
  }
}

// The generated file is the running list this script appends to.
function loadExistingGames() {
  if (!fs.existsSync(OUT_PATH)) return [];
  const source = fs.readFileSync(OUT_PATH, "utf8");
  const match = source.match(/FREETOGAME_GAMES[^=]*=\s*(\[[\s\S]*\]);\s*$/);
  if (!match) return [];
  try {
    const parsed = JSON.parse(match[1]);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function main() {
  const catalog = fs.existsSync(CATALOG_PATH) ? JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8")) : [];
  const refresh = process.env.FTG_REFRESH === "1";
  const existing = refresh ? [] : loadExistingGames();
  const seenNames = new Set();
  const seenUrls = new Set();
  const seenIds = new Set();

  for (const game of Array.isArray(catalog) ? catalog : []) {
    // This script owns the ftg- entries, so they are deduped through `existing`
    // below instead of skipping everything.
    if (typeof game?.id === "string" && game.id.startsWith(ID_PREFIX)) continue;
    seenIds.add(game?.id);
    seenNames.add(normalize(game?.name));
    seenUrls.add(String(game?.url || "").replace(/\/+$/, ""));
  }
  for (const game of existing) {
    seenIds.add(game?.id);
    seenNames.add(normalize(game?.name));
    seenUrls.add(String(game?.url || "").replace(/\/+$/, ""));
  }

  console.log("Fetching the FreeToGame browser catalog…");
  const entries = await fetchGames();
  const imported = [];

  for (const entry of entries) {
    if (!isBrowserGame(entry)) continue;
    const name = decodeEntities(entry.title);
    const url = String(entry.game_url || "");
    if (!name || !url) continue;
    if (seenNames.has(normalize(name)) || seenUrls.has(url.replace(/\/+$/, ""))) continue;

    let id = `${ID_PREFIX}${slugFor(name)}`;
    if (!slugFor(name) || seenIds.has(id)) id = `${ID_PREFIX}${slugFor(name) || "game"}-${entry.id}`;
    if (seenIds.has(id)) continue;

    const game = {
      id,
      name,
      url,
      description: trimDescription(entry.short_description),
      tags: tagsFor(entry),
      mobile: false,
      thumbnail: entry.thumbnail,
    };
    seenIds.add(id);
    seenNames.add(normalize(name));
    seenUrls.add(url.replace(/\/+$/, ""));
    imported.push(game);
  }

  if (imported.length === 0) throw new Error("No new browser games found in the FreeToGame feed");

  const games = [];
  for (let index = 0; index < imported.length; index += COVER_CONCURRENCY) {
    const batch = imported.slice(index, index + COVER_CONCURRENCY);
    const covers = await Promise.all(batch.map(downloadCover));
    batch.forEach((game, offset) => {
      const { thumbnail, ...entry } = game;
      if (!covers[offset]) console.warn(`  ! ${game.name} has no cover`);
      games.push(entry);
    });
  }

  const combined = [...existing, ...games];
  const date = new Date().toISOString().slice(0, 10);
  const source = `import type { GameItem } from "./gameItem";

// Browser games from the FreeToGame database
// (https://www.freetogame.com/api-doc), imported on ${date} from
// https://www.freetogame.com/api/games?platform=browser. Only the entries the
// feed lists as Web Browser are imported: the rest of that catalog is Windows
// downloads, and every card here opens in a browser tab. Each entry keeps the
// feed's own freetogame.com/open player link, so the games run on their
// publishers' sites instead of being copied into this repo, and their
// thumbnails are saved under ./covers so the cards survive the image host being
// blocked. FreeToGame asks for attribution with an active link, which the
// Settings > About credits carry. Re-run scripts/import-freetogame.mjs to
// refresh the list.
export const FREETOGAME_GAMES: GameItem[] = ${JSON.stringify(combined, null, 2)};
`;

  fs.writeFileSync(OUT_PATH, source);
  console.log(`Wrote ${OUT_PATH} (${games.length} new, ${combined.length} total)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
