// A message is rendered in whatever language is current. It remembers how it was
// made, so a saved game can rebuild it.
import { bookName, spriteName, translate, type Lang } from "./i18n";

type Arg = string | number | Msg;
export type Msg = ((l: Lang) => string) & { data?: [string, Arg[]] };

export function M(key: string, ...args: Arg[]): Msg {
  const msg: Msg = (l) => {
    if (key === "@sprite") return spriteName(l, String(args[0]));
    if (key === "@book") return bookName(l, String(args[0]));
    return translate(l, key, ...args.map((a) => (typeof a === "function" ? a(l) : a)));
  };
  msg.data = [key, args];
  return msg;
}
