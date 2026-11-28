# Handbrake

**A SOL vault where every withdrawal waits, and a second wallet can pull the brake.**

If your wallet key leaks, an attacker can drain it in one transaction. Handbrake removes that speed advantage. SOL sits in an on-chain vault, every withdrawal waits out a fixed delay, and a separate **guardian** wallet can cancel any pending request before it unlocks. The guardian can never move funds itself.

- **Live app:** https://handbrake26.vercel.app
- **Program (devnet):** [`5gSBKHzpVHRLgAHE8pDTjozPhug27RnNyxAbkZmPAz4`](https://explorer.solana.com/address/5gSBKHzpVHRLgAHE8pDTjozPhug27RnNyxAbkZmPAz4?cluster=devnet)

> **Status:** deployed on Solana devnet, unaudited. Use test SOL only.

## How it works

1. **Create a vault.** The owner picks a guardian wallet and a withdrawal delay (1 hour to 30 days). Both are fixed for the life of the vault.
2. **Deposit.** Anyone can send SOL into the vault.
3. **Request a withdrawal.** The owner names an amount and a destination. Both are locked into the request, and a countdown starts.
4. **Guardian review.** Until the timer ends, the guardian (or the owner) can cancel. If an attacker splits the theft into many requests, the guardian cancels them all in one transaction with **Cancel all**.
5. **Execute.** After the delay, only the owner can execute, and only to the destination recorded in the request.

### Permissions

| Action | Owner | Guardian | Anyone |
|---|:-:|:-:|:-:|
| Deposit SOL | ✓ | ✓ | ✓ |
| Request a withdrawal | ✓ | | |
| Cancel a pending withdrawal | ✓ | ✓ | |
| Execute after the delay | ✓ | | |
| Change the guardian or delay | | | |
| Move SOL immediately | | | |

Pending requests reserve vault balance, so the owner can never request more than the vault holds.

## Features

- **Owner app:** dashboard, vault setup, deposit, withdrawal requests with live countdowns, activity history read from on-chain events.
- **Guardian app:** every vault that names your wallet as guardian, with per-request **Pull the brake** and **Cancel all**.
- **Email alerts:** guardian and owner get an email (via Resend) the moment a withdrawal is requested, with a link to review it.
- **Wallet sign-in:** sign a message (no transaction) to save a display name, default network and private vault labels.
- **Development data:** a toggle that fills every screen with clearly labelled sample data, for exploring without a wallet.

All vault state and authorization live on Solana. Supabase stores only preferences, vault labels and alert settings. It never holds keys or decides anything about funds.

## Tech stack

| Layer | Tools |
|---|---|
| Program | Rust, Anchor, LiteSVM tests |
| Frontend | React 18, TypeScript, Vite, React Router, Tailwind CSS, Radix UI, TanStack Query |
| Solana client | `@solana/kit`, Wallet Standard (Phantom, Solflare, Backpack, …) |
| Backend | Supabase (Postgres with RLS, Web3 auth, Edge Functions, pg_cron), Resend |
| Hosting | Vercel (app), Helius (devnet RPC) |

## Project structure

```
anchor/                     Anchor workspace
  programs/handbrake/src/   Program: instructions, state, errors, events
  programs/handbrake/tests/ LiteSVM integration tests
  idl/handbrake.json        IDL of the deployed program
client/                     React app
  pages/                    Landing page and /app routes
  components/               UI, grouped by feature (vault, transfer, guardian, settings)
  lib/solana/               Program client: adapter interface, on-chain and sample-data adapters,
                            instruction builders, account decoders, transaction sending
  lib/supabase/             Supabase client, wallet sign-in, session
  hooks/                    React Query hooks
supabase/functions/         Edge Functions: guardian-alerts, email-link, email-verify
```

The UI only talks to the `HandbrakeAdapter` interface in `client/lib/solana/adapter.ts`. The on-chain adapter builds Anchor instructions, simulates them, asks the wallet to sign, and confirms. The sample-data adapter implements the same interface in memory.

## Running locally

Requires Node 20+ and pnpm.

```bash
pnpm install
pnpm dev            # http://localhost:8080
```

### Environment variables

| Variable | Required | Purpose |
|---|---|---|
| `VITE_SUPABASE_URL` | for sign-in and alerts | Supabase project URL |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | for sign-in and alerts | Supabase publishable (anon) key |
| `VITE_SOLANA_DEVNET_RPC_URL` | no | Devnet RPC URL. Defaults to the public endpoint, which is rate-limited |
| `VITE_HANDBRAKE_PROGRAM_ID` | no | Overrides the program ID. Defaults to the address in the IDL |

Edge Function secrets (set in Supabase): `RESEND_API_KEY`, `ALERT_FROM_EMAIL`, and optionally `SOLANA_RPC_URL` and `APP_URL`.

## Testing

```bash
pnpm typecheck                     # TypeScript
pnpm test                          # Unit tests

cd anchor && cargo test            # Program tests (LiteSVM)
```

The on-chain integration tests run the full lifecycle, including a split withdrawal cancelled with Cancel all, against a local validator:

```bash
solana-test-validator --reset --bpf-program 5gSBKHzpVHRLgAHE8pDTjozPhug27RnNyxAbkZmPAz4 anchor/target/deploy/handbrake.so
HANDBRAKE_LOCAL_RPC=http://127.0.0.1:8899 HANDBRAKE_PROGRAM_ID=5gSBKHzpVHRLgAHE8pDTjozPhug27RnNyxAbkZmPAz4 pnpm vitest --run onchain
```

## Building and deploying the program

```bash
cd anchor
anchor build
anchor deploy --provider.cluster devnet
```

`anchor build` of this source reproduces the deployed devnet binary byte for byte.

## Security

- **Unaudited.** Do not use with real funds.
- **Upgrade authority** is currently a single developer key. Before mainnet it should move to a multisig, or the program should be made immutable.
- **Fixed settings.** The guardian and delay cannot be changed. A lost guardian key means pending withdrawals can no longer be cancelled by the guardian, but the owner can still cancel and execute.
- **Scope.** The guardian can only cancel. A stolen guardian key cannot move funds; the worst case is cancelled requests.
