# I'm Feeling Lucky · 好手氣

A pixel puzzle about running a Knowledge Lender in Nadir City, 1980 Nadir Year
(2027 Gregorian). English and Traditional Chinese. Grown out of Matthew's Puzzle.

## The day

Customers come between 08:00 and 18:00: in person, with a slip of paper, or by
telephone to the store or to one of your lenders. Look things up in the
Knowledge Books, the city map or your abacus, then answer by chat or by handing
over a typed sheet. Wording is free ("50 km" and "The answer is 50
kilometres." both count). A question pays **N$** 1 to **N$** 20. Reading costs
no time; rent and wages are paid at closing.

- **Roam** with the arrow keys or WASD, or tap. Walk into a thing to use it.
- **Mr. Jimmy** and **Ms. Lang** have their own desks, moods and opinions. They
  read, serve, send pigeons, telephone you, and sometimes do odd things. A book
  in their hands cannot be opened.
- **The POSTman**, upstairs, hears legal matters and emergencies only. Jokes get
  you thrown out.
- **Conversations** are two cards: the one before, and the one now laid on it.
- **Easy**: lenders, Query Pigeons and model-written walk-ins help.
- **Quirky**: a proctored shift. No AI, no pigeons, no help from lenders, no
  pasting; leaving the window three times closes the shop. A web page cannot see
  a second device.

## Music

Fifty pieces, synthesised at run time (`src/game/tracks.ts`): 18 short
arrangements of public-domain works and 32 of our own. Barber's *Adagio for
Strings*, Orff's *O Fortuna*, *The Lark Ascending* and Shostakovich's *Waltz No.
2* are not included because they may still be in copyright where the game is
sold; original pieces hold their places.

## Online services

Query Pigeons, some walk-in customers and the lenders' idle small talk in Easy
use keyless free models ([Pollinations](https://pollinations.ai),
[LLM7](https://llm7.io)). They are rate limited and may vanish; everything has
an offline fallback, and no customer depends on them. What you type to a lender
or send by pigeon may be sent to them. Weather comes from
[Open-Meteo](https://open-meteo.com) (CC BY 4.0, free for non-commercial use),
with place search falling back to Nominatim.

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
