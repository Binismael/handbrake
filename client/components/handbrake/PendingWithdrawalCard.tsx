import { useState } from "react";
import { ArrowUpRight, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useHandbrake } from "@/lib/handbrake-context";
import { useVaultAction } from "@/hooks/use-vault";
import {
  effectiveStatus,
  formatSol,
  shortAddress,
  type PendingWithdrawal,
  type VaultRole,
} from "@/lib/solana";
import { StatusPill } from "./StatusPill";
import { DevDataBadge } from "./DevDataBadge";
import { WithdrawalCountdown } from "./WithdrawalCountdown";
import { GuardianControls } from "./GuardianControls";
import { ConfirmDialog } from "./ConfirmDialog";
import { TransactionStatus } from "./TransactionStatus";

export function PendingWithdrawalCard({
  withdrawal,
  role,
  now,
  className,
}: {
  withdrawal: PendingWithdrawal;
  role: VaultRole;
  now: number;
  className?: string;
}) {
  const { adapter, ctx } = useHandbrake();
  const status = effectiveStatus(withdrawal, now);
  const [confirmExecute, setConfirmExecute] = useState(false);
  const params = { vault: withdrawal.vault, withdrawalId: withdrawal.id };

  const cancel = useVaultAction("Withdrawal cancel", () =>
    adapter.cancelWithdrawal(ctx, params),
  );
  const execute = useVaultAction("Withdrawal execution", () =>
    adapter.executeWithdrawal(ctx, params),
  );
  const active = cancel.phase !== "idle" ? cancel : execute;
  const live = status === "pending" || status === "executable";
  const unlockTime = new Date(withdrawal.unlocksAt).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <article
      className={cn(
        "rounded-xl border bg-surface transition-colors",
        status === "pending" ? "border-hold/30" : "border-border",
        className,
      )}
    >
      <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill status={status} />
            {withdrawal.source === "development" && <DevDataBadge />}
          </div>
          <div>
            <p className="font-mono text-2xl font-medium text-bone tabular">
              {formatSol(withdrawal.amountLamports)}{" "}
              <span className="text-muted-foreground">SOL</span>
            </p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-[12.5px] text-muted-foreground">
              <ArrowUpRight className="size-3.5" />
              to {shortAddress(withdrawal.destination)}
            </p>
          </div>
        </div>
        {live && (
          <WithdrawalCountdown
            className="sm:w-48"
            requestedAt={withdrawal.requestedAt}
            unlocksAt={withdrawal.unlocksAt}
            now={now}
          />
        )}
      </div>

      {(live || active.phase !== "idle") && (
        <div className="flex flex-col gap-3 border-t border-border px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between">
          {active.phase !== "idle" ? (
            <TransactionStatus
              className="flex-1"
              phase={active.phase}
              development={adapter.kind === "development"}
            />
          ) : (
            <p className="text-[13px] text-muted-foreground">
              {status === "pending"
                ? role === "guardian"
                  ? "You can cancel this until the timer ends."
                  : `Guardian can cancel until ${unlockTime}.`
                : "Delay elapsed. The owner can now execute."}
            </p>
          )}
          <div className="flex shrink-0 gap-2">
            {role === "guardian" && status === "pending" && (
              <GuardianControls
                withdrawal={withdrawal}
                pending={cancel.isPending}
                onCancel={() => cancel.mutate(undefined)}
              />
            )}
            {role === "owner" && status === "pending" && (
              <Button size="sm" variant="secondary" disabled>
                <Lock />
                Locked
              </Button>
            )}
            {role === "owner" && status === "executable" && (
              <Button
                size="sm"
                variant="light"
                onClick={() => setConfirmExecute(true)}
                disabled={execute.isPending}
              >
                Execute withdrawal
              </Button>
            )}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={confirmExecute}
        onOpenChange={setConfirmExecute}
        title="Execute withdrawal?"
        description="The delay has elapsed without a guardian cancellation. Executing sends the SOL out of the vault."
        details={[
          { label: "Amount", value: `${formatSol(withdrawal.amountLamports)} SOL` },
          { label: "Destination", value: shortAddress(withdrawal.destination) },
        ]}
        confirmLabel="Execute"
        pending={execute.isPending}
        onConfirm={() => {
          execute.mutate(undefined);
          setConfirmExecute(false);
        }}
      />
    </article>
  );
}
