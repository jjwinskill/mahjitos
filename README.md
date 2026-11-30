# Mahjitos

Mah Jongg with a twist: an American Mah Jongg game you play in the browser against three opponents from a cast of twenty-one, on the game's own Mahjitos Card. Every tile, portrait and room is drawn in code, and every sound is synthesized.

Play it at [joshua.win/skill/mahjitos](https://joshua.win/skill/mahjitos/).

Mahjitos is a fan-made game, not affiliated with or endorsed by the National Mah Jongg League or The Mahjong Line. Some of the cast are drawn from Seattle landmarks, credited on the game's About screen.

## Run it

You need Node.js 22.12 or newer.

```bash
npm install
npm start
```

That opens the game at http://localhost:5173.

## Build it

```bash
npm run build
```

The build goes to `dist/`. Its asset paths are relative, so it runs from any folder on a web server, such as `/skill/mahjitos/`.

## Test it

```bash
npm test
```

## Deploying

This repository is exported from a private working copy, and Josh's site builds a pinned commit of it into [joshua.win/skill/mahjitos](https://joshua.win/skill/mahjitos/). [DEPLOY.md](DEPLOY.md) has the details, and how to update and roll back.

## How it's put together

- **Engine** (`src/engine/`): tiles, walls, the Charleston, calls, Mah Jongg checks and scoring, with no browser code.
- **Cards** (`cards/`, `src/cards/`): card files are JSON in the format in `src/engine/card/types.ts`. `npx tsx scripts/check-card.ts <file>` checks one.
- **Opponents** (`src/opponents/`, `src/cast/`): each character's skill, quirks, chatter and bio.
- **Art** (`src/art/`): pixel art drawn in code: tiles and tile sets, portraits, venues.
- **Sound** (`src/audio/`): music and effects synthesized with the Web Audio API.
- **Table and screens** (`src/table/`, `src/ui/`): PixiJS for the table, React for the screens around it.
- **Words**: `GLOSSARY.md` lists the terms the game uses.

## License

The source is public to read, but it isn't licensed for reuse. All rights reserved.
