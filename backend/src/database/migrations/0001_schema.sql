CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE events (
    id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title        TEXT        NOT NULL,
    artist       TEXT        NOT NULL,
    venue        TEXT        NOT NULL,
    description  TEXT        NOT NULL DEFAULT '',
    poster_url   TEXT        NOT NULL DEFAULT '',
    show_at      TIMESTAMPTZ NOT NULL,
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ประเภทบัตร (VIP / Regular / ...) หนึ่งโซนมีราคาเดียวและมีผังที่นั่งของตัวเอง
CREATE TABLE zones (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id       UUID    NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    name           TEXT    NOT NULL,
    price          NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
    color          TEXT    NOT NULL DEFAULT '#6366f1',
    row_count      INT     NOT NULL CHECK (row_count > 0),
    seats_per_row  INT     NOT NULL CHECK (seats_per_row > 0),
    sort_order     INT     NOT NULL DEFAULT 0
);

CREATE INDEX idx_zones_event_id ON zones (event_id);

CREATE TABLE seats (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    zone_id     UUID NOT NULL REFERENCES zones (id) ON DELETE CASCADE,
    row_label   TEXT NOT NULL,
    seat_number INT  NOT NULL,
    UNIQUE (zone_id, row_label, seat_number)
);

CREATE INDEX idx_seats_zone_id ON seats (zone_id);

CREATE TABLE bookings (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    booking_code   TEXT        NOT NULL UNIQUE,
    event_id       UUID        NOT NULL REFERENCES events (id),
    customer_name  TEXT        NOT NULL,
    customer_email TEXT        NOT NULL,
    customer_phone TEXT        NOT NULL,
    total_amount   NUMERIC(10, 2) NOT NULL,
    status         TEXT        NOT NULL DEFAULT 'CONFIRMED',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- UNIQUE (seat_id) คือด่านสุดท้ายที่กันที่นั่งซ้ำ ต่อให้สอง request วิ่งมาพร้อมกัน
CREATE TABLE booking_seats (
    booking_id UUID NOT NULL REFERENCES bookings (id) ON DELETE CASCADE,
    seat_id    UUID NOT NULL REFERENCES seats (id),
    price      NUMERIC(10, 2) NOT NULL,
    PRIMARY KEY (booking_id, seat_id),
    UNIQUE (seat_id)
);
