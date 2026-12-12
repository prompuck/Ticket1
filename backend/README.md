# Backend — TypeScript API

# 1. วิธี Run

# 1.1 เตรียมฐานข้อมูล

จาก root ของโปรเจกต์

```bash
docker compose up -d
```

เปิด PostgreSQL ที่ `localhost:5434` (ใช้ 5434 เพื่อไม่ชนกับ PostgreSQL ที่อาจติดตั้งอยู่ในเครื่องแล้ว)
ข้อมูลเก็บใน Docker volume จึงไม่หายเมื่อปิด container

### 1.2 รัน API

```bash
cd backend
npm install
npm run dev
```

API ขึ้นที่ http://localhost:8080 ตรวจสอบด้วย

```bash
curl localhost:8080/health
# {"status":"ok"}
```

| คำสั่ง | ใช้ทำอะไร |
| --- | --- |
| `npm run dev` | รันแบบ watch — แก้ไฟล์แล้ว restart ให้เอง |
| `npm start` | รันครั้งเดียวจาก TypeScript โดยตรง (ผ่าน `tsx`) |
| `npm run build` | คอมไพล์เป็น JavaScript ลง `dist/` พร้อมก๊อปไฟล์ `.sql` ตามไปด้วย |
| `npm run serve` | รันผลลัพธ์จาก `dist/` ด้วย Node ล้วน ๆ (ใช้ตอน deploy) |
| `npm run typecheck` | ตรวจ type ทั้งโปรเจกต์โดยไม่สร้างไฟล์ |
| `npm test` | รัน integration test |

### 1.3 ค่า Config

ไฟล์ `.env` ติดมากับ repo แล้ว (เป็นค่าสำหรับรันบนเครื่อง ไม่มีความลับจริง) clone มาแล้วรันได้เลย
ระบบอ่านจาก `.env` ก่อน แล้วให้ environment variable ของเครื่องทับได้

| ตัวแปร | ค่าเริ่มต้น | ใช้ทำอะไร |
| --- | --- | --- |
| `PORT` | `8080` | พอร์ตที่ API รับ request |
| `DATABASE_URL` | `postgres://ticket:ticket@localhost:5434/ticket_booking?sslmode=disable` | ที่อยู่ฐานข้อมูล |
| `CORS_ORIGIN` | `http://localhost:3000` | origin ของ frontend ที่อนุญาตให้เรียก API |

### 1.4 เปิดดูข้อมูลในฐานข้อมูล

เข้า psql ของ container ที่รันอยู่

```bash
docker exec -it ticket_postgres psql -U ticket -d ticket_booking
```

คำสั่งที่ใช้บ่อย

```sql
\dt                      -- ดูตารางทั้งหมด
\d bookings              -- ดูโครงสร้างตาราง bookings
SELECT * FROM bookings ORDER BY created_at DESC;
```

ดูรายการจองพร้อมที่นั่งในคำสั่งเดียว

```sql
SELECT b.booking_code,
       b.customer_name,
       b.customer_phone,
       z.name AS zone,
       string_agg(s.row_label || s.seat_number, ', ' ORDER BY s.row_label, s.seat_number) AS seats,
       b.total_amount,
       b.created_at
FROM bookings b
         JOIN booking_seats bs ON bs.booking_id = b.id
         JOIN seats s ON s.id = bs.seat_id
         JOIN zones z ON z.id = s.zone_id
GROUP BY b.id, z.name
ORDER BY b.created_at DESC;
```

นับจำนวนแถวทุกตารางเพื่อดูว่าข้อมูลถูกบันทึกจริง

```sql
          SELECT 'events' AS table_name, count(*) FROM events
UNION ALL SELECT 'zones',         count(*) FROM zones
UNION ALL SELECT 'seats',         count(*) FROM seats
UNION ALL SELECT 'bookings',      count(*) FROM bookings
UNION ALL SELECT 'booking_seats', count(*) FROM booking_seats;
```

สั่งจากนอก container แบบไม่ต้องเข้า psql ก็ได้ (เหมาะกับตอนเดโม)

```bash
docker exec ticket_postgres psql -U ticket -d ticket_booking \
  -c "SELECT booking_code, customer_name, total_amount, created_at FROM bookings ORDER BY created_at DESC;"
```

ถ้าอยากเริ่มข้อมูลใหม่หมด ลบ volume แล้วรัน API ใหม่ migration กับ seed จะทำงานเองอัตโนมัติ

```bash
docker compose down -v && docker compose up -d
```

---

## 2. คำอธิบายการทำงาน

### 2.1 ลำดับตอนเริ่มระบบ

`src/main.ts` ทำ 4 อย่างตามลำดับ

1. **`loadConfig()`** อ่านค่าจาก `.env` แล้วให้ environment variable ทับได้ — รันบนเครื่องก็ใช้ `.env` รันบน container ก็ส่งผ่าน env ได้เลยโดยไม่ต้องแก้โค้ด
2. **`connect()`** เปิด connection pool (สูงสุด 10 connection) แล้วยิง query ทดสอบเพื่อยืนยันว่าต่อฐานข้อมูลได้จริง
   ถ้าต่อไม่ได้จะหยุดทันทีพร้อมบอกสาเหตุ ไม่ปล่อยให้ server ขึ้นมาแล้วค่อยพังตอนมี request เข้า
