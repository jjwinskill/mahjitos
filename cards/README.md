# Cards

Card files are plain JSON (JavaScript Object Notation) in the format described in `src/engine/card/types.ts`. Check one with `npx tsx scripts/check-card.ts <file>`.

- **`practice-card.json`**: the Mahjitos Card, the game's own card of 50 lines, played under Jumbo Card rules. It was built fresh from the familiar section types, never by editing or consulting a published card, and no hand is copied from one. Its values come from simulation (`scripts/value-card.ts`). It's the default card, and the lessons teach with it. It grew from the old Practice Card and keeps that card's file name and id (`practice-card`), so saved Game Nights and the lessons still find it.
- **Published cards** aren't in this repository. A build can add cards from a private folder of its own (see `vite.config.ts` and `src/family/`); only files directly in that folder's `cards/` are read.
