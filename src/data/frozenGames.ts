// Frozen games: kept in their source feed, left out of the catalog.
//
// A frozen game is not deleted. Its entry (name, URL, description) stays in the
// feed it came from, and its cover stays in covers/, so thawing one is a matter
// of removing its id from this list and rebuilding; the catalog picks it up
// again on the next build.
//
// These are the FreezeNova imports the hub showed no plays for on 2026-12-07.
// The hub's /api/games/stats lists only the 200 most-played games, and none of
// these appeared on it, so every one of them reads as "No plays yet" in the
// catalog. Freezing keeps unplayed feed imports out of search, shelves and the
// random picker while the FreezeNova games people do play stay available.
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
  { id: "og-jeep-racing", name: "Jeep Racing" },
] as const;

export const FROZEN_GAME_IDS: ReadonlySet<string> = new Set(FROZEN_GAMES.map((game) => game.id));
