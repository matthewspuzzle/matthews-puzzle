// An invisible word joiner set before the digits of another base, so that they
// are shown exactly as written: no thousands separators, no unit bolding.
export const MARK = "\u2060";
/** A marked run, captured so that text can be split around it. */
export const MARKED = /(\u2060-?[0-9A-Za-z+/.]+)/;
export const unmark = (text: string) => text.split(MARK).join("");
