# Mahjong Learner

Learn Japanese **Riichi Mahjong** by playing — not by reading a rulebook first. Play 1v1 against an AI with optional coaching, plain-language hints, and bilingual action buttons (English / Japanese).

**[Play online (GitHub Pages)](https://nesfrk81.github.io/MahjongLearner/)**

## What you can do today (v0.1.0)

- Play a full hand: draw, discard, declare **riichi**, win by **tsumo** (self-draw) or **ron** (on a discard)
- Turn on **learning mode** for step-by-step coaching, tile tooltips, and a live **han (翻)** estimate
- See **dora** and **riichi pot** explained on the table, with your score shown as `You / AI` and ± from 25,000
- Switch UI language: English, Japanese, or bilingual labels on action buttons
- Continue a saved game after refresh; export/import settings and stats as JSON
- Install as a **PWA** after your first visit (supported browsers)

**Not yet implemented:** chi, pon, kan (call buttons are disabled), auto difficulty, full San Hako scoring. See [PRD.md](./PRD.md) §5.7 for the full status table.

## Quick start (local)

```bash
git clone https://github.com/nesfrk81/MahjongLearner.git
cd MahjongLearner
npm install
npm run dev
```

Open [http://localhost:5173/MahjongLearner/](http://localhost:5173/MahjongLearner/)

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Dev server with hot reload |
| `npm run build` | Production build → `dist/` |
| `npm run preview` | Serve production build locally |
| `npm test` | Run Vitest unit tests |
| `npm run lint` | ESLint |

## How to play (30 seconds)

1. Click **New Game** on the home screen.
2. Leave **learning mode** on (graduation cap icon) if you want coaching.
3. On your turn, click a tile in your hand, then **Discard selected tile** — or follow the green coaching suggestion.
4. When you are one tile from winning, you can **Riichi** (locks your hand, costs 1000 points) or stay hidden.
5. Win with **Tsumo** when your draw completes your hand, or **Ron** when the AI discards your tile.
6. You need at least **1 han** from **yaku** (scoring patterns) — the han bar and coaching panel explain what applies.

Rules reference: [Help screen in app] · [PRD.md](./PRD.md) · [Riichi Wiki — San Hako](https://riichi.wiki/San_Hako_Mahjong)

## GitHub Pages deployment

This repo deploys automatically on every push to **`main`** via [GitHub Actions](.github/workflows/deploy.yml).

**First-time setup** (once per repository):

1. Push this repo to GitHub.
2. Open **Settings → Pages → Build and deployment**.
3. Set **Source** to **GitHub Actions** (not “Deploy from a branch”).
4. After the first workflow run succeeds, the site is live at:

   **https://nesfrk81.github.io/MahjongLearner/**

The app uses HashRouter, so routes work on static hosting without server rewrites.

### Custom base path

If you fork to a repo with a different name, set the build base path:

```bash
VITE_BASE_PATH=/YourRepoName/ npm run build
```

Or add `VITE_BASE_PATH` to the workflow `build` step env.

## Project structure

```
src/engine/     Rules, scoring, shanten, yaku, dora
src/coach/      Plain-language coaching hints
src/ai/         Opponent discard logic
src/pages/      Home, game table, settings, stats, help
public/tiles/   FluffyStuff SVG tile set (CC0)
```

Full spec: [PRD.md](./PRD.md)

## Tile graphics

Tiles from [FluffyStuff/riichi-mahjong-tiles](https://github.com/FluffyStuff/riichi-mahjong-tiles) (CC0), in `public/tiles/regular/` and `public/tiles/black/`.

## Tech stack

React 19 · TypeScript · Vite 6 · Zustand · React Router (HashRouter) · vite-plugin-pwa · Vitest

## License

Application code: MIT (see [LICENSE](./LICENSE) if present).

Tile graphics: CC0 ([FluffyStuff](https://github.com/FluffyStuff/riichi-mahjong-tiles)). Icons: [Lucide](https://lucide.dev/) (ISC).
