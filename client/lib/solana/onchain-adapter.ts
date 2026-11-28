import type { HandbrakeAdapter } from "./adapter";
import { ProgramNotDeployedError, ProgramNotIntegratedError } from "./errors";
import { HANDBRAKE_PROGRAM_ID } from "./program";

/**
 * Real on-chain adapter. Until the Anchor program and its IDL exist, every call
 * fails loudly rather than returning fabricated data.
 *
 * Integration checklist (Stage 7):
 * - Generate a typed client from the IDL (e.g. Codama) into client/lib/solana/generated.
 * - Derive vault / withdrawal PDAs from HANDBRAKE_PROGRAM_ID.
 * - Build instructions with @solana/kit and sign through the connected Wallet Standard wallet.
 */
function fail(operation: string): never {
  if (!HANDBRAKE_PROGRAM_ID) throw new ProgramNotDeployedError();
  throw new ProgramNotIntegratedError(operation);
}

export const onchainAdapter: HandbrakeAdapter = {
  kind: "onchain",
  available: false,
  unavailableReason: HANDBRAKE_PROGRAM_ID
    ? "Program ID configured. Awaiting IDL integration."
    : "HandBrake program not deployed.",

  async getVaultForOwner() {
    return fail("getVaultForOwner");
  },
  async getVaultsForGuardian() {
    return fail("getVaultsForGuardian");
  },
  async getPendingWithdrawals() {
    return fail("getPendingWithdrawals");
  },
  async getActivity() {
    return fail("getActivity");
  },
  async createVault() {
    return fail("createVault");
  },
  async deposit() {
    return fail("deposit");
  },
  async requestWithdrawal() {
    return fail("requestWithdrawal");
  },
  async cancelWithdrawal() {
    return fail("cancelWithdrawal");
  },
  async executeWithdrawal() {
    return fail("executeWithdrawal");
  },
};
