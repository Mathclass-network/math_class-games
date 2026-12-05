// Downloads the cover art for the imported online games into covers/<id>.webp.
// The catalog build marks which games have art, so no map is shipped.
//
// The games themselves are served same-origin through /api/proxy, but their
// artwork lives on the game host, which school networks often block. Copying it
// into ./covers keeps the recent row and mosaic cards working on those networks.
//
// Every cover is written as a 512px WebP, the size and format the cards load.
// Run scripts/refresh-cover-sources.py afterwards to add the 128w/256w renditions
// and update covers/meta.json.
//
// Usage: npm run build:covers   (fetches only covers that are missing)

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const FEED_URL = "https://www.onlinegames.io/media/plugins/genGames/embed.json";
const CATALOG_PATH = "catalog.json";
const COVER_DIR = "covers";
const CONCURRENCY = 6;
// Covers are downloaded straight into the format and size the site serves, so a
// fresh fetch never reintroduces the multi-megabyte JPEGs.
const MAX_EDGE = 512;
const QUALITY = 78;

const normalize = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

/** An already-downloaded cover for a game id, preferring the WebP rendition. */
const existingCover = (files, base) =>
  files.find((file) => file === `${base}.webp`) || files.find((file) => file.startsWith(`${base}.`));

async function main() {
  if (!fs.existsSync(CATALOG_PATH)) {
    throw new Error(`${CATALOG_PATH} is missing; run npm run build:catalog first.`);
  }
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));

  const response = await fetch(FEED_URL, { headers: { Accept: "application/json" } });
  if (!response.ok) throw new Error(`Cover feed returned ${response.status}`);
  const feed = await response.json();

  const byName = new Map();
  for (const entry of Array.isArray(feed) ? feed : []) {
    const key = normalize(entry?.title);
    if (key && entry?.image && !byName.has(key)) byName.set(key, entry);
  }

  fs.mkdirSync(COVER_DIR, { recursive: true });
  const existingFiles = fs.readdirSync(COVER_DIR);
  const covers = {};
  const stats = { downloaded: 0, reused: 0, failed: 0, unmatched: 0 };

  const queue = [];
  for (const game of catalog) {
    if (!game?.id) continue;
    if (!byName.has(normalize(game.name))) {
      // Games the feed does not list (the Flash archive, for example) still get
      // a cover when one has been captured into ./covers by hand.
      const base = String(game.id).replace(/[^a-z0-9._-]/gi, "-");
      const existing = existingCover(existingFiles, base);
      if (existing) {
        covers[game.id] = `/covers/${existing}`;
        stats.reused++;
      } else {
        stats.unmatched++;
      }
      continue;
    }
    queue.push(game);
  }

  async function download(game) {
    const base = String(game.id).replace(/[^a-z0-9._-]/gi, "-");
    const existing = existingCover(existingFiles, base);
    if (existing) {
      covers[game.id] = `/covers/${existing}`;
      stats.reused++;
      return;
    }
    try {
      const res = await fetch(byName.get(normalize(game.name)).image);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const buffer = Buffer.from(await res.arrayBuffer());
      if (buffer.length < 1024) throw new Error("file too small");
      const file = `${base}.webp`;
      const webp = await sharp(buffer)
        .rotate()
        .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
        .webp({ quality: QUALITY, effort: 5 })
        .toBuffer();
      fs.writeFileSync(path.join(COVER_DIR, file), webp);
      covers[game.id] = `/covers/${file}`;
      stats.downloaded++;
    } catch (error) {
      stats.failed++;
      console.warn(`  ! ${game.name}: ${error.message}`);
    }
  }

  for (let index = 0; index < queue.length; index += CONCURRENCY) {
    await Promise.all(queue.slice(index, index + CONCURRENCY).map(download));
  }

  console.log(
    `Covers: ${Object.keys(covers).length} of ${catalog.length} games ` +
      `(${stats.downloaded} downloaded, ${stats.reused} already present, ${stats.failed} failed, ${stats.unmatched} without art)`
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
