import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/lib/wallet/wallet-context";
import { useWalletBalance } from "@/hooks/use-vault";
import { formatSol, shortAddress } from "@/lib/solana";
import { FAUCET_URL } from "./steps";

export function FaucetActions() {
  const { address } = useWallet();
  const balance = useWalletBalance();
  const [copied, setCopied] = useState(false);

  if (!address) return null;

  const copy = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-border bg-obsidian/70 p-3">
      <div className="flex items-center justify-between gap-3 font-mono text-[12px]">
        <span className="text-muted-foreground">{shortAddress(address)}</span>
        <span className="text-bone tabular">
          {balance.data === undefined ? "--" : `${formatSol(balance.data, 3)} SOL`}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Button size="sm" variant="secondary" onClick={copy} aria-live="polite">
          {copied ? <Check className="text-brake" /> : <Copy />}
          {copied ? "Copied" : "Copy address"}
        </Button>
        <Button size="sm" variant="outline" asChild>
          <a href={FAUCET_URL} target="_blank" rel="noreferrer noopener">
            Open faucet
            <ExternalLink />
          </a>
        </Button>
      </div>
    </div>
  );
}
