// Fills in cover art for catalog games that do not have a local cover yet.
//
// Sources, in order:
//   1. hfmanor.com's own game art (the original thumbnail for the imported
//      games), matched by name or slug.
//   2. A one-time thum.io capture of the game page, saved into ./covers.
//
// Covers are committed, so the deployed site never calls a screenshot service
// at runtime: a fork gets the same artwork with no API key and no external
// image host, including on networks that block thum.io or the game's own host.
//
// Usage:
//   node scripts/fetch-cover-art.mjs
//   COVER_SCREENSHOT_ORIGIN=https://your-fork.example node scripts/fetch-cover-art.mjs
//
// COVER_SCREENSHOT_ORIGIN is only used for pages this repo serves itself
// (/games/*, /yt/*); off-site games are captured at their own URL.

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const CATALOG_PATH = "catalog.json";
const COVER_DIR = "covers";
const HFMANOR_URL = "https://hfmanor.com/";
const SCREENSHOT_BASE = "https://image.thum.io/get/width/800/crop/800/";
const SCREENSHOT_ORIGIN = (process.env.COVER_SCREENSHOT_ORIGIN || "https://games.mathclass.uk").replace(/\/+$/, "");
const CONCURRENCY = 5;
const MAX_EDGE = 512;
const QUALITY = 80;
// A capture that is almost entirely one dark colour is a loader, a blank frame
// or an error page, not a cover. Keep it out of the repo.
const MIN_MEAN = 14;
const MIN_WIDTH = 96;
const REQUEST_TIMEOUT_MS = 45_000;
// Key art for the few games with no usable picture anywhere: the card still
// gets a real image instead of a blank tile, a screenshot-service logo or a
// dead host's error page.
const ACCENTS = {
  action: "#ef4444",
  driving: "#eab308",
  sports: "#22c55e",
  arcade: "#a855f7",
  puzzle: "#06b6d4",
  casual: "#ec4899",
  multiplayer: "#3b82f6",
  shooting: "#f43f5e",
  strategy: "#14b8a6",
  idle: "#8b5cf6",
  tools: "#84cc16",
  platformer: "#10b981",
  adventure: "#0ea5e9",
  sandbox: "#f59e0b",
  horror: "#64748b",
  flash: "#f97316",
};
const FALLBACK_ACCENTS = ["#a855f7", "#22d3ee", "#f59e0b", "#f43f5e", "#84cc16", "#6366f1", "#14b8a6", "#ec4899"];

const normalize = (value) => String(value || "").toLowerCase().replace(/[^a-z0-9]/g, "");

function hashString(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index++) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function accentFor(game) {
  for (const tag of Array.isArray(game.tags) ? game.tags : []) {
    const accent = ACCENTS[String(tag).toLowerCase()];
    if (accent) return accent;
  }
  return FALLBACK_ACCENTS[hashString(String(game.id || game.name)) % FALLBACK_ACCENTS.length];
}

/** Locally drawn key art, used only when no real picture can be found. */
function generatedCoverSvg(game) {
  const accent = accentFor(game);
  const seed = hashString(String(game.id || game.name));
  const variant = seed % 4;
  const shapes =
    variant === 0
      ? `<circle cx="382" cy="126" r="196" fill="url(#glow)"/>
<circle cx="382" cy="126" r="118" fill="none" stroke="${accent}" stroke-opacity="0.55" stroke-width="2"/>
<circle cx="382" cy="126" r="52" fill="${accent}" fill-opacity="0.16"/>`
      : variant === 1
        ? `<circle cx="96" cy="420" r="210" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>
<circle cx="96" cy="420" r="148" fill="none" stroke="${accent}" stroke-opacity="0.5" stroke-width="2"/>
<circle cx="96" cy="420" r="86" fill="${accent}" fill-opacity="0.18"/>`
        : variant === 2
          ? `<g stroke="${accent}" stroke-opacity="0.28" stroke-width="2">
${[0, 1, 2, 3, 4, 5, 6].map((line) => `<path d="M-80 ${330 + line * 46} L592 ${90 + line * 46}"/>`).join("")}
</g>
<circle cx="402" cy="330" r="104" fill="${accent}" fill-opacity="0.14"/>`
          : `<rect x="272" y="70" width="190" height="190" rx="34" fill="${accent}" fill-opacity="0.16" transform="rotate(12 367 165)"/>
<rect x="70" y="300" width="150" height="150" rx="30" fill="none" stroke="${accent}" stroke-opacity="0.5" stroke-width="2" transform="rotate(-10 145 375)"/>
<circle cx="410" cy="390" r="64" fill="${accent}" fill-opacity="0.2"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
<defs>
<linearGradient id="base" x1="0" y1="0" x2="1" y2="1">
<stop offset="0" stop-color="${accent}" stop-opacity="0.5"/>
<stop offset="0.5" stop-color="#191920"/>
<stop offset="1" stop-color="#0a0a0d"/>
</linearGradient>
<radialGradient id="glow">
<stop offset="0" stop-color="${accent}" stop-opacity="0.45"/>
<stop offset="1" stop-color="${accent}" stop-opacity="0"/>
</radialGradient>
</defs>
<rect width="512" height="512" fill="url(#base)"/>
${shapes}
<path d="M0 430 L512 286 L512 512 L0 512 Z" fill="#000000" fill-opacity="0.26"/>
<rect x="44" y="44" width="62" height="8" rx="4" fill="${accent}"/>
</svg>`;
}

