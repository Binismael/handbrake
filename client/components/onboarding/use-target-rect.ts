import { useEffect, useRef, useState } from "react";

export interface TargetBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

const OTHER_DIALOG = '[role="dialog"]:not([data-onboarding]), [role="alertdialog"]';

function visibleRect(el: Element): TargetBox | null {
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return { top: r.top, left: r.left, width: r.width, height: r.height };
}

const same = (a: TargetBox | null, b: TargetBox | null) =>
  a === b ||
  (!!a &&
    !!b &&
    Math.abs(a.top - b.top) < 0.5 &&
    Math.abs(a.left - b.left) < 0.5 &&
    Math.abs(a.width - b.width) < 0.5 &&
    Math.abs(a.height - b.height) < 0.5);

/**
 * Follows the element every frame so the highlight survives scrolling, lazy routes and
 * layout shifts. Reports `blocked` while another dialog (confirm, wallet picker) is open.
 */
export function useTargetRect(selector: string | null, bottomInset = 24) {
  const [box, setBox] = useState<TargetBox | null>(null);
  const [blocked, setBlocked] = useState(false);
  const inset = useRef(bottomInset);
  inset.current = bottomInset;

  useEffect(() => {
    setBox(null);
    if (!selector) return;
    let frame = 0;
    let scrolled = false;
    let lastBox: TargetBox | null = null;
    let lastBlocked = false;
    let viewport = "";

    const tick = () => {
      const size = `${window.innerWidth}x${window.innerHeight}`;
      if (size !== viewport) {
        viewport = size;
        scrolled = false;
      }
      const el = Array.from(document.querySelectorAll(selector)).find((e) => visibleRect(e));
      const next = el ? visibleRect(el) : null;
      if (el && next && !scrolled) {
        scrolled = true;
        const offscreen = next.top < 72 || next.top + next.height > window.innerHeight - inset.current;
        if (offscreen) {
          const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          el.scrollIntoView({ block: "center", behavior: smooth ? "smooth" : "auto" });
        }
      }
      if (!same(next, lastBox)) {
        lastBox = next;
        setBox(next);
      }
      const isBlocked = !!document.querySelector(OTHER_DIALOG);
      if (isBlocked !== lastBlocked) {
        lastBlocked = isBlocked;
        setBlocked(isBlocked);
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [selector]);

  return { box, blocked };
}
