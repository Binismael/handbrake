import type {
  ActionResult,
  ActivityItem,
  PendingConfigChange,
  PendingWithdrawal,
  RequestContext,
  Vault,
} from "./types";

export type AdapterKind = "onchain" | "development";

export interface CreateVaultParams {
  guardian: string;
  delaySeconds: number;
}

export interface DepositParams {
  vault: string;
  amountLamports: bigint;
}

export interface WithdrawalRequestParams {
  vault: string;
  amountLamports: bigint;
  destination: string;
}

export interface WithdrawalActionParams {
  vault: string;
  withdrawalId: string;
}

export interface ConfigChangeParams {
  vault: string;
  newGuardian: string;
  newDelaySeconds: number;
}

/**
 * The single boundary between the interface and the HandBrake program.
 * UI components only talk to this interface; the Anchor client plugs in behind it.
 */
export interface HandbrakeAdapter {
  readonly kind: AdapterKind;
  readonly available: boolean;
  readonly unavailableReason?: string;

  getVaultForOwner(ctx: RequestContext): Promise<Vault | null>;
  getVaultsForGuardian(ctx: RequestContext): Promise<Vault[]>;
  getPendingWithdrawals(
    ctx: RequestContext,
    vault: string,
  ): Promise<PendingWithdrawal[]>;
  getActivity(ctx: RequestContext, vault: string): Promise<ActivityItem[]>;
  getConfigChange(ctx: RequestContext, vault: string): Promise<PendingConfigChange | null>;

  createVault(
    ctx: RequestContext,
    params: CreateVaultParams,
  ): Promise<ActionResult>;
  deposit(ctx: RequestContext, params: DepositParams): Promise<ActionResult>;
  requestWithdrawal(
    ctx: RequestContext,
    params: WithdrawalRequestParams,
  ): Promise<ActionResult>;
  cancelWithdrawal(
    ctx: RequestContext,
    params: WithdrawalActionParams,
  ): Promise<ActionResult>;
  executeWithdrawal(
    ctx: RequestContext,
    params: WithdrawalActionParams,
  ): Promise<ActionResult>;
  proposeConfigChange(ctx: RequestContext, params: ConfigChangeParams): Promise<ActionResult>;
  cancelConfigChange(ctx: RequestContext, params: { vault: string }): Promise<ActionResult>;
  applyConfigChange(ctx: RequestContext, params: { vault: string }): Promise<ActionResult>;
}
