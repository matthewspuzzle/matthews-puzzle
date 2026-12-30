# Matthew's Puzzle

A black-and-white pixel maze puzzle. English and Traditional Chinese.

## Tech stack

- [Vite](https://vite.dev) 7
- [React](https://react.dev) 19
- [TypeScript](https://www.typescriptlang.org)
- [Tailwind CSS](https://tailwindcss.com) 4

The build is bundled into a single self-contained HTML file with
`vite-plugin-singlefile`, so the production output runs with no server and no
assets to host.

## Prerequisites

- Node.js 20.19+ or 22.12+ (required by Vite 7)

## Getting started

```bash
npm install
npm run dev      # start the dev server and open the printed URL
npm run build    # produce dist/index.html (single-file build)
npm run preview  # preview the production build locally
```

## Project structure

```
src/App.tsx    screens
src/screens/   title and level
src/ui/        books, executor, stations, menus
src/game/      levels, rendering, words, text, audio
src/assets/    Fusion Pixel Font (OFL 1.1) and the bold face derived from it
scripts/       builds the bold face
```

## License

MIT. See [LICENSE](./LICENSE).

## The Postman and the abacus

Every level has a Postman (POSTman: Positioned Ordinary Stationary Trustee) in
his own room. Hand him a typed sheet with the Interactor. Common questions are
answered offline; others go to the same free models as the pigeons, and replies
that would give away the door are dropped.

The backpack always holds an abacus with 15 whole-number lines and 10 fraction
lines, 10 beads each.

The free model endpoints are rate limited (Pollinations currently allows one
reply every 45 seconds per network), so a pigeon may take a while.

## Query Pigeons

Arithmetic and unit conversions are solved in the browser. Other questions go to
Pollinations.AI, then LLM7 (rate-limited, no uptime guarantee).

## Saving

Settings, character and unlocked levels live in `localStorage`, as does the
unfinished state of each level. Restarting a level or starting a new campaign
clears the level state.

## Weather

The welcome screen draws the local weather using
[Open-Meteo](https://open-meteo.com) (CC BY 4.0). The location comes from the
browser or from a place chosen in Setup; place search falls back to
OpenStreetMap Nominatim.
