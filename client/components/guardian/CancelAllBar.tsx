import { useState } from "react";
import { OctagonX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/handbrake/ConfirmDialog";
import { TransactionStatus } from "@/components/handbrake/TransactionStatus";
import { useVaultAction } from "@/hooks/use-vault";
import { useHandbrake } from "@/lib/handbrake-context";
import { formatSol, shortAddress, type PendingWithdrawal } from "@/lib/solana";

export function CancelAllBar({ vault, withdrawals }: { vault: string; withdrawals: PendingWithdrawal[] }) {
  const { adapter } = useHandbrake();
  const [open, setOpen] = useState(false);
  const ids = withdrawals.map((w) => w.id);
  const cancelAll = useVaultAction("Cancel all", (ctx) =>
    adapter.cancelWithdrawals(ctx, { vault, withdrawalIds: ids }),
  );
  const total = withdrawals.reduce((sum, w) => sum + w.amountLamports, 0n);
  const destinations = [...new Set(withdrawals.map((w) => w.destination))];
  const signatures = Math.ceil(withdrawals.length / 10);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-brake/40 bg-brake/[0.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
      {cancelAll.phase !== "idle" && cancelAll.phase !== "confirmed" ? (
        <TransactionStatus className="flex-1" phase={cancelAll.phase} development={adapter.kind === "development"} />
      ) : (
        <p className="text-[13.5px] leading-relaxed text-muted-foreground">
          <span className="text-bone">{withdrawals.length} withdrawals</span> totalling{" "}
          <span className="font-mono text-bone">{formatSol(total)} SOL</span> are waiting. Stop them all in
          one step.
        </p>
      )}
      <Button variant="destructive" onClick={() => setOpen(true)} disabled={cancelAll.isPending} className="shrink-0">
        <OctagonX />
        Cancel all
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        tone="danger"
        title={`Cancel all ${withdrawals.length} withdrawals?`}
        description={`The SOL stays in the vault. ${
          signatures > 1 ? `Your wallet will ask you to approve ${signatures} transactions.` : "You approve one transaction."
        }`}
        details={[
          { label: "Requests", value: withdrawals.length },
          { label: "Total", value: `${formatSol(total)} SOL` },
          {
            label: destinations.length === 1 ? "Destination" : "Destinations",
            value: destinations.length <= 2 ? destinations.map((d) => shortAddress(d)).join(", ") : `${destinations.length} addresses`,
          },
        ]}
        confirmLabel="Cancel all"
        pending={cancelAll.isPending}
        onConfirm={() => {
          cancelAll.mutate(undefined);
          setOpen(false);
        }}
      />
    </div>
  );
}
