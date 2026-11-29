import { forwardRef } from "react";
import { ArrowLeft, ArrowRight, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FaucetActions } from "./FaucetActions";
import { STEPS, type OnboardingStep } from "./steps";

interface CoachCardProps {
  step: OnboardingStep;
  index: number;
  success: boolean;
  waiting: boolean;
  next: OnboardingStep | null;
  style?: React.CSSProperties;
  className?: string;
  onBack: () => void;
  onNext: () => void;
  onClose: () => void;
  onContinue: () => void;
}

export const CoachCard = forwardRef<HTMLDivElement, CoachCardProps>(function CoachCard(
  { step, index, success, waiting, next, style, className, onBack, onNext, onClose, onContinue },
  ref,
) {
  const target = step.targets[index];
  const stepNumber = STEPS.indexOf(step) + 1;
  const isLast = index === step.targets.length - 1;
  const Icon = success ? Check : step.icon;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-modal="false"
      aria-labelledby="coach-title"
      aria-describedby="coach-body"
      data-onboarding
      tabIndex={-1}
      style={style}
      className={cn(
        "fixed z-[41] w-[min(352px,calc(100vw-1.5rem))] rounded-xl border border-border bg-surface/95 p-4 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)] outline-none backdrop-blur-md",
        "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:zoom-in-95",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className={cn(
              "grid size-7 shrink-0 place-items-center rounded-md border",
              success ? "border-brake/40 bg-brake/15 text-brake" : "border-border bg-obsidian text-brake",
            )}
          >
            <Icon className="size-3.5" strokeWidth={2} />
          </span>
          <span className="truncate font-mono text-[10.5px] uppercase tracking-label text-subtle">
            Step {stepNumber} of {STEPS.length} · {step.title}
          </span>
        </div>
        <button
          onClick={onClose}
          className="-mr-1 -mt-1 grid size-7 place-items-center rounded-md text-subtle hover:bg-graphite hover:text-bone"
          aria-label="Close guide"
        >
          <X className="size-4" />
        </button>
      </div>

      <div aria-live="polite" className="mt-3">
        <h2 id="coach-title" className="font-display text-[17px] font-semibold leading-snug text-bone">
          {success ? step.doneTitle : target.title}
        </h2>
        <p id="coach-body" className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">
          {success ? step.doneBody : target.body}
        </p>
        {!success && waiting && target.waitingHint && (
          <p className="mt-3 flex gap-2 rounded-lg border border-hold/25 bg-hold/[0.06] px-3 py-2 text-[12.5px] leading-snug text-hold">
            <span className="mt-1 size-1.5 shrink-0 rounded-full bg-hold motion-safe:animate-pulse" />
            {target.waitingHint}
          </p>
        )}
      </div>

      {!success && target.extra === "faucet" && (
        <div className="mt-3">
          <FaucetActions />
        </div>
      )}

      <div className="mt-4 flex items-center justify-between gap-3">
        {success ? (
          <>
            <span className="font-mono text-[11px] text-brake">Done</span>
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={onClose}>
                Later
              </Button>
              <Button size="sm" onClick={onContinue}>
                {next ? `Next: ${next.title}` : "Finish"}
                <ArrowRight />
              </Button>
            </div>
          </>
        ) : (
          <>
            <div className="flex items-center gap-1.5">
              {step.targets.length > 1 && (
                <span className="sr-only">
                  Tip {index + 1} of {step.targets.length}
                </span>
              )}
              {step.targets.length > 1 &&
                step.targets.map((t, i) => (
                  <span
                    key={t.selector + i}
                    className={cn(
                      "h-1.5 rounded-full transition-all",
                      i === index ? "w-4 bg-brake" : i < index ? "w-1.5 bg-brake/50" : "w-1.5 bg-graphite",
                    )}
                  />
                ))}
            </div>
            <div className="flex gap-2">
              {index > 0 && (
                <Button size="sm" variant="ghost" onClick={onBack}>
                  <ArrowLeft />
                  Back
                </Button>
              )}
              {isLast ? (
                <Button size="sm" variant="secondary" onClick={onClose}>
                  Got it
                </Button>
              ) : (
                <Button size="sm" onClick={onNext}>
                  Next
                  <ArrowRight />
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
});
