// A number in the local style, free to break after a separator however long it runs.
import { Fragment } from "react";
import { localize } from "../game/locale";

export const Breakable = ({ text }: { text: string }) => (
  <>{text.split(/(?<=[,.’\u00a0])(?=\d)/).map((part, i) => <Fragment key={i}>{i > 0 && <wbr />}{part}</Fragment>)}</>
);

export default function Num({ text }: { text: string }) {
  return <Breakable text={localize(text)} />;
}
