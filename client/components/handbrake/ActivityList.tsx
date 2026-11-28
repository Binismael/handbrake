import { ArrowDownLeft, ArrowUpRight, Ban, Clock, ShieldCheck } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { cn } from "@/lib/utils";
import { formatSol, shortAddress, type ActivityItem, type ActivityKind } from "@/lib/solana";

const KIND: Record<ActivityKind, { label: string; icon: typeof Clock; cls: string }> = {
  deposit: { label: "Deposit", icon: ArrowDownLeft, cls: "text-bone" },
  withdrawal_requested: { label: "Withdrawal requested", icon: Clock, cls: "text-hold" },
  withdrawal_cancelled: { label: "Cancelled by guardian", icon: Ban, cls: "text-brake" },
  withdrawal_executed: { label: "Withdrawal executed", icon: ArrowUpRight, cls: "text-muted-foreground" },
  guardian_set: { label: "Guardian assigned", icon: ShieldCheck, cls: "text-bone" },
};

export function ActivityList({ items, className }: { items: ActivityItem[]; className?: string }) {
  return (
    <ul className={cn("divide-y divide-border", className)}>
      {items.map((a) => {
        const k = KIND[a.kind];
        const Icon = k.icon;
        return (
          <li key={a.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <span className={cn("grid size-8 shrink-0 place-items-center rounded-md border border-border bg-obsidian/60", k.cls)}>
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] text-bone">{k.label}</p>
              <p className="truncate font-mono text-[11.5px] text-subtle">
                {shortAddress(a.actor)} · {formatDistanceToNowStrict(a.timestamp, { addSuffix: true })}
              </p>
            </div>
            {a.amountLamports !== undefined && (
              <span className="shrink-0 font-mono text-[13px] text-bone tabular">
                {formatSol(a.amountLamports, 2)} SOL
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
