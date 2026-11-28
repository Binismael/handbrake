import { readFileSync } from "node:fs";
import {
  AccountRole,
  address,
  appendTransactionMessageInstructions,
  compileTransaction,
  createKeyPairFromBytes,
  createSolanaRpc,
  createTransactionMessage,
  devnet,
  generateKeyPair,
  getAddressFromPublicKey,
  getBase64EncodedWireTransaction,
  getTransactionDecoder,
  getTransactionEncoder,
  getU32Encoder,
  getU64Encoder,
  lamports,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
  signTransaction,
  type Address,
  type Signature,
} from "@solana/kit";
import { beforeAll, describe, expect, it, vi } from "vitest";
import type { HandbrakeAdapter } from "../adapter";
import type { RequestContext } from "../types";

// Local validator (airdrops):
//   HANDBRAKE_TEST_RPC=http://127.0.0.1:8899 HANDBRAKE_PROGRAM_ID=<id> pnpm vitest --run onchain
// Devnet (funds test wallets from a keypair file, uses small amounts):
//   HANDBRAKE_TEST_RPC=https://api.devnet.solana.com HANDBRAKE_PROGRAM_ID=<id> HANDBRAKE_FUNDER=<keypair.json> ...
const RPC = process.env.HANDBRAKE_TEST_RPC;
const PROGRAM_ID = process.env.HANDBRAKE_PROGRAM_ID;
const FUNDER = process.env.HANDBRAKE_FUNDER;
const UNIT = FUNDER ? 10_000_000n : 1_000_000_000n;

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

describe.skipIf(!RPC || !PROGRAM_ID)("on-chain adapter against a live cluster", () => {
  let adapter: HandbrakeAdapter;
  let owner: TestWallet, guardian: TestWallet, outsider: TestWallet;
  const destination = { address: "" as Address };
  const rpc = () => createSolanaRpc(devnet(RPC!));

  async function waitFor(sig: Signature) {
    for (let i = 0; i < 120; i++) {
      const { value } = await rpc().getSignatureStatuses([sig]).send();
      if (value[0]?.err) throw new Error(`funding failed: ${JSON.stringify(value[0].err)}`);
      if (value[0]?.confirmationStatus === "confirmed" || value[0]?.confirmationStatus === "finalized") return;
      await new Promise((r) => setTimeout(r, 500));
    }
    throw new Error("funding not confirmed");
  }

  async function transferFromFunder(recipients: [Address, bigint][]) {
    const keys = await createKeyPairFromBytes(Uint8Array.from(JSON.parse(readFileSync(FUNDER!, "utf8"))));
    const from = await getAddressFromPublicKey(keys.publicKey);
    const { value: latest } = await rpc().getLatestBlockhash().send();
    const ixs = recipients.map(([to, amount]) => ({
      programAddress: address("11111111111111111111111111111111"),
      accounts: [
        { address: from, role: AccountRole.WRITABLE_SIGNER },
        { address: to, role: AccountRole.WRITABLE },
      ],
      data: Uint8Array.from([...getU32Encoder().encode(2), ...getU64Encoder().encode(amount)]),
    }));
    const tx = compileTransaction(
      pipe(
        createTransactionMessage({ version: 0 }),
        (m) => setTransactionMessageFeePayer(from, m),
        (m) => setTransactionMessageLifetimeUsingBlockhash(latest, m),
        (m) => appendTransactionMessageInstructions(ixs, m),
      ),
    );
    const signed = await signTransaction([keys], tx);
    const sig = await rpc().sendTransaction(getBase64EncodedWireTransaction(signed), { encoding: "base64" }).send();
    await waitFor(sig);
  }

  async function fund(wallets: Address[]) {
    if (FUNDER) {
      await transferFromFunder([
        [wallets[0], 6n * UNIT],
        [wallets[1], 1n * UNIT],
        [wallets[2], 1n * UNIT],
      ]);
      return;
    }
    await Promise.all(wallets.map(async (a) => waitFor(await rpc().requestAirdrop(a, lamports(10n * UNIT)).send())));
  }

  beforeAll(async () => {
    vi.stubEnv("VITE_SOLANA_DEVNET_RPC_URL", RPC!);
    vi.stubEnv("VITE_HANDBRAKE_PROGRAM_ID", PROGRAM_ID!);
    vi.resetModules();
    ({ onchainAdapter: adapter } = await import("../onchain-adapter"));
    [owner, guardian, outsider] = await Promise.all([wallet(), wallet(), wallet()]);
    destination.address = (await wallet()).address;
    await fund([owner.address, guardian.address, outsider.address]);
  }, 90_000);

  it("runs the vault lifecycle through the real program", async () => {
    expect(adapter.available).toBe(true);
    const o = ctxFor(owner);
    const dest = destination.address;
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

    await adapter.deposit(o, { vault: vault.address, amountLamports: 3n * UNIT });
    expect((await adapter.getVaultForOwner(o))!.balanceLamports).toBe(3n * UNIT);

    await expect(
      adapter.requestWithdrawal(o, { vault: vault.address, amountLamports: 4n * UNIT, destination: dest }),
    ).rejects.toThrow(/exceeds the vault's available balance/);

    await adapter.requestWithdrawal(o, { vault: vault.address, amountLamports: UNIT, destination: dest });
    await adapter.requestWithdrawal(o, { vault: vault.address, amountLamports: (3n * UNIT) / 2n, destination: dest });
    const pending = await adapter.getPendingWithdrawals(o, vault.address);
    expect(pending).toHaveLength(2);
    expect(pending.every((w) => w.status === "pending" && w.destination === dest)).toBe(true);
    expect(pending[0].unlocksAt - pending[0].requestedAt).toBe(3600_000);
    expect(pending[0].amountLamports).toBe((3n * UNIT) / 2n);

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
    expect(cancelled.amountLamports).toBe(first.amountLamports);
  }, 240_000);

  it("time-locks guardian changes and lets the guardian block them", async () => {
    const o = ctxFor(owner);
    const g = ctxFor(guardian);
    const vault = (await adapter.getVaultForOwner(o))!;
    expect(await adapter.getConfigChange(o, vault.address)).toBeNull();

    await adapter.proposeConfigChange(o, { vault: vault.address, newGuardian: outsider.address, newDelaySeconds: 7200 });
    const change = (await adapter.getConfigChange(g, vault.address))!;
    expect(change.newGuardian).toBe(outsider.address);
    expect(change.newDelaySeconds).toBe(7200);
    expect(change.effectiveAt - change.proposedAt).toBe(3600_000);

    await expect(
      adapter.proposeConfigChange(o, { vault: vault.address, newGuardian: outsider.address, newDelaySeconds: 7200 }),
    ).rejects.toThrow(/already pending/);
    await expect(adapter.applyConfigChange(o, { vault: vault.address })).rejects.toThrow(/waiting period/);

    await adapter.cancelConfigChange(g, { vault: vault.address });
    expect(await adapter.getConfigChange(o, vault.address)).toBeNull();
    expect((await adapter.getVaultForOwner(o))!.guardian).toBe(guardian.address);

    await adapter.proposeConfigChange(o, { vault: vault.address, newGuardian: guardian.address, newDelaySeconds: 7200 });
    await adapter.cancelConfigChange(o, { vault: vault.address });
    expect(await adapter.getConfigChange(o, vault.address)).toBeNull();

    const kinds = (await adapter.getActivity(o, vault.address)).map((a) => a.kind);
    expect(kinds).toEqual(expect.arrayContaining(["config_change_proposed", "config_change_cancelled"]));
  }, 240_000);
});
