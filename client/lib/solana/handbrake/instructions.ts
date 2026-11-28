import {
  AccountRole,
  address,
  getAddressEncoder,
  getI64Encoder,
  getU64Encoder,
  type Address,
  type Instruction,
} from "@solana/kit";
import { IX } from "./layout";

const SYSTEM_PROGRAM = address("11111111111111111111111111111111");
const pubkey = getAddressEncoder();
const u64 = getU64Encoder();
const i64 = getI64Encoder();

function concat(...parts: ArrayLike<number>[]) {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let offset = 0;
  for (const p of parts) {
    out.set(p, offset);
    offset += p.length;
  }
  return out;
}

const signerWritable = (a: Address) => ({ address: a, role: AccountRole.WRITABLE_SIGNER });
const signer = (a: Address) => ({ address: a, role: AccountRole.READONLY_SIGNER });
const writable = (a: Address) => ({ address: a, role: AccountRole.WRITABLE });
const readonly = (a: Address) => ({ address: a, role: AccountRole.READONLY });

export function createVaultIx(
  programId: Address,
  accounts: { owner: Address; vault: Address },
  args: { guardian: Address; delaySeconds: number },
): Instruction {
  return {
    programAddress: programId,
    accounts: [signerWritable(accounts.owner), writable(accounts.vault), readonly(SYSTEM_PROGRAM)],
    data: concat(IX.createVault, pubkey.encode(args.guardian), i64.encode(BigInt(args.delaySeconds))),
  };
}

export function depositIx(
  programId: Address,
  accounts: { depositor: Address; vault: Address },
  amount: bigint,
): Instruction {
  return {
    programAddress: programId,
    accounts: [signerWritable(accounts.depositor), writable(accounts.vault), readonly(SYSTEM_PROGRAM)],
    data: concat(IX.deposit, u64.encode(amount)),
  };
}

export function requestWithdrawalIx(
  programId: Address,
  accounts: { owner: Address; vault: Address; withdrawal: Address },
  args: { amount: bigint; destination: Address },
): Instruction {
  return {
    programAddress: programId,
    accounts: [
      signerWritable(accounts.owner),
      writable(accounts.vault),
      writable(accounts.withdrawal),
      readonly(SYSTEM_PROGRAM),
    ],
    data: concat(IX.requestWithdrawal, u64.encode(args.amount), pubkey.encode(args.destination)),
  };
}

export function cancelWithdrawalIx(
  programId: Address,
  accounts: { authority: Address; vault: Address; withdrawal: Address },
): Instruction {
  return {
    programAddress: programId,
    accounts: [signer(accounts.authority), writable(accounts.vault), writable(accounts.withdrawal)],
    data: IX.cancelWithdrawal,
  };
}

export function proposeConfigChangeIx(
  programId: Address,
  accounts: { owner: Address; vault: Address; configChange: Address },
  args: { newGuardian: Address; newDelaySeconds: number },
): Instruction {
  return {
    programAddress: programId,
    accounts: [
      signerWritable(accounts.owner),
      readonly(accounts.vault),
      writable(accounts.configChange),
      readonly(SYSTEM_PROGRAM),
    ],
    data: concat(IX.proposeConfigChange, pubkey.encode(args.newGuardian), i64.encode(BigInt(args.newDelaySeconds))),
  };
}

export function cancelConfigChangeIx(
  programId: Address,
  accounts: { authority: Address; owner: Address; vault: Address; configChange: Address },
): Instruction {
  return {
    programAddress: programId,
    accounts: [signer(accounts.authority), writable(accounts.owner), readonly(accounts.vault), writable(accounts.configChange)],
    data: IX.cancelConfigChange,
  };
}

export function applyConfigChangeIx(
  programId: Address,
  accounts: { owner: Address; vault: Address; configChange: Address },
): Instruction {
  return {
    programAddress: programId,
    accounts: [signerWritable(accounts.owner), writable(accounts.vault), writable(accounts.configChange)],
    data: IX.applyConfigChange,
  };
}

export function executeWithdrawalIx(
  programId: Address,
  accounts: { owner: Address; vault: Address; withdrawal: Address; destination: Address },
): Instruction {
  return {
    programAddress: programId,
    accounts: [
      signer(accounts.owner),
      writable(accounts.vault),
      writable(accounts.withdrawal),
      writable(accounts.destination),
    ],
    data: IX.executeWithdrawal,
  };
}
