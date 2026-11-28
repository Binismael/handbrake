import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useHandbrake } from "@/lib/handbrake-context";
import { notify } from "@/lib/notify";
import { pokeAlerts } from "@/hooks/use-alerts";
import {
  getSolBalance,
  isLive,
  type ActionResult,
  type RequestContext,
  type TransactionPhase,
  type Vault,
  type VaultRole,
} from "@/lib/solana";
import { useWallet } from "@/lib/wallet/wallet-context";

export function useWalletBalance() {
  const { address } = useWallet();
  const { cluster } = useHandbrake();
  return useQuery({
    queryKey: ["wallet-balance", cluster, address],
    queryFn: () => getSolBalance(cluster, address!),
    enabled: !!address,
    refetchInterval: 30_000,
  });
}

export function useOwnerVault() {
  const { adapter, ctx } = useHandbrake();
  return useQuery({
    queryKey: ["vault", adapter.kind, ctx.cluster, ctx.wallet],
    queryFn: () => adapter.getVaultForOwner(ctx),
    enabled: adapter.available && (!!ctx.wallet || adapter.kind === "development"),
    retry: false,
  });
}

export function useGuardianVaults() {
  const { adapter, ctx } = useHandbrake();
  return useQuery({
    queryKey: ["vault", "guardian", adapter.kind, ctx.cluster, ctx.wallet],
    queryFn: () => adapter.getVaultsForGuardian(ctx),
    enabled: adapter.available && (!!ctx.wallet || adapter.kind === "development"),
    retry: false,
  });
}

/** Owner vault plus derived balances. Display only; the program enforces limits. */
export function useVaultOverview(now: number = Date.now()) {
  const vaultQuery = useOwnerVault();
  const vault = vaultQuery.data ?? null;
  const withdrawalsQuery = usePendingWithdrawals(vault?.address);
  const withdrawals = withdrawalsQuery.data ?? [];
  const live = withdrawals.filter((w) => isLive(w, now));
  const lockedLamports = withdrawals
    .filter((w) => w.status === "pending")
    .reduce((sum, w) => sum + w.amountLamports, 0n);
  const availableLamports = vault
    ? vault.balanceLamports > lockedLamports
      ? vault.balanceLamports - lockedLamports
      : 0n
    : 0n;
  return {
    vault,
    vaultQuery,
    withdrawals,
    withdrawalsQuery,
    live,
    lockedLamports,
    availableLamports,
  };
}

export function usePendingWithdrawals(vault: string | undefined) {
  const { adapter, ctx } = useHandbrake();
  return useQuery({
    queryKey: ["withdrawals", adapter.kind, ctx.cluster, vault],
    queryFn: () => adapter.getPendingWithdrawals(ctx, vault!),
    enabled: adapter.available && !!vault,
    retry: false,
  });
}

export function useActivity(vault: string | undefined) {
  const { adapter, ctx } = useHandbrake();
  return useQuery({
    queryKey: ["activity", adapter.kind, ctx.cluster, vault],
    queryFn: () => adapter.getActivity(ctx, vault!),
    enabled: adapter.available && !!vault,
    retry: false,
  });
}

export function useConfigChange(vault: string | undefined) {
  const { adapter, ctx } = useHandbrake();
  return useQuery({
    queryKey: ["config-change", adapter.kind, ctx.cluster, vault],
    queryFn: () => adapter.getConfigChange(ctx, vault!),
    enabled: adapter.available && !!vault,
    retry: false,
  });
}

export function useVaultRole(vault: Vault | null | undefined): VaultRole {
  const { address } = useWallet();
  const { devMode, devRole } = useHandbrake();
  if (!vault) return "none";
  if (devMode) return devRole;
  if (address === vault.owner) return "owner";
  if (address === vault.guardian) return "guardian";
  return "none";
}

/** Wraps an adapter action with transaction phases, cache refresh and notifications. */
export function useVaultAction<P>(
  label: string,
  run: (ctx: RequestContext, params: P) => Promise<ActionResult>,
) {
  const qc = useQueryClient();
  const { ctx } = useHandbrake();
  const [phase, setPhase] = useState<TransactionPhase>("idle");
  const mutation = useMutation({
    mutationFn: async (params: P) => {
      setPhase("preparing");
      const result = await run({ ...ctx, onPhase: setPhase }, params);
      setPhase("confirmed");
      return result;
    },
    onSuccess: (result) => {
      qc.invalidateQueries({ queryKey: ["vault"] });
      qc.invalidateQueries({ queryKey: ["withdrawals"] });
      qc.invalidateQueries({ queryKey: ["activity"] });
      qc.invalidateQueries({ queryKey: ["config-change"] });
      qc.invalidateQueries({ queryKey: ["wallet-balance"] });
      notify.result(label, result);
      if (result.source === "chain") pokeAlerts();
    },
    onError: (err: Error) => {
      setPhase("failed");
      notify.error(`${label} failed`, err.message);
    },
  });
  return { ...mutation, phase, reset: () => setPhase("idle") };
}
