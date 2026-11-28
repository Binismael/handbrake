import { AccountSyncCard } from "@/components/settings/AccountSyncCard";
import { PreferencesCard } from "@/components/settings/PreferencesCard";
import { VaultLabelsCard } from "@/components/settings/VaultLabelsCard";
import { DataPolicyCard } from "@/components/settings/DataPolicyCard";
import { AlertsCard } from "@/components/settings/AlertsCard";
import { Panel } from "@/components/handbrake/Panel";
import { EmptyState } from "@/components/handbrake/EmptyState";
import { useSession } from "@/lib/supabase/session-context";
import { Lock, ShieldAlert } from "lucide-react";
import { VaultConfigPanel } from "@/components/vault/VaultConfigPanel";
import { useOwnerVault } from "@/hooks/use-vault";

export default function Settings() {
  const { status } = useSession();
  const vault = useOwnerVault().data;
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h2 className="font-display text-[28px] font-semibold leading-tight text-bone sm:text-3xl">
          Settings
        </h2>
        <p className="mt-1.5 text-[15px] text-muted-foreground">
          Display preferences synced off-chain. Vault security settings live on Solana.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <AccountSyncCard />
          <AlertsCard />
          {status === "signed-in" ? (
            <PreferencesCard />
          ) : (
            <Panel title="Preferences">
              <EmptyState
                className="py-6"
                icon={Lock}
                title="Sign in to sync preferences"
                description="Display name and default network are saved to your wallet account."
              />
            </Panel>
          )}
          <VaultLabelsCard />
        </div>
        <div className="flex flex-col gap-6">
          <DataPolicyCard />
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
        </div>
      </div>
    </div>
  );
}
