import type { GameItem } from "./gameItem";

// Browser games from the FreeToGame database
// (https://www.freetogame.com/api-doc), imported on 2026-12-02 from
// https://www.freetogame.com/api/games?platform=browser. Only the entries the
// feed lists as Web Browser are imported: the rest of that catalog is Windows
// downloads, and every card here opens in a browser tab. Each game's launch link
// was followed before it was added, so entries that no longer open a page (dead
// host, redirect loop, disabled offer) or that land on the Steam store were left
// out. Every entry keeps the feed's own freetogame.com/open player link, so the
// games run on their publishers' sites instead of being copied into this repo,
// and their thumbnails are saved under ./covers so the cards survive the image
// host being blocked. FreeToGame asks for attribution with an active link, which
// the Settings > Proxies & source credits carry. Re-run
// scripts/import-freetogame.mjs to refresh the list.
export const FREETOGAME_GAMES: GameItem[] = [
  {
    "apiId": 340,
    "name": "Game Of Thrones Winter Is Coming",
    "url": "https://www.freetogame.com/open/game-of-thrones-winter-is-coming",
    "description": "A free-to-play browser-based RTS based on the George R.R. Martin novels and popular HBO series.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-game-of-thrones-winter-is-coming"
  },
  {
    "apiId": 347,
    "name": "Elvenar",
    "url": "https://www.freetogame.com/open/elvenar",
    "description": "A browser based city-building strategy MMO set in the fantasy world of Elvenar.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-elvenar"
  },
  {
    "apiId": 645,
    "name": "Crystal Saga Nova",
    "url": "https://www.freetogame.com/open/crystal-saga-nova",
    "description": "A free-to-play fantasy MMORPG playable on browsers.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-crystal-saga-nova"
  },
  {
    "apiId": 345,
    "name": "Forge of Empires",
    "url": "https://www.freetogame.com/open/forge-of-empires",
    "description": "A free to play 2D browser-based online strategy game, become the leader and raise your city.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-forge-of-empires"
  },
  {
    "apiId": 350,
    "name": "Goodgame Empire",
    "url": "https://www.freetogame.com/open/goodgame-empire",
    "description": "A free to play medieval strategy browser game. Build you own castle and create a powerful army!",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-goodgame-empire"
  },
  {
    "apiId": 433,
    "name": "RuneScape",
    "url": "https://www.freetogame.com/open/runescape",
    "description": "A popular 3D browser MMORPG boasting a huge player base and 15 years of content.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-runescape"
  },
  {
    "apiId": 573,
    "name": "Titan Revenge",
    "url": "https://www.freetogame.com/open/titan-revenge",
    "description": "A 3D Norse-themed browser MMORPG developed and published by Game Hollywood Games",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-titan-revenge"
  },
  {
    "apiId": 522,
    "name": "Flyff Universe",
    "url": "https://www.freetogame.com/open/flyff-universe",
    "description": "Get the full Flyff experience on any platform with the free-to-play browser-based MMORPG Flyff Universe.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-flyff-universe"
  },
  {
    "apiId": 532,
    "name": "World of Runes",
    "url": "https://www.freetogame.com/open/world-of-runes",
    "description": "An adorable anime-style MMO featuring cute pets and collectable cards.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-world-of-runes"
  },
  {
    "apiId": 471,
    "name": "Armor Valor",
    "url": "https://www.freetogame.com/open/armor-valor",
    "description": "Build your empire with the help of mythical heroes and well thought out strategy in R2 Games’ strategy RPG Armor Valor.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-armor-valor"
  },
  {
    "apiId": 463,
    "name": "Survivor Legacy",
    "url": "https://www.freetogame.com/open/survivor-legacy",
    "description": "Survivor Legacy is a free-to-play zombie-themed strategy game from R2 Games.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-survivor-legacy"
  },
  {
    "apiId": 535,
    "name": "Mirage Online Classic",
    "url": "https://www.freetogame.com/open/mirage-online-classic",
    "description": "A browser-based free-to-play spiritual successor to 2001's Mirage Online.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-mirage-online-classic"
  },
  {
    "apiId": 443,
    "name": "Ultimate Pirates",
    "url": "https://www.freetogame.com/open/ultimate-pirates",
    "description": "A browser-based strategy MMO published for both desktop and mobile browsers by Gameforge.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-ultimate-pirates"
  },
  {
    "apiId": 440,
    "name": "Vampire Empire",
    "url": "https://www.freetogame.com/open/vampire-empire",
    "description": "A multiplayer strategy game that focuses on the war between vampires and werewolves.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-vampire-empire"
  },
  {
    "apiId": 468,
    "name": "Firestone Idle RPG",
    "url": "https://www.freetogame.com/open/firestone-idle-rpg",
    "description": "Set in the fantasy world of Alandria, Firestone is an idle RPG in which players are tasked with building the best possible party of heroes and using them to defeat the undead and orcs that plague the world.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-firestone-idle-rpg"
  },
  {
    "apiId": 353,
    "name": "Stein.world",
    "url": "https://www.freetogame.com/open/steinworld",
    "description": "A free-to-play, browser-based online fantasy role playing game done in an old-school 16-bit style.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-stein-world"
  },
  {
    "apiId": 457,
    "name": "The Third Age",
    "url": "https://www.freetogame.com/open/the-third-age",
    "description": "A free-to-play browser-based Strategy MMO game focused on story-based PvE gameplay!",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-the-third-age"
  },
  {
    "apiId": 341,
    "name": "League of Angels 3",
    "url": "https://www.freetogame.com/open/league-of-angels-3",
    "description": "A free-to-play turn-based strategy browser game developed and published by GTArcade Entertainment, Inc.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-league-of-angels-3"
  },
  {
    "apiId": 543,
    "name": "Battle Arena Heroes Adventure",
    "url": "https://www.freetogame.com/open/battle-arena-heroes-adventure",
    "description": "A MOBA with RPG elements.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-battle-arena-heroes-adventure"
  },
  {
    "apiId": 343,
    "name": "Dragon Awaken",
    "url": "https://www.freetogame.com/open/dragon-awaken",
    "description": "A free-to-play, browser-based fantasy RPG developed by Game Hollywood and published by Proficient City.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-dragon-awaken"
  },
  {
    "apiId": 344,
    "name": "Omega Zodiac",
    "url": "https://www.freetogame.com/open/omega-zodiac",
    "description": "A Greek and Norse mythology based free-to-play action MMO developed and published by Proficient City and Game Hollywood.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-omega-zodiac"
  },
  {
    "apiId": 365,
    "name": "Naruto Online",
    "url": "https://www.freetogame.com/open/naruto-online",
    "description": "A free-to-play MMO based on the popular anime series and manga, developed by Bandai Namco Entertainment.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-naruto-online"
  },
  {
    "apiId": 118,
    "name": "Starbreak",
    "url": "https://www.freetogame.com/open/starbreak",
    "description": "A Roguelike MMORPG with MetroidVania-style platformer gameplay! Castlevania and Metroid fans will love this game!",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-starbreak"
  },
  {
    "apiId": 370,
    "name": "Dragon Blood",
    "url": "https://www.freetogame.com/open/dragon-blood",
    "description": "A free-to-play browser MMORPG from 101XP, you'll harness your unique power and the blood of dragons that flows through your veins!",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-dragon-blood"
  },
  {
    "apiId": 371,
    "name": "League of Angels 2",
    "url": "https://www.freetogame.com/open/league-angels-2",
    "description": "A free to play browser MMORPG that captures all the beauty and elegance of its predecessor.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-league-of-angels-2"
  },
  {
    "apiId": 346,
    "name": "One Piece Online 2",
    "url": "https://www.freetogame.com/open/one-piece-online-2",
    "description": "A free-to-play, browser-based 2D MMORPG based on the immensely popular One Piece franchise.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-one-piece-online-2"
  },
  {
    "apiId": 386,
    "name": "Aberoth",
    "url": "https://www.freetogame.com/open/aberoth",
    "description": "A free to play 8-bit MMORPG with retro graphics and MUD-like interface.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-aberoth"
  },
  {
    "apiId": 357,
    "name": "Vikings: War Of Clans",
    "url": "https://www.freetogame.com/open/vikings-war-of-clans",
    "description": "A free-to-play MMO strategy game developed and published by Plarium.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-vikings-war-of-clans"
  },
  {
    "apiId": 373,
    "name": "StarColony",
    "url": "https://www.freetogame.com/open/starcolony",
    "description": "A free-to-play browser MMO strategy game that puts you in command of a rapidly growing city on a dangerous alien world.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-starcolony"
  },
  {
    "apiId": 179,
    "name": "Transformice",
    "url": "https://www.freetogame.com/open/transformice",
    "description": "A cute little free-to-play MMO platformer.",
    "tags": [
      "Fantasy",
      "Browser"
    ],
    "id": "ftg-transformice"
  },
  {
    "apiId": 181,
    "name": "8BitMMO",
    "url": "https://www.freetogame.com/open/8bitmmo",
    "description": "A free to play retro­-style 2D MMO and a giant construction sandbox!",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-8bitmmo"
  },
  {
    "apiId": 185,
    "name": "Eldevin",
    "url": "https://www.freetogame.com/open/eldevin",
    "description": "A indie story-driven Free to Play MMORPG.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-eldevin"
  },
  {
    "apiId": 404,
    "name": "Tribal Wars 2",
    "url": "https://www.freetogame.com/open/tribal-wars-2",
    "description": "The sequel to the classic city-building strategy game Tribal Wars!",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-tribal-wars-2"
  },
  {
    "apiId": 348,
    "name": "Bleach Online",
    "url": "https://www.freetogame.com/open/bleach-online",
    "description": "A free to play 2D browser based MMORPG based on Bleach, the popular manga and anime series.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-bleach-online"
  },
  {
    "apiId": 409,
    "name": "Sparta: War of Empires",
    "url": "https://www.freetogame.com/open/sparta-war-empires",
    "description": "A 2D browser-based MMORTS in which players must exercise their city-management skills to construct and upgrade different structures and troops.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-sparta-war-of-empires"
  },
  {
    "apiId": 376,
    "name": "League of Angels",
    "url": "https://www.freetogame.com/open/league-of-angels",
    "description": "A free to play 2D browser-based fantasy MMORPG with turn-based combat.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-league-of-angels"
  },
  {
    "apiId": 424,
    "name": "Crystal Saga",
    "url": "https://www.freetogame.com/open/crystal-saga",
    "description": "A free to play 2D browser-based MMORPG that allows players to explore the land of Vidalia.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-crystal-saga"
  },
  {
    "apiId": 411,
    "name": "Soldiers Inc.",
    "url": "https://www.freetogame.com/open/soldiers-inc",
    "description": "A free to play 2D top-down browser based MMORTS game.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-soldiers-inc"
  },
  {
    "apiId": 412,
    "name": "Nords: Heroes of the North",
    "url": "https://www.freetogame.com/open/nords-heroes-north",
    "description": "A free to play browser-based 2D strategy MMO game with Elves, Orcs, Dragons and more.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-nords-heroes-of-the-north"
  },
  {
    "apiId": 414,
    "name": "Rail Nation",
    "url": "https://www.freetogame.com/open/rail-nation",
    "description": "A free to play 2D browser-based train simulation strategy MMO game.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-rail-nation"
  },
  {
    "apiId": 415,
    "name": "Stormfall: Age of War",
    "url": "https://www.freetogame.com/open/stormfall-age-war",
    "description": "A free to play 2D top-down browser MMORTS featuring castle building, resource management and PvP battles.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-stormfall-age-of-war"
  },
  {
    "apiId": 349,
    "name": "Big Farm",
    "url": "https://www.freetogame.com/open/big-farm",
    "description": "A friendly browser-based farming simulation MMO game!",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-big-farm"
  },
  {
    "apiId": 417,
    "name": "Dino Storm",
    "url": "https://www.freetogame.com/open/dino-storm",
    "description": "A free-to-play 3D MMO with cowboys, dinosaurs, and laser guns.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-dino-storm"
  },
  {
    "apiId": 418,
    "name": "The Settlers Online",
    "url": "https://www.freetogame.com/open/the-settlers-online",
    "description": "A free to play city building MMORTS based on the popular Settlers series.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-the-settlers-online"
  },
  {
    "apiId": 249,
    "name": "RPG MO",
    "url": "https://www.freetogame.com/open/rpg-mo",
    "description": "A nostalgic free MMORPG reminiscent of old-school RPG's like Ultima and Runescape.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-rpg-mo"
  },
  {
    "apiId": 256,
    "name": "Realm of the Mad God",
    "url": "https://www.freetogame.com/open/realm-mad-god",
    "description": "A fast paced 2d free to play MMO shooter game with a retro 8-bit style.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-realm-of-the-mad-god"
  },
  {
    "apiId": 422,
    "name": "Pirates: Tides of Fortune",
    "url": "https://www.freetogame.com/open/pirates-tides-fortune",
    "description": "A free to play browser-based 2D MMORTS for people who are fans of pirates!",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-pirates-tides-of-fortune"
  },
  {
    "apiId": 255,
    "name": "Stronghold Kingdoms",
    "url": "https://www.freetogame.com/open/stronghold-kingdoms",
    "description": "A strategy based building/warfare game based on the long running Strongholds PC game series.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-stronghold-kingdoms"
  },
  {
    "apiId": 427,
    "name": "Drakensang Online",
    "url": "https://www.freetogame.com/open/drakensang-online",
    "description": "A free to play browser-based top-down hack-and-slash 3D MMORPG similar to games in the Diablo series.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-drakensang-online"
  },
  {
    "apiId": 423,
    "name": "Steel Legions",
    "url": "https://www.freetogame.com/open/steel-legions",
    "description": "A free to play 3d browser based tank game with fast-paced tactical battles!",
    "tags": [
      "Shooter",
      "Browser"
    ],
    "id": "ftg-steel-legions"
  },
  {
    "apiId": 425,
    "name": "Grepolis",
    "url": "https://www.freetogame.com/open/grepolis",
    "description": "A free to play browser-based strategy MMORTS set in Ancient Greece.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-grepolis"
  },
  {
    "apiId": 426,
    "name": "AdventureQuest Worlds",
    "url": "https://www.freetogame.com/open/adventurequest-worlds",
    "description": "A free-to-play 2D fantasy browser MMORPG. There are no downloads or software to install!",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "id": "ftg-adventurequest-worlds"
  },
  {
    "apiId": 428,
    "name": "Ikariam",
    "url": "https://www.freetogame.com/open/ikariam",
    "description": "A free to play browser-based city-building strategy game by GameForge.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-ikariam"
  },
  {
    "apiId": 380,
    "name": "Dark Orbit Reloaded",
    "url": "https://www.freetogame.com/open/darkorbit",
    "description": "A browser-based 3D space-combat MMO with a massive playerbase!",
    "tags": [
      "Shooter",
      "Browser"
    ],
    "id": "ftg-dark-orbit-reloaded"
  },
  {
    "apiId": 351,
    "name": "Grand Prix Racing Online",
    "url": "https://www.freetogame.com/open/gpro",
    "description": "A free-to-play web-based motorsport management game.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-grand-prix-racing-online"
  },
  {
    "apiId": 429,
    "name": "Astro Empires",
    "url": "https://www.freetogame.com/open/astro-empires",
    "description": "A text-based sci-fi strategy and diplomacy MMO Game in a persistent universe.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-astro-empires"
  },
  {
    "apiId": 430,
    "name": "Urban Rivals",
    "url": "https://www.freetogame.com/open/urban-rivals",
    "description": "A free to play browser based card-game with a high player base and comic-book inspired world!",
    "tags": [
      "Card Game",
      "Card",
      "Browser"
    ],
    "id": "ftg-urban-rivals"
  },
  {
    "apiId": 431,
    "name": "Imperia Online",
    "url": "https://www.freetogame.com/open/imperia-online",
    "description": "A 2D free-to-play browser-based Medieval MMORTS, Train soldiers and raise an Empire.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-imperia-online"
  },
  {
    "apiId": 352,
    "name": "Travian",
    "url": "https://www.freetogame.com/open/travian",
    "description": "A popular browser-based multiplayer online strategy game.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "id": "ftg-travian"
  },
  {
    "apiId": 432,
    "name": "Habbo",
    "url": "https://www.freetogame.com/open/habbo",
    "description": "One of the largest and most popular Social MMO.",
    "tags": [
      "Social",
      "Multiplayer",
      "Browser"
    ],
    "id": "ftg-habbo"
  }
];
