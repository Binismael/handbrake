import { address, isAddress } from "@solana/kit";
import type { HandbrakeAdapter } from "./adapter";
import { ProgramNotDeployedError, WalletRequiredError } from "./errors";
import { MAX_DELAY_SECONDS, MIN_DELAY_SECONDS } from "./format";
import {
  cancelWithdrawalIx,
  createVaultIx,
  depositIx,
  executeWithdrawalIx,
  requestWithdrawalIx,
} from "./handbrake/instructions";
import { findVaultAddress, findWithdrawalAddress } from "./handbrake/layout";
import {
  fetchActivity,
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
    throw new Error(`Handbrake is deployed on ${CLUSTERS[HANDBRAKE_CLUSTER].label} only. Switch networks to continue.`);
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
// Each cancel adds ~46 bytes; ten keeps a transaction well under the 1232-byte limit.
const CANCELS_PER_TX = 10;

export const onchainAdapter: HandbrakeAdapter = {
  kind: "onchain",
  available: !!HANDBRAKE_PROGRAM_ID,
  unavailableReason: HANDBRAKE_PROGRAM_ID ? undefined : "Handbrake program not deployed.",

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

  async cancelWithdrawals(ctx, { vault, withdrawalIds }) {
    const program = programFor(ctx);
    const authority = requireWallet(ctx);
    if (withdrawalIds.length === 0) throw new Error("There are no pending withdrawals to cancel.");
    const ixs = withdrawalIds.map((id) =>
      cancelWithdrawalIx(program, { authority, vault: address(vault), withdrawal: address(id) }),
    );
    let signature = "";
    for (let i = 0; i < ixs.length; i += CANCELS_PER_TX) {
      signature = await sendInstructions(ctx, ixs.slice(i, i + CANCELS_PER_TX), "cancel_withdrawal");
    }
    return chain(signature);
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
};
