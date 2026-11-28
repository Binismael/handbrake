import { ExternalLink } from "lucide-react";
import { formatDistanceToNowStrict } from "date-fns";
import { cn } from "@/lib/utils";
import { useHandbrake } from "@/lib/handbrake-context";
import { explorerUrl, formatSol, shortAddress, type ActivityItem } from "@/lib/solana";
import { ACTIVITY_KINDS } from "./activity-kinds";

export function ActivityList({
  items,
  detailed,
  className,
}: {
  items: ActivityItem[];
  detailed?: boolean;
  className?: string;
}) {
  const { cluster } = useHandbrake();
  return (
    <ul className={cn("divide-y divide-border", className)}>
      {items.map((a) => {
        const k = ACTIVITY_KINDS[a.kind];
        const Icon = k.icon;
        return (
          <li key={a.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-md border border-border bg-obsidian/60",
                k.cls,
              )}
            >
              <Icon className="size-3.5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] text-bone">{k.label}</p>
              <p className="truncate font-mono text-[11.5px] text-subtle">
                {shortAddress(a.actor)} ·{" "}
                {detailed
                  ? new Date(a.timestamp).toLocaleString(undefined, {
                      month: "short",
                      day: "numeric",
                      hour: "2-digit",
                      minute: "2-digit",
                    })
                  : formatDistanceToNowStrict(a.timestamp, { addSuffix: true })}
              </p>
            </div>
            {a.amountLamports !== undefined && (
              <span className="shrink-0 font-mono text-[13px] text-bone tabular">
                {formatSol(a.amountLamports, 2)} SOL
              </span>
            )}
            {detailed && (
              <span className="hidden w-24 shrink-0 justify-end sm:flex">
                {a.signature ? (
                  <a
                    href={explorerUrl(cluster, "tx", a.signature)}
                    target="_blank"
                    rel="noreferrer noopener"
                    className="inline-flex items-center gap-1 font-mono text-[11.5px] text-muted-foreground hover:text-bone"
                  >
                    {a.signature.slice(0, 6)}
                    <ExternalLink className="size-3" />
                  </a>
                ) : (
                  <span className="font-mono text-[10.5px] uppercase tracking-label text-solana">
                    {a.source === "development" ? "Dev" : "—"}
                  </span>
                )}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
