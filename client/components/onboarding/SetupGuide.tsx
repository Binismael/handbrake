import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { BellRing, ChevronDown, FlaskConical, MoreHorizontal, PartyPopper } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useHandbrake } from "@/lib/handbrake-context";
import { cn } from "@/lib/utils";
import { useOnboarding } from "./onboarding-context";
import { ProgressRing } from "./ProgressRing";
import { SetupGuideStep } from "./SetupGuideStep";
import { STEPS, type StepId } from "./steps";

export function SetupGuide() {
  const { hidden, tour, panelOpen, setPanelOpen, completedCount, total, allDone } = useOnboarding();
  if (hidden || tour) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {panelOpen && <GuidePanel onMinimize={() => setPanelOpen(false)} />}
      {!panelOpen && (
        <button
          onClick={() => setPanelOpen(true)}
          aria-expanded={panelOpen}
          className="flex h-11 items-center gap-2.5 rounded-full border border-border bg-surface/95 pl-3 pr-4 text-[13px] font-medium text-bone shadow-[0_12px_32px_-8px_rgba(0,0,0,0.7)] backdrop-blur-md transition-colors hover:border-bone/20 hover:bg-graphite"
        >
          <ProgressRing value={completedCount} total={total} />
          {allDone ? "You're protected" : "Setup guide"}
          <span className="font-mono text-[11.5px] text-subtle tabular">
            {completedCount}/{total}
          </span>
        </button>
      )}
    </div>
  );
}

function GuidePanel({ onMinimize }: { onMinimize: () => void }) {
  const { done, current, completedCount, total, allDone, previewMode, startTour, hideGuide, resetProgress } =
    useOnboarding();
  const { setDevMode } = useHandbrake();
  const [expanded, setExpanded] = useState<StepId | null>(current?.id ?? null);

  useEffect(() => setExpanded(current?.id ?? null), [current?.id]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onMinimize();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onMinimize]);

  const minutesLeft = Math.max(1, (total - completedCount) * 1);

  return (
    <section
      aria-label="Setup guide"
      className="flex max-h-[calc(100dvh-2rem)] w-[min(380px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-surface/95 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.8)] backdrop-blur-md motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2 sm:max-h-[calc(100dvh-3rem)]"
    >
      <header className="border-b border-border px-4 pb-4 pt-3.5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10.5px] uppercase tracking-label text-brake">Setup guide</span>
          <div className="-mr-1.5 flex items-center">
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  className="grid size-7 place-items-center rounded-md text-subtle hover:bg-graphite hover:text-bone"
                  aria-label="Guide options"
                >
                  <MoreHorizontal className="size-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="z-[60]">
                <DropdownMenuItem onSelect={resetProgress}>Re-check progress</DropdownMenuItem>
                <DropdownMenuItem onSelect={hideGuide}>Hide guide</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <button
              onClick={onMinimize}
              className="grid size-7 place-items-center rounded-md text-subtle hover:bg-graphite hover:text-bone"
              aria-label="Minimize guide"
            >
              <ChevronDown className="size-4" />
            </button>
          </div>
        </div>
        <h2 className="mt-2 font-display text-[19px] font-semibold leading-snug text-bone">
          {allDone ? "Your SOL has a handbrake" : "Put a handbrake on your SOL"}
        </h2>
        <div className="mt-3 flex items-center gap-3">
          <div
            className="h-1.5 flex-1 overflow-hidden rounded-full bg-graphite"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={completedCount}
            aria-label="Setup progress"
          >
            <div
              className="h-full rounded-full bg-brake motion-safe:transition-[width] motion-safe:duration-500"
              style={{ width: `${(completedCount / total) * 100}%` }}
            />
          </div>
          <span className="shrink-0 font-mono text-[11px] text-subtle tabular">
            {allDone ? "All done" : `${completedCount} of ${total} · ~${minutesLeft} min`}
          </span>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto p-2">
        {previewMode && <PreviewNotice onUseWallet={() => setDevMode(false)} />}
        {allDone && <AllDoneNotice />}
        <ol className="flex flex-col gap-0.5">
          {STEPS.map((step, i) => (
            <SetupGuideStep
              key={step.id}
              step={step}
              number={i + 1}
              done={done[step.id]}
              current={current?.id === step.id}
              expanded={expanded === step.id}
              disabled={previewMode}
              onToggle={() => setExpanded((e) => (e === step.id ? null : step.id))}
              onShowMe={() => startTour(step.id)}
            />
          ))}
        </ol>
      </div>

      <footer className="border-t border-border px-4 py-2.5">
        <p className="text-[11.5px] leading-relaxed text-subtle">
          Devnet only. Use test SOL. Progress ticks off automatically from Solana.
        </p>
      </footer>
    </section>
  );
}

function PreviewNotice({ onUseWallet }: { onUseWallet: () => void }) {
  return (
    <div className="mb-2 flex flex-col gap-2.5 rounded-lg border border-solana/25 bg-solana/[0.07] p-3">
      <p className="flex gap-2 text-[12.5px] leading-snug text-solana">
        <FlaskConical className="mt-0.5 size-3.5 shrink-0" />
        You're viewing sample data. The guide works with your own wallet on devnet.
      </p>
      <Button size="sm" variant="secondary" onClick={onUseWallet} className="self-start">
        Use my wallet
      </Button>
    </div>
  );
}

function AllDoneNotice() {
  return (
    <div className={cn("mb-2 flex flex-col gap-2.5 rounded-lg border border-brake/25 bg-brake/[0.07] p-3")}>
      <p className="flex gap-2 text-[12.5px] leading-snug text-bone">
        <PartyPopper className="mt-0.5 size-3.5 shrink-0 text-brake" />
        You stopped a withdrawal before it left. Next, make sure your guardian hears about requests the moment
        they happen.
      </p>
      <Button size="sm" variant="secondary" asChild className="self-start">
        <Link to="/app/settings">
          <BellRing />
          Set up email alerts
        </Link>
      </Button>
    </div>
  );
}
