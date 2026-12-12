import { randomBytes } from "node:crypto";

import type { Db, DbClient } from "../database/pool.js";
import type { BookedSeat, Booking, CreateRequest } from "./model.js";

export type BookingErrorCode = "SEAT_TAKEN" | "SEAT_NOT_IN_ZONE" | "ZONE_MISMATCH";

export class BookingError extends Error {
  constructor(readonly code: BookingErrorCode) {
    super(code);
    this.name = "BookingError";
  }
}

type BookingRow = {
  id: string;
  booking_code: string;
  status: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  total_amount: number;
  created_at: Date;
  event_id: string;
  title: string;
  artist: string;
  venue: string;
  show_at: Date;
};

type SeatRow = {
  id: string;
  zone_name: string;
  row_label: string;
  seat_number: number;
  price: number;
};

export class BookingService {
  constructor(private readonly db: Db) {}

  // create จองที่นั่งทั้งหมดในคำขอเดียวแบบ all-or-nothing และกันที่นั่งซ้ำ 2 ชั้น
  //  1. SELECT ... FOR UPDATE ล็อกแถวที่นั่งไว้ คำขออื่นที่ขอที่นั่งเดียวกันต้องรอจน transaction นี้จบ
  //  2. UNIQUE (seat_id) บน booking_seats เป็นด่านสุดท้ายในระดับ database
  async create(req: CreateRequest): Promise<Booking> {
    const client = await this.db.connect();
    let code: string;

    try {
      await client.query("BEGIN");

      const seats = await lockSeats(client, req);
      const total = seats.reduce((sum, seat) => sum + seat.price, 0);
      code = await uniqueBookingCode(client);

      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO bookings (booking_code, event_id, customer_name, customer_email, customer_phone, total_amount)
         VALUES ($1, $2, $3, $4, $5, $6)
         RETURNING id`,
        [code, req.eventId, req.customerName, req.customerEmail, req.customerPhone, total],
      );

      for (const seat of seats) {
        try {
          await client.query(
            `INSERT INTO booking_seats (booking_id, seat_id, price) VALUES ($1, $2, $3)`,
            [rows[0]!.id, seat.id, seat.price],
          );
        } catch (error) {
          throw isUniqueViolation(error) ? new BookingError("SEAT_TAKEN") : error;
        }
      }

      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }

    return (await this.getByCode(code))!; // เพิ่ง commit ไปจึงต้องเจอเสมอ
  }

  async getByCode(code: string): Promise<Booking | null> {
    const { rows } = await this.db.query<BookingRow>(
      `SELECT b.id, b.booking_code, b.status, b.customer_name, b.customer_email,
              b.customer_phone, b.total_amount, b.created_at,
              e.id AS event_id, e.title, e.artist, e.venue, e.show_at
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.booking_code = $1`,
      [code.trim().toUpperCase()],
    );

    const row = rows[0];
    if (!row) {
      return null;
    }

    const seats = await this.db.query<SeatRow>(
      `SELECT s.id, z.name AS zone_name, s.row_label, s.seat_number, bs.price
       FROM booking_seats bs
       JOIN seats s ON s.id = bs.seat_id
       JOIN zones z ON z.id = s.zone_id
       WHERE bs.booking_id = $1
       ORDER BY s.row_label, s.seat_number`,
      [row.id],
    );

    return {
      id: row.id,
      bookingCode: row.booking_code,
      status: row.status,
      customerName: row.customer_name,
      customerEmail: row.customer_email,
      customerPhone: row.customer_phone,
      totalAmount: row.total_amount,
      createdAt: row.created_at.toISOString(),
      event: {
        id: row.event_id,
        title: row.title,
        artist: row.artist,
        venue: row.venue,
        showAt: row.show_at.toISOString(),
      },
      seats: seats.rows.map(toSeat),
    };
  }
}

// lockSeats ล็อกแถวที่นั่งที่ขอจอง แล้วตรวจว่าอยู่ในโซน/งานที่ถูกต้องและยังว่างอยู่
// ORDER BY s.id ไม่ได้ใส่เพื่อความสวยงาม แต่ให้ทุก transaction ล็อกในลำดับเดียวกัน ไม่งั้นเกิด deadlock
async function lockSeats(client: DbClient, req: CreateRequest): Promise<BookedSeat[]> {
  const { rows } = await client.query<SeatRow & { event_id: string; booked: boolean }>(
    `SELECT s.id, z.name AS zone_name, s.row_label, s.seat_number, z.price,
            z.event_id, bs.seat_id IS NOT NULL AS booked
     FROM seats s
     JOIN zones z ON z.id = s.zone_id
     LEFT JOIN booking_seats bs ON bs.seat_id = s.id
     WHERE s.id = ANY($1::uuid[]) AND s.zone_id = $2
     ORDER BY s.id
     FOR UPDATE OF s`,
    [req.seatIds, req.zoneId],
  );

  for (const row of rows) {
    if (row.event_id !== req.eventId) {
      throw new BookingError("ZONE_MISMATCH");
    }
    if (row.booked) {
      throw new BookingError("SEAT_TAKEN");
    }
  }

  // จำนวนไม่ครบ = มี seat id ที่ไม่มีอยู่จริง หรือไม่ได้อยู่ในโซนที่เลือก
  if (rows.length !== req.seatIds.length) {
    throw new BookingError("SEAT_NOT_IN_ZONE");
  }

  return rows.map(toSeat);
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // ตัด I, O, 0, 1 ที่อ่านสับสนออก

async function uniqueBookingCode(client: DbClient): Promise<string> {
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = randomCode(6);
    const { rows } = await client.query<{ exists: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM bookings WHERE booking_code = $1) AS exists`,
      [code],
    );
    if (!rows[0]?.exists) {
      return code;
    }
  }
  throw new Error("cannot generate unique booking code");
}

function randomCode(length: number): string {
  // 256 หารด้วย 32 ตัวอักษรลงตัว การ mod จึงไม่ทำให้ตัวอักษรบางตัวออกบ่อยกว่าตัวอื่น
  let code = "";
  for (const byte of randomBytes(length)) {
    code += CODE_ALPHABET[byte % CODE_ALPHABET.length];
  }
  return `CNT-${code}`;
}

function toSeat(row: SeatRow): BookedSeat {
  return {
    id: row.id,
    zoneName: row.zone_name,
    rowLabel: row.row_label,
    seatNumber: row.seat_number,
    price: row.price,
  };
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "23505";
}
