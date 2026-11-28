import { beforeEach, describe, expect, it, vi } from "vitest";
import { devAdapter, resetDevAdapter } from "./dev-adapter";
import { lamportsToInput, parseSolInput } from "./format";
import { effectiveStatus } from "./index";
import type { RequestContext } from "./types";

const OWNER = "7xKpQe3wZ9hYbVt4fN2sM8rL6dC1aJ5uG9iH";
const GUARDIAN = "9aRwkL2mP4nB7vX3cZ8qT1yE6hD5gF2jS9oU";
const ctx: RequestContext = { cluster: "devnet", wallet: OWNER };
const SOL = 1_000_000_000n;

describe("parseSolInput", () => {
  it("parses exact lamports without float drift", () => {
    expect(parseSolInput("0.1")).toBe(100_000_000n);
    expect(parseSolInput("4.20")).toBe(4_200_000_000n);
    expect(parseSolInput("0.000000001")).toBe(1n);
  });
  it("rejects invalid, zero and over-precise input", () => {
    for (const v of ["", "abc", "0", "1.0000000001", "-1", "1e3"]) {
      expect(parseSolInput(v)).toBeNull();
    }
  });
  it("round-trips through lamportsToInput", () => {
    expect(lamportsToInput(48_250_000_000n)).toBe("48.25");
    expect(parseSolInput(lamportsToInput(123_456_789n))).toBe(123_456_789n);
  });
});

describe("development adapter: owner, attacker, guardian scenario", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    resetDevAdapter("empty");
  });

  async function setup() {
    await devAdapter.createVault(ctx, { guardian: GUARDIAN, delaySeconds: 3600 });
    const vault = (await devAdapter.getVaultForOwner(ctx))!;
    await devAdapter.deposit(ctx, { vault: vault.address, amountLamports: 10n * SOL });
    return vault;
  }

  it("rejects a guardian equal to the owner", async () => {
    await expect(
      devAdapter.createVault(ctx, { guardian: OWNER, delaySeconds: 3600 }),
    ).rejects.toThrow(/different wallet/);
  });

  it("guardian cancels a malicious withdrawal and funds stay", async () => {
    const vault = await setup();
    await devAdapter.requestWithdrawal(ctx, {
      vault: vault.address,
      amountLamports: 10n * SOL,
      destination: GUARDIAN,
    });
    const [w] = await devAdapter.getPendingWithdrawals(ctx, vault.address);
    await expect(
      devAdapter.executeWithdrawal(ctx, { vault: vault.address, withdrawalId: w.id }),
    ).rejects.toThrow(/Delay has not elapsed/);

    await devAdapter.cancelWithdrawal(ctx, { vault: vault.address, withdrawalId: w.id });
    const after = (await devAdapter.getVaultForOwner(ctx))!;
    expect(after.balanceLamports).toBe(10n * SOL);
    await expect(
      devAdapter.executeWithdrawal(ctx, { vault: vault.address, withdrawalId: w.id }),
    ).rejects.toThrow(/not pending/);
  });

  it("allows execution only after the delay and only once", async () => {
    const vault = await setup();
    await devAdapter.requestWithdrawal(ctx, {
      vault: vault.address,
      amountLamports: 4n * SOL,
      destination: OWNER,
    });
    const [w] = await devAdapter.getPendingWithdrawals(ctx, vault.address);
    vi.setSystemTime(w.unlocksAt + 1);
    expect(effectiveStatus(w, Date.now())).toBe("executable");
    await expect(
      devAdapter.cancelWithdrawal(ctx, { vault: vault.address, withdrawalId: w.id }),
    ).rejects.toThrow(/window has closed/);

    await devAdapter.executeWithdrawal(ctx, { vault: vault.address, withdrawalId: w.id });
    expect((await devAdapter.getVaultForOwner(ctx))!.balanceLamports).toBe(6n * SOL);
    await expect(
      devAdapter.executeWithdrawal(ctx, { vault: vault.address, withdrawalId: w.id }),
    ).rejects.toThrow(/not pending/);
  });

  it("does not allow requests beyond the unlocked balance", async () => {
    const vault = await setup();
    await devAdapter.requestWithdrawal(ctx, {
      vault: vault.address,
      amountLamports: 7n * SOL,
      destination: OWNER,
    });
    await expect(
      devAdapter.requestWithdrawal(ctx, {
        vault: vault.address,
        amountLamports: 4n * SOL,
        destination: OWNER,
      }),
    ).rejects.toThrow(/available balance/);
  });
});
