# I'm Feeling Lucky · 好手氣

A pixel puzzle about running a Knowledge Lender in Nadir City, 1980 Nadir Year
(2027 Gregorian). English and Traditional Chinese. Grown out of Matthew's Puzzle.

## The day

Customers come between 08:00 and 18:00: in person, with a slip of paper, or by
telephone to the store or to one of your lenders. Look things up in the
Knowledge Books, the city map or your abacus, then answer by chat or by handing
over a typed sheet. Wording is free ("50 **km**" and "The answer is 50
kilometres." both count). A question pays **N$** 1 to **N$** 20. The clock runs by
itself (one game minute a second) and customers keep coming; rent and wages are
paid at closing.

- **Roam** with the arrow keys or WASD, or tap. Walk into a thing to use it.
- **Mr. Jimmy**, **Ms. Lang** and **Brother Khalid** each have their own desk, moods and opinions. They
  read, serve, send pigeons, telephone you, and sometimes do odd things. A book
  in their hands cannot be opened.
- **The POSTman**, upstairs, hears legal matters and emergencies only. Jokes get
  you thrown out.
- **The map fills the screen.** Everything else is filed in the card catalogue
  (B), which pulls out over it; wide desks also pin the queue beside the map.
- **Team Talk** offline: each of the three answers from `src/game/banter.ts`;
  with a proxy, their prompts take the shop's vocabulary from `src/game/world.ts`.
- **Conversations** are two cards: the one before, and the one now laid on it.
- **Easy**: lenders, Query Pigeons and model-written walk-ins help.
- **Quirky**: a proctored shift. No AI help, no pigeons, no help from lenders, no
  pasting; leaving the window three times closes the shop. A web page cannot see
  a second device.

## Music

Fifty pieces, synthesised at run time (`src/game/tracks.ts`): 18 short
arrangements of public-domain works and 32 of our own. Barber's *Adagio for
Strings*, Orff's *O Fortuna*, *The Lark Ascending* and Shostakovich's *Waltz No.
2* are not included because they may still be in copyright where the game is
sold; original pieces hold their places.

## The characters

Mr. Jimmy, Ms. Lang, Brother Khalid (new, and full of questions), the POSTman and
every customer each think with their own Gemini prompt. Customers judge answers
in any wording, may ask what you meant, and look at drawings. In **Mingle**, a
free day, you talk with the team; what they are told is remembered on the device.

## Shortcuts

Every button in the shop shows its key (settings and menus excepted). `;` labels
words, Alt+key works while typing, and Ctrl+U takes the last automatic styling
(bold unit or grouped number) off what you typed. The Wiki book lists them all.

## Online services

Conversations, drawings, pigeons and invented customers use Google's Gemini API
through the Lucky Proxy in `proxy/` (a tiny Node server, or a Cloudflare
Worker — see `proxy/README.md`). The browser talks to the proxy and the proxy
adds the key, so the key never ships in `dist/index.html`. Point a build at the
proxy with the `AI_PROXY_URL` repository variable (Settings → Secrets and
variables → Variables → Actions); for local play, run the proxy with
`GEMINI_API_KEY=...` and set `VITE_AI_PROXY_URL=http://localhost:8787` in
`.env.local`. A `VITE_GEMINI_API_KEY` in `.env.local` still works for offline
development, but never publish a build containing it. Without a proxy or a
key, or offline, the built-in rules and lines stand in. Weather comes from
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
