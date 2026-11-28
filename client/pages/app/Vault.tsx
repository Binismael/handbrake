import { Link } from "react-router-dom";
import { ArrowDownToLine, ArrowUpFromLine, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageHeader } from "@/components/handbrake/PageHeader";
import { Panel } from "@/components/handbrake/Panel";
import { VaultBalance } from "@/components/handbrake/VaultBalance";
import { SecurityStatus } from "@/components/handbrake/SecurityStatus";
import { MonoLabel } from "@/components/handbrake/Label";
import {
  ConnectWalletState,
  ProgramUnavailableState,
} from "@/components/handbrake/VaultGate";
import { CreateVaultForm } from "@/components/vault/CreateVaultForm";
import { VaultConfigPanel } from "@/components/vault/VaultConfigPanel";
import { VaultLabelInline } from "@/components/vault/VaultLabelInline";
import { useHandbrake } from "@/lib/handbrake-context";
import { useWallet } from "@/lib/wallet/wallet-context";
import { useNow } from "@/hooks/use-now";
import { useVaultOverview } from "@/hooks/use-vault";
import { formatSol } from "@/lib/solana";

export default function VaultPage() {
  const { address } = useWallet();
  const { devMode, adapter } = useHandbrake();
  const now = useNow();
  const overview = useVaultOverview(now);
  const { vault } = overview;

  const body = (() => {
    if (!address && !devMode) return <ConnectWalletState title="Connect the owner wallet" />;
    if (!adapter.available) return <ProgramUnavailableState reason={adapter.unavailableReason} />;
    if (overview.vaultQuery.isLoading) return <Skeleton className="h-72 rounded-xl bg-surface" />;
    if (!vault) return <CreateVaultForm />;

    return (
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Panel className="lg:col-span-2" bodyClassName="flex flex-col gap-6 p-6">
            <VaultBalance vault={vault} />
            <div className="grid gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3">
              {[
                { label: "Available", value: formatSol(overview.availableLamports), cls: "text-bone" },
                { label: "Locked in requests", value: formatSol(overview.lockedLamports), cls: "text-hold" },
                { label: "Active requests", value: String(overview.live.length), cls: "text-bone" },
              ].map((s) => (
                <div key={s.label} className="flex flex-col gap-1.5 bg-surface px-4 py-3.5">
                  <MonoLabel className="text-[10.5px]">{s.label}</MonoLabel>
                  <span className={`font-mono text-[15px] tabular ${s.cls}`}>{s.value}</span>
                </div>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="outline" size="sm">
                <Link to="/app/deposit"><ArrowDownToLine />Deposit</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link to="/app/withdraw"><ArrowUpFromLine />Request withdrawal</Link>
              </Button>
              <Button asChild variant="ghost" size="sm">
                <Link to="/app/pending"><Timer />Pending</Link>
              </Button>
            </div>
          </Panel>
          <Panel bodyClassName="p-6">
            <SecurityStatus vault={vault} programLive={adapter.kind === "onchain" && adapter.available} />
          </Panel>
        </div>
        <VaultConfigPanel vault={vault} />
      </div>
    );
  })();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <PageHeader
          title="Vault"
          description={
            vault
              ? "Your protected vault account and its on-chain configuration."
              : "A vault holds your SOL behind a withdrawal delay and a separate guardian."
          }
        />
        {vault && <VaultLabelInline address={vault.address} />}
      </div>
      {body}
    </div>
  );
}