3. **`migrate()`** รันไฟล์ SQL ใน `src/database/migrations/` ตามลำดับชื่อไฟล์
4. **`createApp()`** ประกอบ dependency แล้วเปิด HTTP server พร้อม graceful shutdown
   (กด `Ctrl+C` แล้วจะรอ request ที่ค้างอยู่ทำงานจนจบก่อนปิด ไม่เกิน 10 วินาที)

### 2.2 ระบบ Migration

เขียนเองไม่ได้ใช้ไลบรารีเพิ่ม อ่านไฟล์ `.sql` จากโฟลเดอร์ `migrations` ที่อยู่ข้างโมดูล
ตอน `npm run build` ไฟล์ `.sql` จะถูกก๊อปตามไปที่ `dist/` ด้วย — build ไปแล้วก็ยังพก migration ไปครบ

ทุกครั้งที่เริ่มระบบจะเช็กตาราง `schema_migrations` ว่าไฟล์ไหนรันไปแล้ว ไฟล์ที่ยังไม่รันจะถูกรัน
**ทั้งไฟล์อยู่ใน transaction เดียว** ถ้ามีคำสั่งใดพังจะ rollback ทั้งไฟล์ ไม่เหลือ schema ค้างครึ่ง ๆ กลาง ๆ
ผลคือรันซ้ำกี่รอบก็ปลอดภัย และคนในทีมแค่ `git pull` แล้วรันก็ได้ schema ตรงกัน

| ไฟล์ | เนื้อหา |
| --- | --- |
| `0001_schema.sql` | สร้างตารางทั้งหมด |
| `0002_seed.sql` | ใส่คอนเสิร์ตตัวอย่าง 3 งาน สร้างที่นั่งจาก `row_count × seats_per_row` ของแต่ละโซน และใส่รายการจองตัวอย่าง เพื่อให้ผังที่นั่งมีที่นั่ง "จองแล้ว" ให้เห็น |

ที่นั่งถูกสร้างด้วย `generate_series` ใน SQL ไม่ได้พิมพ์ทีละแถว — เพิ่มโซนใหม่แค่ใส่ `row_count` กับ `seats_per_row` ที่นั่งจะถูกสร้างให้เอง

### 2.3 โครงสร้างโค้ด

แบ่งตาม domain ไม่ได้แบ่งตามชนิดไฟล์ — อยากแก้เรื่องการจอง เปิดโฟลเดอร์ `booking/` โฟลเดอร์เดียวจบ

```
backend/
├── package.json
├── tsconfig.json                จุดตั้งค่า TypeScript (strict ทั้งหมด)
└── src/
    ├── main.ts                  จุดเริ่มโปรแกรม: config → db → migrate → server
    ├── config/                  อ่าน environment
    ├── database/                connection pool + migration runner + ไฟล์ .sql
    ├── httpx/                   รูปแบบ error response กลางของทุก endpoint
    ├── event/                   คอนเสิร์ต โซน และที่นั่ง — อ่านอย่างเดียว
    ├── booking/                 การจอง — มี business logic และคุม transaction
    └── server/                  router, CORS และ logger
```

`event` เป็นการอ่านล้วน ๆ จึงมีแค่ `repository` (คุยกับ DB) กับ `handler` (คุย HTTP)
ส่วน `booking` มีกติกาทางธุรกิจและต้องคุม transaction จึงแยก `service` ออกมาคั่นกลาง
handler ของ `booking` จึงไม่มี SQL เลย ทำแค่แปลง request/response และแปลง error เป็น HTTP status

เปิด `strict` ของ TypeScript ไว้ทั้งหมด รวมถึง `noUncheckedIndexedAccess` — การหยิบสมาชิกจาก array
จะถูกบังคับให้เช็ก `undefined` ก่อนเสมอ กัน bug ประเภท "query ไม่เจอแถวแล้วไปอ่าน `.id` ต่อ" ตั้งแต่ตอนคอมไพล์

### 2.4 รูปแบบ Response

สำเร็จทุกเส้นอยู่ในรูป `{ "data": ... }` และ error อยู่ในรูปเดียวกันหมด

```json
{ "error": { "code": "SEAT_TAKEN", "message": "ที่นั่งที่เลือกเพิ่งถูกจองไปแล้ว กรุณาเลือกที่นั่งใหม่" } }
```

มี `code` ติดมาด้วยเสมอ เพราะ frontend ควรตัดสินใจจากรหัส ไม่ใช่จากข้อความ (ข้อความเปลี่ยนเมื่อไหร่ก็ได้)

