import { address, getBase64Encoder, signature as toSignature, type Address } from "@solana/kit";
import { getRpc, type ClusterId } from "../network";
import type { ActivityItem, PendingConfigChange, PendingWithdrawal, Vault } from "../types";
import { decodeEventsFromLogs } from "./events";
import {
  ACCOUNT,
  configChangeDecoder,
  hasDiscriminator,
  toBase58,
  vaultDecoder,
  VAULT_GUARDIAN_OFFSET,
  VAULT_SIZE,
  withdrawalDecoder,
  WITHDRAWAL_SIZE,
  WITHDRAWAL_STATUSES,
  WITHDRAWAL_VAULT_OFFSET,
} from "./layout";

const base64 = getBase64Encoder();
const ACTIVITY_LIMIT = 25;
const TX_FETCH_CONCURRENCY = 4;

type Base64Data = readonly [string, string];
const bytesOf = (data: Base64Data) => new Uint8Array(base64.encode(data[0]));

const rentCache = new Map<ClusterId, bigint>();
async function vaultRentFloor(cluster: ClusterId) {
  let rent = rentCache.get(cluster);
  if (rent === undefined) {
    rent = await getRpc(cluster).getMinimumBalanceForRentExemption(BigInt(VAULT_SIZE)).send();
    rentCache.set(cluster, rent);
  }
  return rent;
}

async function toVault(cluster: ClusterId, vaultAddress: string, lamports: bigint, data: Uint8Array): Promise<Vault> {
  const v = vaultDecoder.decode(data);
  const rent = await vaultRentFloor(cluster);
  return {
    address: vaultAddress,
    owner: v.owner,
    guardian: v.guardian,
    balanceLamports: lamports > rent ? lamports - rent : 0n,
    delaySeconds: Number(v.delaySeconds),
    createdAt: Number(v.createdAt) * 1000,
    source: "chain",
  };
}

export function decodeWithdrawal(withdrawalAddress: string, data: Uint8Array): PendingWithdrawal & { index: bigint } {
  const w = withdrawalDecoder.decode(data);
  return {
    id: withdrawalAddress,
    index: w.id,
    vault: w.vault,
    amountLamports: w.amount,
    destination: w.destination,
    requestedAt: Number(w.requestedAt) * 1000,
    unlocksAt: Number(w.unlocksAt) * 1000,
    status: WITHDRAWAL_STATUSES[w.status] ?? "cancelled",
    source: "chain",
  };
}

export async function fetchRawAccount(cluster: ClusterId, key: Address) {
  const { value } = await getRpc(cluster).getAccountInfo(key, { encoding: "base64", commitment: "confirmed" }).send();
  if (!value) return null;
  return { lamports: value.lamports, data: bytesOf(value.data as Base64Data) };
}

export async function fetchVault(cluster: ClusterId, vaultAddress: Address) {
  const raw = await fetchRawAccount(cluster, vaultAddress);
  if (!raw || !hasDiscriminator(raw.data, ACCOUNT.vault)) return null;
  const vault = await toVault(cluster, vaultAddress, raw.lamports, raw.data);
  return { vault, withdrawalCount: vaultDecoder.decode(raw.data).withdrawalCount };
}

export async function fetchConfigChange(cluster: ClusterId, key: Address): Promise<PendingConfigChange | null> {
  const raw = await fetchRawAccount(cluster, key);
  if (!raw || !hasDiscriminator(raw.data, ACCOUNT.configChange)) return null;
  const c = configChangeDecoder.decode(raw.data);
  return {
    vault: c.vault,
    newGuardian: c.newGuardian,
    newDelaySeconds: Number(c.newDelaySeconds),
    proposedAt: Number(c.proposedAt) * 1000,
    effectiveAt: Number(c.effectiveAt) * 1000,
    source: "chain",
  };
}

export async function fetchWithdrawal(cluster: ClusterId, withdrawalAddress: string) {
  const raw = await fetchRawAccount(cluster, address(withdrawalAddress));
  if (!raw || !hasDiscriminator(raw.data, ACCOUNT.withdrawal)) {
    throw new Error("Withdrawal request not found on-chain.");
  }
  return decodeWithdrawal(withdrawalAddress, raw.data);
}

function programAccounts(cluster: ClusterId, programId: string, disc: Uint8Array, size: number, offset: number, match: string) {
  return getRpc(cluster)
    .getProgramAccounts(address(programId), {
      encoding: "base64",
      commitment: "confirmed",
      filters: [
        { dataSize: BigInt(size) },
        { memcmp: { offset: 0n, bytes: toBase58(disc) as never, encoding: "base58" } },
        { memcmp: { offset: BigInt(offset), bytes: match as never, encoding: "base58" } },
      ],
    })
    .send();
}

export async function fetchVaultsForGuardian(cluster: ClusterId, programId: string, guardian: string) {
  const accounts = await programAccounts(cluster, programId, ACCOUNT.vault, VAULT_SIZE, VAULT_GUARDIAN_OFFSET, guardian);
  return Promise.all(
    accounts.map((a) => toVault(cluster, a.pubkey, a.account.lamports, bytesOf(a.account.data as Base64Data))),
  );
}

export async function fetchWithdrawals(cluster: ClusterId, programId: string, vault: string) {
  const accounts = await programAccounts(
    cluster,
    programId,
    ACCOUNT.withdrawal,
    WITHDRAWAL_SIZE,
    WITHDRAWAL_VAULT_OFFSET,
    vault,
  );
  return accounts
    .map((a) => decodeWithdrawal(a.pubkey, bytesOf(a.account.data as Base64Data)))
    .sort((a, b) => b.requestedAt - a.requestedAt || Number(b.index - a.index))
    .map(({ index: _index, ...w }) => w);
}

export async function fetchActivity(cluster: ClusterId, vault: string): Promise<ActivityItem[]> {
  const rpc = getRpc(cluster);
  const sigs = await rpc
    .getSignaturesForAddress(address(vault), { limit: ACTIVITY_LIMIT, commitment: "confirmed" })
    .send();
  const ok = sigs.filter((s) => !s.err);

  const items: ActivityItem[] = [];
  for (let i = 0; i < ok.length; i += TX_FETCH_CONCURRENCY) {
    const batch = ok.slice(i, i + TX_FETCH_CONCURRENCY);
    const txs = await Promise.all(
      batch.map((s) =>
        rpc
          .getTransaction(toSignature(s.signature), {
            encoding: "json",
            commitment: "confirmed",
            maxSupportedTransactionVersion: 0,
          })
          .send(),
      ),
    );
    txs.forEach((tx, j) => {
      if (!tx?.meta?.logMessages) return;
      const sig = batch[j].signature;
      const feePayer = String(tx.transaction.message.accountKeys[0]);
      decodeEventsFromLogs(tx.meta.logMessages).forEach((e, k) => {
        items.push({
          id: `${sig}:${k}`,
          kind: e.kind,
          vault,
          amountLamports: e.amountLamports,
          actor: e.actor ?? feePayer,
          timestamp: e.timestamp,
          signature: sig,
          source: "chain",
        });
      });
    });
  }
  return items.sort((a, b) => b.timestamp - a.timestamp);
}
