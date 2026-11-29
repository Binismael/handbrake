import { useWallet } from "@/lib/wallet/wallet-context";
import { useGuardianVaults, useOwnerVault, usePendingWithdrawals, useWalletBalance } from "@/hooks/use-vault";
import { MIN_GUIDE_LAMPORTS, type StepId } from "./steps";

export type Progress = Record<StepId, boolean>;

/** What the connected wallet's live Solana state says is done right now. */
export function useLiveProgress(needGuardianCheck: boolean): Progress {
  const { address } = useWallet();
  const balance = useWalletBalance();
  const vault = useOwnerVault().data ?? null;
  const withdrawals = usePendingWithdrawals(vault?.address).data ?? [];
  const guarded = useGuardianVaults({ enabled: needGuardianCheck }).data ?? [];
  const guardedWithdrawals = usePendingWithdrawals(needGuardianCheck ? guarded[0]?.address : undefined).data ?? [];

  const requested = withdrawals.length > 0;
  return {
    connect: !!address,
    fund: !!vault || (balance.data ?? 0n) >= MIN_GUIDE_LAMPORTS,
    create: !!vault,
    deposit: !!vault && (vault.balanceLamports > 0n || requested),
    request: requested,
    brake: [...withdrawals, ...guardedWithdrawals].some((w) => w.status === "cancelled"),
  };
}
