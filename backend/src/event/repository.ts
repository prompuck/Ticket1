import type { Db } from "../database/pool.js";
import type { Event, EventDetail, Seat, Zone } from "./model.js";

const EVENT_COLUMNS = `
  e.id, e.title, e.artist, e.venue, e.description, e.poster_url, e.show_at,
  COALESCE(MIN(z.price), 0) AS min_price,
  COALESCE(MAX(z.price), 0) AS max_price,
  COUNT(s.id) FILTER (WHERE bs.seat_id IS NULL) AS seats_left`;

const EVENT_JOINS = `
  FROM events e
  LEFT JOIN zones z ON z.event_id = e.id
  LEFT JOIN seats s ON s.zone_id = z.id
  LEFT JOIN booking_seats bs ON bs.seat_id = s.id`;

type EventRow = {
  id: string;
  title: string;
  artist: string;
  venue: string;
  description: string;
  poster_url: string;
  show_at: Date;
  min_price: number;
  max_price: number;
  seats_left: number;
};

export class EventRepository {
  constructor(private readonly db: Db) {}

  async list(): Promise<Event[]> {
    const { rows } = await this.db.query<EventRow>(`
      SELECT ${EVENT_COLUMNS} ${EVENT_JOINS}
      GROUP BY e.id
      ORDER BY e.show_at`);

    return rows.map(toEvent);
  }

  async getById(id: string): Promise<EventDetail | null> {
    const { rows } = await this.db.query<EventRow>(
      `SELECT ${EVENT_COLUMNS} ${EVENT_JOINS}
       WHERE e.id = $1
       GROUP BY e.id`,
      [id],
    );

    const row = rows[0];
    return row ? { ...toEvent(row), zones: await this.listZones(id) } : null;
  }

  private async listZones(eventId: string): Promise<Zone[]> {
    const { rows } = await this.db.query<{
      id: string;
      name: string;
      price: number;
      color: string;
      row_count: number;
      seats_per_row: number;
      total_seats: number;
      available_seats: number;
    }>(
      `SELECT z.id, z.name, z.price, z.color, z.row_count, z.seats_per_row,
              COUNT(s.id) AS total_seats,
              COUNT(s.id) FILTER (WHERE bs.seat_id IS NULL) AS available_seats
       FROM zones z
       LEFT JOIN seats s ON s.zone_id = z.id
       LEFT JOIN booking_seats bs ON bs.seat_id = s.id
       WHERE z.event_id = $1
       GROUP BY z.id
       ORDER BY z.sort_order, z.price DESC`,
      [eventId],
    );

    return rows.map((row) => ({
      id: row.id,
      name: row.name,
      price: row.price,
      color: row.color,
      rowCount: row.row_count,
      seatsPerRow: row.seats_per_row,
      totalSeats: row.total_seats,
      availableSeats: row.available_seats,
    }));
  }

  async listSeats(zoneId: string): Promise<Seat[]> {
    const { rows } = await this.db.query<{
      id: string;
      row_label: string;
      seat_number: number;
      booked: boolean;
    }>(
      `SELECT s.id, s.row_label, s.seat_number, bs.seat_id IS NOT NULL AS booked
       FROM seats s
       LEFT JOIN booking_seats bs ON bs.seat_id = s.id
       WHERE s.zone_id = $1
       ORDER BY s.row_label, s.seat_number`,
      [zoneId],
    );

    return rows.map((row) => ({
      id: row.id,
      rowLabel: row.row_label,
      seatNumber: row.seat_number,
      booked: row.booked,
    }));
  }

  async zoneExists(zoneId: string): Promise<boolean> {
    const { rows } = await this.db.query<{ exists: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM zones WHERE id = $1) AS exists`,
      [zoneId],
    );
    return rows[0]?.exists ?? false;
  }
}

function toEvent(row: EventRow): Event {
  return {
    id: row.id,
    title: row.title,
    artist: row.artist,
    venue: row.venue,
    description: row.description,
    posterUrl: row.poster_url,
    showAt: row.show_at.toISOString(),
    minPrice: row.min_price,
    maxPrice: row.max_price,
    seatsLeft: row.seats_left,
  };
}
