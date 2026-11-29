import type { TargetBox } from "./use-target-rect";

const GAP = 14;
const EDGE = 12;
const HEADER = 64;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));

/** Places the card below, above, right or left of the target, whichever fits first. */
export function placeCard(hole: TargetBox, card: { width: number; height: number }) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const bottom = hole.top + hole.height;
  const right = hole.left + hole.width;
  const centeredLeft = clamp(hole.left + hole.width / 2 - card.width / 2, EDGE, vw - card.width - EDGE);
  const centeredTop = clamp(hole.top + hole.height / 2 - card.height / 2, HEADER + EDGE, vh - card.height - EDGE);

  if (vh - bottom >= card.height + GAP + EDGE) return { top: bottom + GAP, left: centeredLeft };
  if (hole.top - HEADER >= card.height + GAP + EDGE) return { top: hole.top - GAP - card.height, left: centeredLeft };
  if (vw - right >= card.width + GAP + EDGE) return { top: centeredTop, left: right + GAP };
  if (hole.left >= card.width + GAP + EDGE) return { top: centeredTop, left: hole.left - GAP - card.width };
  return { top: vh - card.height - EDGE, left: vw - card.width - EDGE };
}
