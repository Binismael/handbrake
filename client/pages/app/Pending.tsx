import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpFromLine, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/handbrake/PageHeader";
import { Panel } from "@/components/handbrake/Panel";
import { EmptyState } from "@/components/handbrake/EmptyState";
import { VaultGate } from "@/components/handbrake/VaultGate";
import { RolePreviewToggle } from "@/components/handbrake/RolePreviewToggle";
import { PendingWithdrawalCard } from "@/components/handbrake/PendingWithdrawalCard";
import { useVaultRole } from "@/hooks/use-vault";
import { effectiveStatus, type PendingWithdrawal, type Vault } from "@/lib/solana";
import { cn } from "@/lib/utils";

type Filter = "active" | "cancelled" | "executed" | "all";

const FILTERS: { id: Filter; label: string }[] = [
  { id: "active", label: "Active" },
  { id: "cancelled", label: "Cancelled" },
  { id: "executed", label: "Executed" },
  { id: "all", label: "All" },
];

function matches(w: PendingWithdrawal, f: Filter, now: number) {
  const s = effectiveStatus(w, now);
  if (f === "all") return true;
  if (f === "active") return s === "pending" || s === "executable";
  return s === f;
}

function WithdrawalList({ vault, withdrawals, now }: { vault: Vault; withdrawals: PendingWithdrawal[]; now: number }) {
  const role = useVaultRole(vault);
  const [filter, setFilter] = useState<Filter>("active");
  const visible = withdrawals.filter((w) => matches(w, filter, now));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Filter withdrawals" className="flex gap-1 rounded-lg border border-border bg-surface p-1">
          {FILTERS.map((f) => {
            const count = withdrawals.filter((w) => matches(w, f.id, now)).length;
            return (
              <button
                key={f.id}
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => setFilter(f.id)}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-md px-3 text-[13px] transition-colors",
                  filter === f.id ? "bg-graphite text-bone" : "text-muted-foreground hover:text-bone",
                )}
              >
                {f.label}
                <span className="font-mono text-[11px] text-subtle">{count}</span>
              </button>
            );
          })}
        </div>
        <RolePreviewToggle />
      </div>
      {visible.length === 0 ? (
        <Panel>
          <EmptyState
            icon={Timer}
            title={filter === "active" ? "No active withdrawals" : "Nothing here"}
            description={
              filter === "active"
                ? "Requested withdrawals appear here with a live countdown until they can be executed."
                : "No withdrawals match this filter."
            }
            action={
              filter === "active" && (
                <Button asChild size="sm">
                  <Link to="/app/withdraw"><ArrowUpFromLine />Request withdrawal</Link>
                </Button>
              )
            }
          />
        </Panel>
      ) : (
        <div className="flex flex-col gap-3">
          {visible.map((w) => (
            <PendingWithdrawalCard key={w.id} withdrawal={w} role={role} now={now} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Pending() {
  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Pending withdrawals"
        description="Every request waits out the delay. Execute when it unlocks, or watch your guardian step in."
      />
      <VaultGate>
        {({ vault, withdrawals, now }) => (
          <WithdrawalList vault={vault} withdrawals={withdrawals} now={now} />
        )}
      </VaultGate>
    </div>
  );
}