ค่าเริ่มต้นของ `node-postgres` ส่ง `NUMERIC` กับ `BIGINT` กลับมาเป็น **string** เพื่อกันค่าเพี้ยน
แต่ราคากับจำนวนที่นั่งในระบบนี้อยู่ในช่วงที่ `number` ของ JS รับได้สบาย จึงตั้ง type parser
ไว้ที่ `src/database/pool.ts` ให้แปลงตั้งแต่ชั้น driver — JSON ที่ frontend ได้รับจึงเป็น `3500` ไม่ใช่ `"3500.00"`
ส่วนวันเวลาแปลงเป็น ISO string ที่ชั้น repository ก่อนส่งออกเสมอ

### 2.5 การตรวจ Request

ใช้ Zod ตรวจ payload ที่ขอบของระบบครั้งเดียว (`src/booking/model.ts`) แล้ว `z.infer` type ออกมาจาก schema เดียวกัน
กติกาการตรวจกับ type จึงเป็นของชิ้นเดียวกัน แก้ที่เดียวไม่มีทางหลุดจากกัน
พ้นจากจุดนั้นไปแล้ว service มั่นใจได้ว่าข้อมูลถูกต้องแล้ว ไม่ต้องเช็กซ้ำ

UUID ตรวจด้วย `z.guid()` ไม่ใช่ `z.uuid()` — ตัวหลังบังคับ version/variant ตาม RFC 9562
ซึ่ง `id` ที่อ่านง่ายใน seed (`11111111-1111-...`) จะไม่ผ่าน ทั้งที่ PostgreSQL รับได้ปกติ

### 2.6 CORS

เขียน middleware เองประมาณ 20 บรรทัดใน `src/server/cors.ts` แทนการติดตั้งไลบรารีเพิ่ม
อนุญาตเฉพาะ origin ที่ตั้งไว้ใน `CORS_ORIGIN` เท่านั้น request จาก origin อื่นจะไม่ได้ header `Access-Control-Allow-Origin` กลับไป
และตอบ preflight (`OPTIONS`) ด้วย `204` ให้จบในตัว

---

## 3. API

| Method | Path | ใช้ทำอะไร |
| --- | --- | --- |
| `GET` | `/health` | ตรวจสถานะ server และ database |
| `GET` | `/api/events` | รายการคอนเสิร์ตทั้งหมด |
| `GET` | `/api/events/:id` | รายละเอียดคอนเสิร์ต + โซนทั้งหมด |
| `GET` | `/api/zones/:id/seats` | ที่นั่งทั้งหมดของโซน พร้อมสถานะว่าจองแล้วหรือยัง |
| `POST` | `/api/bookings` | สร้างรายการจอง |
| `GET` | `/api/bookings/:code` | ดูรายการจองด้วยรหัสการจอง |

### ตัวอย่างการจอง

```bash
curl -X POST localhost:8080/api/bookings \
  -H 'Content-Type: application/json' \
  -d '{
        "eventId": "11111111-1111-1111-1111-111111111111",
        "zoneId": "a1111111-0000-0000-0000-000000000003",
        "seatIds": ["<seat-uuid>", "<seat-uuid>"],
        "customerName": "สมชาย ใจดี",
        "customerEmail": "somchai@example.com",
        "customerPhone": "0812345678"
      }'
```

### กติกาการตรวจข้อมูล

| ฟิลด์ | เงื่อนไข |
| --- | --- |
| `eventId`, `zoneId`, `seatIds` | ต้องเป็น UUID และ `seatIds` ต้องมี 1–8 รายการ ห้ามซ้ำกัน |
| `customerName` | 2–100 ตัวอักษร |
| `customerEmail` | ต้องเป็นรูปแบบอีเมล |
| `customerPhone` | **ตัวเลขล้วน 10 หลักเท่านั้น** |

### รหัส Error

| HTTP | code | ความหมาย |
| --- | --- | --- |
| 400 | `INVALID_REQUEST` | payload ไม่ผ่าน validation (มี `details` บอกเป็นรายฟิลด์) |
| 400 | `INVALID_ID` | รหัสใน URL ไม่ใช่ UUID |
| 400 | `DUPLICATE_SEAT` | ส่งที่นั่งซ้ำกันมาในคำขอเดียว |
| 400 | `SEAT_NOT_IN_ZONE` | ที่นั่งที่ส่งมาไม่ได้อยู่ในโซนที่ระบุ |
| 400 | `ZONE_MISMATCH` | โซนที่เลือกไม่ได้อยู่ในคอนเสิร์ตนั้น |
| 404 | `EVENT_NOT_FOUND` / `ZONE_NOT_FOUND` / `BOOKING_NOT_FOUND` | ไม่พบข้อมูล |
| 409 | `SEAT_TAKEN` | ที่นั่งถูกจองตัดหน้าไปแล้ว |

---

## 4. Test

Integration test ยิงกับฐานข้อมูลจริง ครอบคลุมเคสจองสำเร็จ เคสยิงพร้อมกัน 10 request และเคสส่งที่นั่งผิดโซน

```bash
cd backend
TEST_DATABASE_URL='postgres://ticket:ticket@localhost:5434/ticket_booking?sslmode=disable' npm test
```

ถ้าไม่ตั้ง `TEST_DATABASE_URL` test จะถูก skip (เช่นตอนรันใน CI ที่ยังไม่มีฐานข้อมูล)
