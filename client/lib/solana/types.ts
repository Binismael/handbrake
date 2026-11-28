import type { ClusterId } from "./network";

/** Where a piece of data came from. Development data is never real. */
export type DataSource = "chain" | "development";

export type WithdrawalStatus =
  | "pending"
  | "executable"
  | "cancelled"
  | "executed";

export interface Vault {
  address: string;
  owner: string;
  guardian: string;
  balanceLamports: bigint;
  delaySeconds: number;
  createdAt: number;
  source: DataSource;
}

export interface PendingWithdrawal {
  id: string;
  vault: string;
  amountLamports: bigint;
  destination: string;
  requestedAt: number;
  unlocksAt: number;
  status: WithdrawalStatus;
  source: DataSource;
}

export type ActivityKind =
  | "vault_created"
  | "deposit"
  | "withdrawal_requested"
  | "withdrawal_cancelled"
  | "withdrawal_executed"
  | "guardian_set"
  | "config_change_proposed"
  | "config_change_cancelled"
  | "config_changed";

/** A proposed guardian/delay change waiting out the vault's current delay. */
export interface PendingConfigChange {
  vault: string;
  newGuardian: string;
  newDelaySeconds: number;
  proposedAt: number;
  effectiveAt: number;
  source: DataSource;
}

export interface ActivityItem {
  id: string;
  kind: ActivityKind;
  vault: string;
  amountLamports?: bigint;
  actor: string;
  timestamp: number;
  signature?: string;
  source: DataSource;
}

export type VaultRole = "owner" | "guardian" | "none";

export type SignOutcome =
  | { signature: string }
  | { signedTransaction: Uint8Array };

/** Signs a serialized transaction with the connected wallet. */
export interface WalletTransactionSigner {
  address: string;
  sign(transaction: Uint8Array, chain: string): Promise<SignOutcome>;
}

export interface RequestContext {
  cluster: ClusterId;
  wallet: string | null;
  signer?: WalletTransactionSigner | null;
  onPhase?: (phase: TransactionPhase) => void;
}

/** Outcome of an action. Development results carry no signature because nothing was sent. */
export type ActionResult =
  | { source: "chain"; signature: string }
  | { source: "development"; note: string };

export type TransactionPhase =
  | "idle"
  | "preparing"
  | "awaiting-signature"
  | "submitted"
  | "confirmed"
  | "failed";
