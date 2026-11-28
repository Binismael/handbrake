import type { HandbrakeAdapter } from "./adapter";
import { MAX_DELAY_SECONDS, MIN_DELAY_SECONDS, solToLamports } from "./format";
import type {
  ActivityItem,
  PendingConfigChange,
  PendingWithdrawal,
  RequestContext,
  Vault,
} from "./types";

/**
 * DEVELOPMENT ADAPTER — in-memory fixtures for building the interface.
 * Nothing here touches the network. Every record is tagged source: "development".
 * Rules mirror what the real program must enforce so UI states can be exercised.
 */

export const DEV_OWNER = "DEVowner1111111111111111111111111111111111";
export const DEV_GUARDIAN = "DEVguard1an111111111111111111111111111111";
const DEV_VAULT = "DEVvau1t11111111111111111111111111111111111";
const DEV_DELAY_SECONDS = 24 * 60 * 60;

export type DevScenario = "seeded" | "empty";

interface DevState {
  vault: Vault | null;
  withdrawals: PendingWithdrawal[];
  activity: ActivityItem[];
  configChange: PendingConfigChange | null;
}

let scenario: DevScenario = "seeded";
let state: DevState | null = null;
let counter = 0;
const nextId = (prefix: string) => `${prefix}-dev-${++counter}`;

function seed(owner: string): DevState {
  if (scenario === "empty") return { vault: null, withdrawals: [], activity: [], configChange: null };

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
    {
      id: nextId("wd"),
      vault: DEV_VAULT,
      amountLamports: solToLamports(31),
      destination: "5tHqDEVattacker333333333333333333333pX7v",
      requestedAt: now - 2 * 24 * hour - 2 * hour,
      unlocksAt: now - 24 * hour - 2 * hour,
      status: "cancelled",
      source: "development",
    },
  ];
  const activity: ActivityItem[] = [
    { kind: "withdrawal_requested", amountLamports: solToLamports(12), actor: owner, timestamp: now - 5 * hour },
    { kind: "withdrawal_cancelled", amountLamports: solToLamports(31), actor: DEV_GUARDIAN, timestamp: now - 2 * 24 * hour },
    { kind: "withdrawal_requested", amountLamports: solToLamports(31), actor: owner, timestamp: now - 2 * 24 * hour - 2 * hour },
    { kind: "deposit", amountLamports: solToLamports(48.25), actor: owner, timestamp: now - 8 * 24 * hour },
    { kind: "vault_created", actor: owner, timestamp: now - 9 * 24 * hour },
  ].map((a) => ({
    ...(a as Omit<ActivityItem, "id" | "vault" | "source">),
    id: nextId("act"),
    vault: DEV_VAULT,
    source: "development" as const,
  }));
  return { vault, withdrawals, activity, configChange: null };
}

function getState(ctx: RequestContext): DevState {
  const owner = ctx.wallet ?? DEV_OWNER;
  if (!state) state = seed(owner);
  if (state.vault && ctx.wallet && state.vault.owner !== owner) state.vault.owner = owner;
  return state;
}

function requireVault(s: DevState): Vault {
  if (!s.vault) throw new Error("No vault exists yet.");
  return s.vault;
}

function lockedLamports(s: DevState) {
  return s.withdrawals
    .filter((w) => w.status === "pending")
    .reduce((sum, w) => sum + w.amountLamports, 0n);
}

const latency = () => new Promise((r) => setTimeout(r, 350));

function log(s: DevState, item: Omit<ActivityItem, "id" | "source" | "vault">) {
  s.activity.unshift({
    ...item,
    id: nextId("act"),
    vault: requireVault(s).address,
    source: "development",
  });
}

const devResult = (note: string) => ({ source: "development" as const, note });

