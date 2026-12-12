function required(name: string, value: string | undefined) {
  if (!value) {
    throw new Error(`ไม่ได้ตั้งค่า ${name} — ตรวจสอบไฟล์ frontend/.env`);
  }
  return value;
}

const API_URL = required("NEXT_PUBLIC_API_URL", process.env.NEXT_PUBLIC_API_URL);

export type EventSummary = {
  id: string;
  title: string;
  artist: string;
  venue: string;
  description: string;
  posterUrl: string;
  showAt: string;
  minPrice: number;
  maxPrice: number;
  seatsLeft: number;
};

export type Zone = {
  id: string;
  name: string;
  price: number;
  color: string;
  rowCount: number;
  seatsPerRow: number;
  totalSeats: number;
  availableSeats: number;
};

export type EventDetail = EventSummary & { zones: Zone[] };

export type Seat = {
  id: string;
  rowLabel: string;
  seatNumber: number;
  booked: boolean;
};

export type BookedSeat = {
  id: string;
  zoneName: string;
  rowLabel: string;
  seatNumber: number;
  price: number;
};

export type Booking = {
  id: string;
  bookingCode: string;
  status: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  totalAmount: number;
  createdAt: string;
  event: {
    id: string;
    title: string;
    artist: string;
    venue: string;
    showAt: string;
  };
  seats: BookedSeat[];
};

export type CreateBookingPayload = {
  eventId: string;
  zoneId: string;
  seatIds: string[];
  customerName: string;
  customerEmail: string;
  customerPhone: string;
};

export class ApiError extends Error {
  constructor(
    public readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...init,
      headers: { "Content-Type": "application/json", ...init?.headers },
      cache: "no-store",
    });
  } catch {
    throw new ApiError("NETWORK_ERROR", "เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบว่า backend ทำงานอยู่");
  }

  const body = await response.json().catch(() => null);

  if (!response.ok) {
    throw new ApiError(
      body?.error?.code ?? "UNKNOWN_ERROR",
      body?.error?.message ?? "เกิดข้อผิดพลาดที่ไม่คาดคิด",
    );
  }

  return body.data as T;
}

export const api = {
  listEvents: () => request<EventSummary[]>("/api/events"),
  getEvent: (id: string) => request<EventDetail>(`/api/events/${id}`),
  listSeats: (zoneId: string) => request<Seat[]>(`/api/zones/${zoneId}/seats`),
  getBooking: (code: string) => request<Booking>(`/api/bookings/${code}`),
  createBooking: (payload: CreateBookingPayload) =>
    request<Booking>("/api/bookings", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};

export const MAX_SEATS_PER_BOOKING = 8;
