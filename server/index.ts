import "dotenv/config";
import express from "express";
import cors from "cors";
import { handleDemo } from "./routes/demo";
import { proxyRpc } from "../api/rpc";
import { answer, assistantEnabled } from "../api/assistant";

export function createServer() {
  const app = express();

  // Middleware
  app.use(cors());
  app.use(express.json());
  app.use(express.urlencoded({ extended: true }));

  // Example API routes
  app.get("/api/ping", (_req, res) => {
    const ping = process.env.PING_MESSAGE ?? "ping";
    res.json({ message: ping });
  });

  app.get("/api/demo", handleDemo);

  app.post("/api/rpc", async (req, res) => {
    const result = await proxyRpc(req.body);
    res.status(result.status).type("application/json").set("Cache-Control", "no-store").send(result.body);
  });

  app.get("/api/assistant", (_req, res) => {
    res.set("Cache-Control", "no-store").json({ enabled: assistantEnabled() });
  });

  app.post("/api/assistant", async (req, res) => {
    const result = await answer(req.body, req.ip ?? "unknown");
    res.status(result.status).set("Cache-Control", "no-store").json(result.body);
  });

  return app;
}
