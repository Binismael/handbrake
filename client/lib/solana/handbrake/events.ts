import {
  getAddressDecoder,
  getBase64Encoder,
  getI64Decoder,
  getStructDecoder,
  getU64Decoder,
} from "@solana/kit";
import type { ActivityKind } from "../types";
import { EVENT, hasDiscriminator } from "./layout";

export interface DecodedEvent {
  kind: ActivityKind;
  amountLamports?: bigint;
  /** Wallet named in the event, when the event records one. */
  actor?: string;
  timestamp: number;
}

const pk = getAddressDecoder();
const u64 = getU64Decoder();
const i64 = getI64Decoder();

const decoders = [
  {
    disc: EVENT.vaultCreated,
    decoder: getStructDecoder([["vault", pk], ["owner", pk], ["guardian", pk], ["delay", i64], ["timestamp", i64]]),
    map: (e: any): DecodedEvent => ({ kind: "vault_created", actor: e.owner, timestamp: Number(e.timestamp) * 1000 }),
  },
  {
    disc: EVENT.deposited,
    decoder: getStructDecoder([["vault", pk], ["depositor", pk], ["amount", u64], ["timestamp", i64]]),
    map: (e: any): DecodedEvent => ({
      kind: "deposit",
      amountLamports: e.amount,
      actor: e.depositor,
      timestamp: Number(e.timestamp) * 1000,
    }),
  },
  {
    disc: EVENT.withdrawalRequested,
    decoder: getStructDecoder([
      ["vault", pk],
      ["withdrawal", pk],
      ["id", u64],
      ["amount", u64],
      ["destination", pk],
      ["unlocksAt", i64],
      ["timestamp", i64],
    ]),
    map: (e: any): DecodedEvent => ({
      kind: "withdrawal_requested",
      amountLamports: e.amount,
      timestamp: Number(e.timestamp) * 1000,
    }),
  },
  {
    disc: EVENT.withdrawalCancelled,
    decoder: getStructDecoder([
      ["vault", pk],
      ["withdrawal", pk],
      ["id", u64],
      ["amount", u64],
      ["cancelledBy", pk],
      ["timestamp", i64],
    ]),
    map: (e: any): DecodedEvent => ({
      kind: "withdrawal_cancelled",
      amountLamports: e.amount,
      actor: e.cancelledBy,
      timestamp: Number(e.timestamp) * 1000,
    }),
  },
  {
    disc: EVENT.withdrawalExecuted,
    decoder: getStructDecoder([
      ["vault", pk],
      ["withdrawal", pk],
      ["id", u64],
      ["amount", u64],
      ["destination", pk],
      ["timestamp", i64],
    ]),
    map: (e: any): DecodedEvent => ({
      kind: "withdrawal_executed",
      amountLamports: e.amount,
      timestamp: Number(e.timestamp) * 1000,
    }),
  },
  {
    disc: EVENT.configChangeProposed,
    decoder: getStructDecoder([["vault", pk], ["newGuardian", pk], ["newDelay", i64], ["effectiveAt", i64], ["timestamp", i64]]),
    map: (e: any): DecodedEvent => ({ kind: "config_change_proposed", timestamp: Number(e.timestamp) * 1000 }),
  },
  {
    disc: EVENT.configChangeCancelled,
    decoder: getStructDecoder([["vault", pk], ["cancelledBy", pk], ["timestamp", i64]]),
    map: (e: any): DecodedEvent => ({
      kind: "config_change_cancelled",
      actor: e.cancelledBy,
      timestamp: Number(e.timestamp) * 1000,
    }),
  },
  {
    disc: EVENT.configChangeApplied,
    decoder: getStructDecoder([
      ["vault", pk],
      ["oldGuardian", pk],
      ["newGuardian", pk],
      ["oldDelay", i64],
      ["newDelay", i64],
      ["timestamp", i64],
    ]),
    map: (e: any): DecodedEvent => ({ kind: "config_changed", timestamp: Number(e.timestamp) * 1000 }),
  },
];

const PROGRAM_DATA = "Program data: ";
const base64 = getBase64Encoder();

/** Anchor `emit!` writes each event as a base64 "Program data:" log line. */
export function decodeEventsFromLogs(logs: readonly string[]): DecodedEvent[] {
  const events: DecodedEvent[] = [];
  for (const line of logs) {
    if (!line.startsWith(PROGRAM_DATA)) continue;
    let bytes: Uint8Array;
    try {
      bytes = new Uint8Array(base64.encode(line.slice(PROGRAM_DATA.length)));
    } catch {
      continue;
    }
    const match = decoders.find((d) => hasDiscriminator(bytes, d.disc));
    if (!match) continue;
    events.push(match.map(match.decoder.decode(bytes.subarray(8))));
  }
  return events;
}
