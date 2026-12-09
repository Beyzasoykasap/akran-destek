import cors from "cors";
import express from "express";
import { sql } from "./db/client";
import { errorHandler } from "./lib/errors";
import { adminRouter } from "./routes/admin";
import { authRouter } from "./routes/auth";
import { casesRouter } from "./routes/cases";
import { contentRouter } from "./routes/content";
import { followUpsRouter } from "./routes/follow-ups";
import { messagesRouter } from "./routes/messages";
import { parentRouter } from "./routes/parent";
import { pulseRouter } from "./routes/pulse";
import { reportsRouter } from "./routes/reports";
import { schoolRouter } from "./routes/school";
import { statsRouter } from "./routes/stats";

export function createApp() {
  const app = express();

  app.use(cors({ origin: true, credentials: true }));
  app.use(express.json({ limit: "1mb" }));

  app.get("/health", async (_req, res) => {
    try {
      await sql.unsafe("select 1");
      res.json({ ok: true, db: "up" });
    } catch {
      res.status(503).json({ ok: false, db: "down" });
    }
  });

  app.use("/auth", authRouter);
  app.use("/reports", reportsRouter);
  app.use("/cases", casesRouter);
  app.use("/follow-ups", followUpsRouter);
  app.use("/school", schoolRouter);
  app.use("/content", contentRouter);
  app.use("/parent", parentRouter);
  app.use("/messages", messagesRouter);
  app.use("/pulse", pulseRouter);
  app.use("/stats", statsRouter);
  app.use("/admin", adminRouter);

  app.use(errorHandler);
  return app;
}
