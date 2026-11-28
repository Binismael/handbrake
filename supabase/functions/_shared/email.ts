const API_KEY = Deno.env.get("RESEND_API_KEY") ?? "";
const FROM = Deno.env.get("ALERT_FROM_EMAIL") ?? "";
// Links in emails always point here, never at a client-supplied origin, so emails can't be used for phishing.
export const APP_URL = (Deno.env.get("APP_URL") ?? "https://handbrake26.vercel.app").replace(/\/+$/, "");

export const emailConfigured = () => API_KEY.length > 0 && FROM.length > 0;

export interface EmailContent {
  subject: string;
  heading: string;
  intro?: string;
  rows?: [string, string][];
  note?: string;
  button?: { text: string; url: string };
}

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const FOOTER = `You get these emails because you turned on Handbrake alerts. Manage or turn them off: ${APP_URL}/app/settings`;

function renderHtml(c: EmailContent) {
  const p = (text: string) =>
    `<p style="margin:0 0 16px;font-size:15px;line-height:1.55;color:#2b2926">${escapeHtml(text)}</p>`;
  const rows = c.rows?.length
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;margin:0 0 20px;border:1px solid #e4e0da;border-radius:8px;border-collapse:separate">${c.rows
        .map(
          ([k, v]) =>
            `<tr><td style="padding:10px 14px;font-size:13px;color:#77716a;white-space:nowrap;vertical-align:top">${escapeHtml(k)}</td><td style="padding:10px 14px;font-size:14px;color:#1a1917;font-family:ui-monospace,Menlo,Consolas,monospace;word-break:break-all">${escapeHtml(v)}</td></tr>`,
        )
        .join("")}</table>`
    : "";
  const button = c.button
    ? `<p style="margin:4px 0 24px"><a href="${escapeHtml(c.button.url)}" style="display:inline-block;background:#e5484d;color:#ffffff;text-decoration:none;font-weight:600;font-size:15px;padding:12px 20px;border-radius:8px">${escapeHtml(c.button.text)}</a></p>`
    : "";
  return `<!doctype html><html><body style="margin:0;padding:24px;background:#f5f3ef;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<table role="presentation" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;margin:0 auto;background:#ffffff;border-radius:12px;border:1px solid #e4e0da">
<tr><td style="padding:28px 28px 8px">
<p style="margin:0 0 20px;font-size:13px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#e5484d">Handbrake</p>
<h1 style="margin:0 0 16px;font-size:21px;line-height:1.3;color:#1a1917">${escapeHtml(c.heading)}</h1>
${c.intro ? p(c.intro) : ""}${rows}${c.note ? p(c.note) : ""}${button}
</td></tr>
<tr><td style="padding:16px 28px 24px;border-top:1px solid #efece7;font-size:12px;line-height:1.5;color:#8a847c">${escapeHtml(FOOTER)}</td></tr>
</table></body></html>`;
}

function renderText(c: EmailContent) {
  return [
    c.heading,
    c.intro,
    c.rows?.map(([k, v]) => `${k}: ${v}`).join("\n"),
    c.note,
    c.button && `${c.button.text}: ${c.button.url}`,
    `--\n${FOOTER}`,
  ]
    .filter(Boolean)
    .join("\n\n");
}

export async function sendEmail(to: string, content: EmailContent, idempotencyKey?: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${API_KEY}`,
      "content-type": "application/json",
      ...(idempotencyKey ? { "Idempotency-Key": idempotencyKey } : {}),
    },
    body: JSON.stringify({
      from: FROM,
      to: [to],
      subject: content.subject,
      html: renderHtml(content),
      text: renderText(content),
    }),
  });
  if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`);
}
