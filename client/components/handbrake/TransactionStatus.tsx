import { Check, Loader2, X } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TransactionPhase } from "@/lib/solana";

const STEPS: { phase: TransactionPhase; label: string }[] = [
  { phase: "preparing", label: "Prepare" },
  { phase: "awaiting-signature", label: "Sign" },
  { phase: "submitted", label: "Submit" },
  { phase: "confirmed", label: "Confirm" },
];

const order = (p: TransactionPhase) => STEPS.findIndex((s) => s.phase === p);

export function TransactionStatus({
  phase,
  development,
  className,
}: {
  phase: TransactionPhase;
  development?: boolean;
  className?: string;
}) {
  if (phase === "idle") return null;
  const failed = phase === "failed";
  const current = failed ? -1 : order(phase);

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <ol className="flex items-center gap-1.5">
        {STEPS.map((s, i) => {
          const done = current > i || phase === "confirmed";
          const active = current === i && phase !== "confirmed";
          return (
            <li key={s.phase} className="flex flex-1 items-center gap-1.5">
              <span
                className={cn(
                  "grid size-4 shrink-0 place-items-center rounded-full border",
                  done && "border-brake bg-brake text-obsidian",
                  active && "border-hold text-hold",
                  failed && "border-danger text-danger",
                  !done && !active && !failed && "border-border text-subtle",
                )}
              >
                {done ? (
                  <Check className="size-2.5" strokeWidth={3} />
                ) : active ? (
                  <Loader2 className="size-2.5 animate-spin" />
                ) : failed ? (
                  <X className="size-2.5" strokeWidth={3} />
                ) : null}
              </span>
              <span
                className={cn(
                  "font-mono text-[10.5px] uppercase tracking-label",
                  done || active ? "text-bone" : "text-subtle",
                )}
              >
                {s.label}
              </span>
              {i < STEPS.length - 1 && <span className="h-px flex-1 bg-border" />}
            </li>
          );
        })}
      </ol>
      {development && phase === "confirmed" && (
        <p className="font-mono text-[11px] text-solana">
          Development data · no transaction was sent to Solana
        </p>
      )}
      {failed && (
        <p className="font-mono text-[11px] text-danger">Transaction failed</p>
      )}
    </div>
  );
}
