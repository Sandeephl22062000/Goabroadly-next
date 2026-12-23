import { useEffect, useRef, type RefObject } from "react";

/**
 * Keyboard focus for flip cards whose hidden face is inert: when card `open` (an index among `list`'s children) turns
 * over, focus moves to its back ([data-flip="back"], focusable with tabIndex -1); when it turns back, to that card's
 * front ([data-flip="front"]). Without this, focus would fall to the page when the pressed face becomes inert.
 * Used by TeamCards (/about), VisaFilter (/visa-types) and ReviewWall.
 */
export function useFlipFocus(list: RefObject<HTMLElement | null>, open: number) {
  const last = useRef(-1);
  useEffect(() => {
    const cards = list.current?.children;
    const face = (i: number, which: string) => cards?.[i]?.querySelector<HTMLElement>(`[data-flip="${which}"]`);
    if (open >= 0) face(open, "back")?.focus({ preventScroll: true });
    else if (last.current >= 0 && list.current?.contains(document.activeElement) !== false) face(last.current, "front")?.focus({ preventScroll: true });
    last.current = open;
  }, [list, open]);
}
