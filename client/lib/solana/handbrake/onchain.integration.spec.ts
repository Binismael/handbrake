import {
  createSolanaRpc,
  devnet,
  generateKeyPair,
  getAddressFromPublicKey,
  getTransactionDecoder,
  getTransactionEncoder,
  lamports,
  signTransaction,
  type Address,
} from "@solana/kit";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { HandbrakeAdapter } from "../adapter";
import type { RequestContext } from "../types";

// Run with a local validator that has the program loaded:
// HANDBRAKE_LOCAL_RPC=http://127.0.0.1:8899 HANDBRAKE_PROGRAM_ID=<id> pnpm vitest --run onchain
const RPC = process.env.HANDBRAKE_LOCAL_RPC;
const PROGRAM_ID = process.env.HANDBRAKE_PROGRAM_ID;

async function wallet() {
  const keys = await generateKeyPair();
  const address = await getAddressFromPublicKey(keys.publicKey);
  return { keys, address };
}

type TestWallet = Awaited<ReturnType<typeof wallet>>;

function ctxFor(w: TestWallet): RequestContext {
  return {
    cluster: "devnet",
    wallet: w.address,
    signer: {
      address: w.address,
      async sign(bytes) {
        const tx = getTransactionDecoder().decode(bytes);
        const signed = await signTransaction([w.keys], tx);
        return { signedTransaction: new Uint8Array(getTransactionEncoder().encode(signed)) };
      },
    },
  };
}

describe.skipIf(!RPC || !PROGRAM_ID)("on-chain adapter against local validator", () => {
  let adapter: HandbrakeAdapter;
  let owner: TestWallet, guardian: TestWallet, outsider: TestWallet;
  const destination = { address: "" as Address };

  async function fund(a: Address) {
    const rpc = createSolanaRpc(devnet(RPC!));
    const sig = await rpc.requestAirdrop(a, lamports(10_000_000_000n)).send();
    for (let i = 0; i < 40; i++) {
      const { value } = await rpc.getSignatureStatuses([sig]).send();
      if (value[0]?.confirmationStatus === "confirmed" || value[0]?.confirmationStatus === "finalized") return;
      await new Promise((r) => setTimeout(r, 250));
    }
    throw new Error("airdrop not confirmed");
  }

  beforeAll(async () => {
    vi.stubEnv("VITE_SOLANA_DEVNET_RPC_URL", RPC!);
    vi.stubEnv("VITE_HANDBRAKE_PROGRAM_ID", PROGRAM_ID!);
    vi.resetModules();
    ({ onchainAdapter: adapter } = await import("../onchain-adapter"));
    [owner, guardian, outsider] = await Promise.all([wallet(), wallet(), wallet()]);
    destination.address = (await wallet()).address;
    await Promise.all([fund(owner.address), fund(guardian.address), fund(outsider.address)]);
  }, 60_000);

  it("runs the vault lifecycle through the real program", async () => {
    expect(adapter.available).toBe(true);
    const o = ctxFor(owner);
    expect(await adapter.getVaultForOwner(o)).toBeNull();

    await expect(adapter.createVault(o, { guardian: owner.address, delaySeconds: 3600 })).rejects.toThrow(
      /different wallet/,
    );
    const created = await adapter.createVault(o, { guardian: guardian.address, delaySeconds: 3600 });
    expect(created.source).toBe("chain");
    await expect(adapter.createVault(o, { guardian: guardian.address, delaySeconds: 3600 })).rejects.toThrow(
      /already owns a vault/,
    );

    const vault = (await adapter.getVaultForOwner(o))!;
    expect(vault.owner).toBe(owner.address);
    expect(vault.guardian).toBe(guardian.address);
    expect(vault.balanceLamports).toBe(0n);

    await adapter.deposit(o, { vault: vault.address, amountLamports: 3_000_000_000n });
    expect((await adapter.getVaultForOwner(o))!.balanceLamports).toBe(3_000_000_000n);

    await expect(
      adapter.requestWithdrawal(o, { vault: vault.address, amountLamports: 4_000_000_000n, destination: destination.address }),
    ).rejects.toThrow(/exceeds the vault's available balance/);

    await adapter.requestWithdrawal(o, { vault: vault.address, amountLamports: 1_000_000_000n, destination: destination.address });
    await adapter.requestWithdrawal(o, { vault: vault.address, amountLamports: 1_500_000_000n, destination: destination.address });
    const pending = await adapter.getPendingWithdrawals(o, vault.address);
    expect(pending).toHaveLength(2);
    expect(pending.every((w) => w.status === "pending" && w.destination === destination.address)).toBe(true);
    expect(pending[0].unlocksAt - pending[0].requestedAt).toBe(3600_000);

    const [first] = pending;
    await expect(adapter.executeWithdrawal(o, { vault: vault.address, withdrawalId: first.id })).rejects.toThrow(
      /delay has not elapsed/,
    );
    await expect(
      adapter.cancelWithdrawal(ctxFor(outsider), { vault: vault.address, withdrawalId: first.id }),
    ).rejects.toThrow(/guardian or owner/);

    const g = ctxFor(guardian);
    const guarded = await adapter.getVaultsForGuardian(g);
    expect(guarded.map((v) => v.address)).toEqual([vault.address]);

    const phases: string[] = [];
    await adapter.cancelWithdrawal({ ...g, onPhase: (p) => phases.push(p) }, { vault: vault.address, withdrawalId: first.id });
    expect(phases).toEqual(["preparing", "awaiting-signature", "submitted"]);
    const after = await adapter.getPendingWithdrawals(o, vault.address);
    expect(after.find((w) => w.id === first.id)!.status).toBe("cancelled");

    const activity = await adapter.getActivity(o, vault.address);
    expect(activity.map((a) => a.kind)).toEqual(
      expect.arrayContaining(["vault_created", "deposit", "withdrawal_requested", "withdrawal_cancelled"]),
    );
    const cancelled = activity.find((a) => a.kind === "withdrawal_cancelled")!;
    expect(cancelled.actor).toBe(guardian.address);
    expect(pending[0].amountLamports).toBe(1_500_000_000n);
    expect(cancelled.amountLamports).toBe(first.amountLamports);
  }, 120_000);

  it("lets the guardian cancel a split withdrawal all at once", async () => {
    const o = ctxFor(owner);
    const g = ctxFor(guardian);
    const vault = (await adapter.getVaultForOwner(o))!;
    // 12 requests forces two transactions (10 cancels per transaction).
    for (let i = 0; i < 12; i++) {
      await adapter.requestWithdrawal(o, { vault: vault.address, amountLamports: 10_000_000n, destination: destination.address });
    }
    const live = (await adapter.getPendingWithdrawals(g, vault.address)).filter((w) => w.status === "pending");
    expect(live.length).toBeGreaterThanOrEqual(12);

    await adapter.cancelWithdrawals(g, { vault: vault.address, withdrawalIds: live.map((w) => w.id) });
    const after = await adapter.getPendingWithdrawals(g, vault.address);
    expect(after.filter((w) => w.status === "pending")).toHaveLength(0);
    expect((await adapter.getVaultForOwner(o))!.balanceLamports).toBe(3_000_000_000n);
  }, 180_000);
});
