import cors from "cors";
import express from "express";
import { sql } from "./db/client";
import { errorHandler } from "./lib/errors";

export function createApp() {
  const app = express();

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", async (_req, res) => {
    try {
      await sql`select 1`;
      res.json({ ok: true, db: "up" });
    } catch {
      res.status(503).json({ ok: false, db: "down" });
    }
  });

  // Faz 1: app.use("/auth", authRouter); app.use("/reports", reportsRouter); app.use("/cases", casesRouter);

  app.use(errorHandler);
  return app;
}
