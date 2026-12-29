# Matthew's Puzzle

A black-and-white pixel maze puzzle. Walk a small figure through a maze built
from three rooms by three rooms and program its unusually literal brain with
draggable blocks: look, remember, add, answer, and more. Work out what the door
is asking for and reach the exit to clear the level.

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

Move the figure with the arrow keys or WASD. Use the on-screen TOOLBAR to search
and drag blocks into the EXECUTOR, then run them.

## How to play

1. Run **Mover** and **Feeler** to walk the figure and sense walls and gaps.
2. Stand at the door and run **Looker** to read the note pinned there.
3. Use **Rememberer** to store the pieces, **Adder** to combine the numbers, and
   **Answerer** to say the result at the door.
4. Reach the exit to clear the level. Restart any time from the header.

## Project structure

```
index.html              Vite entry point
src/main.tsx            React bootstrap
src/App.tsx             Game screen and logic
src/game/               World model, blocks, and audio
src/ui/pixel.tsx        Pixel-art UI components
src/utils/cn.ts         className helper (clsx + tailwind-merge)
src/assets/             Font assets
shots/                  Screenshots
```

## License

MIT — see [LICENSE](./LICENSE).
