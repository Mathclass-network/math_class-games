// Imports browser games from the FreeToGame API into the catalog.
//
// The API (https://www.freetogame.com/api-doc) needs no key or account. Only
// entries the feed lists as "Web Browser" are imported: every card in this hub
// opens in a browser tab, and the rest of that catalog is Windows downloads that
// only lead to a store page. Before a game is added its launch link is followed,
// and entries that no longer open a page (dead host, redirect loop, TLS error,
// disabled offer), that land on the Steam store, or whose landing page is about
// another game (a publisher's home page, for example) are skipped with the
// reason printed, so the catalog does not gain cards that cannot open.
//
// Each entry keeps the feed's own https://www.freetogame.com/open/<slug> player
// link, so the games run on their publishers' sites and nothing is copied into
// this repo. Their thumbnails are saved under ./covers so the cards keep working
// when the image host is blocked. FreeToGame asks for attribution with an active
// hyperlink, which the Settings > Proxies & source credits carry.
//
// Usage: node scripts/import-freetogame.mjs
//   FTG_REFRESH=1   rebuild the whole list from the live feed
//
// Runs are incremental: the entries already in src/data/freetogameGames.ts are
// kept (and skipped by name, URL and id), so a later run only adds the games that
// appeared since, and re-checks the ones it had to skip. After importing, run
// `npm run build:catalog` and then `npm run build:covers` so catalog.json and
// src/lib/gameCovers.ts pick the new games and their artwork up.

import fs from "node:fs";
import path from "node:path";

const API_URL = "https://www.freetogame.com/api/games?platform=browser";
const CATALOG_PATH = "catalog.json";
const OUT_PATH = "src/data/freetogameGames.ts";
const COVER_DIR = "covers";
const COVER_CONCURRENCY = 4;
const LAUNCH_CONCURRENCY = 6;
const DESCRIPTION_LIMIT = 220;
const ID_PREFIX = "ftg-";
const REQUEST_TIMEOUT_MS = 30_000;
const LAUNCH_TIMEOUT_MS = 20_000;
const MAX_REDIRECTS = 6;

