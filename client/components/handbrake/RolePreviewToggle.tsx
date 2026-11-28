import { useHandbrake } from "@/lib/handbrake-context";
import { cn } from "@/lib/utils";

/** Development-only switch for previewing owner vs guardian controls. */
export function RolePreviewToggle() {
  const { devMode, devRole, setDevRole } = useHandbrake();
  if (!devMode) return null;
  return (
    <div
      role="radiogroup"
      aria-label="Preview as"
      className="flex items-center gap-1 rounded-lg border border-solana/30 bg-solana/[0.06] p-1"
    >
      <span className="px-2 font-mono text-[10.5px] uppercase tracking-label text-solana">
        View as
      </span>
      {(["owner", "guardian"] as const).map((r) => (
        <button
          key={r}
          role="radio"
          aria-checked={devRole === r}
          onClick={() => setDevRole(r)}
          className={cn(
            "h-7 rounded-md px-2.5 text-[12.5px] capitalize transition-colors",
            devRole === r ? "bg-bone text-obsidian" : "text-muted-foreground hover:text-bone",
          )}
        >
          {r}
        </button>
      ))}
    </div>
  );
}
