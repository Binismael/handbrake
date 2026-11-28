import type { EmailContent } from "../_shared/email.ts";
import { CLUSTER, type PendingConfigChangeInfo, type PendingWithdrawalInfo, type VaultInfo } from "./solana.ts";

export type Role = "owner" | "guardian";

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;

function sol(lamports: bigint) {
  const whole = lamports / 1_000_000_000n;
  const frac = (lamports % 1_000_000_000n).toString().padStart(9, "0").replace(/0+$/, "");
  return frac ? `${whole}.${frac}` : whole.toString();
}

function timeLeft(at: number) {
  const mins = Math.max(0, Math.round((at - Date.now()) / 60000));
  const d = Math.floor(mins / 1440);
  const h = Math.floor((mins % 1440) / 60);
  const m = mins % 60;
  const parts = d ? [`${d}d`, `${h}h`] : h ? [`${h}h`, `${m}m`] : [`${m}m`];
  return `${parts.join(" ")} (${new Date(at).toUTCString().replace("GMT", "UTC")})`;
}

function delayLabel(s: number) {
  if (s % 86400 === 0) return `${s / 86400}d`;
  if (s % 3600 === 0) return `${s / 3600}h`;
  return `${Math.round(s / 60)}m`;
}

const network = CLUSTER === "mainnet-beta" ? "" : ` (${CLUSTER})`;

export function withdrawalAlert(w: PendingWithdrawalInfo, role: Role, appUrl: string): EmailContent {
  const amount = `${sol(w.amount)} SOL`;
  return {
    subject:
      role === "guardian"
        ? `Action may be needed: ${amount} withdrawal requested${network}`
        : `Withdrawal requested from your vault: ${amount}${network}`,
    heading: "A withdrawal was requested",
    rows: [
      ["Vault", short(w.vault)],
      ["Amount", amount],
      ["To", w.destination],
      ["Unlocks in", timeLeft(w.unlocksAt)],
    ],
    note:
      role === "guardian"
        ? "You are the guardian. If the owner did not make this request, cancel it before it unlocks."
        : "If you did not request this, your wallet key may be compromised. Ask your guardian to cancel it now.",
    button:
      role === "guardian"
        ? { text: "Review and cancel", url: `${appUrl}/app/guardian` }
        : { text: "View pending withdrawals", url: `${appUrl}/app/pending` },
  };
}

export function configChangeAlert(
  c: PendingConfigChangeInfo,
  vault: VaultInfo,
  role: Role,
  appUrl: string,
): EmailContent {
  const rows: [string, string][] = [["Vault", short(c.vault)]];
  if (c.newGuardian !== vault.guardian) rows.push(["Guardian", `${short(vault.guardian)} → ${c.newGuardian}`]);
  if (c.newDelaySeconds !== vault.delaySeconds)
    rows.push(["Delay", `${delayLabel(vault.delaySeconds)} → ${delayLabel(c.newDelaySeconds)}`]);
  rows.push(["Takes effect in", timeLeft(c.effectiveAt)]);
  return {
    subject:
      role === "guardian"
        ? `Action may be needed: vault settings change proposed${network}`
        : `Settings change proposed on your vault${network}`,
    heading: "A vault settings change was proposed",
    rows,
    note:
      role === "guardian"
        ? "You are the guardian. If the owner did not agree to this, block it before the timer ends."
        : "If you did not propose this, your wallet key may be compromised. Ask your guardian to block it now.",
    button:
      role === "guardian"
        ? { text: "Review and block", url: `${appUrl}/app/guardian` }
        : { text: "View vault", url: `${appUrl}/app/vault` },
  };
}
