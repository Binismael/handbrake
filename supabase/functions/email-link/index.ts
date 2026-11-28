import { adminClient, corsHeaders, json, sha256Hex } from "../_shared/http.ts";
import { APP_URL, emailConfigured, sendEmail } from "../_shared/email.ts";

const TOKEN_TTL_MS = 60 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_PER_HOUR = 5;
const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (!emailConfigured()) return json({ error: "email_not_configured" }, 503);

  const admin = adminClient();
  const jwt = (req.headers.get("Authorization") ?? "").replace(/^Bearer\s+/i, "");
  const { data: auth } = await admin.auth.getUser(jwt);
  const user = auth?.user;
  if (!user) return json({ error: "unauthorized" }, 401);

  const body = await req.json().catch(() => ({}));

  if (body.action === "test") {
    const { data: channel } = await admin.from("alert_channels").select("email").eq("user_id", user.id).maybeSingle();
    if (!channel) return json({ error: "not_linked" }, 404);
    await sendEmail(channel.email, {
      subject: "HandBrake test alert",
      heading: "Your alerts are working",
      intro:
        "This is a test. When a withdrawal or settings change is requested on a vault you own or guard, you'll get an email like this right away, with a link to review it.",
      button: { text: "Open HandBrake", url: `${APP_URL}/app` },
    });
    return json({ ok: true });
  }

  const email = String(body.email ?? "").trim().toLowerCase();
  if (email.length > 254 || !EMAIL_RE.test(email)) return json({ error: "invalid_email" }, 400);

  // Limits how often a signed-in user can make us email an arbitrary address.
  const { data: recent } = await admin
    .from("email_verifications")
    .select("created_at")
    .eq("user_id", user.id)
    .gte("created_at", new Date(Date.now() - 60 * 60 * 1000).toISOString())
    .order("created_at", { ascending: false });
  if (recent?.length) {
    if (recent.length >= MAX_PER_HOUR) return json({ error: "too_many_requests" }, 429);
    if (Date.now() - new Date(recent[0].created_at).getTime() < RESEND_COOLDOWN_MS)
      return json({ error: "resend_cooldown" }, 429);
  }

  const raw = crypto.getRandomValues(new Uint8Array(32));
  const token = btoa(String.fromCharCode(...raw)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const { error } = await admin.from("email_verifications").insert({
    token_hash: await sha256Hex(token),
    user_id: user.id,
    email,
    expires_at: new Date(Date.now() + TOKEN_TTL_MS).toISOString(),
  });
  if (error) return json({ error: "could_not_create_link" }, 500);

  try {
    await sendEmail(email, {
      subject: "Confirm your HandBrake alerts",
      heading: "Confirm your email for vault alerts",
      intro:
        "Someone signed in to HandBrake asked to send withdrawal and settings-change alerts to this address. If that was you, confirm below. The link expires in 1 hour.",
      note: "If you didn't ask for this, ignore this email and nothing will be sent to you.",
      // Token in the fragment so it never reaches server logs; the page asks for a click so link scanners can't confirm.
      button: { text: "Confirm email", url: `${APP_URL}/verify-email#token=${token}` },
    });
  } catch (err) {
    console.error(err);
    return json({ error: "send_failed" }, 502);
  }
  return json({ ok: true });
});