const REDIRECT_STATUS = new Set([301, 302, 303, 307, 308]);
// A 401/403/429 from a publisher is a bot wall, not proof that the game is gone:
// these hosts refuse scripted requests but open fine in a browser.
const BOT_WALL_STATUS = new Set([401, 403, 405, 429]);
const BROWSER_HEADERS = {
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "User-Agent":
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const normalize = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** Lowercase text with accents and punctuation flattened to single spaces. */
function wordsOf(value) {
  return String(value || "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

const compactOf = (value) => wordsOf(value).replace(/ /g, "");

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
  if (/fantasy/i.test(genre)) add("Adventure");
  add("Browser");
  return tags;
}

async function fetchGames() {
  for (let attempt = 1; attempt <= 3; attempt++) {
    let response;
    try {
      response = await fetch(API_URL, {
        headers: { Accept: "application/json", "User-Agent": "polytrack-catalog-import/1.0" },
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch (error) {
      if (attempt === 3) throw error;
      console.warn(`  feed request failed (${error?.cause?.code || error?.name || error}); retrying…`);
      await sleep(5000);
      continue;
    }
    if (response.ok) {
      const entries = await response.json();
      if (!Array.isArray(entries)) throw new Error("FreeToGame did not return a game list");
      return entries;
    }
    if (response.status !== 429 && response.status < 500) {
      throw new Error(`FreeToGame returned ${response.status}`);
    }
    if (attempt === 3) throw new Error(`FreeToGame stayed unavailable (HTTP ${response.status})`);
    const wait = Math.max(Number(response.headers.get("retry-after")) || 10, 5);
    console.warn(`  feed returned HTTP ${response.status}; waiting ${wait}s`);
    await sleep(wait * 1000);
  }
  throw new Error("FreeToGame did not answer");
}

/** A reason the landing page cannot be played, or "" when it looks fine. */
function unplayableReason(url) {
  if (/(^|\.)(steampowered|steamcommunity)\.com$/i.test(url.hostname)) {
    return "the launch link opens the Steam store";
  }
  if (/\/disabled\.html?$/i.test(url.pathname)) return "the offer page is disabled";
  return "";
}

/** Drops a response body nobody needs, without failing the run when it is gone. */
async function discardBody(response) {
  try {
    await response.body?.cancel();
  } catch {}
}

/**
 * Follows a game's launch link the way a visitor's browser would and reports
 * whether it reaches a page. Redirects are followed by hand so a loop, a dead
 * host or a store page can be told apart from a working game.
 */
async function checkLaunch(game) {
  let current;
  try {
    current = new URL(game.url);
  } catch {
    return { ok: false, reason: "invalid URL" };
  }
  if (!/^https?:$/.test(current.protocol)) return { ok: false, reason: `unsupported ${current.protocol}` };

  const visited = new Set();
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    if (visited.has(current.href)) return { ok: false, reason: "redirects in a loop" };
    visited.add(current.href);

    const blocked = unplayableReason(current);
    if (blocked) return { ok: false, reason: blocked };

    let response;
    try {
      response = await fetch(current, {
        redirect: "manual",
        signal: AbortSignal.timeout(LAUNCH_TIMEOUT_MS),
        headers: BROWSER_HEADERS,
      });
    } catch (error) {
      const code = error?.cause?.code || error?.name || "network error";
      return { ok: false, reason: `could not connect (${code})` };
    }

    if (REDIRECT_STATUS.has(response.status)) {
      const location = response.headers.get("location");
      await discardBody(response);
      if (!location) return { ok: false, reason: `HTTP ${response.status} without a Location` };
      try {
        current = new URL(location, current);
      } catch {
        return { ok: false, reason: `bad redirect target: ${location}` };
      }
      continue;
    }

    if (BOT_WALL_STATUS.has(response.status)) {
      await discardBody(response);
      return { ok: true };
    }
    if (response.status >= 400) {
      await discardBody(response);
      return { ok: false, reason: `HTTP ${response.status}` };
    }

    const title = await readTitle(response);
    if (!landingNamesGame(game.name, title, current)) {
      const shown = title.replace(/\s+/g, " ").trim().slice(0, 60);
      return { ok: false, reason: `landed on “${shown || current.hostname}”, not the game` };
    }
    return { ok: true };
  }

  return { ok: false, reason: "redirects in a loop" };
}

/** Reads the <title> of the landing page, capped so a huge page cannot stall a run. */
async function readTitle(response) {
  const type = (response.headers.get("content-type") || "").toLowerCase();
  if (!type.includes("html") || !response.body) {
    try {
      await response.body?.cancel();
    } catch {}
    return "";
  }
  const reader = response.body.getReader();
  let html = "";
  try {
    while (html.length < 65_536) {
      const { done, value } = await reader.read();
      if (done) break;
      html += Buffer.from(value).toString("utf8");
    }
  } catch {
    // A page that stops mid-read is judged on what arrived.
  } finally {
    try {
      await reader.cancel();
    } catch {}
  }
  const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return match ? decodeEntities(match[1]) : "";
}

/**
 * Whether the landing page is about this game. Pages built by a script often
 * ship no title, so an empty title passes; a page that names the game (or whose
 * address names it) passes too, and a publisher's home page does not.
 */
function landingNamesGame(name, title, finalUrl) {
  const spare = compactOf(name);
  const titleText = compactOf(title);
  if (!titleText) return true;
  if (spare && titleText.includes(spare)) return true;

  const words = wordsOf(name).split(" ").filter((word) => word.length >= 3);
  if (words.length === 0) return true;
  const matches = (haystack) => words.filter((word) => haystack.includes(word)).length / words.length >= 0.5;
  if (matches(titleText)) return true;
  return matches(compactOf(`${finalUrl.hostname}${finalUrl.pathname}`));
}

// The covers directory is read once per run instead of once per game.
let coverFiles = null;
function coverDirectory() {
  if (!coverFiles) {
    fs.mkdirSync(COVER_DIR, { recursive: true });
    coverFiles = fs.readdirSync(COVER_DIR);
  }
  return coverFiles;
}

async function downloadCover(game) {
  const thumb = game.thumbnail;
  if (!thumb) return "";
  const files = coverDirectory();
  const existing = files.find((file) => file.startsWith(`${game.id}.`));
  if (existing) return `/covers/${existing}`;
  try {
    const response = await fetch(thumb, {
      headers: { Accept: "image/*", "User-Agent": "polytrack-catalog-import/1.0" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.length < 1024) throw new Error("file too small");
    const type = response.headers.get("content-type") || "";
    const extension = type.includes("png") ? "png" : type.includes("webp") ? "webp" : "jpg";
    const file = `${game.id}.${extension}`;
    fs.writeFileSync(path.join(COVER_DIR, file), buffer);
    files.push(file);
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
  const seenIds = new Set();

  for (const game of Array.isArray(catalog) ? catalog : []) {
    // This script owns the ftg- entries, so they are deduped through `existing`
    // below instead of skipping everything.
    if (typeof game?.id === "string" && game.id.startsWith(ID_PREFIX)) continue;
    seenIds.add(game?.id);
  }
  for (const game of existing) seenIds.add(game?.id);

  console.log("Fetching the FreeToGame browser catalog…");
  const entries = await fetchGames();
  const candidates = [];

  for (const entry of entries) {
    if (!isBrowserGame(entry)) continue;
    const name = decodeEntities(entry.title);
    const url = String(entry.game_url || "");
    if (!name || !url) continue;

    candidates.push({
      apiId: entry.id,
      name,
      url,
      description: trimDescription(entry.short_description),
      tags: tagsFor(entry),
      thumbnail: entry.thumbnail,
    });
  }
  if (candidates.length === 0) throw new Error("FreeToGame returned no Web Browser games");

  // Only the games that are not in the list yet need their launch link checked.
  const fresh = [];
  const existingUrls = new Set(existing.map((game) => String(game.url || "").replace(/\/+$/, "")));
  const existingNames = new Set(existing.map((game) => normalize(game.name)));
  for (const entry of candidates) {
    if (existingUrls.has(entry.url.replace(/\/+$/, "")) || existingNames.has(normalize(entry.name))) continue;
    fresh.push(entry);
  }

  console.log(`Checking the launch link for ${fresh.length} new game(s)…`);
  const imported = [];
  const skipped = [];
  for (let index = 0; index < fresh.length; index += LAUNCH_CONCURRENCY) {
    const batch = fresh.slice(index, index + LAUNCH_CONCURRENCY);
          const checked = await Promise.all(batch.map(async (entry) => ({ entry, launch: await checkLaunch(entry) })));
    for (const { entry, launch } of checked) {
      if (!launch.ok) {
        console.log(`  - skipped ${entry.name}: ${launch.reason}`);
        skipped.push({ name: entry.name, reason: launch.reason });
        continue;
      }
      let id = `${ID_PREFIX}${slugFor(entry.name)}`;
      if (!slugFor(entry.name) || seenIds.has(id)) id = `${ID_PREFIX}${slugFor(entry.name) || "game"}-${entry.apiId}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);
      imported.push({ id, ...entry });
    }
  }

  if (imported.length === 0) {
    if (!fs.existsSync(OUT_PATH)) throw new Error("No playable browser games found in the FreeToGame feed");
    console.log(`${OUT_PATH} is up to date; no new playable browser games in the feed.`);
    return;
  }

  const games = [];
  for (let index = 0; index < imported.length; index += COVER_CONCURRENCY) {
    const batch = imported.slice(index, index + COVER_CONCURRENCY);
    const covers = await Promise.all(batch.map(downloadCover));
    batch.forEach((game, offset) => {
      // apiId and thumbnail only helped build the entry; GameItem has no room for
      // them and they must not reach catalog.json.
      const { thumbnail, apiId, ...entry } = game;
      if (!covers[offset]) console.warn(`  ! ${game.name} has no cover`);
      games.push(entry);
    });
  }

  const combined = [...existing, ...games];
  const date = new Date().toISOString().slice(0, 10);
  // The skip reasons live in the generated file so a maintainer can see which
  // feed entries are missing without re-running the import.
  const skippedComment = skipped.length
    ? [
        "//",
        `// Skipped on ${date}, because the launch link no longer reaches the game:`,
        ...skipped.map((item) => `//   - ${item.name}: ${item.reason}`),
      ]
    : [];
  const source = `import type { GameItem } from "./gameItem";

// Browser games from the FreeToGame database
// (https://www.freetogame.com/api-doc), imported on ${date} from
// https://www.freetogame.com/api/games?platform=browser. Only the entries the
// feed lists as Web Browser are imported: the rest of that catalog is Windows
// downloads, and every card here opens in a browser tab. Each game's launch link
// was followed before it was added, so entries that no longer open a page (dead
// host, redirect loop, disabled offer), that land on the Steam store, or whose
// page is about a different game were left out. Every entry keeps the feed's own
// freetogame.com/open player link, so the games run on their publishers' sites
// instead of being copied into this repo, and their thumbnails are saved under
// ./covers so the cards survive the image host being blocked. FreeToGame asks
// for attribution with an active link, which the Settings > Proxies & source
// credits carry. Re-run scripts/import-freetogame.mjs to refresh the list.
${skippedComment.join("\n")}
export const FREETOGAME_GAMES: GameItem[] = ${JSON.stringify(combined, null, 2)};
`;

  fs.writeFileSync(OUT_PATH, source);
  console.log(`Wrote ${OUT_PATH} (${games.length} new, ${combined.length} total)`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
