import { sfx } from "../game/audio";

export let unit = 2;
export function setUnit(u: number) {
  unit = u;
}

let dragged = false;
/** True right after a drag, so the click that follows can be ignored. */
export const justDragged = () => dragged;

window.addEventListener("touchmove", (e) => document.body.classList.contains("dragging") && e.preventDefault(), { passive: false });

export type Point = { x: number; y: number };
type Options = {
  ghost: () => HTMLElement;
  /** Return a position to magnetically snap the ghost to, or null to follow the pointer. */
  move?: (p: Point) => Point | null;
  start?: () => void;
  drop: (target: string | undefined, p: Point) => void;
  end?: () => void;
};

export function startDrag(e: React.PointerEvent, o: Options) {
  if (e.button !== 0) return;
  const origin = { x: e.clientX, y: e.clientY };
  const source = e.currentTarget.getBoundingClientRect();
  const touch = e.pointerType === "touch";
  let armed = !touch;
  let ghost: HTMLElement | null = null;
  let offset = { x: 0, y: 0 };
  let snapKey = "";
  dragged = false;

  const place = (p: Point) => {
    if (!ghost) {
      ghost = o.ghost();
      ghost.classList.add("ghost");
      document.body.append(ghost);
      document.body.classList.add("dragging");
      offset = {
        x: Math.min(Math.max(origin.x - source.left, 0), ghost.offsetWidth - 4),
        y: Math.min(Math.max(origin.y - source.top, 0), ghost.offsetHeight - 4) + (touch ? 24 * unit : 0),
      };
      sfx.grab();
      o.start?.();
    }
    const snap = o.move?.(p) ?? null;
    const key = snap ? `${Math.round(snap.x)},${Math.round(snap.y)}` : "";
    if (key && key !== snapKey) sfx.near();
    snapKey = key;
    ghost.classList.toggle("snapped", !!snap);
    const x = snap ? snap.x : Math.round((p.x - offset.x) / unit) * unit;
    const y = snap ? snap.y : Math.round((p.y - offset.y) / unit) * unit;
    ghost.style.left = `${x}px`;
    ghost.style.top = `${y}px`;
  };

  const hold = touch ? window.setTimeout(() => { armed = true; place(origin); }, 220) : 0;

  const move = (ev: PointerEvent) => {
    const far = Math.hypot(ev.clientX - origin.x, ev.clientY - origin.y) > 6;
    if (!armed) {
      if (far) done();
      return;
    }
    if (far || ghost) place({ x: ev.clientX, y: ev.clientY });
  };
  const up = (ev: PointerEvent) => {
    if (ghost) {
      dragged = true;
      window.setTimeout(() => (dragged = false), 60);
      const p = { x: ev.clientX, y: ev.clientY };
      const target = document.elementFromPoint(p.x, p.y)?.closest<HTMLElement>("[data-drop]")?.dataset.drop;
      o.drop(target, p);
    }
    done();
  };
  const done = () => {
    window.clearTimeout(hold);
    if (ghost) {
      ghost.remove();
      ghost = null;
      o.end?.();
    }
    document.body.classList.remove("dragging");
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("pointercancel", done);
  };
  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", up);
  window.addEventListener("pointercancel", done);
}
