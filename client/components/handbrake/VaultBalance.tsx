import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { formatSol, type Vault } from "@/lib/solana";
import { DevDataBadge } from "./DevDataBadge";
import { MonoLabel } from "./Label";

export function VaultBalance({
  vault,
  loading,
  unavailableReason,
  lockedLamports,
  className,
}: {
  vault: Vault | null | undefined;
  loading?: boolean;
  unavailableReason?: string;
  lockedLamports?: bigint;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-4", className)}>
      <div className="flex items-center justify-between gap-2">
        <MonoLabel>Protected balance</MonoLabel>
        {vault?.source === "development" && <DevDataBadge />}
      </div>
      {loading ? (
        <Skeleton className="h-12 w-48 bg-graphite" />
      ) : vault ? (
        <p className="font-mono text-[40px] font-medium leading-none text-bone tabular sm:text-5xl">
          {formatSol(vault.balanceLamports, 2)}
          <span className="ml-2 text-xl text-muted-foreground sm:text-2xl">SOL</span>
        </p>
      ) : (
        <div>
          <p className="font-mono text-[40px] font-medium leading-none text-subtle sm:text-5xl">
            --.--
            <span className="ml-2 text-xl sm:text-2xl">SOL</span>
          </p>
          <p className="mt-3 text-[13px] text-muted-foreground">
            {unavailableReason ?? "No vault found for this wallet."}
          </p>
        </div>
      )}
      {vault && lockedLamports !== undefined && lockedLamports > 0n && (
        <p className="font-mono text-[12.5px] text-muted-foreground">
          <span className="text-hold">{formatSol(lockedLamports)} SOL</span> in
          pending withdrawals
        </p>
      )}
    </div>
  );
}
