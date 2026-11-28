import bs58 from "npm:bs58@6";

const RPC_URL = Deno.env.get("SOLANA_RPC_URL") ?? "https://api.devnet.solana.com";
export const PROGRAM_ID = Deno.env.get("HANDBRAKE_PROGRAM_ID") ?? "5gSBKHzpVHRLgAHE8pDTjozPhug27RnNyxAbkZmPAz4";
export const CLUSTER = Deno.env.get("HANDBRAKE_CLUSTER") ?? "devnet";

// Account discriminators from the program IDL.
const DISC = {
  vault: [211, 8, 232, 43, 2, 152, 117, 119],
  withdrawal: [10, 45, 211, 182, 129, 235, 90, 82],
  configChange: [66, 190, 137, 211, 119, 226, 226, 47],
};
const WITHDRAWAL_SIZE = 146;
const WITHDRAWAL_STATUS_OFFSET = 104;
const CONFIG_CHANGE_SIZE = 97;

async function rpc<T>(method: string, params: unknown[]): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    const res = await fetch(RPC_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
    });
    if (res.status === 429 && attempt < 4) {
      await new Promise((r) => setTimeout(r, 500 * 2 ** attempt));
      continue;
    }
    const json = await res.json();
    if (json.error) throw new Error(`${method}: ${json.error.message}`);
    return json.result as T;
  }
}

const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const pk = (d: Uint8Array, o: number) => bs58.encode(d.subarray(o, o + 32));
const view = (d: Uint8Array) => new DataView(d.buffer, d.byteOffset, d.byteLength);
const u64 = (d: Uint8Array, o: number) => view(d).getBigUint64(o, true);
const i64s = (d: Uint8Array, o: number) => Number(view(d).getBigInt64(o, true)) * 1000;

type ProgramAccount = { pubkey: string; account: { data: [string, string] } };

function programAccounts(disc: number[], size: number, extra: unknown[] = []) {
  return rpc<ProgramAccount[]>("getProgramAccounts", [
    PROGRAM_ID,
    {
      encoding: "base64",
      commitment: "confirmed",
      filters: [{ dataSize: size }, { memcmp: { offset: 0, bytes: bs58.encode(Uint8Array.from(disc)) } }, ...extra],
    },
  ]);
}

export interface PendingWithdrawalInfo {
  address: string;
  vault: string;
  amount: bigint;
  destination: string;
  unlocksAt: number;
}

export async function pendingWithdrawals(): Promise<PendingWithdrawalInfo[]> {
  const accounts = await programAccounts(DISC.withdrawal, WITHDRAWAL_SIZE, [
    { memcmp: { offset: WITHDRAWAL_STATUS_OFFSET, bytes: bs58.encode(Uint8Array.from([0])) } },
  ]);
  return accounts.map(({ pubkey, account }) => {
    const d = b64(account.data[0]);
    return { address: pubkey, vault: pk(d, 8), amount: u64(d, 48), destination: pk(d, 56), unlocksAt: i64s(d, 96) };
  });
}

export interface PendingConfigChangeInfo {
  address: string;
  vault: string;
  newGuardian: string;
  newDelaySeconds: number;
  proposedAt: number;
  effectiveAt: number;
}

export async function pendingConfigChanges(): Promise<PendingConfigChangeInfo[]> {
  const accounts = await programAccounts(DISC.configChange, CONFIG_CHANGE_SIZE);
  return accounts.map(({ pubkey, account }) => {
    const d = b64(account.data[0]);
    return {
      address: pubkey,
      vault: pk(d, 8),
      newGuardian: pk(d, 40),
      newDelaySeconds: Number(view(d).getBigInt64(72, true)),
      proposedAt: i64s(d, 80),
      effectiveAt: i64s(d, 88),
    };
  });
}

export interface VaultInfo {
  owner: string;
  guardian: string;
  delaySeconds: number;
}

export async function vaults(addresses: string[]): Promise<Map<string, VaultInfo>> {
  const out = new Map<string, VaultInfo>();
  for (let i = 0; i < addresses.length; i += 100) {
    const batch = addresses.slice(i, i + 100);
    const { value } = await rpc<{ value: ({ data: [string, string] } | null)[] }>("getMultipleAccounts", [
      batch,
      { encoding: "base64", commitment: "confirmed" },
    ]);
    value.forEach((acc, j) => {
      if (!acc) return;
      const d = b64(acc.data[0]);
      if (!DISC.vault.every((b, k) => d[k] === b)) return;
      out.set(batch[j], { owner: pk(d, 8), guardian: pk(d, 40), delaySeconds: Number(view(d).getBigInt64(72, true)) });
    });
  }
  return out;
}
