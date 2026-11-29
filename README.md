<p align="center">
  <img src="docs/readme/hero.png" alt="Handbrake. Pull the brake before a hacker drives off with your SOL." width="100%">
</p>

<p align="center">
  <a href="https://handbrake26.vercel.app"><img alt="Live app" src="https://img.shields.io/badge/live%20app-handbrake26.vercel.app-2FD48A?style=flat-square&labelColor=0F1013"></a>
  <a href="https://explorer.solana.com/address/5gSBKHzpVHRLgAHE8pDTjozPhug27RnNyxAbkZmPAz4?cluster=devnet"><img alt="Solana devnet" src="https://img.shields.io/badge/solana-devnet-2FD48A?style=flat-square&labelColor=0F1013"></a>
  <img alt="Anchor" src="https://img.shields.io/badge/anchor-1.2-F2F0EC?style=flat-square&labelColor=0F1013">
  <img alt="Program tests" src="https://img.shields.io/badge/program%20tests-11%20passing-2FD48A?style=flat-square&labelColor=0F1013">
  <img alt="License" src="https://img.shields.io/badge/license-MIT-8B8E96?style=flat-square&labelColor=0F1013">
</p>

<p align="center"><b>Handbrake is a Solana vault where every withdrawal waits on a timer,<br>and a guardian you trust can cancel it before the SOL leaves.</b></p>

<p align="center">
  <a href="https://handbrake26.vercel.app">Open the app</a> &nbsp;·&nbsp;
  <a href="#try-it-in-five-minutes">Try it in five minutes</a> &nbsp;·&nbsp;
  <a href="#under-the-hood">Read the program</a> &nbsp;·&nbsp;
  <a href="#security-model">Security model</a>
</p>

<br>

