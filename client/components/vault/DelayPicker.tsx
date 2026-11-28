import { cn } from "@/lib/utils";

const DELAYS = [
  { seconds: 3600, label: "1 hour", hint: "Fast access, short reaction window" },
  { seconds: 12 * 3600, label: "12 hours", hint: "Overnight protection" },
  { seconds: 24 * 3600, label: "24 hours", hint: "Recommended" },
  { seconds: 72 * 3600, label: "3 days", hint: "Long-term holdings" },
  { seconds: 7 * 86400, label: "7 days", hint: "Cold storage" },
];

export function DelayPicker({
  value,
  onChange,
  compact,
}: {
  value: number;
  onChange: (seconds: number) => void;
  compact?: boolean;
}) {
  return (
    <div className={cn("grid gap-2", compact ? "grid-cols-2 sm:grid-cols-3" : "sm:grid-cols-5")}>
      {DELAYS.map((d) => (
        <button
          key={d.seconds}
          type="button"
          onClick={() => onChange(d.seconds)}
          aria-pressed={value === d.seconds}
          className={cn(
            "flex flex-col items-start gap-1 rounded-lg border px-3 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brake/60",
            value === d.seconds
              ? "border-brake/60 bg-brake/[0.06]"
              : "border-border bg-obsidian/50 hover:border-bone/20",
          )}
        >
          <span className="font-mono text-[14px] text-bone">{d.label}</span>
          <span className="text-[11.5px] leading-snug text-muted-foreground">{d.hint}</span>
        </button>
      ))}
    </div>
  );
}
