import { isAddress } from "@solana/kit";
import type { ClusterId } from "./network";
import idl from "./handbrake/idl.json";

const configured = (import.meta.env.VITE_HANDBRAKE_PROGRAM_ID as string | undefined)?.trim();

/**
 * The deployed Handbrake program ID. VITE_HANDBRAKE_PROGRAM_ID overrides it; otherwise
 * the address recorded in the IDL of the devnet deployment is used.
 */
export const HANDBRAKE_PROGRAM_ID: string | null =
  configured && isAddress(configured) ? configured : isAddress(idl.address) ? idl.address : null;

/** The cluster the configured program is deployed to. */
export const HANDBRAKE_CLUSTER: ClusterId = "devnet";

export type ProgramStatus = "not-deployed" | "deployed";

export function getProgramStatus(): ProgramStatus {
  return HANDBRAKE_PROGRAM_ID ? "deployed" : "not-deployed";
}
