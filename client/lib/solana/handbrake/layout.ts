import {
  address,
  fixDecoderSize,
  getAddressDecoder,
  getAddressEncoder,
  getBase58Decoder,
  getBytesDecoder,
  getI64Decoder,
  getProgramDerivedAddress,
  getStructDecoder,
  getU64Decoder,
  getU64Encoder,
  getU8Decoder,
  getUtf8Encoder,
  type Address,
} from "@solana/kit";
import idl from "./idl.json";

type IdlEntry = { name: string; discriminator: number[] };

function discriminator(list: IdlEntry[], name: string): Uint8Array {
  const entry = list.find((e) => e.name === name);
  if (!entry) throw new Error(`HandBrake IDL is missing "${name}"`);
  return Uint8Array.from(entry.discriminator);
}

export const IX = {
  createVault: discriminator(idl.instructions, "create_vault"),
  deposit: discriminator(idl.instructions, "deposit"),
  requestWithdrawal: discriminator(idl.instructions, "request_withdrawal"),
  cancelWithdrawal: discriminator(idl.instructions, "cancel_withdrawal"),
  executeWithdrawal: discriminator(idl.instructions, "execute_withdrawal"),
  proposeConfigChange: discriminator(idl.instructions, "propose_config_change"),
  cancelConfigChange: discriminator(idl.instructions, "cancel_config_change"),
  applyConfigChange: discriminator(idl.instructions, "apply_config_change"),
};

export const ACCOUNT = {
  vault: discriminator(idl.accounts, "Vault"),
  withdrawal: discriminator(idl.accounts, "Withdrawal"),
  configChange: discriminator(idl.accounts, "ConfigChange"),
};

export const EVENT = {
  vaultCreated: discriminator(idl.events, "VaultCreated"),
  deposited: discriminator(idl.events, "Deposited"),
  withdrawalRequested: discriminator(idl.events, "WithdrawalRequested"),
  withdrawalCancelled: discriminator(idl.events, "WithdrawalCancelled"),
  withdrawalExecuted: discriminator(idl.events, "WithdrawalExecuted"),
  configChangeProposed: discriminator(idl.events, "ConfigChangeProposed"),
  configChangeCancelled: discriminator(idl.events, "ConfigChangeCancelled"),
  configChangeApplied: discriminator(idl.events, "ConfigChangeApplied"),
};

export const VAULT_SIZE = 8 + 32 + 32 + 8 + 8 + 8 + 8 + 1;
export const WITHDRAWAL_SIZE = 8 + 32 + 8 + 8 + 32 + 8 + 8 + 1 + 8 + 32 + 1;
/** Byte offsets used for getProgramAccounts filters. */
export const VAULT_GUARDIAN_OFFSET = 8 + 32;
export const WITHDRAWAL_VAULT_OFFSET = 8;

const pubkey = getAddressDecoder();
const skipDiscriminator = fixDecoderSize(getBytesDecoder(), 8);

export const vaultDecoder = getStructDecoder([
  ["discriminator", skipDiscriminator],
  ["owner", pubkey],
  ["guardian", pubkey],
  ["delaySeconds", getI64Decoder()],
  ["createdAt", getI64Decoder()],
  ["lockedLamports", getU64Decoder()],
  ["withdrawalCount", getU64Decoder()],
  ["bump", getU8Decoder()],
]);

export const WITHDRAWAL_STATUSES = ["pending", "cancelled", "executed"] as const;

export const withdrawalDecoder = getStructDecoder([
  ["discriminator", skipDiscriminator],
  ["vault", pubkey],
  ["id", getU64Decoder()],
  ["amount", getU64Decoder()],
  ["destination", pubkey],
  ["requestedAt", getI64Decoder()],
  ["unlocksAt", getI64Decoder()],
  ["status", getU8Decoder()],
  ["resolvedAt", getI64Decoder()],
  ["resolvedBy", pubkey],
  ["bump", getU8Decoder()],
]);

export const configChangeDecoder = getStructDecoder([
  ["discriminator", skipDiscriminator],
  ["vault", pubkey],
  ["newGuardian", pubkey],
  ["newDelaySeconds", getI64Decoder()],
  ["proposedAt", getI64Decoder()],
  ["effectiveAt", getI64Decoder()],
  ["bump", getU8Decoder()],
]);

export function hasDiscriminator(data: Uint8Array, disc: Uint8Array) {
  return disc.every((b, i) => data[i] === b);
}

export const toBase58 = (bytes: Uint8Array) => getBase58Decoder().decode(bytes);

const utf8 = getUtf8Encoder();
const addressBytes = getAddressEncoder();

export async function findVaultAddress(programId: string, owner: string) {
  const [pda] = await getProgramDerivedAddress({
    programAddress: address(programId),
    seeds: [utf8.encode("vault"), addressBytes.encode(address(owner))],
  });
  return pda;
}

export async function findConfigChangeAddress(programId: string, vault: Address) {
  const [pda] = await getProgramDerivedAddress({
    programAddress: address(programId),
    seeds: [utf8.encode("config"), addressBytes.encode(vault)],
  });
  return pda;
}

export async function findWithdrawalAddress(
  programId: string,
  vault: Address,
  id: bigint,
) {
  const [pda] = await getProgramDerivedAddress({
    programAddress: address(programId),
    seeds: [utf8.encode("withdrawal"), addressBytes.encode(vault), getU64Encoder().encode(id)],
  });
  return pda;
}
