import type { Router } from "express";
import { z } from "zod";

import { sendError } from "../httpx/response.js";
import type { EventRepository } from "./repository.js";

// guid() ไม่บังคับ version/variant ตาม RFC แบบ uuid() — id ที่อ่านง่ายใน seed จึงผ่านได้เหมือนที่ PostgreSQL รับ
const guid = z.guid();

export function registerEventRoutes(router: Router, repo: EventRepository): void {
  router.get("/events", async (_req, res) => {
    res.json({ data: await repo.list() });
  });

  router.get("/events/:id", async (req, res) => {
    const { id } = req.params;
    if (!guid.safeParse(id).success) {
      sendError(res, 400, "INVALID_ID", "รหัสคอนเสิร์ตไม่ถูกต้อง");
      return;
    }

    const event = await repo.getById(id);
    if (!event) {
      sendError(res, 404, "EVENT_NOT_FOUND", "ไม่พบคอนเสิร์ตที่ต้องการ");
      return;
    }

    res.json({ data: event });
  });

  router.get("/zones/:id/seats", async (req, res) => {
    const zoneId = req.params.id;
    if (!guid.safeParse(zoneId).success) {
      sendError(res, 400, "INVALID_ID", "รหัสโซนไม่ถูกต้อง");
      return;
    }

    if (!(await repo.zoneExists(zoneId))) {
      sendError(res, 404, "ZONE_NOT_FOUND", "ไม่พบโซนที่ต้องการ");
      return;
    }

    res.json({ data: await repo.listSeats(zoneId) });
  });
}
