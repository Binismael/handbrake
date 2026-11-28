import { CloudOff, KeyRound, Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Panel } from "@/components/handbrake/Panel";
import { WalletButton } from "@/components/handbrake/WalletButton";
import { EmptyState } from "@/components/handbrake/EmptyState";
import { useSession } from "@/lib/supabase/SessionProvider";
import { useWallet } from "@/lib/wallet/WalletProvider";
import { notify } from "@/lib/notify";
import { shortAddress } from "@/lib/solana";
import { friendlyAuthError } from "./fields";

export function AccountSyncCard() {
  const { status, sessionWallet, canSignIn, signIn, signOut } = useSession();
  const { address, wallet } = useWallet();

  const handleSignIn = async () => {
    try {
      await signIn();
      notify.success("Signed in", "Your preferences will now sync across devices.");
    } catch (err) {
      notify.error("Sign-in failed", friendlyAuthError(err));
    }
  };

  return (
    <Panel
      title="Account sync"
      action={
        status === "signed-in" && (
          <span className="inline-flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-label text-brake">
            <span className="size-1.5 rounded-full bg-brake" />
            Signed in
          </span>
        )
      }
    >
      {status === "unconfigured" ? (
        <EmptyState
          className="py-6"
          icon={CloudOff}
          title="Sync is not configured"
          description="Supabase credentials are missing. The vault interface works without them."
        />
      ) : status === "signed-in" ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[14px] text-bone">Preferences sync to this wallet</p>
            <p className="mt-1 font-mono text-[12.5px] text-muted-foreground">
              {sessionWallet ? shortAddress(sessionWallet, 6) : "Loading profile..."}
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => void signOut()}>
            <LogOut />
            Sign out
          </Button>
        </div>
      ) : !address ? (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="max-w-md text-[14px] leading-relaxed text-muted-foreground">
            Connect a wallet first. Signing in proves you own it, without sending a transaction.
          </p>
          <WalletButton />
        </div>
      ) : (
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-md">
            <p className="text-[14px] text-bone">Sign in with {shortAddress(address)}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
              {canSignIn
                ? "Your wallet will ask you to sign a message. It cannot move funds or approve transactions."
                : `${wallet?.name ?? "This wallet"} does not support message signing.`}
            </p>
          </div>
          <Button
            onClick={handleSignIn}
            disabled={!canSignIn || status === "signing-in" || status === "loading"}
          >
            {status === "signing-in" ? <Loader2 className="animate-spin" /> : <KeyRound />}
            Sign in with wallet
          </Button>
        </div>
      )}
    </Panel>
  );
}
