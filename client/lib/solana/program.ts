import { isAddress } from "@solana/kit";
import type { ClusterId } from "./network";

const configured = import.meta.env.VITE_HANDBRAKE_PROGRAM_ID as
  | string
  | undefined;

/**
 * The deployed HandBrake program ID. Null until VITE_HANDBRAKE_PROGRAM_ID is set
 * to a real deployment. Never hardcode a placeholder here.
 */
export const HANDBRAKE_PROGRAM_ID: string | null =
  configured && isAddress(configured) ? configured : null;

/** The cluster the configured program is deployed to. */
export const HANDBRAKE_CLUSTER: ClusterId = "devnet";

export type ProgramStatus = "not-deployed" | "deployed";

export function getProgramStatus(): ProgramStatus {
  return HANDBRAKE_PROGRAM_ID ? "deployed" : "not-deployed";
}
