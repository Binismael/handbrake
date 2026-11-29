import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useIsMobile } from "@/hooks/use-mobile";
import { useOnboarding } from "./onboarding-context";
import { CoachCard } from "./CoachCard";
import { placeCard } from "./placement";
import { useTargetRect, type TargetBox } from "./use-target-rect";
import { STEPS, stepById } from "./steps";

const PAD = 6;

export function Spotlight() {
  const { tour } = useOnboarding();
  if (!tour) return null;
  return createPortal(<SpotlightLayer />, document.body);
}

function SpotlightLayer() {
  const { tour, done, goToTarget, endTour, startTour, setPanelOpen } = useOnboarding();
  const step = stepById(tour!.stepId);
  const success = done[step.id] && !tour!.doneAtStart;
  const target = step.targets[tour!.index];
  const mobile = useIsMobile();
  const cardRef = useRef<HTMLDivElement>(null);
  const [cardSize, setCardSize] = useState({ width: 352, height: 220 });
  const { box, blocked } = useTargetRect(success ? null : target.selector, mobile ? cardSize.height + 24 : 24);

  const next = STEPS.find((s) => !done[s.id] && s.id !== step.id) ?? null;
  const [waiting, setWaiting] = useState(false);

  useEffect(() => {
    if (box) return setWaiting(false);
    const t = setTimeout(() => setWaiting(true), 900);
    return () => clearTimeout(t);
  }, [box, target.selector]);

  useEffect(() => {
    cardRef.current?.focus({ preventScroll: true });
  }, [step.id]);

  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setCardSize({ width: el.offsetWidth, height: el.offsetHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [blocked]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !blocked) endTour();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [blocked, endTour]);

  if (blocked) return null;

  const hole: TargetBox | null =
    box && !success
      ? { top: box.top - PAD, left: box.left - PAD, width: box.width + PAD * 2, height: box.height + PAD * 2 }
      : null;

  const docked = mobile || !hole;
  const position = !docked && hole ? placeCard(hole, cardSize) : undefined;

  return (
    <>
      {hole && <Highlight hole={hole} />}
      <CoachCard
        ref={cardRef}
        step={step}
        index={tour!.index}
        success={success}
        waiting={waiting}
        next={next}
        style={position}
        className={docked ? (mobile ? "inset-x-3 bottom-3 mx-auto" : "bottom-6 right-6") : "motion-safe:transition-[top,left] motion-safe:duration-300"}
        onBack={() => goToTarget(tour!.index - 1)}
        onNext={() => goToTarget(tour!.index + 1)}
        onClose={endTour}
        onContinue={() => {
          if (next) startTour(next.id);
          else {
            endTour();
            setPanelOpen(true);
          }
        }}
      />
    </>
  );
}

function Highlight({ hole }: { hole: TargetBox }) {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40">
      <div
        className="absolute rounded-xl motion-safe:transition-all motion-safe:duration-300 motion-safe:ease-out"
        style={{ ...hole, boxShadow: "0 0 0 9999px hsl(var(--obsidian) / 0.6)" }}
      >
        <div className="absolute inset-0 rounded-xl ring-2 ring-brake" />
        <div className="absolute inset-0 rounded-xl motion-safe:animate-[tour-pulse_1.8s_ease-out_infinite]" />
      </div>
    </div>
  );
}
