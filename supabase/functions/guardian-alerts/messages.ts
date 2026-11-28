import { escapeHtml } from "../_shared/telegram.ts";
import { CLUSTER, type PendingConfigChangeInfo, type PendingWithdrawalInfo, type VaultInfo } from "./solana.ts";

export type Role = "owner" | "guardian";

export interface AlertMessage {
  text: string;
  button: { text: string; url: string };
}

const short = (a: string) => `${a.slice(0, 4)}…${a.slice(-4)}`;
const code = (a: string) => `<code>${escapeHtml(short(a))}</code>`;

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

const network = CLUSTER === "mainnet-beta" ? "" : ` · ${CLUSTER}`;

export function withdrawalAlert(w: PendingWithdrawalInfo, role: Role, appUrl: string): AlertMessage {
  const header = `<b>HandBrake: withdrawal requested${network}</b>`;
  const details = [
    `Vault: ${code(w.vault)}`,
    `Amount: <b>${sol(w.amount)} SOL</b>`,
    `To: ${code(w.destination)}`,
    `Unlocks in: ${timeLeft(w.unlocksAt)}`,
  ].join("\n");
  const advice =
    role === "guardian"
      ? "You are the guardian. If the owner did not make this request, cancel it before it unlocks."
      : "If you did not request this, your wallet key may be compromised. Ask your guardian to cancel it now.";
  return {
    text: `${header}\n\n${details}\n\n${advice}`,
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
): AlertMessage {
  const lines = [`Vault: ${code(c.vault)}`];
  if (c.newGuardian !== vault.guardian) lines.push(`Guardian: ${code(vault.guardian)} → ${code(c.newGuardian)}`);
  if (c.newDelaySeconds !== vault.delaySeconds)
    lines.push(`Delay: ${delayLabel(vault.delaySeconds)} → ${delayLabel(c.newDelaySeconds)}`);
  lines.push(`Takes effect in: ${timeLeft(c.effectiveAt)}`);
  const advice =
    role === "guardian"
      ? "You are the guardian. If the owner did not agree to this, block it before the timer ends."
      : "If you did not propose this, your wallet key may be compromised. Ask your guardian to block it now.";
  return {
    text: `<b>HandBrake: settings change proposed${network}</b>\n\n${lines.join("\n")}\n\n${advice}`,
    button:
      role === "guardian"
        ? { text: "Review and block", url: `${appUrl}/app/guardian` }
        : { text: "View vault", url: `${appUrl}/app/vault` },
  };
}
