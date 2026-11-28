export const LAMPORTS_PER_SOL = 1_000_000_000n;

export function lamportsToSol(lamports: bigint): number {
  return Number(lamports) / Number(LAMPORTS_PER_SOL);
}

export function solToLamports(sol: number): bigint {
  return BigInt(Math.round(sol * Number(LAMPORTS_PER_SOL)));
}

export function formatSol(lamports: bigint, maxFractionDigits = 4): string {
  return lamportsToSol(lamports).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: maxFractionDigits,
  });
}

export function shortAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}

export function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => n.toString().padStart(2, "0");
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
}

export function describeDelay(seconds: number): string {
  if (seconds % 86400 === 0) return `${seconds / 86400}d`;
  if (seconds % 3600 === 0) return `${seconds / 3600}h`;
  if (seconds % 60 === 0) return `${seconds / 60}m`;
  return `${seconds}s`;
}

export const MIN_DELAY_SECONDS = 60 * 60;
export const MAX_DELAY_SECONDS = 30 * 24 * 60 * 60;

/** Parses a user-entered SOL amount into lamports. Returns null when invalid. */
export function parseSolInput(value: string): bigint | null {
  const v = value.trim();
  if (!/^\d+(\.\d{0,9})?$/.test(v)) return null;
  const [whole, frac = ""] = v.split(".");
  const lamports = BigInt(whole) * LAMPORTS_PER_SOL + BigInt(frac.padEnd(9, "0"));
  return lamports > 0n ? lamports : null;
}

export function lamportsToInput(lamports: bigint): string {
  const whole = lamports / LAMPORTS_PER_SOL;
  const frac = (lamports % LAMPORTS_PER_SOL).toString().padStart(9, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole.toString();
}

export function describeDelayLong(seconds: number): string {
  const hours = seconds / 3600;
  if (hours >= 72 && seconds % 86400 === 0) return `${seconds / 86400} day`;
  if (Number.isInteger(hours)) return `${hours} hour`;
  return `${Math.round(seconds / 60)} minute`;
}

/** Network fee plus rent for one new program account, with headroom. */
export const ACCOUNT_ACTION_LAMPORTS = 5_000_000n;
/** A plain signature fee, with headroom. */
export const SIGN_ONLY_LAMPORTS = 50_000n;
