import { adminClient, corsHeaders, json } from "../_shared/http.ts";
import { telegramConfigured, tg } from "../_shared/telegram.ts";
import { configChangeAlert, withdrawalAlert, type AlertMessage, type Role } from "./messages.ts";
import { pendingConfigChanges, pendingWithdrawals, vaults } from "./solana.ts";

// Idempotent: safe to call from cron and from clients. Each event alerts each recipient once.

interface Candidate {
  eventKey: string;
  wallets: { wallet: string; role: Role }[];
  build: (role: Role, appUrl: string) => AlertMessage;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (!telegramConfigured()) return json({ error: "telegram_not_configured" }, 503);

  const now = Date.now();
  const [withdrawals, changes] = await Promise.all([pendingWithdrawals(), pendingConfigChanges()]);
  const liveWithdrawals = withdrawals.filter((w) => w.unlocksAt > now);
  const liveChanges = changes.filter((c) => c.effectiveAt > now);
  const vaultMap = await vaults([...new Set([...liveWithdrawals, ...liveChanges].map((x) => x.vault))]);

  const candidates: Candidate[] = [];
  for (const w of liveWithdrawals) {
    const v = vaultMap.get(w.vault);
    if (!v) continue;
    candidates.push({
      eventKey: `wd:${w.address}`,
      wallets: [{ wallet: v.guardian, role: "guardian" }, { wallet: v.owner, role: "owner" }],
      build: (role, appUrl) => withdrawalAlert(w, role, appUrl),
    });
  }
  for (const c of liveChanges) {
    const v = vaultMap.get(c.vault);
    if (!v) continue;
    candidates.push({
      eventKey: `cfg:${c.address}:${c.proposedAt}`,
      wallets: [{ wallet: v.guardian, role: "guardian" }, { wallet: v.owner, role: "owner" }],
      build: (role, appUrl) => configChangeAlert(c, v, role, appUrl),
    });
  }
  if (candidates.length === 0) return json({ checked: 0, sent: 0 });

  const admin = adminClient();
  const walletList = [...new Set(candidates.flatMap((c) => c.wallets.map((w) => w.wallet)))];
  const { data: profiles } = await admin.from("profiles").select("id, wallet_address").in("wallet_address", walletList);
  const userByWallet = new Map((profiles ?? []).map((p) => [p.wallet_address as string, p.id as string]));
  const userIds = [...new Set(userByWallet.values())];
  if (userIds.length === 0) return json({ checked: candidates.length, sent: 0 });

  const { data: channels } = await admin
    .from("alert_channels")
    .select("user_id, telegram_chat_id, app_url, notify_as_owner, notify_as_guardian")
    .in("user_id", userIds);
  const channelByUser = new Map((channels ?? []).map((c) => [c.user_id as string, c]));

  let sent = 0;
  for (const candidate of candidates) {
    for (const { wallet, role } of candidate.wallets) {
      const userId = userByWallet.get(wallet);
      const channel = userId && channelByUser.get(userId);
      if (!channel) continue;
      if (role === "guardian" ? !channel.notify_as_guardian : !channel.notify_as_owner) continue;

      // Claim the delivery first so concurrent runs never double-send.
      const { error: claimError } = await admin
        .from("alert_deliveries")
        .insert({ event_key: candidate.eventKey, user_id: userId });
      if (claimError) continue;

      const msg = candidate.build(role, channel.app_url);
      try {
        await tg("sendMessage", {
          chat_id: channel.telegram_chat_id,
          text: msg.text,
          parse_mode: "HTML",
          link_preview_options: { is_disabled: true },
          reply_markup: { inline_keyboard: [[{ text: msg.button.text, url: msg.button.url }]] },
        });
        sent++;
      } catch (err) {
        console.error(err);
        await admin.from("alert_deliveries").delete().match({ event_key: candidate.eventKey, user_id: userId });
      }
    }
  }
  return json({ checked: candidates.length, sent });
});
