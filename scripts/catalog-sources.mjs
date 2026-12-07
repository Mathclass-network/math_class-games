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
 * The esbuild stdin entry that prints every source as one JSON catalog.
 *
 * Frozen games stay in their feed but never reach the catalog: the build and
 * the health scanner both read this entry, so a frozen game is neither listed
 * nor checked until its id leaves src/data/frozenGames.ts. A frozen id that no
 * feed has is a mistake (a typo or a retired import), so it fails the build
 * instead of quietly doing nothing.
 */
export function catalogStdinCode() {
  const imports = [
    ...CATALOG_SOURCES.map(({ name, path }) => `import { ${name} } from "${path}";`),
    'import { FROZEN_GAMES } from "@/data/frozenGames";',
  ];
  const spread = CATALOG_SOURCES.map(({ name }) => `...${name}`).join(", ");
  return [
    ...imports,
    `const catalog = [${spread}];`,
    "const frozenIds = new Set(FROZEN_GAMES.map((game) => game.id));",
    "const missing = FROZEN_GAMES.filter((game) => !catalog.some((entry) => entry.id === game.id));",
    'if (missing.length) throw new Error("frozenGames.ts lists ids no feed has: " + missing.map((game) => game.id + " (" + game.name + ")").join(", "));',
    "process.stdout.write(JSON.stringify(catalog.filter((game) => !frozenIds.has(game.id))));",
  ].join("\n");
}
