# Concert Ticket Booking

เว็บแอปจองตั๋วคอนเสิร์ต ผู้ใช้เลือกงาน → เลือกประเภทบัตร → เลือกที่นั่งจากผังที่นั่ง → กรอกข้อมูล → ได้รหัสการจอง
ข้อมูลการจองถูกบันทึกลง PostgreSQL และรองรับการแสดงผลบนมือถือ

```
Next.js (browser)  ──REST/JSON──▶  Express API (TypeScript)  ──pg──▶  PostgreSQL
   localhost:3000                      localhost:8080                 localhost:5434
```

| ส่วน | เทคโนโลยี |
| --- | --- |
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4 |
| Backend | Node.js, TypeScript, Express 5, node-postgres, Zod |
| Database | PostgreSQL 16 (Docker) |

---

## เอกสาร

| ไฟล์ | เนื้อหา |
| --- | --- |
| [`backend/README.md`](backend/README.md) | วิธี Run Backend พร้อมคำอธิบายการทำงาน |
| [`frontend/README.md`](frontend/README.md) | วิธี Run Frontend พร้อมคำอธิบายการทำงาน |
| [`SUMMARY.md`](SUMMARY.md) | สรุปการทำงานของระบบทั้งหมด การออกแบบฐานข้อมูล และเหตุผลเบื้องหลังการตัดสินใจ |

---

## เริ่มใช้งานเร็ว ๆ

ต้องมี Docker และ Node.js 20.11+ ติดตั้งไว้ก่อน จากนั้นเปิด terminal 2 หน้าต่าง

```bash
# ฐานข้อมูล (ทำครั้งเดียว ค้างไว้เบื้องหลัง)
docker compose up -d

# หน้าต่างที่ 1 — Backend
cd backend && npm install && npm run dev

# หน้าต่างที่ 2 — Frontend
cd frontend && npm install && npm run dev
```

เปิด http://localhost:3000

---

## User Flow

| สเต็ป | หน้าจอ | สิ่งที่เกิดขึ้น |
| --- | --- | --- |
| 1 | รายการคอนเสิร์ต | `GET /api/events` แสดงชื่องาน วันแสดง ราคาเริ่มต้น และที่นั่งคงเหลือ |
| 2 | เลือกประเภทบัตร | `GET /api/events/:id` ได้โซนทั้งหมดพร้อมราคาและที่นั่งว่าง โซนที่เต็มจะกดไม่ได้ |
| 3 | เลือกที่นั่ง | `GET /api/zones/:id/seats` วาดผังที่นั่ง เลือกได้สูงสุด 8 ที่นั่ง ที่นั่งที่จองแล้วกดไม่ได้ |
| 4 | กรอกข้อมูลผู้จอง | ตรวจความถูกต้องฝั่ง client แล้ว `POST /api/bookings` |
| 5 | จองสำเร็จ | เด้งไป `/bookings/:code` แสดงรหัสการจอง ที่นั่ง และยอดรวม |
