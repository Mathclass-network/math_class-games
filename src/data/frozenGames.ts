// Frozen games: kept in their source feed, left out of the catalog.
//
// A frozen game is not deleted. Its entry (name, URL, description) stays in the
// feed it came from, so thawing one is a matter of removing its id from this
// list and rebuilding; the catalog picks it up again on the next build.
//
// These are the FreezeNova imports that had never recorded a play. The hub's
// /api/games/stats returns the 200 most-played games, and none of these was on
// it on 2026-12-07, so the hub had no click for any of them. Freezing keeps
// unplayed feed imports out of search, shelves and the random picker while the
// rest of the FreezeNova set stays available.
export const FROZEN_GAMES = [
  { id: "og-fps-strike", name: "FPS Strike" },
  { id: "og-escape-car", name: "Escape Car" },
  { id: "og-velocity-rush", name: "Velocity Rush" },
  { id: "og-golf-bit", name: "Golf Bit" },
  { id: "og-super-mini-racing", name: "Super Mini Racing" },
  { id: "og-davo", name: "Davo" },
  { id: "og-steal-brainrot-heist", name: "Steal Brainrot Heist" },
  { id: "og-kawaii-shooter", name: "Kawaii Shooter" },
  { id: "og-galactic-sniper", name: "Galactic Sniper" },
  { id: "og-limousine-simulator", name: "Limousine Simulator" },
  { id: "og-truck-racing", name: "Truck Racing" },
  { id: "og-monster-truck-race-arena", name: "Monster Truck Race Arena" },
  { id: "og-crazy-ball-adventures", name: "Crazy Ball Adventures" },
  { id: "og-crazy-karts", name: "Crazy Karts" },
  { id: "og-fun-party-makeup", name: "Fun Party Makeup" },
  { id: "og-pixel-driver", name: "Pixel Driver" },
  { id: "og-hill-climb-cars", name: "Hill Climb Cars" },
  { id: "og-run-freezenova", name: "Run FreezeNova" },
] as const;

export const FROZEN_GAME_IDS: ReadonlySet<string> = new Set(FROZEN_GAMES.map((game) => game.id));
