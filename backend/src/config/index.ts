import { config as loadDotenv } from "dotenv";

export type Config = {
  port: number;
  databaseUrl: string;
  corsOrigin: string;
};

// .env ใช้ตอนรันบนเครื่อง ส่วนบน container ส่งผ่าน environment variable ซึ่งทับค่าใน .env เสมอ
export function loadConfig(): Config {
  loadDotenv({ quiet: true });

  return {
    port: Number(process.env.PORT || 8080),
    databaseUrl:
      process.env.DATABASE_URL || "postgres://ticket:ticket@localhost:5434/ticket_booking?sslmode=disable",
    corsOrigin: process.env.CORS_ORIGIN || "http://localhost:3000",
  };
}
