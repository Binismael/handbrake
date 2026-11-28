import { ShieldAlert } from "lucide-react";
import { Panel } from "@/components/handbrake/Panel";
import { EmptyState } from "@/components/handbrake/EmptyState";
import { ComingSoonCard } from "@/components/settings/ComingSoonCard";
import { VaultConfigPanel } from "@/components/vault/VaultConfigPanel";
import { useOwnerVault } from "@/hooks/use-vault";

export default function Settings() {
  const vault = useOwnerVault().data;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-display text-[28px] font-semibold leading-tight text-bone sm:text-3xl">
          Settings
        </h2>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Vault settings live on Solana and are fixed when the vault is created.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {vault ? (
          <VaultConfigPanel vault={vault} />
        ) : (
          <Panel title="Vault configuration">
            <EmptyState
              className="py-6"
              icon={ShieldAlert}
              title="No vault to configure"
              description="Guardian and withdrawal delay are on-chain settings. They appear here once a vault exists."
            />
          </Panel>
        )}
        <ComingSoonCard />
      </div>
    </div>
  );
}
