import { isAddress } from "@solana/kit";

const configured = import.meta.env.VITE_HANDBRAKE_PROGRAM_ID as
  | string
  | undefined;

/**
 * The HandBrake Anchor program ID. Intentionally null until a real program is deployed
 * and VITE_HANDBRAKE_PROGRAM_ID is set. Never hardcode a placeholder here.
 */
export const HANDBRAKE_PROGRAM_ID: string | null =
  configured && isAddress(configured) ? configured : null;

export type ProgramStatus = "not-deployed" | "configured-awaiting-idl";

export function getProgramStatus(): ProgramStatus {
  return HANDBRAKE_PROGRAM_ID ? "configured-awaiting-idl" : "not-deployed";
}