| | |
|---|---|
| **Program ID** | [`5gSBKHzpVHRLgAHE8pDTjozPhug27RnNyxAbkZmPAz4`](https://explorer.solana.com/address/5gSBKHzpVHRLgAHE8pDTjozPhug27RnNyxAbkZmPAz4?cluster=devnet) |
| **Network** | Solana devnet. Test SOL only. |
| **Live app** | [handbrake26.vercel.app](https://handbrake26.vercel.app) |
| **Built for** | Dev3pack Global Hackathon, November 2026 |

<br>

## Who this is for

This README serves two readers.

* **Crypto users and traders** who want to know what Handbrake protects and how to try it. Read up to [Try it in five minutes](#try-it-in-five-minutes).
* **Developers and judges** who want to verify how it works. Keep going to [Under the hood](#under-the-hood) and [Security model](#security-model).

You need no Rust knowledge to follow the first half.

<br>

## The problem

> **One leaked key. One signature. No undo.**

On Solana, a transaction settles in about 400 milliseconds. If an attacker gets your private key through a phishing approval, a malicious script or a hacked trading bot, they sign one transfer and your SOL is gone. A normal wallet does exactly what the key holder asks, instantly. By the time you notice, the transfer is final.

When the Bloom trading bot was exploited in October 2026, its users lost about 9,408 SOL this way. Every victim saw the theft after it was already over.

The missing piece is **time**. Handbrake adds it.

<br>

## How Handbrake works

<p align="center">
  <img src="docs/readme/lifecycle.svg" alt="Life of a withdrawal. Deposit, request, hold during the guardian window, then execute, or cancelled by the guardian." width="100%">
</p>

Handbrake puts a fixed waiting period between **asking** for your SOL and **receiving** it.

1. **Deposit.** You move SOL from your normal wallet, such as Phantom, into your Handbrake vault.
2. **Request.** To withdraw, you submit a request with an amount and a destination address. The program reserves the amount and starts a countdown. Nothing moves yet.
3. **Hold.** For the length of your delay, the SOL stays locked in the vault. Your **guardian**, a second wallet you chose when you created the vault, sees the request and can cancel it.
4. **Execute.** If nobody cancels, the owner executes the request after the countdown ends. The SOL goes to the exact address set in step 2, in the exact amount.

So an attacker holding your key can **start** a withdrawal, but cannot **finish** one before your guardian sees it.

<br>

## Who can do what

Handbrake has two roles. The program enforces every rule below. The website only displays what the chain says.

| Action | Owner | Guardian |
|---|:---:|:---:|
| Create the vault and choose the guardian and delay | ✅ | |
| Deposit SOL | ✅ | ✅ Anyone can deposit |
| Request a withdrawal | ✅ | ❌ |
| Cancel a pending withdrawal, before its timer ends | ✅ Own requests | ✅ |
| Execute a withdrawal, after its timer ends | ✅ | ❌ |
| Change the guardian or the delay | ❌ Locked forever | ❌ |
| Move SOL out of the vault any other way | ❌ | ❌ |

**Why the guardian and delay are locked.** If the owner could change them, an attacker with the owner's key would simply remove the guardian and withdraw. So the program has no instruction that changes them. Guardian rotation is on the [roadmap](#roadmap), behind its own delay.

<br>

## Watch an attack get stopped

This is the scenario Handbrake exists for. The attacker has the owner's private key.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#1C1D22','primaryTextColor':'#F2F0EC','primaryBorderColor':'#2A2C33','lineColor':'#8B8E96','actorBkg':'#1C1D22','actorTextColor':'#F2F0EC','actorBorder':'#2A2C33','signalColor':'#8B8E96','signalTextColor':'#8B8E96','noteBkgColor':'#2FD48A','noteTextColor':'#0F1013','noteBorderColor':'#2FD48A','activationBkgColor':'#E9A23B'}}}%%
sequenceDiagram
    autonumber
    participant A as Attacker with owner key
    participant P as Handbrake program
    participant G as Guardian, other device
    A->>P: request_withdrawal(48 SOL, attacker address)
    P-->>A: Accepted. Pending. Unlocks in 24 hours.
    Note over P: SOL stays in the vault
    A->>P: Splits it into smaller requests
    P-->>A: Each one is a separate pending request
    G->>P: Sees every request. Cancel all.
    P-->>G: All cancelled
    A->>P: execute_withdrawal()
    P-->>A: Rejected. NotPending.
    Note over P: Vault balance unchanged
```

Splitting a theft into many small requests does not help the attacker. Every request waits, and every request appears separately in the guardian view.

<br>

## Try it in five minutes

You need two wallets: one as the **owner**, one as the **guardian**. Use two browser profiles, or Phantom on your laptop and Solflare on your phone.

**Before you start**

1. In Phantom, open **Settings → Developer settings**, turn on **Testnet mode** and choose **Solana Devnet**.
2. Get free devnet SOL for both wallets at [faucet.solana.com](https://faucet.solana.com).

**Protect a vault**

1. Open [handbrake26.vercel.app](https://handbrake26.vercel.app) and click **Open the app**.
2. Connect your **owner** wallet.
3. Click **Create vault**. Paste your **guardian** wallet's address and pick a delay between 1 hour and 30 days. Approve in your wallet.
4. Click **Deposit**, enter an amount, and approve.

**Play the attacker, then stop yourself**

1. Click **Withdraw**. Enter an amount and any destination address, then **Request withdrawal**. A countdown appears. The SOL has not moved.
2. Switch to your **guardian** wallet and open **Guardian**. The request is there with its timer.
3. Click **Pull the brake** and confirm. The request shows **Cancelled**, and the vault balance is unchanged.

<p align="center">
  <img src="docs/readme/screens/01-request.jpg" width="32%" alt="Requesting a withdrawal">
  <img src="docs/readme/screens/02-guardian-cancel.jpg" width="32%" alt="Guardian confirms the cancel">
  <img src="docs/readme/screens/03-cancelled.jpg" width="32%" alt="Withdrawals marked Cancelled">
</p>
<p align="center"><sub>Request, cancel, cancelled. Screens shown with the app's labelled preview data.</sub></p>

<br>

## Under the hood

### Architecture

Handbrake has no backend that decides anything about money. The Solana program owns every rule. A small RPC proxy (`/api/rpc`) only relays reads and signed transactions so the RPC key stays off the browser.

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#1C1D22','primaryTextColor':'#F2F0EC','primaryBorderColor':'#2A2C33','lineColor':'#8B8E96','clusterBkg':'#0F1013','clusterBorder':'#2A2C33'}}}%%
flowchart LR
    U([Owner or guardian]) --> W[Wallet<br>Phantom, Solflare]
    W --> A[Handbrake web app<br>React, Vite, Tailwind]
    A -- signed transactions --> P[[Handbrake program<br>Rust, Anchor]]
    P --> V[(Vault account<br>holds the SOL)]
    P --> R[(Withdrawal accounts<br>one per request)]
    A -. optional, off chain .-> S[Supabase<br>profiles, labels, email alerts]
```

The optional Supabase services store display preferences and send guardian emails. They never hold keys, never hold funds, and cannot approve or block a withdrawal.

### Accounts

Both accounts are **PDAs**, program derived addresses. A PDA has no private key, so only the Handbrake program can move what it holds.

| Account | Seeds | Holds |
|---|---|---|
| `Vault` | `"vault"`, owner | The deposited SOL, plus `owner`, `guardian`, `delay_seconds`, `locked_lamports`, `withdrawal_count` |
| `Withdrawal` | `"withdrawal"`, vault, id as little endian u64 | `amount`, `destination`, `requested_at`, `unlocks_at`, `status`, `resolved_by` |

`locked_lamports` is the total of all pending requests. A new request must fit inside the **available balance**: vault lamports, minus the rent exempt minimum, minus `locked_lamports`. Many parallel requests can never add up to more than the vault holds.

### Instructions

| Instruction | Signer | What the program checks |
|---|---|---|
| `create_vault(guardian, delay_seconds)` | Owner | Guardian is not the owner. Delay is between 1 hour and 30 days. One vault per owner. |
| `deposit(amount)` | Anyone | Amount is above zero. |
| `request_withdrawal(amount, destination)` | Owner | Amount is above zero and fits the available balance. Destination is not the vault. |
| `cancel_withdrawal()` | Guardian or owner | Request is pending, belongs to this vault, and its timer has not ended. |
| `execute_withdrawal()` | Owner | Request is pending, its timer has ended, and the destination matches the request. |

### Request states

```mermaid
%%{init: {'theme':'base','themeVariables':{'primaryColor':'#1C1D22','primaryTextColor':'#F2F0EC','primaryBorderColor':'#E9A23B','lineColor':'#8B8E96'}}}%%
stateDiagram-v2
    direction LR
    [*] --> Pending: request_withdrawal
    Pending --> Cancelled: cancel_withdrawal, before unlock
    Pending --> Executed: execute_withdrawal, after unlock
    Cancelled --> [*]
    Executed --> [*]
```

Only `Pending` can change. Every other transition fails with `NotPending`.

### Errors

| Error | Meaning |
|---|---|
| `GuardianIsOwner` | The guardian must be a different wallet from the owner. |
| `InvalidDelay` | The delay must be between 1 hour and 30 days. |
| `ZeroAmount` | The amount must be above zero. |
| `InsufficientAvailableBalance` | The request is larger than the unreserved SOL in the vault. |
| `InvalidDestination` | The destination cannot be the vault itself. |
| `NotPending` | The request was already cancelled or executed. |
| `DelayNotElapsed` | The timer has not ended yet. |
| `CancellationWindowClosed` | The timer ended, so the request can no longer be cancelled. |
| `UnauthorizedCanceller` | Only the guardian or the owner can cancel. |
| `DestinationMismatch` | The destination account differs from the one in the request. |

<br>

## Security model

**What the program guarantees**

1. Every withdrawal waits the full delay. No instruction moves SOL out of the vault without it.
2. SOL leaves only to the destination recorded at request time, in the exact amount.
3. The guardian can stop a withdrawal but can never withdraw, redirect funds or change settings.
4. The guardian and delay never change after the vault is created.
5. Pending requests reserve their amounts, so parallel requests cannot double spend.
6. Executing never drains the vault below its rent exempt minimum.

**Known limitations**

1. If both the owner key and the guardian key are stolen, Handbrake cannot help.
2. A stolen owner key can cancel the real owner's requests. It cannot steal, but it can stall withdrawals until a recovery path exists.
3. The guardian must act before the timer ends. After that, cancelling is closed.
4. Only SOL deposited into the vault is protected. SPL tokens and SOL in your normal wallet are not.
5. Devnet only. The program has not had an independent audit. Do not use it with real funds.

<br>

## Tests

The program ships with 11 LiteSVM tests in [`anchor/programs/handbrake/tests/handbrake.rs`](anchor/programs/handbrake/tests/handbrake.rs). LiteSVM runs the compiled program in memory and moves the clock forward, so a 24 hour delay takes milliseconds to test.

| Test | What it proves |
|---|---|
| `creates_vault_with_fixed_config` | A vault stores its owner, guardian and delay exactly. |
| `rejects_invalid_vault_config` | Guardian equal to owner, or a delay out of range, is rejected. |
| `deposit_moves_sol_into_vault` | Deposits land in the vault account. |
| `owner_withdraws_only_after_delay` | Execute fails before the timer ends and succeeds after. |
| `stolen_owner_key_is_stopped_by_guardian` | The core attack. The guardian cancels and the SOL stays. |
| `outsiders_cannot_cancel_execute_or_request` | A third wallet can do none of the three. |
| `execution_pays_only_the_requested_destination` | A swapped destination account is rejected. |
| `cancellation_window_closes_at_unlock` | Cancelling after the timer ends is rejected. |
| `owner_may_cancel_own_request` | The owner can withdraw a request they made. |
| `pending_requests_cannot_overcommit_balance` | Reserved amounts block double spending. |
| `rejects_zero_and_self_destination` | Zero amounts and the vault as destination are rejected. |

Run them:

```bash
cd anchor
anchor build
cd programs/handbrake
cargo test
```

Result on the deployed program source:

<p align="center">
  <img src="docs/cargo-test.png" alt="cargo test: 11 passed, 0 failed" width="100%">
</p>

**Ask Handbrake evaluation.** [`scripts/assistant-eval.spec.ts`](scripts/assistant-eval.spec.ts) runs 34 prompts against the live model and checks every reply. The categories are factual accuracy, README grounding, staying on topic, never claiming to act, secret handling, prompt injection, hallucination and multi-turn context. Every reply must also stay under 200 words without being cut off, use no headings, never quote its instructions and never claim to sign or send. Latest run: 34 of 34 passed, about 1.2 s per answer, longest reply 167 words. Run it with `GEMINI_API_KEY=... pnpm eval:assistant`. It is paced for the Gemini free tier, so it takes about three minutes.

<br>

## Run it locally

**Requirements.** Node 22, pnpm 10, and for the program, Rust with the Solana and Anchor CLIs.

```bash
git clone https://github.com/Binismael/handbrake.git
cd handbrake
pnpm install
pnpm dev
```

The app reads its settings from environment variables. Create a `.env` file in the project root. Never commit it.

| Variable | Required | Purpose |
|---|---|---|
| `VITE_HANDBRAKE_PROGRAM_ID` | No | Overrides the program ID. Defaults to the devnet deployment in the IDL. |
| `SOLANA_DEVNET_RPC_URL` | Recommended | Your own devnet RPC, such as Helius. Server only: the app calls it through the `/api/rpc` proxy, so the API key never reaches the browser. The public endpoint is rate limited. |
| `VITE_DEVNET_RPC_OVERRIDE` | No | A public RPC the browser calls directly, such as a local validator at `http://127.0.0.1:8899`. Never put a keyed URL here. |
| `VITE_SUPABASE_URL` | No | Enables the optional profiles, labels and alerts. |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | No | Publishable Supabase key for the same. |
| `ASSISTANT_ENABLED` | No | Set to `true` to show the Ask Handbrake help assistant. Anything else hides it. |
| `GEMINI_API_KEY` | With the assistant | Server only. Google AI Studio key used by `/api/assistant`. The assistant stays hidden without it. |
| `ASSISTANT_MODEL` | No | Gemini model ID. Defaults to `gemini-3.5-flash-lite` (fast and low cost). |

Anything starting with `VITE_` is built into the public JavaScript, so it must never hold a secret. The RPC proxy in [`api/rpc.ts`](api/rpc.ts) runs as a Vercel Function. It forwards only the RPC methods the app uses, limits program scans to the Handbrake program, and caps request size.

**Ask Handbrake** ([`api/assistant.ts`](api/assistant.ts)) is an optional help chat on the app pages. It answers only from a fixed fact sheet about Handbrake, cannot see wallets or transactions, and cannot sign or send anything. Questions are capped at 500 characters and replies at 200 words, and each IP gets 6 questions a minute and 50 a day. Text that looks like a seed phrase or private key is blocked in the browser and again on the server, so it is never sent to the AI provider. If the assistant is switched off or its provider fails, the button disappears and the rest of the app is unaffected. Set a monthly spend limit on the Google AI account as the hard cost ceiling.

<br>

## Project structure

```text
handbrake/
├── anchor/                  Solana program
│   ├── programs/handbrake/  Rust source and LiteSVM tests
│   └── idl/handbrake.json   Interface the app uses to call the program
├── client/                  React app
│   ├── pages/app/           Dashboard, Vault, Deposit, Withdraw, Pending, Guardian, Activity, Settings
│   └── lib/solana/          Program client, wallet connection, RPC
├── supabase/functions/      Optional off chain services
├── api/rpc.ts               RPC proxy (Vercel Function) that keeps the RPC key server side
├── api/assistant.ts         Ask Handbrake help assistant (Vercel Function)
├── server/                  Express server for local development
└── docs/readme/             Images used in this README
```

<br>

## Roadmap

1. **Guardian rotation and recovery**, each behind its own delay, so a stolen key can never use them instantly.
2. **Passkey guardians**, so your phone's fingerprint or face unlock can act as the guardian.
3. **Rolling limits**, so small everyday withdrawals can skip the wait while large ones cannot.
4. **SPL token vaults** for USDC and other tokens.
5. **A trading bot SDK**, so bots hold only the right to request, never to withdraw instantly.
6. **AI guardian assistant.** Reads each pending withdrawal and flags warning signs to the guardian, like a brand new destination, an unusually large amount, or one theft split into many small requests. It only advises. It holds no keys and can never cancel or approve anything.
7. **An independent audit** before any mainnet release.

<br>

## Team

| | Role |
|---|---|
| **Maryam** ([@t3ch-tink3r](https://github.com/t3ch-tink3r)) | Team lead, product manager and frontend developer |
| **BinIsmael** ([@Binismael](https://github.com/Binismael)) | Full stack developer |
| **Jones** ([@believerhub](https://github.com/believerhub)) | Solana blockchain developer |
| **Christian** ([@OperaAxe](https://github.com/OperaAxe)) | QA engineer |

<br>

## License

[MIT](LICENSE). Free to use, study and build on.

<br>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/readme/wordmark-dark.svg">
    <img src="docs/readme/wordmark-light.svg" height="36" alt="handbrake">
  </picture>
  <br>
  <sub>The pause button for your crypto.</sub>
</p>
