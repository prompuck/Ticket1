import { readdir, readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

import type { Db } from "./pool.js";

const migrationsDir = fileURLToPath(new URL("./migrations", import.meta.url));

// migrate รันไฟล์ .sql ตามลำดับชื่อไฟล์ ไฟล์ที่รันแล้วถูกบันทึกใน schema_migrations
// ทั้งไฟล์อยู่ใน transaction เดียว ถ้าพังกลางทางจะไม่เหลือ schema ค้างครึ่ง ๆ กลาง ๆ
export async function migrate(db: Db): Promise<void> {
  await db.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      filename   TEXT PRIMARY KEY,
      applied_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )`);

  const files = (await readdir(migrationsDir)).filter((name) => name.endsWith(".sql")).sort();

  for (const name of files) {
    const { rows } = await db.query<{ applied: boolean }>(
      `SELECT EXISTS (SELECT 1 FROM schema_migrations WHERE filename = $1) AS applied`,
      [name],
    );
    if (rows[0]?.applied) {
      continue;
    }

    const sql = await readFile(path.join(migrationsDir, name), "utf8");
    const client = await db.connect();

    try {
      await client.query("BEGIN");
      await client.query(sql);
      await client.query(`INSERT INTO schema_migrations (filename) VALUES ($1)`, [name]);
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK").catch(() => undefined);
      throw new Error(`run migration ${name}`, { cause: error });
    } finally {
      client.release();
    }

    console.log(`migration applied: ${name}`);
  }
}
