import { build } from "esbuild";
import fs from "node:fs";
import path from "node:path";

// Chunks are content-hashed, so a new deploy never reuses an old file name.
// Clearing the directory keeps stale chunks from piling up in the deployment.
fs.rmSync("dist/chunks", { recursive: true, force: true });

const INDEX_FILE = "index.html";
const ENTRY_BUNDLE_NAME = /^home\.bundle(?:-[A-Z0-9]+)?\.js$/;
const ENTRY_BUNDLE_REFERENCE = /\.\/dist\/home\.bundle(?:-[A-Z0-9]+)?\.js/g;

const html = fs.readFileSync(INDEX_FILE, "utf8");
// The bundle the current index.html points at is the one the last deploy
// served; it is kept for one release (see the cleanup below).
const previousBundle = html.match(/\.\/dist\/(home\.bundle(?:-[A-Z0-9]+)?\.js)/)?.[1];

await build({
  entryPoints: ["src/index.tsx"],
  bundle: true,
  minify: true,
  // Settings, the admin panel and the change log are imported dynamically, so
  // they become their own chunks instead of loading on every visit.
  splitting: true,
  format: "esm",
  outdir: "dist",
  // The entry bundle carries its content hash in its name so it can be cached
  // forever; index.html is rewritten below to point at the hashed file.
  entryNames: "home.bundle-[hash]",
  chunkNames: "chunks/[name]-[hash]",
  alias: { "@": "./src" },
  loader: { ".txt": "text" },
  metafile: true,
  define: {
    "process.env.NODE_ENV": JSON.stringify(process.env.NODE_ENV ?? "production"),
  },
}).then((result) => rewriteIndexEntryBundle(result.metafile));

function rewriteIndexEntryBundle(metafile) {
  // esbuild reports every file it wrote, so the hashed name comes from the
  // build result instead of a directory guess.
  const writtenBundle = Object.keys(metafile.outputs)
    .map((file) => path.basename(file))
    .find((file) => /^home\.bundle-[A-Z0-9]+\.js$/.test(file));
  if (!writtenBundle) {
    throw new Error("build-client: esbuild did not report a hashed entry bundle");
  }

  // index.html is the only file that names the bundle, so it has to name the
  // hashed version. This covers both the modulepreload hint and the module
  // script, and leaves the file untouched when the bundle did not change.
  const rewritten = html.replace(ENTRY_BUNDLE_REFERENCE, `./dist/${writtenBundle}`);
  if (!rewritten.includes(`./dist/${writtenBundle}`)) {
    throw new Error("build-client: index.html does not reference the entry bundle");
  }
  if (rewritten !== html) fs.writeFileSync(INDEX_FILE, rewritten);

  // Remove older builds of the entry bundle, except the one the previous
  // index.html named: a page still cached at the edge may ask for it until the
  // new HTML reaches every visitor.
  for (const name of fs.readdirSync("dist")) {
    if (name === writtenBundle || name === previousBundle) continue;
    if (ENTRY_BUNDLE_NAME.test(name)) fs.rmSync(path.join("dist", name), { force: true });
  }
}

// The pre-roll player (Video.js + videojs-ima) is only needed once a game is
// clicked, so its styles live in dist/vendor and are linked on demand instead
// of loading on every visit.
fs.mkdirSync("dist/vendor", { recursive: true });
for (const [from, to] of [
  ["node_modules/video.js/dist/video-js.min.css", "video-js.min.css"],
  ["node_modules/videojs-contrib-ads/dist/videojs-contrib-ads.css", "videojs-contrib-ads.css"],
  ["node_modules/videojs-ima/dist/videojs.ima.css", "videojs.ima.css"],
]) {
  fs.copyFileSync(from, `dist/vendor/${to}`);
}
