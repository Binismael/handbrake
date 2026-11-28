import { cn } from "@/lib/utils";
import type { WithdrawalStatus } from "@/lib/solana";

const styles: Record<WithdrawalStatus, { label: string; cls: string; dot: string }> = {
  pending: { label: "Pending", cls: "border-hold/50 text-hold", dot: "bg-hold" },
  executable: {
    label: "Ready",
    cls: "border-bone/30 text-bone",
    dot: "bg-bone",
  },
  cancelled: {
    label: "Cancelled",
    cls: "border-brake/50 text-brake",
    dot: "bg-brake",
  },
  executed: {
    label: "Executed",
    cls: "border-border text-muted-foreground",
    dot: "bg-muted-foreground",
  },
};

export function StatusPill({
  status,
  className,
}: {
  status: WithdrawalStatus;
  className?: string;
}) {
  const s = styles[status];
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 font-mono text-[10.5px] font-medium uppercase tracking-label",
        s.cls,
        className,
      )}
    >
      <span className={cn("size-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  );
}
