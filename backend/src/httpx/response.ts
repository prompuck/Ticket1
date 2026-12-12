import type { Response } from "express";

// error ทุกเส้นหน้าตาเดียวกัน และมี code ติดมาเสมอ เพราะ frontend ควรตัดสินใจจากรหัส ไม่ใช่ข้อความ
// details ที่เป็น undefined จะหายไปเองตอน serialize
export function sendError(
  res: Response,
  status: number,
  code: string,
  message: string,
  details?: unknown,
): void {
  res.status(status).json({ error: { code, message, details } });
}
