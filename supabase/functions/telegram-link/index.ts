import { adminClient, corsHeaders, json } from "../_shared/http.ts";
import { ensureWebhook, telegramConfigured, tg } from "../_shared/telegram.ts";

const CODE_TTL_MS = 15 * 60 * 1000;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!telegramConfigured()) return json({ error: "telegram_not_configured" }, 503);

  const admin = adminClient();
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = await admin.auth.getUser(jwt);
  const user = auth?.user;
  if (!user) return json({ error: "unauthorized" }, 401);

  const body = await req.json().catch(() => ({}));

  if (body.action === "test") {
    const { data: channel } = await admin
      .from("alert_channels")
      .select("telegram_chat_id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (!channel) return json({ error: "not_linked" }, 404);
    await tg("sendMessage", {
      chat_id: channel.telegram_chat_id,
      text: "HandBrake test alert. Withdrawal and settings-change alerts for your vaults will arrive here.",
    });
    return json({ ok: true });
  }

  let appUrl: string;
  try {
    const url = new URL(String(body.appUrl ?? ""));
    if (url.protocol !== "https:") throw new Error();
    appUrl = url.origin;
  } catch {
    return json({ error: "invalid_app_url" }, 400);
  }

  const code = crypto.randomUUID().replaceAll("-", "");
  await admin.from("telegram_link_codes").delete().eq("user_id", user.id);
  const { error } = await admin.from("telegram_link_codes").insert({
    code,
    user_id: user.id,
    app_url: appUrl,
    expires_at: new Date(Date.now() + CODE_TTL_MS).toISOString(),
  });
  if (error) return json({ error: "could_not_create_link" }, 500);

  await ensureWebhook();
  const me = await tg<{ username: string }>("getMe", {});
  return json({ url: `https://t.me/${me.username}?start=${code}`, botUsername: me.username });
});
