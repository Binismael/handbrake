import { useState } from "react";
import { ArrowDownToLine, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/handbrake/Panel";
import { AmountInput } from "@/components/handbrake/AmountInput";
import { ConfirmDialog } from "@/components/handbrake/ConfirmDialog";
import { TransactionStatus } from "@/components/handbrake/TransactionStatus";
import type { VaultOverview } from "@/components/handbrake/VaultGate";
import { useHandbrake } from "@/lib/handbrake-context";
import { useVaultAction, useWalletBalance } from "@/hooks/use-vault";
import { formatSol, parseSolInput, shortAddress } from "@/lib/solana";
import { ResultPanel } from "./ResultPanel";
import { SummaryRows } from "./SummaryRows";

// Leaves room for transaction fees and rent when depositing from a real wallet.
const FEE_RESERVE = 10_000_000n;

export function DepositForm({ overview }: { overview: VaultOverview }) {
  const { adapter, ctx } = useHandbrake();
  const balance = useWalletBalance();
  const [value, setValue] = useState("");
  const [confirming, setConfirming] = useState(false);
  const [done, setDone] = useState<bigint | null>(null);
  const amount = parseSolInput(value);
  const dev = adapter.kind === "development";
  const deposit = useVaultAction("Deposit", (c) =>
    adapter.deposit(c, { vault: overview.vault.address, amountLamports: amount! }),
  );

  const walletMax =
    !dev && balance.data !== undefined
      ? balance.data > FEE_RESERVE
        ? balance.data - FEE_RESERVE
        : 0n
      : undefined;
  const error =
    value && !amount
      ? "Enter a valid amount."
      : amount && walletMax !== undefined && amount > walletMax
        ? "Amount exceeds your wallet balance minus fees."
        : null;

  if (done !== null)
    return (
      <ResultPanel
        title="Deposit recorded"
        description={`${formatSol(done)} SOL is now in your vault. Withdrawing it will take the full delay.`}
        development={dev}
        result={deposit.data}
        primary={{ to: "/app/vault", label: "View vault" }}
        resetLabel="Deposit more"
        onReset={() => {
          setDone(null);
          setValue("");
          deposit.reset();
        }}
      />
    );

  return (
    <Panel title="Deposit SOL" bodyClassName="flex flex-col gap-6 p-6">
      <AmountInput
        id="deposit-amount"
        value={value}
        onChange={setValue}
        max={walletMax}
        maxLabel="Wallet"
        error={error}
      />
      {dev && (
        <p className="font-mono text-[11.5px] text-solana">
          Development mode: deposits are simulated and no wallet balance is used.
        </p>
      )}
      <SummaryRows
        rows={[
          { label: "From", value: ctx.wallet ? shortAddress(ctx.wallet) : "Development wallet" },
          { label: "To vault", value: shortAddress(overview.vault.address) },
          { label: "Vault balance after", value: `${formatSol(overview.vault.balanceLamports + (amount ?? 0n))} SOL` },
        ]}
      />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        {deposit.phase !== "idle" ? (
          <TransactionStatus className="flex-1" phase={deposit.phase} development={dev} />
        ) : (
          <p className="text-[13px] text-muted-foreground">Deposits are available in the vault immediately.</p>
        )}
        <Button
          disabled={!amount || !!error || deposit.isPending}
          onClick={() => setConfirming(true)}
          data-tour="deposit-submit"
        >
          {deposit.isPending ? <Loader2 className="animate-spin" /> : <ArrowDownToLine />}
          Review deposit
        </Button>
      </div>
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="Confirm deposit"
        description="Your wallet will ask you to approve the transfer into the vault."
        details={[
          { label: "Amount", value: `${formatSol(amount ?? 0n)} SOL` },
          { label: "Vault", value: shortAddress(overview.vault.address) },
        ]}
        confirmLabel="Deposit"
        pending={deposit.isPending}
        onConfirm={() => {
          setConfirming(false);
          const sent = amount!;
          deposit.mutate(undefined, { onSuccess: () => setDone(sent) });
        }}
      />
    </Panel>
  );
}
