import pg from "pg";

const { Pool, types } = pg;

export type Db = pg.Pool;
export type DbClient = pg.PoolClient;

// ค่าเริ่มต้นของ pg ส่ง NUMERIC กับ BIGINT มาเป็น string เพื่อกันค่าเพี้ยน
// แต่ราคากับจำนวนที่นั่งอยู่ในช่วงที่ number รับไหว แปลงตรงนี้ที่เดียวจบ
types.setTypeParser(types.builtins.NUMERIC, Number);
types.setTypeParser(types.builtins.INT8, Number);

// connect เปิด pool แล้วลอง query จริงหนึ่งครั้ง เพื่อให้พังตั้งแต่ตอนเริ่ม ไม่ใช่ตอนมี request เข้า
export async function connect(url: string): Promise<Db> {
  const pool = new Pool({
    connectionString: url,
    max: 10,
    idleTimeoutMillis: 5 * 60 * 1000,
    connectionTimeoutMillis: 10_000,
  });

  // idle connection ที่ตายไป (database restart, โดนตัด connection) จะ emit error
  // ถ้าไม่ดักไว้ Node จะถือเป็น unhandled error แล้วปิดโปรเซสทิ้ง ทั้งที่ pool เปิด connection ใหม่ให้เองได้
  pool.on("error", (error) => console.error("idle client error:", error.message));

  try {
    await pool.query("SELECT 1");
  } catch (error) {
    await pool.end();
    throw new Error("ping database", { cause: error });
  }

  return pool;
}
