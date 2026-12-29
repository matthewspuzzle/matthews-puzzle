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
src/assets/    Fusion Pixel Font (OFL 1.1)
```

## License

MIT — see [LICENSE](./LICENSE).

## Query Pigeons

Arithmetic and unit conversions are solved in the browser. Other questions go to
Pollinations.AI, then LLM7 (rate-limited, no uptime guarantee).
