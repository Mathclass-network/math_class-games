// Converts the cover art in ./covers to 512px WebP.
//
// The covers are <img> sources, so their bytes are pure page weight. The feed
// serves 86 KB JPEGs on average; a 512px WebP at quality 78 is a third of that
// and still looks the same at the size a card draws it.
//
// The blur-up placeholders in covers/lqip keep their existing files and names,
// and src/lib/gameCovers.ts is rewritten to the .webp paths, so nothing else
// has to change.
//
// Usage: npm run build:covers:shrink   (only .jpg files are touched, so a
// second run is a no-op)

import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const COVER_DIR = "covers";
const LQIP_DIR = "lqip";
const COVERS_TS = "src/lib/gameCovers.ts";
const MAX_EDGE = 512;
const QUALITY = 78;

function collectJpgs(dir, found = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // covers/lqip holds the existing placeholders; they keep their format.
      if (entry.name !== LQIP_DIR) collectJpgs(full, found);
    } else if (/\.jpe?g$/i.test(entry.name)) {
      found.push(full);
    }
  }
  return found;
}

/** Points every /covers/*.jpg entry in the generated map at its .webp file. */
function rewriteCoverMap() {
  let source = fs.readFileSync(COVERS_TS, "utf8");
  let rewritten = 0;
  const next = source.replace(/(\/covers\/[^"]+)\.jpe?g/gi, (_match, stem) => {
    rewritten += 1;
    return `${stem}.webp`;
  });
  if (rewritten) fs.writeFileSync(COVERS_TS, next);
  return rewritten;
}

async function main() {
  if (!fs.existsSync(COVER_DIR)) throw new Error(`${COVER_DIR} is missing`);
  const files = collectJpgs(COVER_DIR);
  const stats = { converted: 0, failed: 0, before: 0, after: 0 };

  for (const file of files) {
    const input = fs.readFileSync(file);
    const target = file.replace(/\.jpe?g$/i, ".webp");
    stats.before += input.length;
    try {
      const output = await sharp(input)
        .rotate()
        .resize({ width: MAX_EDGE, height: MAX_EDGE, fit: "inside", withoutEnlargement: true })
        .webp({ quality: QUALITY, effort: 5 })
        .toBuffer();
      fs.writeFileSync(target, output);
      fs.rmSync(file);
      stats.after += output.length;
      stats.converted += 1;
    } catch (error) {
      stats.failed += 1;
      console.warn(`  ! ${file}: ${error.message}`);
    }
  }

  const rewritten = rewriteCoverMap();
  const mb = (bytes) => (bytes / 1048576).toFixed(2);

  console.log(
    `Covers: ${stats.converted} of ${files.length} JPEGs converted to ${MAX_EDGE}px WebP ` +
      `(${mb(stats.before)} MB -> ${mb(stats.after)} MB, ` +
      `${stats.converted ? Math.round(stats.after / stats.converted / 1024) : 0} KB each)`
  );
  if (stats.failed) console.warn(`Covers: ${stats.failed} files could not be converted`);
  console.log(`Covers: ${rewritten} entries in ${COVERS_TS} now point at .webp`);
  if (stats.failed) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
