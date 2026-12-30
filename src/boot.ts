// The game is drawn behind the loading bar, which lifts only once the fonts are
// in and every panel has measured itself against this screen.
const FUSION = '12px "Fusion Pixel 12px Proportional TC"';

const sleep = (ms: number) => new Promise((r) => window.setTimeout(r, ms));
// a tab in the background gets no animation frames, so never wait on one alone
const frame = () => Promise.race([new Promise((r) => requestAnimationFrame(r)), sleep(100)]);

function progress(done: number) {
  const bar = document.getElementById("boot");
  bar?.setAttribute("aria-valuenow", String(done * 10));
  bar?.querySelectorAll("i").forEach((block, i) => block.classList.toggle("full", i < done));
}

export async function boot(start: () => void) {
  progress(1);
  await frame();
  let loaded = 1;
  const fonts = [[FUSION, "Aa0"], [FUSION, "中文謎題"], [FUSION, "\u2212\u2248"], ['16px "Alagard"', "Aa0"]];
  const all = Promise.all(fonts.map(([font, sample]) => document.fonts.load(font, sample).catch(() => []).then(() => progress(++loaded))));
  // a font that never arrives must not hold the game back for good
  await Promise.race([all, sleep(8000)]);
  start();
  // let layout, headings and canvases settle, one block at a time
  for (let done = 6; done <= 10; done++) {
    await frame();
    await sleep(60);
    progress(done);
  }
  await frame();
  document.getElementById("boot")?.remove();
}
