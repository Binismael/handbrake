import { AccountSyncCard } from "@/components/settings/AccountSyncCard";
import { PreferencesCard } from "@/components/settings/PreferencesCard";
import { VaultLabelsCard } from "@/components/settings/VaultLabelsCard";
import { DataPolicyCard } from "@/components/settings/DataPolicyCard";
import { Panel } from "@/components/handbrake/Panel";
import { EmptyState } from "@/components/handbrake/EmptyState";
import { useSession } from "@/lib/supabase/SessionProvider";
import { Lock, ShieldAlert } from "lucide-react";

export default function Settings() {
  const { status } = useSession();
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

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <AccountSyncCard />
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
          <Panel title="Vault configuration">
            <EmptyState
              className="py-6"
              icon={ShieldAlert}
              title="Requires the HandBrake program"
              description="Guardian replacement and withdrawal delay are on-chain settings. They will appear here once the program is deployed."
            />
          </Panel>
        </div>
      </div>
    </div>
  );
}
