import { cn } from "@/lib/utils";
import { formatDuration } from "@/lib/solana";

export function WithdrawalCountdown({
  requestedAt,
  unlocksAt,
  now,
  size = "md",
  className,
}: {
  requestedAt: number;
  unlocksAt: number;
  now: number;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const remaining = Math.max(0, (unlocksAt - now) / 1000);
  const total = Math.max(1, unlocksAt - requestedAt);
  const progress = Math.min(1, Math.max(0, (now - requestedAt) / total));
  const done = remaining <= 0;

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      <span
        role="timer"
        aria-label={done ? "Delay elapsed" : `${formatDuration(remaining)} remaining`}
        className={cn(
          "font-mono font-medium leading-none tabular",
          done ? "text-bone" : "text-hold",
          size === "lg" && "text-5xl sm:text-6xl",
          size === "md" && "text-[28px]",
          size === "sm" && "text-lg",
        )}
      >
        {formatDuration(remaining)}
      </span>
      <div className="h-1 w-full overflow-hidden rounded-full bg-graphite">
        <div
          className={cn(
            "h-full rounded-full transition-[width] duration-1000 ease-linear",
            done ? "bg-bone/70" : "bg-hold",
          )}
          style={{ width: `${progress * 100}%` }}
        />
      </div>
    </div>
  );
}
