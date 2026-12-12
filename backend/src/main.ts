import { loadConfig } from "./config/index.js";
import { migrate } from "./database/migrate.js";
import { connect } from "./database/pool.js";
import { createApp } from "./server/router.js";

const cfg = loadConfig();
const db = await connect(cfg.databaseUrl);
await migrate(db);

const server = createApp(db, cfg.corsOrigin).listen(cfg.port, () => {
  console.log(`api listening on http://localhost:${cfg.port}`);
});

// ปิดแบบรอ request ที่ค้างอยู่ให้จบก่อน แต่ไม่เกิน 10 วินาที
// ใช้ once เพื่อให้กด Ctrl+C ซ้ำแล้วปิดทันทีตาม default ของ Node
function shutdown(): void {
  setTimeout(() => process.exit(1), 10_000).unref();

  server.close(async () => {
    await db.end();
    console.log("server stopped");
    process.exit(0);
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
