import { adminClient, corsHeaders, json, sha256Hex } from "../_shared/http.ts";

// Unauthenticated on purpose: the one-time token emailed to the address is the proof.
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const body = await req.json().catch(() => ({}));
  const token = String(body.token ?? "");
  if (!/^[A-Za-z0-9_-]{40,64}$/.test(token)) return json({ error: "invalid_or_expired" }, 400);

  const admin = adminClient();
  const { data: row } = await admin
    .from("email_verifications")
    .select("user_id, email, expires_at")
    .eq("token_hash", await sha256Hex(token))
    .maybeSingle();
  if (!row || new Date(row.expires_at).getTime() < Date.now()) return json({ error: "invalid_or_expired" }, 400);

  const { error } = await admin
    .from("alert_channels")
    .upsert({ user_id: row.user_id, email: row.email, linked_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) {
    console.error(error);
    return json({ error: "could_not_save" }, 500);
  }
  // Invalidates every other outstanding link for this user, including ones for other addresses.
  await admin.from("email_verifications").delete().eq("user_id", row.user_id);
  return json({ email: row.email });
});
