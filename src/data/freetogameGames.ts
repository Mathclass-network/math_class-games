import type { GameItem } from "./gameItem";

// Browser games from the FreeToGame database
// (https://www.freetogame.com/api-doc), imported on 2026-12-02 from
// https://www.freetogame.com/api/games?platform=browser. Only the entries the
// feed lists as Web Browser are imported: the rest of that catalog is Windows
// downloads, and every card here opens in a browser tab. Each entry keeps the
// feed's own freetogame.com/open player link, so the games run on their
// publishers' sites instead of being copied into this repo, and their
// thumbnails are saved under ./covers so the cards survive the image host being
// blocked. FreeToGame asks for attribution with an active link, which the
// Settings > About credits carry. Re-run scripts/import-freetogame.mjs to
// refresh the list.
export const FREETOGAME_GAMES: GameItem[] = [
  {
    "id": "ftg-game-of-thrones-winter-is-coming",
    "name": "Game Of Thrones Winter Is Coming",
    "url": "https://www.freetogame.com/open/game-of-thrones-winter-is-coming",
    "description": "A free-to-play browser-based RTS based on the George R.R. Martin novels and popular HBO series.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-elvenar",
    "name": "Elvenar",
    "url": "https://www.freetogame.com/open/elvenar",
    "description": "A browser based city-building strategy MMO set in the fantasy world of Elvenar.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-hero-wars-dominion-era",
    "name": "Hero Wars: Dominion Era",
    "url": "https://www.freetogame.com/open/hero-wars",
    "description": "A free-to-play fantasy MMORPG where players assemble teams of heroes to battle against powerful enemies.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-crystal-saga-nova",
    "name": "Crystal Saga Nova",
    "url": "https://www.freetogame.com/open/crystal-saga-nova",
    "description": "A free-to-play fantasy MMORPG playable on browsers.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-forge-of-empires",
    "name": "Forge of Empires",
    "url": "https://www.freetogame.com/open/forge-of-empires",
    "description": "A free to play 2D browser-based online strategy game, become the leader and raise your city.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-goodgame-empire",
    "name": "Goodgame Empire",
    "url": "https://www.freetogame.com/open/goodgame-empire",
    "description": "A free to play medieval strategy browser game. Build you own castle and create a powerful army!",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-runescape",
    "name": "RuneScape",
    "url": "https://www.freetogame.com/open/runescape",
    "description": "A popular 3D browser MMORPG boasting a huge player base and 15 years of content.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-titan-revenge",
    "name": "Titan Revenge",
    "url": "https://www.freetogame.com/open/titan-revenge",
    "description": "A 3D Norse-themed browser MMORPG developed and published by Game Hollywood Games",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-tales-of-yore",
    "name": "Tales Of Yore",
    "url": "https://www.freetogame.com/open/tales-of-yore",
    "description": "A 2D MMORPG with lots of RPG tropes.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-flyff-universe",
    "name": "Flyff Universe",
    "url": "https://www.freetogame.com/open/flyff-universe",
    "description": "Get the full Flyff experience on any platform with the free-to-play browser-based MMORPG Flyff Universe.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-world-of-runes",
    "name": "World of Runes",
    "url": "https://www.freetogame.com/open/world-of-runes",
    "description": "An adorable anime-style MMO featuring cute pets and collectable cards.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-armor-valor",
    "name": "Armor Valor",
    "url": "https://www.freetogame.com/open/armor-valor",
    "description": "Build your empire with the help of mythical heroes and well thought out strategy in R2 Games’ strategy RPG Armor Valor.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-survivor-legacy",
    "name": "Survivor Legacy",
    "url": "https://www.freetogame.com/open/survivor-legacy",
    "description": "Survivor Legacy is a free-to-play zombie-themed strategy game from R2 Games.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-mirage-online-classic",
    "name": "Mirage Online Classic",
    "url": "https://www.freetogame.com/open/mirage-online-classic",
    "description": "A browser-based free-to-play spiritual successor to 2001's Mirage Online.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-ultimate-pirates",
    "name": "Ultimate Pirates",
    "url": "https://www.freetogame.com/open/ultimate-pirates",
    "description": "A browser-based strategy MMO published for both desktop and mobile browsers by Gameforge.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-vampire-empire",
    "name": "Vampire Empire",
    "url": "https://www.freetogame.com/open/vampire-empire",
    "description": "A multiplayer strategy game that focuses on the war between vampires and werewolves.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-firestone-idle-rpg",
    "name": "Firestone Idle RPG",
    "url": "https://www.freetogame.com/open/firestone-idle-rpg",
    "description": "Set in the fantasy world of Alandria, Firestone is an idle RPG in which players are tasked with building the best possible party of heroes and using them to defeat the undead and orcs that plague the world.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-eternal-fury",
    "name": "Eternal Fury",
    "url": "https://www.freetogame.com/open/eternal-fury",
    "description": "A free-to-play ARPG from R2 Games!",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-stein-world",
    "name": "Stein.world",
    "url": "https://www.freetogame.com/open/steinworld",
    "description": "A free-to-play, browser-based online fantasy role playing game done in an old-school 16-bit style.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-the-third-age",
    "name": "The Third Age",
    "url": "https://www.freetogame.com/open/the-third-age",
    "description": "A free-to-play browser-based Strategy MMO game focused on story-based PvE gameplay!",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-league-of-angels-3",
    "name": "League of Angels 3",
    "url": "https://www.freetogame.com/open/league-of-angels-3",
    "description": "A free-to-play turn-based strategy browser game developed and published by GTArcade Entertainment, Inc.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-battle-arena-heroes-adventure",
    "name": "Battle Arena Heroes Adventure",
    "url": "https://www.freetogame.com/open/battle-arena-heroes-adventure",
    "description": "A MOBA with RPG elements.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-gods-origin-online",
    "name": "Gods Origin Online",
    "url": "https://www.freetogame.com/open/gods-origin",
    "description": "A free-to-play browser-based RPG from VivaGames in which players take on the role of human summoners that call deities from the Astral Realm back in time.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-chronicles-of-eidola",
    "name": "Chronicles of Eidola",
    "url": "https://www.freetogame.com/open/chronicles-of-eidola",
    "description": "A free-to-play 3D Browser RPG from AMZGame.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-therian-saga",
    "name": "Therian Saga",
    "url": "https://www.freetogame.com/open/therian-saga",
    "description": "A browser-based sandbox MMORPG with a complex crafting system.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-dragon-awaken",
    "name": "Dragon Awaken",
    "url": "https://www.freetogame.com/open/dragon-awaken",
    "description": "A free-to-play, browser-based fantasy RPG developed by Game Hollywood and published by Proficient City.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-omega-zodiac",
    "name": "Omega Zodiac",
    "url": "https://www.freetogame.com/open/omega-zodiac",
    "description": "A Greek and Norse mythology based free-to-play action MMO developed and published by Proficient City and Game Hollywood.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-naruto-online",
    "name": "Naruto Online",
    "url": "https://www.freetogame.com/open/naruto-online",
    "description": "A free-to-play MMO based on the popular anime series and manga, developed by Bandai Namco Entertainment.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-starbreak",
    "name": "Starbreak",
    "url": "https://www.freetogame.com/open/starbreak",
    "description": "A Roguelike MMORPG with MetroidVania-style platformer gameplay! Castlevania and Metroid fans will love this game!",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-dragon-blood",
    "name": "Dragon Blood",
    "url": "https://www.freetogame.com/open/dragon-blood",
    "description": "A free-to-play browser MMORPG from 101XP, you'll harness your unique power and the blood of dragons that flows through your veins!",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-league-of-angels-2",
    "name": "League of Angels 2",
    "url": "https://www.freetogame.com/open/league-angels-2",
    "description": "A free to play browser MMORPG that captures all the beauty and elegance of its predecessor.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-clash-of-avatars",
    "name": "Clash of Avatars",
    "url": "https://www.freetogame.com/open/clash-of-avatars",
    "description": "A free to play 3D browser MMORPG with powerful Avatars, 50 mounts, and several loyal pets.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-one-piece-online-2",
    "name": "One Piece Online 2",
    "url": "https://www.freetogame.com/open/one-piece-online-2",
    "description": "A free-to-play, browser-based 2D MMORPG based on the immensely popular One Piece franchise.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-felspire",
    "name": "Felspire",
    "url": "https://www.freetogame.com/open/felspire",
    "description": "A free-to-play 2D browser-based fantasy MMORPG with plenty of dungeons and world bosses to slay.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-aberoth",
    "name": "Aberoth",
    "url": "https://www.freetogame.com/open/aberoth",
    "description": "A free to play 8-bit MMORPG with retro graphics and MUD-like interface.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-card-hunter",
    "name": "Card Hunter",
    "url": "https://www.freetogame.com/open/card-hunter",
    "description": "A free online collectible card game which blends together role-playing, card play and tactical combat.",
    "tags": [
      "Card Game",
      "Card",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-lords-road",
    "name": "Lord’s Road",
    "url": "https://www.freetogame.com/open/lords-road",
    "description": "A free-to-play 2D browser-based fantasy MMORPG that features two playable classes.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-vikings-war-of-clans",
    "name": "Vikings: War Of Clans",
    "url": "https://www.freetogame.com/open/vikings-war-of-clans",
    "description": "A free-to-play MMO strategy game developed and published by Plarium.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-starcolony",
    "name": "StarColony",
    "url": "https://www.freetogame.com/open/starcolony",
    "description": "A free-to-play browser MMO strategy game that puts you in command of a rapidly growing city on a dangerous alien world.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-transformice",
    "name": "Transformice",
    "url": "https://www.freetogame.com/open/transformice",
    "description": "A cute little free-to-play MMO platformer.",
    "tags": [
      "Fantasy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-8bitmmo",
    "name": "8BitMMO",
    "url": "https://www.freetogame.com/open/8bitmmo",
    "description": "A free to play retro­-style 2D MMO and a giant construction sandbox!",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-siegelord",
    "name": "Siegelord",
    "url": "https://www.freetogame.com/open/siegelord",
    "description": "A free to play 2D medieval fantasy browser-based MMORTS.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-eldevin",
    "name": "Eldevin",
    "url": "https://www.freetogame.com/open/eldevin",
    "description": "A indie story-driven Free to Play MMORPG.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-tribal-wars-2",
    "name": "Tribal Wars 2",
    "url": "https://www.freetogame.com/open/tribal-wars-2",
    "description": "The sequel to the classic city-building strategy game Tribal Wars!",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-bleach-online",
    "name": "Bleach Online",
    "url": "https://www.freetogame.com/open/bleach-online",
    "description": "A free to play 2D browser based MMORPG based on Bleach, the popular manga and anime series.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-sparta-war-of-empires",
    "name": "Sparta: War of Empires",
    "url": "https://www.freetogame.com/open/sparta-war-empires",
    "description": "A 2D browser-based MMORTS in which players must exercise their city-management skills to construct and upgrade different structures and troops.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-league-of-angels",
    "name": "League of Angels",
    "url": "https://www.freetogame.com/open/league-of-angels",
    "description": "A free to play 2D browser-based fantasy MMORPG with turn-based combat.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-crystal-saga",
    "name": "Crystal Saga",
    "url": "https://www.freetogame.com/open/crystal-saga",
    "description": "A free to play 2D browser-based MMORPG that allows players to explore the land of Vidalia.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-soldiers-inc",
    "name": "Soldiers Inc.",
    "url": "https://www.freetogame.com/open/soldiers-inc",
    "description": "A free to play 2D top-down browser based MMORTS game.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-nords-heroes-of-the-north",
    "name": "Nords: Heroes of the North",
    "url": "https://www.freetogame.com/open/nords-heroes-north",
    "description": "A free to play browser-based 2D strategy MMO game with Elves, Orcs, Dragons and more.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-rail-nation",
    "name": "Rail Nation",
    "url": "https://www.freetogame.com/open/rail-nation",
    "description": "A free to play 2D browser-based train simulation strategy MMO game.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-stormfall-age-of-war",
    "name": "Stormfall: Age of War",
    "url": "https://www.freetogame.com/open/stormfall-age-war",
    "description": "A free to play 2D top-down browser MMORTS featuring castle building, resource management and PvP battles.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-big-farm",
    "name": "Big Farm",
    "url": "https://www.freetogame.com/open/big-farm",
    "description": "A friendly browser-based farming simulation MMO game!",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-wartune",
    "name": "Wartune",
    "url": "https://www.freetogame.com/open/wartune",
    "description": "A 2D browser-based Strategy MMORPG with classic turn based RPG features.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-dino-storm",
    "name": "Dino Storm",
    "url": "https://www.freetogame.com/open/dino-storm",
    "description": "A free-to-play 3D MMO with cowboys, dinosaurs, and laser guns.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-the-settlers-online",
    "name": "The Settlers Online",
    "url": "https://www.freetogame.com/open/the-settlers-online",
    "description": "A free to play city building MMORTS based on the popular Settlers series.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-rpg-mo",
    "name": "RPG MO",
    "url": "https://www.freetogame.com/open/rpg-mo",
    "description": "A nostalgic free MMORPG reminiscent of old-school RPG's like Ultima and Runescape.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-realm-of-the-mad-god",
    "name": "Realm of the Mad God",
    "url": "https://www.freetogame.com/open/realm-mad-god",
    "description": "A fast paced 2d free to play MMO shooter game with a retro 8-bit style.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-pirates-tides-of-fortune",
    "name": "Pirates: Tides of Fortune",
    "url": "https://www.freetogame.com/open/pirates-tides-fortune",
    "description": "A free to play browser-based 2D MMORTS for people who are fans of pirates!",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-stronghold-kingdoms",
    "name": "Stronghold Kingdoms",
    "url": "https://www.freetogame.com/open/stronghold-kingdoms",
    "description": "A strategy based building/warfare game based on the long running Strongholds PC game series.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-drakensang-online",
    "name": "Drakensang Online",
    "url": "https://www.freetogame.com/open/drakensang-online",
    "description": "A free to play browser-based top-down hack-and-slash 3D MMORPG similar to games in the Diablo series.",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-steel-legions",
    "name": "Steel Legions",
    "url": "https://www.freetogame.com/open/steel-legions",
    "description": "A free to play 3d browser based tank game with fast-paced tactical battles!",
    "tags": [
      "Shooter",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-grepolis",
    "name": "Grepolis",
    "url": "https://www.freetogame.com/open/grepolis",
    "description": "A free to play browser-based strategy MMORTS set in Ancient Greece.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-adventurequest-worlds",
    "name": "AdventureQuest Worlds",
    "url": "https://www.freetogame.com/open/adventurequest-worlds",
    "description": "A free-to-play 2D fantasy browser MMORPG. There are no downloads or software to install!",
    "tags": [
      "MMORPG",
      "Multiplayer",
      "RPG",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-ikariam",
    "name": "Ikariam",
    "url": "https://www.freetogame.com/open/ikariam",
    "description": "A free to play browser-based city-building strategy game by GameForge.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-dark-orbit-reloaded",
    "name": "Dark Orbit Reloaded",
    "url": "https://www.freetogame.com/open/darkorbit",
    "description": "A browser-based 3D space-combat MMO with a massive playerbase!",
    "tags": [
      "Shooter",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-grand-prix-racing-online",
    "name": "Grand Prix Racing Online",
    "url": "https://www.freetogame.com/open/gpro",
    "description": "A free-to-play web-based motorsport management game.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-astro-empires",
    "name": "Astro Empires",
    "url": "https://www.freetogame.com/open/astro-empires",
    "description": "A text-based sci-fi strategy and diplomacy MMO Game in a persistent universe.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-urban-rivals",
    "name": "Urban Rivals",
    "url": "https://www.freetogame.com/open/urban-rivals",
    "description": "A free to play browser based card-game with a high player base and comic-book inspired world!",
    "tags": [
      "Card Game",
      "Card",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-imperia-online",
    "name": "Imperia Online",
    "url": "https://www.freetogame.com/open/imperia-online",
    "description": "A 2D free-to-play browser-based Medieval MMORTS, Train soldiers and raise an Empire.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-travian",
    "name": "Travian",
    "url": "https://www.freetogame.com/open/travian",
    "description": "A popular browser-based multiplayer online strategy game.",
    "tags": [
      "Strategy",
      "Browser"
    ],
    "mobile": false
  },
  {
    "id": "ftg-habbo",
    "name": "Habbo",
    "url": "https://www.freetogame.com/open/habbo",
    "description": "One of the largest and most popular Social MMO.",
    "tags": [
      "Social",
      "Multiplayer",
      "Browser"
    ],
    "mobile": false
  }
];
