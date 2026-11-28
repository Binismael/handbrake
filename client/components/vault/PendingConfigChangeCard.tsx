import { useState } from "react";
import { Hand, ShieldCheck, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/handbrake/ConfirmDialog";
import { DevDataBadge } from "@/components/handbrake/DevDataBadge";
import { TransactionStatus } from "@/components/handbrake/TransactionStatus";
import { WithdrawalCountdown } from "@/components/handbrake/WithdrawalCountdown";
import { MonoLabel } from "@/components/handbrake/Label";
import { useHandbrake } from "@/lib/handbrake-context";
import { useVaultAction } from "@/hooks/use-vault";
import { describeDelay, shortAddress, type PendingConfigChange, type Vault, type VaultRole } from "@/lib/solana";

export function PendingConfigChangeCard({
  vault,
  change,
  role,
  now,
}: {
  vault: Vault;
  change: PendingConfigChange;
  role: VaultRole;
  now: number;
}) {
  const { adapter } = useHandbrake();
  const [confirm, setConfirm] = useState<"cancel" | "apply" | null>(null);
  const ready = now >= change.effectiveAt;
  const cancel = useVaultAction("Settings change cancel", (c) => adapter.cancelConfigChange(c, { vault: vault.address }));
  const apply = useVaultAction("Settings change", (c) => adapter.applyConfigChange(c, { vault: vault.address }));
  const active = cancel.phase !== "idle" ? cancel : apply;

  const guardianChanges = change.newGuardian !== vault.guardian;
  const delayChanges = change.newDelaySeconds !== vault.delaySeconds;
  const canCancel = role === "owner" || (role === "guardian" && !ready);

  return (
    <article className="rounded-xl border border-hold/30 bg-surface">
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <MonoLabel className="text-[10.5px] text-hold">Settings change pending</MonoLabel>
            {change.source === "development" && <DevDataBadge />}
          </div>
          <dl className="grid gap-2 text-[13px]">
            {guardianChanges && (
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-muted-foreground">Guardian</dt>
                <dd className="font-mono text-bone">
                  {shortAddress(vault.guardian)} → {shortAddress(change.newGuardian)}
                </dd>
              </div>
            )}
            {delayChanges && (
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-muted-foreground">Delay</dt>
                <dd className="font-mono text-bone">
                  {describeDelay(vault.delaySeconds)} → {describeDelay(change.newDelaySeconds)}
                </dd>
              </div>
            )}
          </dl>
        </div>
        {!ready && (
          <WithdrawalCountdown
            className="sm:w-48"
            requestedAt={change.proposedAt}
            unlocksAt={change.effectiveAt}
            now={now}
          />
        )}
      </div>

      <div className="flex flex-col gap-3 border-t border-border px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
        {active.phase !== "idle" ? (
          <TransactionStatus className="flex-1" phase={active.phase} development={adapter.kind === "development"} />
        ) : (
          <p className="text-[13px] text-muted-foreground">
            {ready
              ? role === "owner"
                ? "Waiting period over. Apply to make it take effect."
                : "Waiting period over. The owner can apply it."
              : role === "guardian"
                ? "If you didn't agree to this, block it before the timer ends."
                : "Your guardian can block this until the timer ends."}
          </p>
        )}
        <div className="flex shrink-0 gap-2">
          {canCancel && role === "guardian" && (
            <Button size="sm" variant="destructive" onClick={() => setConfirm("cancel")} disabled={cancel.isPending}>
              <Hand />
              Block change
            </Button>
          )}
          {canCancel && role === "owner" && (
            <Button size="sm" variant="outline" onClick={() => setConfirm("cancel")} disabled={cancel.isPending}>
              <X />
              Cancel
            </Button>
          )}
          {role === "owner" && ready && (
            <Button size="sm" variant="light" onClick={() => setConfirm("apply")} disabled={apply.isPending}>
              <ShieldCheck />
              Apply change
            </Button>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(o) => !o && setConfirm(null)}
        tone={confirm === "cancel" && role === "guardian" ? "danger" : "default"}
        title={confirm === "apply" ? "Apply the new settings?" : "Cancel this settings change?"}
        description={
          confirm === "apply"
            ? "The vault's guardian and delay will update immediately. Pending withdrawals keep their original timers."
            : "The vault keeps its current guardian and delay."
        }
        details={[
          ...(guardianChanges ? [{ label: "New guardian", value: shortAddress(change.newGuardian) }] : []),
          ...(delayChanges ? [{ label: "New delay", value: describeDelay(change.newDelaySeconds) }] : []),
        ]}
        confirmLabel={confirm === "apply" ? "Apply" : "Cancel change"}
        pending={cancel.isPending || apply.isPending}
        onConfirm={() => {
          (confirm === "apply" ? apply : cancel).mutate(undefined);
          setConfirm(null);
        }}
      />
    </article>
  );
}
