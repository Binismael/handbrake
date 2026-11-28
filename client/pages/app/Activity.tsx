import { useState } from "react";
import { Inbox } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/handbrake/PageHeader";
import { Panel } from "@/components/handbrake/Panel";
import { EmptyState } from "@/components/handbrake/EmptyState";
import { VaultGate } from "@/components/handbrake/VaultGate";
import { ActivityList } from "@/components/handbrake/ActivityList";
import { useActivity } from "@/hooks/use-vault";
import type { ActivityKind } from "@/lib/solana";
import { cn } from "@/lib/utils";

const GROUPS: { id: string; label: string; kinds: ActivityKind[] | null }[] = [
  { id: "all", label: "All", kinds: null },
  { id: "deposits", label: "Deposits", kinds: ["deposit"] },
  { id: "requests", label: "Requests", kinds: ["withdrawal_requested"] },
  { id: "cancelled", label: "Cancellations", kinds: ["withdrawal_cancelled"] },
  { id: "executed", label: "Executions", kinds: ["withdrawal_executed"] },
  { id: "config", label: "Configuration", kinds: ["vault_created", "guardian_set"] },
];

function ActivityFeed({ vault }: { vault: string }) {
  const activity = useActivity(vault);
  const [group, setGroup] = useState("all");
  const kinds = GROUPS.find((g) => g.id === group)?.kinds;
  const items = (activity.data ?? []).filter((a) => !kinds || kinds.includes(a.kind));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter activity">
        {GROUPS.map((g) => (
          <button
            key={g.id}
            role="tab"
            aria-selected={group === g.id}
            onClick={() => setGroup(g.id)}
            className={cn(
              "h-8 rounded-full border px-3.5 text-[13px] transition-colors",
              group === g.id
                ? "border-bone/30 bg-graphite text-bone"
                : "border-border text-muted-foreground hover:text-bone",
            )}
          >
            {g.label}
          </button>
        ))}
      </div>
      <Panel
        title={`${items.length} event${items.length === 1 ? "" : "s"}`}
        action={<span className="hidden font-mono text-[10.5px] uppercase tracking-label text-subtle sm:inline">Signature</span>}
      >
        {activity.isLoading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-10 bg-graphite" />
            ))}
          </div>
        ) : activity.isError ? (
          <p className="text-[13px] text-danger">Could not load activity: {activity.error.message}</p>
        ) : items.length === 0 ? (
          <EmptyState className="py-8" icon={Inbox} title="No activity" description="Events for this vault will be listed here." />
        ) : (
          <ActivityList items={items} detailed />
        )}
      </Panel>
    </div>
  );
}

export default function Activity() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Activity"
        description="Deposits, requests, cancellations and executions for your vault."
      />
      <VaultGate>{({ vault }) => <ActivityFeed vault={vault.address} />}</VaultGate>
    </div>
  );
}
