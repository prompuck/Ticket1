import { z } from "zod";

export const MAX_SEATS_PER_BOOKING = 8;

// ตรวจ payload ที่ขอบของระบบครั้งเดียว แล้ว infer type ออกมาจาก schema เดียวกัน
// กติกากับ type จึงเป็นของชิ้นเดียวกัน และ service ไม่ต้องเช็กซ้ำ
export const createRequestSchema = z.object({
  eventId: z.guid(),
  zoneId: z.guid(),
  seatIds: z.array(z.guid()).min(1).max(MAX_SEATS_PER_BOOKING),
  customerName: z.string().trim().min(2).max(100),
  customerEmail: z.string().trim().pipe(z.email()),
  customerPhone: z.string().trim().regex(/^\d{10}$/, "ต้องเป็นตัวเลข 10 หลัก"),
});

export type CreateRequest = z.infer<typeof createRequestSchema>;

export type Booking = {
  id: string;
  bookingCode: string;
  status: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalAmount: number;
  createdAt: string;
  event: BookedEvent;
  seats: BookedSeat[];
};

export type BookedEvent = {
  id: string;
  title: string;
  artist: string;
  venue: string;
  showAt: string;
};

export type BookedSeat = {
  id: string;
  zoneName: string;
  rowLabel: string;
  seatNumber: number;
  price: number;
};
