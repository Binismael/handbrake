import { CheckCircle2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Panel } from "@/components/handbrake/Panel";
import { DevDataBadge } from "@/components/handbrake/DevDataBadge";
import { PendingWithdrawalCard } from "@/components/handbrake/PendingWithdrawalCard";
import { MonoLabel } from "@/components/handbrake/Label";
import { useConfigChange, usePendingWithdrawals } from "@/hooks/use-vault";
import { PendingConfigChangeCard } from "@/components/vault/PendingConfigChangeCard";
import { FeeBalanceNotice } from "@/components/handbrake/FeeBalanceNotice";
import { useVaultLabels } from "@/hooks/use-profile";
import { useHandbrake } from "@/lib/handbrake-context";
import { describeDelay, effectiveStatus, formatSol, shortAddress, SIGN_ONLY_LAMPORTS, type Vault } from "@/lib/solana";

export function GuardianVaultSection({ vault, now }: { vault: Vault; now: number }) {
  const { cluster } = useHandbrake();
  const withdrawals = usePendingWithdrawals(vault.address);
  const labels = useVaultLabels();
  const label = labels.data?.find((l) => l.vault_address === vault.address && l.cluster === cluster)?.label;
  const awaiting = (withdrawals.data ?? []).filter((w) => effectiveStatus(w, now) === "pending");
  const configChange = useConfigChange(vault.address).data;
  const changeNeedsReview = !!configChange && now < configChange.effectiveAt;
  const reviewCount = awaiting.length + (changeNeedsReview ? 1 : 0);

  return (
    <section className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-display text-[17px] font-semibold text-bone">
              {label ?? `Vault ${shortAddress(vault.address)}`}
            </h3>
            {vault.source === "development" && <DevDataBadge />}
          </div>
          <p className="mt-0.5 font-mono text-[12px] text-subtle">
            Owner {shortAddress(vault.owner)} · {describeDelay(vault.delaySeconds)} delay
          </p>
        </div>
        <div className="flex gap-6">
          <div>
            <MonoLabel className="text-[10px]">Protected</MonoLabel>
            <p className="font-mono text-[14px] text-bone tabular">{formatSol(vault.balanceLamports, 2)} SOL</p>
          </div>
          <div>
            <MonoLabel className="text-[10px]">Needs review</MonoLabel>
            <p className={`font-mono text-[14px] tabular ${reviewCount ? "text-hold" : "text-bone"}`}>
              {reviewCount}
            </p>
          </div>
        </div>
      </div>

      {reviewCount > 0 && <FeeBalanceNotice minLamports={SIGN_ONLY_LAMPORTS} />}

      {configChange && (
        <PendingConfigChangeCard vault={vault} change={configChange} role="guardian" now={now} />
      )}

      {withdrawals.isLoading ? (
        <Skeleton className="h-36 rounded-xl bg-surface" />
      ) : awaiting.length === 0 && !configChange ? (
        <Panel bodyClassName="flex items-center gap-3 px-5 py-4">
          <CheckCircle2 className="size-4 text-brake" />
          <p className="text-[13.5px] text-muted-foreground">No withdrawals waiting for review.</p>
        </Panel>
      ) : (
        awaiting.map((w) => (
          <PendingWithdrawalCard key={w.id} withdrawal={w} role="guardian" now={now} />
        ))
      )}
    </section>
  );
}
