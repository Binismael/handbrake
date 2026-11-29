import { Check, ChevronDown, ExternalLink, MousePointerClick } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { FAUCET_URL, type OnboardingStep } from "./steps";

export function SetupGuideStep({
  step,
  number,
  done,
  current,
  expanded,
  disabled,
  onToggle,
  onShowMe,
}: {
  step: OnboardingStep;
  number: number;
  done: boolean;
  current: boolean;
  expanded: boolean;
  disabled: boolean;
  onToggle: () => void;
  onShowMe: () => void;
}) {
  const panelId = `guide-step-${step.id}`;
  return (
    <li
      className={cn(
        "rounded-lg border transition-colors",
        expanded ? "border-border bg-obsidian/70" : "border-transparent hover:bg-graphite/40",
      )}
    >
      <button
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className="flex w-full items-center gap-3 px-3 py-2.5 text-left"
      >
        <span
          className={cn(
            "grid size-6 shrink-0 place-items-center rounded-full font-mono text-[11px]",
            done && "bg-brake text-obsidian",
            !done && current && "border-2 border-brake text-brake",
            !done && !current && "border border-border text-subtle",
          )}
        >
          {done ? <Check className="size-3.5" strokeWidth={3} /> : number}
        </span>
        <span className="min-w-0 flex-1">
          <span
            className={cn(
              "block text-[13.5px] font-medium",
              done ? "text-muted-foreground line-through decoration-subtle/60" : "text-bone",
            )}
          >
            {step.title}
          </span>
          {!expanded && <span className="block truncate text-[12px] text-subtle">{step.summary}</span>}
        </span>
        <ChevronDown
          className={cn("size-4 shrink-0 text-subtle transition-transform", expanded && "rotate-180")}
        />
      </button>

      {expanded && (
        <div id={panelId} className="flex flex-col gap-3 px-3 pb-3 pl-12">
          <p className="text-[12.5px] leading-relaxed text-muted-foreground">{step.why}</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={onShowMe} disabled={disabled} variant={done ? "secondary" : "default"}>
              <MousePointerClick />
              {done ? "Show me again" : "Show me"}
            </Button>
            {step.id === "fund" && !done && (
              <Button size="sm" variant="outline" asChild>
                <a href={FAUCET_URL} target="_blank" rel="noreferrer noopener">
                  Open faucet
                  <ExternalLink />
                </a>
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}
