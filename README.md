# Matthew's Puzzle

A black-and-white pixel maze puzzle. Walk a small figure through a 7 × 5 room
maze, use its Knowledge Sprites (actions), and open the Knowledge Books for
arithmetic too big for the mind. English and Traditional Chinese.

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

Move with the arrow keys or WASD.

## How to play

1. Walk the maze. **Looker** reads notes on walls and the sheet on the door.
2. Pick a piece and use **Rememberer** to store it (8 memory slots).
3. Mark two numbers and use a math sprite (operands from -20 to 20), then
   **Retriever**. For anything larger, open a Knowledge Book and pick a result.
4. Mark the answer and use **Answerer** at the door, then walk through.

Books can be dropped (drag to the map, or press Q) and picked up again.
Knowledge Sprites cannot be dropped.

## Project structure

```
index.html              Vite entry point
src/main.tsx            React bootstrap
src/App.tsx             Game screen and logic
src/game/               World model, sprites, arithmetic, text, and audio
src/ui/KnowledgeBook.tsx  The endless books
src/ui/pixel.tsx        Pixel-art UI components
src/utils/cn.ts         className helper (clsx + tailwind-merge)
src/assets/             Fusion Pixel Font (OFL 1.1)
```

## License

MIT — see [LICENSE](./LICENSE).

## Executor and Query Pigeons

The Executor is a block workspace: drag Knowledge Sprites into a script and run it.
Each level has two Query Pigeons (50 characters each). Arithmetic and unit
conversions are solved in the browser; other questions go to the keyless tiers of
Pollinations.AI, then LLM7. Those free services are rate-limited and have no
uptime guarantee.
