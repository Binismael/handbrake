import { adminClient } from "../_shared/http.ts";
import { tg, webhookSecret } from "../_shared/telegram.ts";

const reply = (chatId: number, text: string) => tg("sendMessage", { chat_id: chatId, text });
const ok = () => new Response("ok");

Deno.serve(async (req) => {
  if (req.headers.get("X-Telegram-Bot-Api-Secret-Token") !== (await webhookSecret())) {
    return new Response("forbidden", { status: 403 });
  }

  const update = await req.json().catch(() => null);
  const msg = update?.message;
  if (!msg?.text || !msg.chat) return ok();
  const chatId: number = msg.chat.id;

  if (msg.chat.type !== "private") {
    await reply(chatId, "HandBrake alerts only work in a private chat with this bot.");
    return ok();
  }

  const admin = adminClient();
  const [command, arg] = String(msg.text).trim().split(/\s+/, 2);

  if (command === "/start" && arg && /^[a-f0-9]{32}$/.test(arg)) {
    const { data: row } = await admin.from("telegram_link_codes").select("*").eq("code", arg).maybeSingle();
    if (!row || new Date(row.expires_at).getTime() < Date.now()) {
      await reply(chatId, "This link has expired. Open Settings in HandBrake and connect Telegram again.");
      return ok();
    }
    const { error } = await admin.from("alert_channels").upsert({
      user_id: row.user_id,
      telegram_chat_id: chatId,
      telegram_username: msg.from?.username ?? null,
      app_url: row.app_url,
      linked_at: new Date().toISOString(),
    });
    await admin.from("telegram_link_codes").delete().eq("code", arg);
    await reply(
      chatId,
      error
        ? "Something went wrong linking this chat. Please try again from HandBrake Settings."
        : "Connected. You'll get a message here whenever a withdrawal or settings change is requested on a vault you own or guard.\n\nSend /stop to turn alerts off.",
    );
    return ok();
  }

  if (command === "/stop") {
    await admin.from("alert_channels").delete().eq("telegram_chat_id", chatId);
    await reply(chatId, "Alerts are off for this chat. Reconnect anytime from HandBrake Settings.");
    return ok();
  }

  await reply(chatId, "This bot sends HandBrake vault alerts. Connect it from Settings in the HandBrake app.");
  return ok();
});
