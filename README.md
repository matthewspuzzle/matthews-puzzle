# I'm Feeling Lucky · 好手氣

A pixel puzzle about running a Knowledge Lender in Nadir City, 1980 Nadir Year
(2027 Gregorian). English and Traditional Chinese. Grown out of Matthew's Puzzle.

## The day

Customers queue from 08:00 to 18:00. Look their question up in the Knowledge
Books, the city map or your abacus, type the answer, and hand over the sheet.
A question pays **N$** 1 to **N$** 20. Time passes only when you act (opening a
book costs 10 **min**), and rent and wages are paid at closing. Hire help in the
ledger and keep your name ahead of the other Lenders.

- **Easy**: the POSTman, Query Pigeons and model-written walk-ins help.
- **Quirky**: a proctored shift. No AI, no pigeons, no pasting; leaving the
  window three times closes the shop. A web page cannot see a second device.

## Online services

Query Pigeons, the POSTman and some walk-in customers in Easy use keyless free
models ([Pollinations](https://pollinations.ai), [LLM7](https://llm7.io)). They
are rate limited and may vanish; everything has an offline fallback, and no
customer depends on them. What you type to the POSTman or a pigeon may be sent
to them. Weather comes from [Open-Meteo](https://open-meteo.com) (CC BY 4.0,
free for non-commercial use), with place search falling back to Nominatim.

Festival customers follow both your device's date and Nadir's calendar. Lunar
festival dates are listed in `src/game/nadir.ts` up to 2032.

## Development

```bash
npm install
npm run dev
npm run build    # single self-contained dist/index.html
```

```
src/screens/   title and the shop
src/ui/        books, counter, map, chess, tools
src/game/      rules, questions, city, text, audio
src/assets/    Fusion Pixel Font (OFL 1.1) and the bold face derived from it
scripts/       builds the bold face (used for unit symbols)
```

## License

MIT. See [LICENSE](./LICENSE).
