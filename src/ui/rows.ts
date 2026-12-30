// Which rows of a book page are on show. A cut row is hidden; a first row taller
// than the page (a very long number) stays, and that page scrolls.
import { useLayoutEffect, type RefObject } from "react";

export function useWholeRows(pages: RefObject<HTMLDivElement | null>) {
  useLayoutEffect(() => {
    pages.current!.querySelectorAll<HTMLElement>(".leaf").forEach((leaf) => {
      const rows = [...leaf.querySelectorAll<HTMLElement>(".eq")];
      leaf.classList.remove("tall");
      rows.forEach((row) => { row.style.display = row.style.visibility = ""; });
      if (!rows.length) return;
      const bottom = leaf.getBoundingClientRect().bottom;
      const tall = rows[0].getBoundingClientRect().bottom > bottom + 1;
      leaf.classList.toggle("tall", tall);
      rows.forEach((row, i) => {
        if (tall) row.style.display = i ? "none" : "";
        else if (row.getBoundingClientRect().bottom > bottom + 1) row.style.visibility = "hidden";
      });
    });
  });
}

/** The wheel scrolls a tall page rather than turning its rows. */
export const onTallPage = (target: EventTarget) => !!(target as Element).closest(".leaf.tall");
