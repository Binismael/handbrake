import { useState } from "react";
import { Check, ChevronDown, Copy, ExternalLink, Loader2, LogOut, Wallet as WalletIcon } from "lucide-react";
import type { Wallet } from "@wallet-standard/base";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWallet } from "@/lib/wallet/WalletProvider";
import { useHandbrake } from "@/lib/handbrake-context";
import { explorerUrl, shortAddress } from "@/lib/solana";
import { notify } from "@/lib/notify";
import { useProfile } from "@/hooks/use-profile";
import { cn } from "@/lib/utils";

const INSTALL_LINKS = [
  { name: "Phantom", url: "https://phantom.com/download" },
  { name: "Solflare", url: "https://solflare.com/download" },
  { name: "Backpack", url: "https://backpack.app/downloads" },
];

// Wallet extensions do not inject into third-party iframes such as embedded previews.
function isEmbedded() {
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

function EmbeddedPreviewNotice() {
  return (
    <div className="rounded-lg border border-hold/30 bg-hold/[0.05] p-4">
      <p className="text-sm text-bone">Your wallet can't reach this embedded preview</p>
      <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
        Browser wallets like Solflare and Phantom only connect to pages opened in their own tab.
        Open HandBrake in a new tab and connect from there.
      </p>
      <a
        href={window.location.href}
        target="_blank"
        rel="noopener"
        className="mt-3 inline-flex h-9 items-center gap-2 rounded-md bg-brake px-3.5 text-[13px] font-medium text-obsidian hover:bg-brake/90"
      >
        Open in new tab
        <ExternalLink className="size-3.5" />
      </a>
    </div>
  );
}

function InstallWalletNotice() {
  return (
    <div className="rounded-lg border border-dashed border-border p-4">
      <p className="text-sm text-bone">No Solana wallet detected</p>
      <p className="mt-1 text-[13px] leading-relaxed text-muted-foreground">
        If your wallet is installed, make sure it is enabled for this site and refresh the page.
        Otherwise, install one:
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        {INSTALL_LINKS.map((l) => (
          <a
            key={l.name}
            href={l.url}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-[13px] text-bone hover:bg-graphite"
          >
            {l.name}
            <ExternalLink className="size-3 text-muted-foreground" />
          </a>
        ))}
      </div>
    </div>
  );
}

export function WalletDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { wallets, connect } = useWallet();
  const [pendingName, setPendingName] = useState<string | null>(null);

  const handleConnect = async (w: Wallet) => {
    setPendingName(w.name);
    try {
      await connect(w);
      onOpenChange(false);
      notify.success("Wallet connected", `${w.name} is now connected.`);
    } catch (err) {
      notify.error("Connection rejected", (err as Error).message);
    } finally {
      setPendingName(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle className="font-display text-xl font-semibold">
            Connect wallet
          </DialogTitle>
          <DialogDescription>
            Connect the wallet that owns, or guards, a HandBrake vault. HandBrake
            never asks for your seed phrase.
          </DialogDescription>
        </DialogHeader>

        {wallets.length > 0 ? (
          <ul className="flex flex-col gap-2">
            {wallets.map((w) => (
              <li key={w.name}>
                <button
                  onClick={() => handleConnect(w)}
                  disabled={!!pendingName}
                  className="flex w-full items-center gap-3 rounded-lg border border-border bg-obsidian/50 px-3.5 py-3 text-left transition-colors hover:border-bone/20 hover:bg-graphite disabled:opacity-60"
                >
                  <img src={w.icon} alt="" className="size-7 rounded-md" />
                  <span className="flex-1 text-sm font-medium text-bone">
                    {w.name}
                  </span>
                  {pendingName === w.name ? (
                    <Loader2 className="size-4 animate-spin text-muted-foreground" />
                  ) : (
                    <span className="font-mono text-[10.5px] uppercase tracking-label text-subtle">
                      Detected
                    </span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        ) : isEmbedded() ? (
          <EmbeddedPreviewNotice />
        ) : (
          <InstallWalletNotice />
        )}
      </DialogContent>
    </Dialog>
  );
}

export function WalletButton({ className }: { className?: string }) {
  const { status, address, wallet, wallets, connect, disconnect } = useWallet();
  const { cluster } = useHandbrake();
  const { data: profile } = useProfile();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleConnectClick = async () => {
    if (wallets.length !== 1) {
      setOpen(true);
      return;
    }
    const only = wallets[0];
    try {
      await connect(only);
      notify.success("Wallet connected", `${only.name} is now connected.`);
    } catch (err) {
      notify.error("Connection rejected", (err as Error).message);
    }
  };

  if (status !== "connected" || !address) {
    return (
      <>
        <Button
          size="sm"
          className={cn("h-9", className)}
          onClick={() => void handleConnectClick()}
          disabled={status === "connecting"}
        >
          {status === "connecting" ? (
            <Loader2 className="animate-spin" />
          ) : (
            <WalletIcon />
          )}
          Connect wallet
        </Button>
        <WalletDialog open={open} onOpenChange={setOpen} />
      </>
    );
  }

  const copy = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" className={cn("h-9 gap-2 pl-2", className)}>
          {wallet && <img src={wallet.icon} alt="" className="size-5 rounded" />}
          <span className="font-mono text-[12.5px]">{shortAddress(address)}</span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60 border-border bg-popover">
        <DropdownMenuLabel className="font-normal">
          {profile?.display_name && (
            <span className="mb-1 block text-[14px] font-medium text-bone">
              {profile.display_name}
            </span>
          )}
          <span className="block text-[11px] uppercase tracking-label text-muted-foreground font-mono">
            {wallet?.name}
          </span>
          <span className="mt-1 block font-mono text-[12px] text-bone break-all">
            {address}
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={(e) => { e.preventDefault(); void copy(); }}>
          {copied ? <Check className="text-brake" /> : <Copy />}
          {copied ? "Copied" : "Copy address"}
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <a href={explorerUrl(cluster, "address", address)} target="_blank" rel="noreferrer noopener">
            <ExternalLink />
            View on explorer
          </a>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void disconnect()} className="text-danger focus:text-danger">
          <LogOut />
          Disconnect
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
