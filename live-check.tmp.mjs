import { chromium } from "playwright";
const b = await chromium.launch();
for (const [w,h] of [[1280,800],[390,844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = [];
  p.on("pageerror", e => errs.push("pageerror " + e.message));
  p.on("console", m => { if (m.type() === "error") errs.push("console " + m.text()); });
  p.on("requestfailed", r => errs.push("reqfail " + r.url()));
  for (const path of ["/", "/app", "/app/vault", "/app/guardian", "/app/settings"]) {
    await p.goto("https://handbrake26.vercel.app" + path, { waitUntil: "networkidle" });
    const text = (await p.locator("body").innerText()).replace(/\s+/g, " ").slice(0, 160);
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    console.log(w, path, overflow ? "OVERFLOW" : "ok", "|", text);
  }
  console.log("errors:", errs.length ? errs : "none");
  await p.close();
}
await b.close();
