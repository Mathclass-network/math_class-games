// The one list of game sources the catalog is built from.
//
// Both the site build (export-catalog.mjs) and the health scanner
// (check-games.mjs) read this list, so the two can never drift again: the
// scanner once hardcoded only four of the seven sources and silently skipped
// every imported feed. A new feed joins the catalog by adding its data module
// here and nowhere else.
export const CATALOG_SOURCES = [
  { name: "DEFAULT_GAMES", path: "@/data/defaultGames" },
  { name: "ONLINE_GAMES", path: "@/data/onlineGames" },
  { name: "HFMANOR_GAMES", path: "@/data/hfmanorGames" },
  { name: "CDN_GAMES", path: "@/data/cdnGames" },
  { name: "GAMEFLARE_GAMES", path: "@/data/gameflareGames" },
  { name: "GAMEMONETIZE_GAMES", path: "@/data/gamemonetizeGames" },
  { name: "FREETOGAME_GAMES", path: "@/data/freetogameGames" },
];

/**
 * The import lines and array spread an esbuild stdin entry needs to build the
 * catalog. Each list item is one entry, so the spread reads [...A, ...B].
 */
export function catalogSourceCode() {
  return {
    imports: CATALOG_SOURCES.map((source) => `import { ${source.name} } from "${source.path}";`),
    spread: `[${CATALOG_SOURCES.map((source) => `...${source.name}`).join(", ")}]`,
  };
}
