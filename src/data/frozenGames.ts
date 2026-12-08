// Frozen games: kept in their source feed, left out of the catalog.
//
// A frozen game is not deleted. Its entry (name, URL, description) stays in the
// feed it came from, and its cover stays in covers/, so thawing one is a matter
// of removing its id from this list and rebuilding; the catalog picks it up
// again on the next build.
//
// The list has three groups:
//  - FreezeNova imports the hub showed no plays for on 2026-12-07. The hub's
//    /api/games/stats lists only the 200 most-played games, and none of these
//    appeared on it, so every one of them reads as "No plays yet" in the
//    catalog. The set was checked against the OnlineGames feed's own FreezeNova
//    attribution, not just the shortened descriptions kept in this repo.
//  - Trend-chasing imports with no plays: brainrot, Skibidi, Poppy Playtime,
//    Among Us and Squid Game knockoffs, 2048 reskins, borrowed-IP fan games,
//    Backrooms clones, and four Nova-named imports nobody played. They add
//    nothing the catalog does not already have.
//  - Dead embeds found by `npm run check:games` on 2026-12-08, and a last
//    batch of zero-play Roblox, troll-platformer and anime-IP imports.
export const FROZEN_GAMES = [
  // FreezeNova imports with no recorded plays.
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
  { id: "og-julie-beauty-salon", name: "Julie Beauty Salon" },
  { id: "og-drako-io", name: "Drako IO" },
  { id: "og-escape-car-2", name: "Escape Car 2" },

  // Trend-chasing and knockoff imports with no recorded plays.
  { id: "og-nova-billiard", name: "Nova Billiard" },
  { id: "og-nova-craft", name: "Nova Craft" },
  { id: "gm-novabrick-rush", name: "NovaBrick Rush" },
  { id: "ftg-crystal-saga-nova", name: "Crystal Saga Nova" },
  { id: "og-skibidi-toilet-io", name: "Skibidi Toilet io" },
  { id: "og-cool-brainrot-clicker", name: "Cool Brainrot Clicker" },
  { id: "og-five-nights-at-poppy", name: "Five Nights at Poppy" },
  { id: "og-among-impostor", name: "Among Impostor" },
  { id: "og-squid-race-simulator", name: "Squid Race Simulator" },
  { id: "gm-italian-brainrot-tung-tung-tung-sahur", name: "ITALIAN BRAINROT TUNG TUNG TUNG SAHUR" },
  { id: "gm-brainrot-brawl", name: "Brainrot Brawl" },
  { id: "gm-find-67-in-brainrot-world", name: "Find 67 in brainrot World" },
  { id: "gm-brainrot-escape-diamond-quest", name: "Brainrot Escape: Diamond Quest" },
  { id: "gm-float-for-brainrots", name: "Float for Brainrots" },
  { id: "gm-brainrot-mega-parkour", name: "Brainrot Mega Parkour" },
  { id: "gm-poppy-playtime-impostor-hunt", name: "Poppy Playtime: Impostor Hunt" },
  { id: "gm-sniper-for-brainrot", name: "Sniper for Brainrot" },
  { id: "gm-collect-brainrot-arena", name: "Collect Brainrot Arena" },
  { id: "gm-brainrot-crush", name: "Brainrot Crush" },
  { id: "gm-break-a-lucky-egg-brainrots", name: "Break a Lucky Egg Brainrots" },
  { id: "gm-steal-an-egg", name: "Steal An Egg" },
  { id: "hf-meme2048", name: "Meme2048" },
  { id: "hf-2048-multitask", name: "2048 Multitask" },
  { id: "hf-cupcake2048", name: "Cupcake2048" },
  { id: "hf-doge2048", name: "Doge2048" },
  { id: "hf-flappy-2048", name: "Flappy 2048" },
  { id: "hf-fnaw", name: "Fnaw" },
  { id: "gm-halo-platformer", name: "Halo: Platformer" },
  { id: "gm-half-life-2-beat-em-up", name: "Half Life 2: Beat Em Up" },
  { id: "gm-half-life-2-platformer", name: "Half Life 2: Platformer" },
  { id: "gm-blocktrail-2048", name: "Blocktrail 2048" },
  { id: "gm-rainbow-ball-runner-2048", name: "Rainbow Ball Runner 2048" },
  { id: "gm-2244-number-match", name: "2244 Number Match" },
  { id: "hf-backrooms", name: "Backrooms" },
  { id: "hf-backrooms-2d", name: "Backrooms 2d" },
  { id: "gm-demon-hunter-beat-em-up", name: "Demon Hunter: Beat Em Up" },
  { id: "gm-dark-ages-beat-em-up", name: "Dark Ages: Beat Em Up" },
  { id: "gm-elden-ring-beat-em-up", name: "Elden Ring: Beat Em Up" },
  { id: "gm-resident-evil-2-beat-em-up", name: "Resident Evil 2: Beat Em Up" },
  { id: "gm-resident-evil-4-beat-em-up", name: "Resident Evil 4: Beat Em Up" },
  { id: "gm-gears-of-war-beat-em-up", name: "Gears of War: Beat Em Up" },
  { id: "gm-gta-vi-beat-em-up", name: "GTA VI: Beat Em Up" },
  { id: "gm-resident-evil-4-2-5d-fps", name: "Resident Evil 4: 2.5D FPS" },
  { id: "gm-minecraft-times-counter-strike-2-5d-fps", name: "Minecraft x Counter Strike: 2.5D FPS" },
  { id: "gm-countercraft-nether-strike", name: "Countercraft Nether Strike" },
  { id: "gm-destroy-minecraft", name: "Destroy Minecraft" },
  // Dead embeds confirmed by the 2026-12-08 game scan: 404 pages, disabled
  // mirror deployments, dead subdomains and one removed host page.
  { id: "tool-chat", name: "Chat" },
  { id: "game-hexgl", name: "HexGL" },
  { id: "game-cut-the-rope", name: "Cut the Rope" },
  { id: "game-slope", name: "Slope" },
  { id: "game-super-liquid-soccer", name: "Super Liquid Soccer" },
  { id: "hf-edgenotfound", name: "Edgenotfound" },
  { id: "hf-geoneondash", name: "Geoneondash" },
  { id: "gm-rally-art", name: "RALLY ART" },

  // Zero-play slop: Roblox knockoffs, troll platformers, a Granny clone and
  // anime-IP browser MMOs nobody played.
  { id: "hf-robuxclicker", name: "Robuxclicker" },
  { id: "gm-roblox-hero-city-adventure", name: "Roblox Hero City Adventure" },
  { id: "gm-trust-issues-lying-signs", name: "Trust Issues: Lying Signs" },
  { id: "gm-i-get-you", name: "I Get You" },
  { id: "gm-trick-paws", name: "TRICK PAWS" },
  { id: "gm-scary-granny-horror-maze-escape", name: "Scary Granny: Horror Maze Escape" },
  { id: "gm-sneaky-spikes", name: "Sneaky Spikes" },
  { id: "gm-hazard-pay", name: "Hazard Pay" },
  { id: "ftg-naruto-online", name: "Naruto Online" },
  { id: "ftg-one-piece-online-2", name: "One Piece Online 2" },
] as const;
