import express from "express";
import type { ErrorRequestHandler } from "express";

import { registerBookingRoutes } from "../booking/handler.js";
import { BookingService } from "../booking/service.js";
import type { Db } from "../database/pool.js";
import { registerEventRoutes } from "../event/handler.js";
import { EventRepository } from "../event/repository.js";
import { sendError } from "../httpx/response.js";
import { cors } from "./cors.js";
import { logger } from "./logger.js";

// createApp ประกอบ dependency ทั้งหมดเข้าด้วยกัน: pool -> repository/service -> handler -> route
export function createApp(db: Db, corsOrigin: string): express.Express {
  const app = express();
  app.disable("x-powered-by");

  app.use(logger());
  app.use(cors(corsOrigin));
  app.use(express.json());

  app.get("/health", async (_req, res) => {
    try {
      await db.query("SELECT 1");
      res.json({ status: "ok" });
    } catch {
      res.status(503).json({ status: "down" });
    }
  });

  const api = express.Router();
  registerEventRoutes(api, new EventRepository(db));
  registerBookingRoutes(api, new BookingService(db));
  app.use("/api", api);

  app.use((_req, res) => sendError(res, 404, "NOT_FOUND", "ไม่พบ endpoint ที่เรียก"));
  app.use(errorHandler);

  return app;
}

// ตาข่ายรองสุดท้าย — handler ที่ throw หรือ body ที่ parse ไม่ผ่านจะมาจบที่นี่
const errorHandler: ErrorRequestHandler = (err, _req, res, next) => {
  if (res.headersSent) {
    next(err);
    return;
  }

  if (err instanceof SyntaxError) {
    sendError(res, 400, "INVALID_REQUEST", "รูปแบบ JSON ไม่ถูกต้อง");
    return;
  }

  console.error("unhandled error:", err);
  sendError(res, 500, "INTERNAL_ERROR", "เกิดข้อผิดพลาดภายในระบบ");
};
