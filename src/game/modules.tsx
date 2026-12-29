export type Category = "Body" | "Senses" | "Memory" | "Math" | "Speech" | "Physical";
export type ModuleName =
  | "Mover" | "Feeler" | "Looker" | "Rememberer" | "Retriever" | "Forgetter"
  | "Adder" | "Answerer" | "Knocker" | "Kicker";

export const CATEGORIES: Category[] = ["Body", "Senses", "Memory", "Math", "Speech", "Physical"];

export const MODULES: Record<ModuleName, { cat: Category; info: string }> = {
  Mover: { cat: "Body", info: "Lets the legs obey the arrows. Loads by itself. Without it, nothing walks." },
  Feeler: { cat: "Body", info: "Always running. Reports what the body touches. Without it, walls are silent." },
  Looker: { cat: "Senses", info: "Reports what is directly in front. Nothing is seen until you ask." },
  Rememberer: { cat: "Memory", info: "Holds one picked piece of what is being looked at. 8 slots." },
  Retriever: { cat: "Memory", info: "Moves what the Adder is holding into a free slot." },
  Forgetter: { cat: "Memory", info: "Empties every marked slot." },
  Adder: { cat: "Math", info: "Adds two marked numbers. Keeps the result to itself." },
  Answerer: { cat: "Speech", info: "Says the marked slots out loud, in the order you marked them." },
  Knocker: { cat: "Physical", info: "Knocks on whatever is in front." },
  Kicker: { cat: "Physical", info: "Kicks whatever is in front. Kicks have consequences." },
};

export const WIKI: { tab: string; body: string[] }[] = [
  { tab: "BASICS", body: [
    "You are the Mover. You can move. You do not know anything else.",
    "Your brain is the Executor. It does exactly what a block says, and only that.",
    "It performs one instruction per turn. It will not guess, assume or look on its own.",
    "Find the way out.",
  ] },
  { tab: "CONTROLS", body: [
    "WALK: arrow keys, W A S D, or the pad. You turn to face the way you press.",
    "RUN A BLOCK: tap it, or drag it into the Executor. On touch, hold before dragging.",
    "MARK MEMORY: tap a filled slot, or drag it onto a block. The number shows the order.",
    "CLOSE A WINDOW: the X, or Esc.",
    "You can keep walking while the brain is busy.",
  ] },
  { tab: "BLOCKS", body: [] },
  { tab: "MEMORY", body: [
    "There are 8 slots. They fill faster than you think.",
    "To remember: look, pick one piece of what you see, then run the Rememberer.",
    "Blocks with sockets use the slots you have marked.",
    "Remembering the same thing twice uses two slots.",
    "Looking away ends the sight. Only what was remembered stays.",
  ] },
  { tab: "CREDITS", body: [
    "Matthew's Puzzle. Concept by Matthew.",
    "Lettering: glyphs from GNU Unifont, SIL Open Font License 1.1.",
    "All sounds are made by the game as it runs.",
  ] },
];
