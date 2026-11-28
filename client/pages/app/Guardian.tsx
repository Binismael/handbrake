import { Hand } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/handbrake/PageHeader";
import { Panel } from "@/components/handbrake/Panel";
import { EmptyState } from "@/components/handbrake/EmptyState";
import { ConnectWalletState, ProgramUnavailableState } from "@/components/handbrake/VaultGate";
import { GuardianVaultSection } from "@/components/guardian/GuardianVaultSection";
import { AlertsPrompt } from "@/components/guardian/AlertsPrompt";
import { useHandbrake } from "@/lib/handbrake-context";
import { useWallet } from "@/lib/wallet/wallet-context";
import { useGuardianVaults } from "@/hooks/use-vault";
import { useNow } from "@/hooks/use-now";

const CHECKLIST = [
  "Confirm the request with the owner on a separate channel.",
  "Check the destination address character by character.",
  "If anything is unexpected, cancel. The owner can always request again.",
];

function GuardianGuide() {
  return (
    <Panel title="Guardian playbook">
      <p className="text-[13.5px] leading-relaxed text-muted-foreground">
        You can cancel a pending withdrawal. You cannot withdraw, redirect funds or change the vault.
      </p>
      <ol className="mt-5 flex flex-col gap-3.5">
        {CHECKLIST.map((c, i) => (
          <li key={c} className="flex gap-3 text-[13.5px] leading-snug text-bone">
            <span className="shrink-0 font-mono text-[12px] text-brake">0{i + 1}</span>
            {c}
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function GuardedVaults() {
  const now = useNow();
  const vaults = useGuardianVaults();
  if (vaults.isLoading) return <Skeleton className="h-64 rounded-xl bg-surface" />;
  if (vaults.isError)
    return (
      <Panel>
        <p className="text-[13px] text-danger">Could not load vaults: {vaults.error.message}</p>
      </Panel>
    );
  if (!vaults.data?.length)
    return (
      <Panel>
        <EmptyState
          icon={Hand}
          title="You are not guarding any vaults"
          description="When an owner assigns this wallet as their guardian, their vault and its pending withdrawals appear here."
        />
      </Panel>
    );
  return (
    <div className="flex flex-col gap-8">
      {vaults.data.map((v) => (
        <GuardianVaultSection key={v.address} vault={v} now={now} />
      ))}
    </div>
  );
}

export default function Guardian() {
  const { address } = useWallet();
  const { devMode, adapter } = useHandbrake();

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Guardian"
        description="Vaults that name this wallet as guardian. Review every request before its timer ends."
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.6fr_1fr]">
        <div>
          {!address && !devMode ? (
            <ConnectWalletState title="Connect your guardian wallet" />
          ) : !adapter.available ? (
            <ProgramUnavailableState reason={adapter.unavailableReason} />
          ) : (
            <GuardedVaults />
          )}
        </div>
        <div className="flex flex-col gap-6">
          <AlertsPrompt />
          <GuardianGuide />
        </div>
      </div>
    </div>
  );
}
