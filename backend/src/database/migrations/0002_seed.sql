INSERT INTO events (id, title, artist, venue, description, poster_url, show_at)
VALUES
    ('11111111-1111-1111-1111-111111111111',
     'Neon Nights Live in Bangkok',
     'The Midnight Keys',
     'Impact Arena, Muang Thong Thani',
     'คอนเสิร์ตเต็มรูปแบบครั้งแรกในรอบ 5 ปี พร้อมวงออร์เคสตราและเพลงฮิตตลอดทั้งคืน',
     'https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=1200&q=80',
     now() + interval '45 days'),

    ('22222222-2222-2222-2222-222222222222',
     'Acoustic Session: Quiet Room',
     'Phufa',
     'GMM Live House, CentralWorld',
     'โชว์อะคูสติกในห้องเล็ก ที่นั่งจำกัด ฟังกันแบบใกล้ชิด',
     'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=1200&q=80',
     now() + interval '20 days'),

    ('33333333-3333-3333-3333-333333333333',
     'Bangkok Indie Fest 2026',
     'Various Artists',
     'Thunder Dome, Muang Thong Thani',
     'รวม 12 ศิลปินอินดี้บนเวทีเดียว ตั้งแต่บ่ายยันเที่ยงคืน',
     'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=1200&q=80',
     now() + interval '75 days');

INSERT INTO zones (id, event_id, name, price, color, row_count, seats_per_row, sort_order)
VALUES
    ('a1111111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'VIP Front Stage', 5500.00, '#f43f5e', 4, 12, 1),
    ('a1111111-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Premium',        3500.00, '#f59e0b', 5, 16, 2),
    ('a1111111-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Regular',        1800.00, '#38bdf8', 6, 20, 3),

    ('a2222222-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'Front Row', 2500.00, '#f43f5e', 3, 8, 1),
    ('a2222222-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'Standard',  1500.00, '#38bdf8', 5, 10, 2),

    ('a3333333-0000-0000-0000-000000000001', '33333333-3333-3333-3333-333333333333', 'Golden Circle', 4200.00, '#f43f5e', 3, 14, 1),
    ('a3333333-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'Standing',      2200.00, '#a78bfa', 6, 18, 2),
    ('a3333333-0000-0000-0000-000000000003', '33333333-3333-3333-3333-333333333333', 'Balcony',       1200.00, '#38bdf8', 4, 18, 3);

-- สร้างที่นั่งจาก row_count x seats_per_row ของแต่ละโซน (แถว A, B, C, ...)
INSERT INTO seats (zone_id, row_label, seat_number)
SELECT z.id, chr(64 + r.n), s.n
FROM zones z
         CROSS JOIN LATERAL generate_series(1, z.row_count) AS r (n)
         CROSS JOIN LATERAL generate_series(1, z.seats_per_row) AS s (n);

-- ตัวอย่างการจองที่มีอยู่แล้ว เพื่อให้ผังที่นั่งมีที่นั่งที่ถูกจองไปแล้วให้เห็น
-- หนึ่งรายการอยู่ในโซนเดียวและไม่เกิน 8 ที่นั่ง ให้ตรงกับกติกาเดียวกับที่ API บังคับ
INSERT INTO bookings (id, booking_code, event_id, customer_name, customer_email, customer_phone, total_amount)
VALUES
    ('bbbbbbbb-0000-0000-0000-000000000001', 'CNT-DEMO01', '11111111-1111-1111-1111-111111111111',
     'Somchai Jaidee', 'somchai@example.com', '0812345678', 0),
    ('bbbbbbbb-0000-0000-0000-000000000002', 'CNT-DEMO02', '11111111-1111-1111-1111-111111111111',
     'Napat Srisuk', 'napat@example.com', '0823456789', 0),
    ('bbbbbbbb-0000-0000-0000-000000000003', 'CNT-DEMO03', '11111111-1111-1111-1111-111111111111',
     'Kanya Thongdee', 'kanya@example.com', '0834567890', 0);

INSERT INTO booking_seats (booking_id, seat_id, price)
SELECT 'bbbbbbbb-0000-0000-0000-000000000001', s.id, z.price
FROM seats s
         JOIN zones z ON z.id = s.zone_id
WHERE z.id = 'a1111111-0000-0000-0000-000000000001'
ORDER BY s.row_label, s.seat_number
LIMIT 6;

INSERT INTO booking_seats (booking_id, seat_id, price)
SELECT 'bbbbbbbb-0000-0000-0000-000000000002', s.id, z.price
FROM seats s
         JOIN zones z ON z.id = s.zone_id
WHERE z.id = 'a1111111-0000-0000-0000-000000000002'
ORDER BY s.row_label, s.seat_number
OFFSET 20 LIMIT 4;

INSERT INTO booking_seats (booking_id, seat_id, price)
SELECT 'bbbbbbbb-0000-0000-0000-000000000003', s.id, z.price
FROM seats s
         JOIN zones z ON z.id = s.zone_id
WHERE z.id = 'a1111111-0000-0000-0000-000000000003'
ORDER BY s.row_label, s.seat_number
OFFSET 45 LIMIT 8;

UPDATE bookings b
SET total_amount = (SELECT COALESCE(SUM(bs.price), 0) FROM booking_seats bs WHERE bs.booking_id = b.id)
WHERE b.booking_code IN ('CNT-DEMO01', 'CNT-DEMO02', 'CNT-DEMO03');
