import type { Router } from "express";
import type { ZodError } from "zod";

import { sendError } from "../httpx/response.js";
import { createRequestSchema } from "./model.js";
import { BookingError, type BookingErrorCode, type BookingService } from "./service.js";

// 409 ไม่ใช่ 400 เพราะข้อมูลถูกต้องแต่สถานการณ์เปลี่ยนไปแล้ว — frontend ต้อง refresh ผังที่นั่งก่อน
const STATUS: Record<BookingErrorCode, [number, string]> = {
  SEAT_TAKEN: [409, "ที่นั่งที่เลือกเพิ่งถูกจองไปแล้ว กรุณาเลือกที่นั่งใหม่"],
  SEAT_NOT_IN_ZONE: [400, "ที่นั่งที่เลือกไม่อยู่ในโซนที่ระบุ"],
  ZONE_MISMATCH: [400, "โซนที่เลือกไม่ได้อยู่ในคอนเสิร์ตนี้"],
};

export function registerBookingRoutes(router: Router, service: BookingService): void {
  router.post("/bookings", async (req, res) => {
    const parsed = createRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      sendError(res, 400, "INVALID_REQUEST", "ข้อมูลการจองไม่ถูกต้อง", issues(parsed.error));
      return;
    }

    const { seatIds } = parsed.data;
    if (new Set(seatIds).size !== seatIds.length) {
      sendError(res, 400, "DUPLICATE_SEAT", "มีที่นั่งซ้ำกันในคำขอจอง");
      return;
    }

    try {
      res.status(201).json({ data: await service.create(parsed.data) });
    } catch (error) {
      if (!(error instanceof BookingError)) {
        throw error;
      }
      const [status, message] = STATUS[error.code];
      sendError(res, status, error.code, message);
    }
  });

  router.get("/bookings/:code", async (req, res) => {
    const booking = await service.getByCode(req.params.code);
    if (!booking) {
      sendError(res, 404, "BOOKING_NOT_FOUND", "ไม่พบรายการจองนี้");
      return;
    }

    res.json({ data: booking });
  });
}

function issues(error: ZodError): Array<{ field: string; message: string }> {
  return error.issues.map((issue) => ({
    field: issue.path.join(".") || "(body)",
    message: issue.message,
  }));
}
