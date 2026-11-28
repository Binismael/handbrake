import idl from "./idl.json";

const PROGRAM_ERRORS = new Map<number, string>(idl.errors.map((e) => [e.code, e.msg]));

const ANCHOR_ERRORS: Record<number, string> = {
  2001: "This wallet is not the owner of the vault.",
  2006: "This wallet is not the owner of the vault.",
  3007: "Account does not belong to the HandBrake program.",
  3012: "The vault or withdrawal account does not exist.",
};

export class ProgramError extends Error {
  constructor(message: string, readonly logs: readonly string[] = []) {
    super(message);
    this.name = "ProgramError";
  }
}

/** Turns a simulation/transaction error into a sentence a user can act on. */
export function describeTransactionError(
  err: unknown,
  context: { instruction?: string } = {},
): string {
  const json = JSON.stringify(err, (_k, v) => (typeof v === "bigint" ? Number(v) : v));
  if (json.includes("AccountNotFound") || json.includes("InvalidAccountForFee"))
    return "Your wallet has no SOL on this network to pay fees. Fund it with devnet SOL and try again.";
  if (json.includes("InsufficientFundsForFee"))
    return "Your wallet does not have enough SOL to pay the network fee.";
  if (json.includes("InsufficientFundsForRent"))
    return "The destination needs at least ~0.00089 SOL to exist on Solana. Send a larger amount.";

  const custom = /"Custom":(\d+)/.exec(json);
  if (custom) {
    const code = Number(custom[1]);
    const known = PROGRAM_ERRORS.get(code) ?? ANCHOR_ERRORS[code];
    if (known) return known.endsWith(".") ? known : `${known}.`;
    if (code === 0 && context.instruction === "create_vault")
      return "This wallet already owns a vault.";
    if (code === 0 && context.instruction === "propose_config_change")
      return "A settings change is already pending. Cancel or apply it first.";
    if (code === 1) return "Your wallet does not have enough SOL for this.";
    return `The HandBrake program rejected the transaction (code ${code}).`;
  }
  return `The transaction was rejected by the network (${json.slice(0, 80)}).`;
}