async function generateCover(game) {
  const webp = await sharp(Buffer.from(generatedCoverSvg(game)))
    .webp({ quality: 84, effort: 5 })
    .toBuffer();
  writeCover(game.id, webp);
}
const coverPath = (id) => path.join(COVER_DIR, `${id}.webp`);
const exists = (id) => fs.existsSync(coverPath(id));

/** Replacing a base cover invalidates the renditions built from the old one. */
function writeCover(id, webp) {
  fs.rmSync(path.join(COVER_DIR, `${id}-128.webp`), { force: true });
  fs.rmSync(path.join(COVER_DIR, `${id}-256.webp`), { force: true });
  fs.writeFileSync(coverPath(id), webp);
}
const stripPrefix = (id) => normalize(String(id || "").replace(/^(?:hf|game|tool|site)-/i, ""));

async function fetchWithTimeout(url) {
  const response = await fetch(encodeURI(url), {
    headers: {
      Accept: "image/*,text/html;q=0.8",
      "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36",
    },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  return response;
}

/** Every hfmanor card's artwork, keyed by its normalized name and slug. */
async function loadHfmanorCards() {
  const response = await fetchWithTimeout(HFMANOR_URL);
  if (!response.ok) throw new Error(`hfmanor returned ${response.status}`);
  const html = await response.text();
  const cards = [];
  // The card markup puts the artwork before its link and title.
  const cardPattern =
    /<img[^>]+src="(https:\/\/hfmanor\.com\/image\/[^"]+)"[\s\S]{0,1200}?<a href="https:\/\/hfmanor\.com\/([^"]+)">\s*<span[^>]*>([^<]*)<\/span>/g;
  for (const match of html.matchAll(cardPattern)) {
    cards.push({ image: match[1], slug: match[2], name: match[3].trim() });
  }
  const byName = new Map();
  const bySlug = new Map();
  for (const card of cards) {
    byName.set(normalize(card.name), card);
    bySlug.set(normalize(card.slug), card);
  }
  return { cards, byName, bySlug };
}

/** The hfmanor card for a catalog game, or null when it has no artwork there. */
function matchHfmanor(game, index) {
  const name = normalize(game.name);
  const slug = stripPrefix(game.id);
  const exact = index.byName.get(name) || index.bySlug.get(slug);
  if (exact) return exact;
  // Hand lists rename a few games ("2048 Puzzle" vs "2048", "Duck Life 3:
  // Evolution" vs "Ducklife3"), so allow a clear prefix either way. The length
  // guard keeps a card called "1" from matching half the catalog.
  return (
    index.cards.find((card) => {
      const cardName = normalize(card.name);
      return cardName.length >= 4 && (name.startsWith(cardName) || cardName.startsWith(name));
    }) ||
    index.cards.find((card) => {
      const cardName = normalize(card.name);
      return cardName.length >= 4 && (name.includes(cardName) || cardName.includes(name));
    }) ||
    null
  );
}

/** The public page a capture should visit for a game served by this repo. */
function screenshotTarget(game) {
  const url = String(game.url || "");
  if (/^https?:/i.test(url)) return url;
  if (!url) return "";
  return `${SCREENSHOT_ORIGIN}${url.startsWith("/") ? url : `/${url}`}`;
}

async function imageBytes(url) {
  const response = await fetchWithTimeout(url);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const type = (response.headers.get("content-type") || "").split(";", 1)[0].trim().toLowerCase();
  if (!type.startsWith("image/")) throw new Error(`not an image (${type || "unknown"})`);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length < 1500) throw new Error("file too small");
  return buffer;
}

/** Validates the picture and writes it as the 512px WebP base the cards load. */
async function saveCover(game, buffer) {
  const metadata = await sharp(buffer).metadata();
  if (!metadata.width || !metadata.height || metadata.width < MIN_WIDTH) {
    throw new Error(`image too small (${metadata.width || 0}x${metadata.height || 0})`);
  }
  const ratio = metadata.width / metadata.height;
  if (ratio < 0.35 || ratio > 2.6) throw new Error(`unexpected shape (${metadata.width}x${metadata.height})`);
  const stats = await sharp(buffer).stats();
  const mean = stats.channels.reduce((sum, channel) => sum + channel.mean, 0) / stats.channels.length;
  if (mean < MIN_MEAN) throw new Error(`image is almost black (mean ${Math.round(mean)})`);
  // thum.io and dead hosts answer with a near-white logo or error page. Those
  // are not covers; the generated art below is better than shipping them.
  if (mean > 243) {
    const { data, info } = await sharp(buffer)
      .resize(32, 32, { fit: "fill" })
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    let saturation = 0;
    for (let index = 0; index < info.width * info.height; index++) {
      const red = data[index * 3];
      const green = data[index * 3 + 1];
      const blue = data[index * 3 + 2];
      const max = Math.max(red, green, blue);
      const min = Math.min(red, green, blue);
      saturation += max === 0 ? 0 : (max - min) / max;
    }
    if (saturation / (info.width * info.height) < 0.06) {
      throw new Error("placeholder or blank page");
    }
  }
  const webp = await sharp(buffer)
    .rotate()
    .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
    .webp({ quality: QUALITY, effort: 5 })
    .toBuffer();
  writeCover(game.id, webp);
}

async function coverGame(game, hfmanorIndex, forceGenerated) {
  if (forceGenerated) {
    await generateCover(game);
    return { source: "generated" };
  }
  const card = matchHfmanor(game, hfmanorIndex);
  if (card) {
    try {
      await saveCover(game, await imageBytes(card.image));
      return { source: "hfmanor" };
    } catch (error) {
      // A missing card image falls through to the capture below.
    }
  }
  const target = screenshotTarget(game);
  if (target) {
    try {
      await saveCover(game, await imageBytes(`${SCREENSHOT_BASE}${target}`));
      return { source: "screenshot" };
    } catch (error) {
      // A dead host or a blank capture falls through to the generated art.
    }
  }
  await generateCover(game);
  return { source: "generated" };
}

async function main() {
  if (!fs.existsSync(CATALOG_PATH)) {
    throw new Error(`${CATALOG_PATH} is missing; run npm run build:catalog first.`);
  }
  fs.mkdirSync(COVER_DIR, { recursive: true });
  const catalog = JSON.parse(fs.readFileSync(CATALOG_PATH, "utf8"));
  const args = process.argv.slice(2);
  const idsArg = args.find((argument) => argument.startsWith("--ids="));
  const onlyIds = idsArg
    ? new Set(idsArg.slice("--ids=".length).split(",").map((id) => id.trim()).filter(Boolean))
    : null;
  const forceGenerated = args.includes("--generated");
  const missing = onlyIds
    ? catalog.filter((game) => game?.id && onlyIds.has(game.id))
    : catalog.filter((game) => game?.id && !exists(game.id));
  if (missing.length === 0) {
    console.log("Every catalog game already has a local cover.");
    return;
  }

  let hfmanorIndex = { cards: [], byName: new Map(), bySlug: new Map() };
  try {
    hfmanorIndex = await loadHfmanorCards();
    console.log(`hfmanor cards: ${hfmanorIndex.cards.length}`);
  } catch (error) {
    console.warn(`hfmanor index unavailable (${error.message}); capturing every missing game instead.`);
  }

  const stats = { hfmanor: 0, screenshot: 0, generated: 0, failed: 0 };
  const failures = [];
  for (let index = 0; index < missing.length; index += CONCURRENCY) {
    const batch = missing.slice(index, index + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (game) => {
        try {
          return { game, ...(await coverGame(game, hfmanorIndex, forceGenerated)) };
        } catch (error) {
          return { game, error: error.message };
        }
      })
    );
    for (const result of results) {
      if (result.error) {
        stats.failed++;
        failures.push(`${result.game.id} | ${result.game.name}: ${result.error}`);
        console.warn(`  ! ${result.game.name}: ${result.error}`);
      } else {
        stats[result.source]++;
      }
    }
    if (index % 25 === 0) {
      console.log(`  ${Math.min(index + CONCURRENCY, missing.length)}/${missing.length}`);
    }
  }

  console.log(
    `Covers added: ${stats.hfmanor + stats.screenshot + stats.generated} of ${missing.length} ` +
      `(${stats.hfmanor} from hfmanor, ${stats.screenshot} captures, ` +
      `${stats.generated} generated, ${stats.failed} failed)`
  );
  if (failures.length) {
    console.log(failures.join("\n"));
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