export const devAdapter: HandbrakeAdapter = {
  kind: "development",
  available: true,

  async getVaultForOwner(ctx) {
    await latency();
    const { vault } = getState(ctx);
    return vault ? { ...vault } : null;
  },
  async getVaultsForGuardian(ctx) {
    await latency();
    const { vault } = getState(ctx);
    return vault ? [{ ...vault }] : [];
  },
  async getPendingWithdrawals(ctx) {
    await latency();
    return getState(ctx).withdrawals.map((w) => ({ ...w }));
  },
  async getActivity(ctx) {
    await latency();
    return getState(ctx).activity.map((a) => ({ ...a }));
  },

  async createVault(ctx, { guardian, delaySeconds }) {
    await latency();
    const s = getState(ctx);
    const owner = ctx.wallet ?? DEV_OWNER;
    if (s.vault) throw new Error("This wallet already owns a vault.");
    if (guardian === owner) throw new Error("Guardian must be a different wallet from the owner.");
    if (delaySeconds < MIN_DELAY_SECONDS || delaySeconds > MAX_DELAY_SECONDS)
      throw new Error("Delay must be between 1 hour and 30 days.");
    s.vault = {
      address: DEV_VAULT,
      owner,
      guardian,
      balanceLamports: 0n,
      delaySeconds,
      createdAt: Date.now(),
      source: "development",
    };
    log(s, { kind: "vault_created", actor: owner, timestamp: Date.now() });
    return devResult("Development vault created locally. Nothing was written to Solana.");
  },

  async deposit(ctx, { amountLamports }) {
    await latency();
    const s = getState(ctx);
    const vault = requireVault(s);
    if (amountLamports <= 0n) throw new Error("Amount must be greater than zero.");
    vault.balanceLamports += amountLamports;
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
    const vault = requireVault(s);
    if (amountLamports <= 0n) throw new Error("Amount must be greater than zero.");
    if (amountLamports > vault.balanceLamports - lockedLamports(s))
      throw new Error("Amount exceeds the vault's available balance.");
    const now = Date.now();
    s.withdrawals.unshift({
      id: nextId("wd"),
      vault: vault.address,
      amountLamports,
      destination,
      requestedAt: now,
      unlocksAt: now + vault.delaySeconds * 1000,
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
    if (!w || w.status !== "pending") throw new Error("Withdrawal is not pending.");
    if (Date.now() >= w.unlocksAt) throw new Error("The cancellation window has closed.");
    w.status = "cancelled";
    log(s, {
      kind: "withdrawal_cancelled",
      amountLamports: w.amountLamports,
      actor: requireVault(s).guardian,
      timestamp: Date.now(),
    });
    return devResult("Development withdrawal cancelled locally.");
  },

  async executeWithdrawal(ctx, { withdrawalId }) {
    await latency();
    const s = getState(ctx);
    const vault = requireVault(s);
    const w = s.withdrawals.find((x) => x.id === withdrawalId);
    if (!w || w.status !== "pending") throw new Error("Withdrawal is not pending.");
    if (Date.now() < w.unlocksAt) throw new Error("Delay has not elapsed.");
    if (w.amountLamports > vault.balanceLamports)
      throw new Error("Insufficient vault balance.");
    vault.balanceLamports -= w.amountLamports;
    w.status = "executed";
    log(s, {
      kind: "withdrawal_executed",
      amountLamports: w.amountLamports,
      actor: ctx.wallet ?? DEV_OWNER,
      timestamp: Date.now(),
    });
    return devResult("Development withdrawal executed locally. No SOL moved.");
  },

  async getConfigChange(ctx) {
    await latency();
    const { configChange } = getState(ctx);
    return configChange ? { ...configChange } : null;
  },

  async proposeConfigChange(ctx, { newGuardian, newDelaySeconds }) {
    await latency();
    const s = getState(ctx);
    const vault = requireVault(s);
    if (s.configChange) throw new Error("A settings change is already pending. Cancel or apply it first.");
    if (newGuardian === vault.owner) throw new Error("Guardian must be a different wallet from the owner.");
    if (newDelaySeconds < MIN_DELAY_SECONDS || newDelaySeconds > MAX_DELAY_SECONDS)
      throw new Error("Delay must be between 1 hour and 30 days.");
    if (newGuardian === vault.guardian && newDelaySeconds === vault.delaySeconds)
      throw new Error("The proposed settings are the same as the current ones.");
    const now = Date.now();
    s.configChange = {
      vault: vault.address,
      newGuardian,
      newDelaySeconds,
      proposedAt: now,
      effectiveAt: now + vault.delaySeconds * 1000,
      source: "development",
    };
    log(s, { kind: "config_change_proposed", actor: vault.owner, timestamp: now });
    return devResult("Development settings change proposed locally.");
  },

  async cancelConfigChange(ctx) {
    await latency();
    const s = getState(ctx);
    if (!s.configChange) throw new Error("No settings change is pending.");
    s.configChange = null;
    log(s, { kind: "config_change_cancelled", actor: ctx.wallet ?? DEV_GUARDIAN, timestamp: Date.now() });
    return devResult("Development settings change cancelled locally.");
  },

  async applyConfigChange(ctx) {
    await latency();
    const s = getState(ctx);
    const vault = requireVault(s);
    const change = s.configChange;
    if (!change) throw new Error("No settings change is pending.");
    if (Date.now() < change.effectiveAt) throw new Error("The settings change is still in its waiting period.");
    vault.guardian = change.newGuardian;
    vault.delaySeconds = change.newDelaySeconds;
    s.configChange = null;
    log(s, { kind: "config_changed", actor: vault.owner, timestamp: Date.now() });
    return devResult("Development settings applied locally.");
  },
};

export function resetDevAdapter(next: DevScenario = scenario) {
  scenario = next;
  state = null;
}

export function getDevScenario() {
  return scenario;
}
