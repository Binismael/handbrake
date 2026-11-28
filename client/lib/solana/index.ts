export * from "./adapter";
export * from "./errors";
export * from "./format";
export * from "./network";
export * from "./program";
export * from "./rpc";
export * from "./types";
export { onchainAdapter } from "./onchain-adapter";
export {
  devAdapter,
  resetDevAdapter,
  getDevScenario,
  DEV_GUARDIAN,
  DEV_OWNER,
  type DevScenario,
} from "./dev-adapter";

import type { PendingWithdrawal, WithdrawalStatus } from "./types";

/** Display status derived from time. The program remains the authority on executability. */
export function effectiveStatus(
  w: PendingWithdrawal,
  now: number,
): WithdrawalStatus {
  if (w.status === "pending" && now >= w.unlocksAt) return "executable";
  return w.status;
}

export function isLive(w: PendingWithdrawal, now: number) {
  const s = effectiveStatus(w, now);
  return s === "pending" || s === "executable";
}
