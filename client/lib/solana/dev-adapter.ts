import type { HandbrakeAdapter } from "./adapter";
import { solToLamports } from "./format";
import type {
  ActivityItem,
  PendingWithdrawal,
  RequestContext,
  Vault,
} from "./types";

/**
 * DEVELOPMENT ADAPTER — in-memory fixtures for building the interface.
 * Nothing here touches the network. Every record is tagged source: "development".
 */

export const DEV_OWNER = "DEVowner1111111111111111111111111111111111";
export const DEV_GUARDIAN = "DEVguard1an111111111111111111111111111111";
const DEV_VAULT = "DEVvau1t11111111111111111111111111111111111";
const DEV_DELAY_SECONDS = 24 * 60 * 60;

interface DevState {
  vault: Vault;
  withdrawals: PendingWithdrawal[];
  activity: ActivityItem[];
}

let state: DevState | null = null;
let counter = 0;
const nextId = (prefix: string) => `${prefix}-dev-${++counter}`;

function seed(owner: string): DevState {
  const now = Date.now();
  const min = 60_000;
  const hour = 60 * min;
  const vault: Vault = {
    address: DEV_VAULT,
    owner,
    guardian: DEV_GUARDIAN,
    balanceLamports: solToLamports(48.25),
    delaySeconds: DEV_DELAY_SECONDS,
    createdAt: now - 9 * 24 * hour,
    source: "development",
  };
  const withdrawals: PendingWithdrawal[] = [
    {
      id: nextId("wd"),
      vault: DEV_VAULT,
      amountLamports: solToLamports(4.2),
      destination: "7xKpDEVdest1nat1on11111111111111111119fQe",
      requestedAt: now - DEV_DELAY_SECONDS * 1000 + 3 * min,
      unlocksAt: now + 3 * min,
      status: "pending",
      source: "development",
    },
    {
      id: nextId("wd"),
      vault: DEV_VAULT,
      amountLamports: solToLamports(12),
      destination: "9aRwDEVdest1nat1on2222222222222222222kL2m",
      requestedAt: now - 5 * hour,
      unlocksAt: now - 5 * hour + DEV_DELAY_SECONDS * 1000,
      status: "pending",
      source: "development",
    },
  ];
  const activity: ActivityItem[] = [
    {
      id: nextId("act"),
      kind: "withdrawal_requested",
      vault: DEV_VAULT,
      amountLamports: solToLamports(12),
      actor: owner,
      timestamp: now - 5 * hour,
      source: "development",
    },
    {
      id: nextId("act"),
      kind: "withdrawal_cancelled",
      vault: DEV_VAULT,
      amountLamports: solToLamports(31),
      actor: DEV_GUARDIAN,
      timestamp: now - 2 * 24 * hour,
      source: "development",
    },
    {
      id: nextId("act"),
      kind: "deposit",
      vault: DEV_VAULT,
      amountLamports: solToLamports(48.25),
      actor: owner,
      timestamp: now - 8 * 24 * hour,
      source: "development",
    },
    {
      id: nextId("act"),
      kind: "guardian_set",
      vault: DEV_VAULT,
      actor: owner,
      timestamp: now - 9 * 24 * hour,
      source: "development",
    },
  ];
  return { vault, withdrawals, activity };
}

function getState(ctx: RequestContext): DevState {
  const owner = ctx.wallet ?? DEV_OWNER;
  if (!state) state = seed(owner);
  if (state.vault.owner !== owner && ctx.wallet) state.vault.owner = owner;
  return state;
}

const latency = () => new Promise((r) => setTimeout(r, 350));

function log(s: DevState, item: Omit<ActivityItem, "id" | "source" | "vault">) {
  s.activity.unshift({
    ...item,
    id: nextId("act"),
    vault: s.vault.address,
    source: "development",
  });
}

const devResult = (note: string) => ({ source: "development" as const, note });

export const devAdapter: HandbrakeAdapter = {
  kind: "development",
  available: true,

  async getVaultForOwner(ctx) {
    await latency();
    return { ...getState(ctx).vault };
  },
  async getVaultsForGuardian(ctx) {
    await latency();
    return [{ ...getState(ctx).vault }];
  },
  async getPendingWithdrawals(ctx) {
    await latency();
    return getState(ctx).withdrawals.map((w) => ({ ...w }));
  },
  async getActivity(ctx) {
    await latency();
    return getState(ctx).activity.map((a) => ({ ...a }));
  },

  async deposit(ctx, { amountLamports }) {
    await latency();
    const s = getState(ctx);
    s.vault.balanceLamports += amountLamports;
    log(s, {
      kind: "deposit",
      amountLamports,
      actor: ctx.wallet ?? DEV_OWNER,
      timestamp: Date.now(),
    });
    return devResult("Development deposit recorded locally. No SOL moved.");
  },

  async requestWithdrawal(ctx, { amountLamports, destination }) {
    await latency();
    const s = getState(ctx);
    const now = Date.now();
    s.withdrawals.unshift({
      id: nextId("wd"),
      vault: s.vault.address,
      amountLamports,
      destination,
      requestedAt: now,
      unlocksAt: now + s.vault.delaySeconds * 1000,
      status: "pending",
      source: "development",
    });
    log(s, {
      kind: "withdrawal_requested",
      amountLamports,
      actor: ctx.wallet ?? DEV_OWNER,
      timestamp: now,
    });
    return devResult("Development withdrawal request created locally.");
  },

  async cancelWithdrawal(ctx, { withdrawalId }) {
    await latency();
    const s = getState(ctx);
    const w = s.withdrawals.find((x) => x.id === withdrawalId);
    if (!w || w.status !== "pending") throw new Error("Withdrawal is not pending");
    w.status = "cancelled";
    log(s, {
      kind: "withdrawal_cancelled",
      amountLamports: w.amountLamports,
      actor: ctx.wallet ?? DEV_GUARDIAN,
      timestamp: Date.now(),
    });
    return devResult("Development withdrawal cancelled locally.");
  },

  async executeWithdrawal(ctx, { withdrawalId }) {
    await latency();
    const s = getState(ctx);
    const w = s.withdrawals.find((x) => x.id === withdrawalId);
    if (!w || w.status !== "pending") throw new Error("Withdrawal is not pending");
    if (Date.now() < w.unlocksAt) throw new Error("Delay has not elapsed");
    if (w.amountLamports > s.vault.balanceLamports)
      throw new Error("Insufficient vault balance");
    s.vault.balanceLamports -= w.amountLamports;
    w.status = "executed";
    log(s, {
      kind: "withdrawal_executed",
      amountLamports: w.amountLamports,
      actor: ctx.wallet ?? DEV_OWNER,
      timestamp: Date.now(),
    });
    return devResult("Development withdrawal executed locally. No SOL moved.");
  },
};

export function resetDevAdapter() {
  state = null;
}
