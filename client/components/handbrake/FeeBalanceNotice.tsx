import { AlertTriangle } from "lucide-react";
import { useHandbrake } from "@/lib/handbrake-context";
import { useWalletBalance } from "@/hooks/use-vault";
import { ACCOUNT_ACTION_LAMPORTS, CLUSTERS, formatSol } from "@/lib/solana";
import { cn } from "@/lib/utils";

export function FeeBalanceNotice({
  minLamports = ACCOUNT_ACTION_LAMPORTS,
  className,
}: {
  minLamports?: bigint;
  className?: string;
}) {
  const { adapter, cluster } = useHandbrake();
  const balance = useWalletBalance();
  if (adapter.kind === "development" || balance.data === undefined || balance.data >= minLamports) return null;

  const isTest = cluster !== "mainnet-beta";
  return (
    <div
      role="alert"
      className={cn("flex gap-3 rounded-lg border border-hold/30 bg-hold/[0.06] px-4 py-3", className)}
    >
      <AlertTriangle className="mt-0.5 size-4 shrink-0 text-hold" />
      <p className="text-[13px] leading-relaxed text-muted-foreground">
        Your wallet has <span className="font-mono text-bone">{formatSol(balance.data)} SOL</span> on{" "}
        {CLUSTERS[cluster].label}, which isn't enough to pay the network fee (about{" "}
        {formatSol(minLamports, 6)} SOL).
        {isTest && (
          <>
            {" "}Get free test SOL at{" "}
            <a
              href="https://faucet.solana.com"
              target="_blank"
              rel="noreferrer noopener"
              className="text-bone underline underline-offset-2 hover:text-brake"
            >
              faucet.solana.com
            </a>
            .
          </>
        )}
      </p>
    </div>
  );
}
