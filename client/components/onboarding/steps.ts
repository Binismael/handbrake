import {
  ArrowDownToLine,
  ArrowUpFromLine,
  Coins,
  Hand,
  ShieldPlus,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type StepId = "connect" | "fund" | "create" | "deposit" | "request" | "brake";

export interface TourTarget {
  selector: string;
  title: string;
  body: string;
  /** Shown when the element is not on screen yet. */
  waitingHint?: string;
  extra?: "faucet";
}

export interface OnboardingStep {
  id: StepId;
  title: string;
  summary: string;
  why: string;
  icon: LucideIcon;
  /** Page the step happens on. Omitted when it works from anywhere. */
  route?: string;
  targets: TourTarget[];
  doneTitle: string;
  doneBody: string;
}

export const MIN_GUIDE_LAMPORTS = 50_000_000n;
export const FAUCET_URL = "https://faucet.solana.com";

export const STEPS: OnboardingStep[] = [
  {
    id: "connect",
    title: "Connect your owner wallet",
    summary: "The wallet whose SOL you want to protect.",
    why: "Handbrake never holds your keys. Your wallet signs every action, and the app reads your vault from Solana.",
    icon: Wallet,
    targets: [
      {
        selector: '[data-tour="wallet"]',
        title: "Click Connect wallet",
        body: "Choose Phantom, Solflare or another Solana wallet and approve the connection. Make sure your wallet is set to Devnet.",
      },
    ],
    doneTitle: "Wallet connected",
    doneBody: "Handbrake can now read your balance and vault from Solana.",
  },
  {
    id: "fund",
    title: "Get free test SOL",
    summary: "Devnet SOL pays for fees and your first deposit.",
    why: "Handbrake runs on Solana devnet, so nothing here costs real money. The faucet sends free test SOL to your wallet.",
    icon: Coins,
    route: "/app",
    targets: [
      {
        selector: '[data-tour="wallet-balance"]',
        title: "Top up your wallet",
        body: "Copy your address, paste it into the Solana faucet and request 1 SOL on devnet. Your balance updates here within about 30 seconds.",
        extra: "faucet",
      },
    ],
    doneTitle: "Test SOL received",
    doneBody: "You have enough to create a vault and make a deposit.",
  },
  {
    id: "create",
    title: "Create your vault",
    summary: "Pick a guardian and a withdrawal delay.",
    why: "The vault holds your SOL on-chain. Both settings are permanent, so a stolen key can never switch them off.",
    icon: ShieldPlus,
    route: "/app/vault",
    targets: [
      {
        selector: "#guardian",
        title: "Paste your guardian's address",
        body: "Use a second wallet you control, such as Account 2 in Phantom or Solflare, or one held by someone you trust. It can cancel withdrawals but never take funds.",
        waitingHint: "The vault form appears once your wallet is connected and has no vault yet.",
      },
      {
        selector: '[data-tour="delay-picker"]',
        title: "Choose a delay",
        body: "Every withdrawal waits this long. For a quick test pick 1 hour. For real savings, 24 hours or more gives your guardian time to react.",
      },
      {
        selector: '[data-tour="create-vault"]',
        title: "Click Create vault",
        body: "Check the summary, then approve in your wallet. It costs a small refundable rent deposit plus a network fee.",
      },
    ],
    doneTitle: "Vault created",
    doneBody: "Your guardian and delay are now locked in on-chain.",
  },
  {
    id: "deposit",
    title: "Deposit SOL",
    summary: "Move SOL into the vault so it's protected.",
    why: "Deposits are instant. From the moment it lands, the SOL can only leave through a delayed withdrawal.",
    icon: ArrowDownToLine,
    route: "/app/deposit",
    targets: [
      {
        selector: "#deposit-amount",
        title: "Enter an amount",
        body: "Start small. 0.1 SOL is plenty for a test. A little is kept back in your wallet for fees.",
        waitingHint: "Create your vault first. The deposit form appears once it exists.",
      },
      {
        selector: '[data-tour="deposit-submit"]',
        title: "Click Review deposit",
        body: "Confirm the amount, then approve the transfer in your wallet.",
      },
    ],
    doneTitle: "SOL protected",
    doneBody: "Now see what happens when someone tries to take it out.",
  },
  {
    id: "request",
    title: "Request a test withdrawal",
    summary: "Watch the delay start. Nothing leaves yet.",
    why: "This is exactly what an attacker with your key would do. The SOL is reserved and a countdown starts. It can't leave before the countdown ends.",
    icon: ArrowUpFromLine,
    route: "/app/withdraw",
    targets: [
      {
        selector: "#withdraw-amount",
        title: "Enter a small amount",
        body: "Try 0.01 SOL. It is reserved in the vault while the request waits.",
        waitingHint: "Deposit SOL first. The withdrawal form appears once the vault has a balance.",
      },
      {
        selector: "#destination",
        title: "Set where it should go",
        body: "Any address works for a test, such as your own wallet. In a real attack this would be the thief's address.",
      },
      {
        selector: '[data-tour="withdraw-submit"]',
        title: "Click Review request",
        body: "Approve in your wallet. The countdown starts on-chain right away.",
      },
    ],
    doneTitle: "Countdown started",
    doneBody: "Your guardian now has until the timer ends to stop it.",
  },
  {
    id: "brake",
    title: "Pull the brake as guardian",
    summary: "Cancel the request from your guardian wallet.",
    why: "This is the moment Handbrake exists for. The guardian stops the withdrawal and the SOL stays in the vault.",
    icon: Hand,
    route: "/app/guardian",
    targets: [
      {
        selector: '[data-tour="wallet"]',
        title: "Switch to your guardian wallet",
        body: "Disconnect here, switch to your guardian account in your wallet, then connect again. Your progress so far is saved.",
      },
      {
        selector: '[data-tour="guardian-cancel"]',
        title: "Click Pull the brake",
        body: "Confirm and approve in your wallet. The request is cancelled and the SOL stays in the vault.",
        waitingHint: "Connect the guardian wallet. The pending request shows up here with a Pull the brake button.",
      },
    ],
    doneTitle: "Brake pulled",
    doneBody: "The withdrawal was stopped and your SOL never left. That's Handbrake working.",
  },
];

export const stepById = (id: StepId) => STEPS.find((s) => s.id === id)!;
