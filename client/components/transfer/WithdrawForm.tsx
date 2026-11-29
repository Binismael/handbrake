import { useState } from "react";
import { isAddress } from "@solana/kit";
import { ArrowUpFromLine, Loader2, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/handbrake/Panel";
import { AmountInput } from "@/components/handbrake/AmountInput";
import { ConfirmDialog } from "@/components/handbrake/ConfirmDialog";
import { TransactionStatus } from "@/components/handbrake/TransactionStatus";
import type { VaultOverview } from "@/components/handbrake/VaultGate";
import { fieldClass } from "@/components/settings/fields";
import { useHandbrake } from "@/lib/handbrake-context";
import { FeeBalanceNotice } from "@/components/handbrake/FeeBalanceNotice";
import { useVaultAction } from "@/hooks/use-vault";
import { describeDelayLong, formatSol, parseSolInput, shortAddress } from "@/lib/solana";
import { cn } from "@/lib/utils";
import { ResultPanel } from "./ResultPanel";
import { SummaryRows } from "./SummaryRows";

function formatUnlock(ms: number) {
  return new Date(ms).toLocaleString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function WithdrawForm({ overview }: { overview: VaultOverview }) {
  const { adapter, ctx } = useHandbrake();
  const { vault, availableLamports, now } = overview;
  const [value, setValue] = useState("");
  const [destination, setDestination] = useState(ctx.wallet ?? "");
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState<{ amount: bigint; unlocksAt: number } | null>(null);
  const dev = adapter.kind === "development";
  const amount = parseSolInput(value);
  const dest = destination.trim();

  const request = useVaultAction("Withdrawal request", (c) =>
    adapter.requestWithdrawal(c, {
      vault: vault.address,
      amountLamports: amount!,
      destination: dest,
    }),
  );

  const amountError =
    value && !amount
      ? "Enter a valid amount."
      : amount && amount > availableLamports
        ? "Amount exceeds the vault's available balance."
        : null;
  const destError = dest && !isAddress(dest) ? "Not a valid Solana address." : null;
  const toGuardian = dest === vault.guardian;
  const unlocksAt = now + vault.delaySeconds * 1000;
  const canSubmit = !!amount && !amountError && !!dest && !destError && !request.isPending;

  if (done)
    return (
      <ResultPanel
        title="Withdrawal is on hold"
        description={`${formatSol(done.amount)} SOL unlocks ${formatUnlock(done.unlocksAt)}. Your guardian can cancel it until then.`}
        development={dev}
        result={request.data}
        primary={{ to: "/app/pending", label: "Track in Pending" }}
        resetLabel="New request"
        onReset={() => {
          setDone(null);
          setValue("");
          request.reset();
        }}
      />
    );

  return (
    <Panel title="Request a withdrawal" bodyClassName="flex flex-col gap-6 p-6">
      <AmountInput
        id="withdraw-amount"
        value={value}
        onChange={setValue}
        max={availableLamports}
        error={amountError}
      />
      <div className="flex flex-col gap-2">
        <label htmlFor="destination" className="text-[13px] text-muted-foreground">
          Destination
        </label>
        <Input
          id="destination"
          value={destination}
          onChange={(e) => setDestination(e.target.value)}
          placeholder="Recipient address"
          spellCheck={false}
          autoComplete="off"
          aria-invalid={!!destError}
          className={cn(fieldClass, "font-mono text-[13px]", destError && "border-danger")}
        />
        {destError ? (
          <p className="text-[12.5px] text-danger">{destError}</p>
        ) : toGuardian ? (
          <p className="flex items-center gap-1.5 text-[12.5px] text-hold">
            <TriangleAlert className="size-3.5" />
            This is your guardian address.
          </p>
        ) : null}
      </div>

      <div className="rounded-lg border border-hold/30 bg-hold/[0.05] p-4">
        <p className="font-mono text-[11px] uppercase tracking-label text-hold">
          {describeDelayLong(vault.delaySeconds)} delay applies
        </p>
        <p className="mt-1.5 text-[13.5px] leading-relaxed text-bone">
          If requested now, this unlocks {formatUnlock(unlocksAt)}. Your guardian can cancel it at
          any point before then.
        </p>
      </div>

      <SummaryRows
        rows={[
          { label: "Guardian", value: shortAddress(vault.guardian) },
          {
            label: "Locked after request",
            value: `${formatSol(overview.lockedLamports + (amount && !amountError ? amount : 0n))} SOL`,
            tone: "text-hold",
          },
        ]}
      />

      <FeeBalanceNotice />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {request.phase !== "idle" ? (
          <TransactionStatus className="flex-1" phase={request.phase} development={dev} />
        ) : (
          <p className="text-[13px] text-muted-foreground">Nothing leaves the vault until the delay ends.</p>
        )}
        <Button disabled={!canSubmit} onClick={() => setConfirming(true)} data-tour="withdraw-submit">
          {request.isPending ? <Loader2 className="animate-spin" /> : <ArrowUpFromLine />}
          Review request
        </Button>
      </div>

      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Request this withdrawal?"
        description="The request starts the delay timer. Only after it ends, and only if your guardian does not cancel, can you execute it."
        details={[
          { label: "Amount", value: `${formatSol(amount ?? 0n)} SOL` },
          { label: "Destination", value: shortAddress(dest) },
          { label: "Unlocks", value: formatUnlock(unlocksAt) },
        ]}
        confirmLabel="Request withdrawal"
        pending={request.isPending}
        onConfirm={() => {
          setConfirming(false);
          const sent = amount!;
          request.mutate(undefined, {
            onSuccess: () => setDone({ amount: sent, unlocksAt: Date.now() + vault.delaySeconds * 1000 }),
          });
        }}
      />
    </Panel>
  );
}
