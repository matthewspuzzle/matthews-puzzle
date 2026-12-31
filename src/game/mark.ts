// An invisible word joiner set before the digits of another base, so that they
// are shown exactly as written: no thousands separators, no unit bolding.
export const MARK = "\u2060";
/** An invisible separator set by Ctrl+U: what follows is just text. */
export const PLAIN_MARK = "\u2063";
/** A marked run, captured so that text can be split around it. */
export const MARKED = /(\u2060-?[0-9A-Za-z+/.]+|\u2063[^\s\u2060\u2063]+)/;
export const unmark = (text: string) => text.split(MARK).join("").split(PLAIN_MARK).join("");
