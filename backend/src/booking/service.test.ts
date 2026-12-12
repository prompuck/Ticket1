import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { migrate } from "../database/migrate.js";
import { connect, type Db } from "../database/pool.js";
import type { CreateRequest } from "./model.js";
import { BookingService } from "./service.js";

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL;

// ไม่ตั้ง TEST_DATABASE_URL ก็ skip ไป (เช่นตอนรันใน CI ที่ยังไม่มีฐานข้อมูล)
describe.skipIf(!TEST_DATABASE_URL)("BookingService", () => {
  let db: Db;
  let service: BookingService;

  beforeAll(async () => {
    db = await connect(TEST_DATABASE_URL!);
    await migrate(db);
    service = new BookingService(db);
  });

  afterAll(async () => {
    await db?.end();
  });

  async function freeSeats(count: number) {
    const { rows } = await db.query<{ event_id: string; zone_id: string; seat_id: string }>(
      `SELECT z.event_id, z.id AS zone_id, s.id AS seat_id
       FROM seats s
       JOIN zones z ON z.id = s.zone_id
       LEFT JOIN booking_seats bs ON bs.seat_id = s.id
       WHERE bs.seat_id IS NULL
       ORDER BY z.id, s.row_label, s.seat_number
       LIMIT $1`,
      [count],
    );

    expect(rows, `ต้องมีที่นั่งว่างอย่างน้อย ${count} ที่`).toHaveLength(count);

    return {
      eventId: rows[0]!.event_id,
      zoneId: rows[0]!.zone_id,
      seatIds: rows.map((row) => row.seat_id),
    };
  }

  function request(eventId: string, zoneId: string, seatIds: string[]): CreateRequest {
    return {
      eventId,
      zoneId,
      seatIds,
      customerName: "Test Customer",
      customerEmail: "test@example.com",
      customerPhone: "0812345678",
    };
  }

  it("จองสำเร็จและอ่านกลับด้วยรหัสการจองได้", async () => {
    const { eventId, zoneId, seatIds } = await freeSeats(2);

    const booking = await service.create(request(eventId, zoneId, seatIds));

    expect(booking.seats).toHaveLength(seatIds.length);
    expect(booking.totalAmount).toBe(booking.seats.reduce((sum, seat) => sum + seat.price, 0));
    expect(await service.getByCode(booking.bookingCode)).toMatchObject({ id: booking.id });
  });

  it("ยิงพร้อมกัน 10 คำขอบนที่นั่งชุดเดียวกัน สำเร็จได้แค่รายการเดียว", async () => {
    const { eventId, zoneId, seatIds } = await freeSeats(2);
    const req = request(eventId, zoneId, seatIds);

    const results = await Promise.allSettled(Array.from({ length: 10 }, () => service.create(req)));

    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    for (const result of results.filter((result) => result.status === "rejected")) {
      expect(result.reason).toMatchObject({ code: "SEAT_TAKEN" });
    }
  });

  it("ปฏิเสธที่นั่งที่ไม่ได้อยู่ในโซนที่ระบุ", async () => {
    const { eventId, zoneId, seatIds } = await freeSeats(1);

    const { rows } = await db.query<{ id: string }>(
      `SELECT s.id
       FROM seats s
       LEFT JOIN booking_seats bs ON bs.seat_id = s.id
       WHERE s.zone_id <> $1 AND bs.seat_id IS NULL
       LIMIT 1`,
      [zoneId],
    );

    await expect(
      service.create(request(eventId, zoneId, [...seatIds, rows[0]!.id])),
    ).rejects.toMatchObject({ code: "SEAT_NOT_IN_ZONE" });
  });
});
