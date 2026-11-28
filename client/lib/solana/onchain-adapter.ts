import { address, isAddress } from "@solana/kit";
import type { HandbrakeAdapter } from "./adapter";
import { ProgramNotDeployedError, WalletRequiredError } from "./errors";
import { MAX_DELAY_SECONDS, MIN_DELAY_SECONDS } from "./format";
import {
  applyConfigChangeIx,
  cancelConfigChangeIx,
  cancelWithdrawalIx,
  createVaultIx,
  depositIx,
  executeWithdrawalIx,
  proposeConfigChangeIx,
  requestWithdrawalIx,
} from "./handbrake/instructions";
import { findConfigChangeAddress, findVaultAddress, findWithdrawalAddress } from "./handbrake/layout";
import {
  fetchActivity,
  fetchConfigChange,
  fetchVault,
  fetchVaultsForGuardian,
  fetchWithdrawal,
  fetchWithdrawals,
} from "./handbrake/reads";
import { sendInstructions } from "./handbrake/send";
import { CLUSTERS } from "./network";
import { HANDBRAKE_CLUSTER, HANDBRAKE_PROGRAM_ID } from "./program";
import type { ActionResult, RequestContext } from "./types";

function programFor(ctx: RequestContext) {
  if (!HANDBRAKE_PROGRAM_ID) throw new ProgramNotDeployedError();
  if (ctx.cluster !== HANDBRAKE_CLUSTER) {
    throw new Error(`HandBrake is deployed on ${CLUSTERS[HANDBRAKE_CLUSTER].label} only. Switch networks to continue.`);
  }
  return address(HANDBRAKE_PROGRAM_ID);
}

function requireWallet(ctx: RequestContext) {
  if (!ctx.wallet) throw new WalletRequiredError();
  return address(ctx.wallet);
}

function requireAddress(value: string, label: string) {
  if (!isAddress(value)) throw new Error(`${label} is not a valid Solana address.`);
  return address(value);
}

const chain = (signature: string): ActionResult => ({ source: "chain", signature });

export const onchainAdapter: HandbrakeAdapter = {
  kind: "onchain",
  available: !!HANDBRAKE_PROGRAM_ID,
  unavailableReason: HANDBRAKE_PROGRAM_ID ? undefined : "HandBrake program not deployed.",

  async getVaultForOwner(ctx) {
    const program = programFor(ctx);
    const owner = requireWallet(ctx);
    const found = await fetchVault(ctx.cluster, await findVaultAddress(program, owner));
    return found?.vault ?? null;
  },

  async getVaultsForGuardian(ctx) {
    const program = programFor(ctx);
    return fetchVaultsForGuardian(ctx.cluster, program, requireWallet(ctx));
  },

  async getPendingWithdrawals(ctx, vault) {
    return fetchWithdrawals(ctx.cluster, programFor(ctx), vault);
  },

  async getActivity(ctx, vault) {
    programFor(ctx);
    return fetchActivity(ctx.cluster, vault);
  },

  async createVault(ctx, { guardian, delaySeconds }) {
    const program = programFor(ctx);
    const owner = requireWallet(ctx);
    const guardianAddress = requireAddress(guardian, "Guardian");
    if (guardianAddress === owner) throw new Error("Guardian must be a different wallet from the owner.");
    if (delaySeconds < MIN_DELAY_SECONDS || delaySeconds > MAX_DELAY_SECONDS)
      throw new Error("Delay must be between 1 hour and 30 days.");
    const vault = await findVaultAddress(program, owner);
    const ix = createVaultIx(program, { owner, vault }, { guardian: guardianAddress, delaySeconds });
    return chain(await sendInstructions(ctx, [ix], "create_vault"));
  },

  async deposit(ctx, { vault, amountLamports }) {
    const program = programFor(ctx);
    const depositor = requireWallet(ctx);
    const ix = depositIx(program, { depositor, vault: address(vault) }, amountLamports);
    return chain(await sendInstructions(ctx, [ix], "deposit"));
  },

  async requestWithdrawal(ctx, { vault, amountLamports, destination }) {
    const program = programFor(ctx);
    const owner = requireWallet(ctx);
    const destinationAddress = requireAddress(destination, "Destination");
    const vaultAddress = address(vault);
    const found = await fetchVault(ctx.cluster, vaultAddress);
    if (!found) throw new Error("Vault not found on-chain.");
    const withdrawal = await findWithdrawalAddress(program, vaultAddress, found.withdrawalCount);
    const ix = requestWithdrawalIx(
      program,
      { owner, vault: vaultAddress, withdrawal },
      { amount: amountLamports, destination: destinationAddress },
    );
    return chain(await sendInstructions(ctx, [ix], "request_withdrawal"));
  },

  async cancelWithdrawal(ctx, { vault, withdrawalId }) {
    const program = programFor(ctx);
    const authority = requireWallet(ctx);
    const ix = cancelWithdrawalIx(program, {
      authority,
      vault: address(vault),
      withdrawal: address(withdrawalId),
    });
    return chain(await sendInstructions(ctx, [ix], "cancel_withdrawal"));
  },

  async executeWithdrawal(ctx, { vault, withdrawalId }) {
    const program = programFor(ctx);
    const owner = requireWallet(ctx);
    const w = await fetchWithdrawal(ctx.cluster, withdrawalId);
    const ix = executeWithdrawalIx(program, {
      owner,
      vault: address(vault),
      withdrawal: address(withdrawalId),
      destination: address(w.destination),
    });
    return chain(await sendInstructions(ctx, [ix], "execute_withdrawal"));
  },

  async getConfigChange(ctx, vault) {
    const program = programFor(ctx);
    return fetchConfigChange(ctx.cluster, await findConfigChangeAddress(program, address(vault)));
  },

  async proposeConfigChange(ctx, { vault, newGuardian, newDelaySeconds }) {
    const program = programFor(ctx);
    const owner = requireWallet(ctx);
    const guardian = requireAddress(newGuardian, "Guardian");
    if (guardian === owner) throw new Error("Guardian must be a different wallet from the owner.");
    if (newDelaySeconds < MIN_DELAY_SECONDS || newDelaySeconds > MAX_DELAY_SECONDS)
      throw new Error("Delay must be between 1 hour and 30 days.");
    const vaultAddress = address(vault);
    const configChange = await findConfigChangeAddress(program, vaultAddress);
    const ix = proposeConfigChangeIx(
      program,
      { owner, vault: vaultAddress, configChange },
      { newGuardian: guardian, newDelaySeconds },
    );
    return chain(await sendInstructions(ctx, [ix], "propose_config_change"));
  },

  async cancelConfigChange(ctx, { vault }) {
    const program = programFor(ctx);
    const authority = requireWallet(ctx);
    const vaultAddress = address(vault);
    const found = await fetchVault(ctx.cluster, vaultAddress);
    if (!found) throw new Error("Vault not found on-chain.");
    const ix = cancelConfigChangeIx(program, {
      authority,
      owner: address(found.vault.owner),
      vault: vaultAddress,
      configChange: await findConfigChangeAddress(program, vaultAddress),
    });
    return chain(await sendInstructions(ctx, [ix], "cancel_config_change"));
  },

  async applyConfigChange(ctx, { vault }) {
    const program = programFor(ctx);
    const owner = requireWallet(ctx);
    const vaultAddress = address(vault);
    const ix = applyConfigChangeIx(program, {
      owner,
      vault: vaultAddress,
      configChange: await findConfigChangeAddress(program, vaultAddress),
    });
    return chain(await sendInstructions(ctx, [ix], "apply_config_change"));
  },
};
