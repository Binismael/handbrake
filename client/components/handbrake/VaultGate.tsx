import { Link } from "react-router-dom";
import { FlaskConical, RadioTower, Vault as VaultIcon, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useHandbrake } from "@/lib/handbrake-context";
import { useWallet } from "@/lib/wallet/wallet-context";
import { useVaultOverview } from "@/hooks/use-vault";
import { useNow } from "@/hooks/use-now";
import type { Vault } from "@/lib/solana";
import { Panel } from "./Panel";
import { EmptyState } from "./EmptyState";
import { WalletButton } from "./WalletButton";

export type VaultOverview = ReturnType<typeof useVaultOverview> & { vault: Vault; now: number };

function PreviewButton() {
  const { setDevMode } = useHandbrake();
  return (
    <Button variant="outline" onClick={() => setDevMode(true)}>
      <FlaskConical />
      Preview with development data
    </Button>
  );
}

export function ConnectWalletState({ title }: { title?: string }) {
  return (
    <Panel>
      <EmptyState
        icon={Wallet}
        title={title ?? "Connect a wallet to continue"}
        description="Handbrake reads vault state from Solana for the connected wallet."
        action={
          <div className="flex flex-wrap justify-center gap-3">
            <WalletButton className="h-10 px-4" />
            <PreviewButton />
          </div>
        }
      />
    </Panel>
  );
}

export function ProgramUnavailableState({ reason }: { reason?: string }) {
  return (
    <Panel>
      <EmptyState
        icon={RadioTower}
        title="Handbrake program not deployed"
        description={`${reason ?? "The on-chain program is not available."} No vault can be read or changed yet. Development data lets you explore every screen.`}
        action={<PreviewButton />}
      />
    </Panel>
  );
}

export function NoVaultState() {
  return (
    <Panel>
      <EmptyState
        icon={VaultIcon}
        title="No vault for this wallet"
        description="Create a vault and assign a guardian before depositing or withdrawing."
        action={
          <Button asChild>
            <Link to="/app/vault">Create a vault</Link>
          </Button>
        }
      />
    </Panel>
  );
}

/** Resolves wallet, program and vault preconditions before rendering a vault screen. */
export function VaultGate({ children }: { children: (overview: VaultOverview) => React.ReactNode }) {
  const { address } = useWallet();
  const { devMode, adapter } = useHandbrake();
  const now = useNow();
  const overview = useVaultOverview(now);

  if (!address && !devMode) return <ConnectWalletState />;
  if (!adapter.available) return <ProgramUnavailableState reason={adapter.unavailableReason} />;
  if (overview.vaultQuery.isLoading) return <Skeleton className="h-64 rounded-xl bg-surface" />;
  if (overview.vaultQuery.isError)
    return (
      <Panel>
        <p className="text-[13px] text-danger">
          Could not load vault: {overview.vaultQuery.error.message}
        </p>
      </Panel>
    );
  if (!overview.vault) return <NoVaultState />;
  return <>{children({ ...overview, vault: overview.vault, now })}</>;
}
