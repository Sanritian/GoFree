import { copyFileSync, existsSync, mkdirSync, readdirSync, statSync, unlinkSync } from "node:fs";
import { join } from "node:path";

const DB_PATH = process.env.DATABASE_URL?.startsWith("file:")
  ? process.env.DATABASE_URL.slice("file:".length)
  : "data/gofree.db";
const BACKUP_DIR = "backups";
const KEEP = 14;

function main() {
  if (!existsSync(DB_PATH)) {
    console.error(`数据库文件不存在：${DB_PATH}`);
    process.exit(1);
  }
  mkdirSync(BACKUP_DIR, { recursive: true });
  const stamp = new Date()
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\..+$/, "")
    .replace("T", "-");
  const target = join(BACKUP_DIR, `gofree-${stamp}.db`);
  copyFileSync(DB_PATH, target);
  console.log(`backup -> ${target}`);

  const files = readdirSync(BACKUP_DIR)
    .filter((f) => f.startsWith("gofree-") && f.endsWith(".db"))
    .map((f) => ({ f, mtime: statSync(join(BACKUP_DIR, f)).mtimeMs }))
    .sort((a, b) => b.mtime - a.mtime);
  for (const old of files.slice(KEEP)) {
    unlinkSync(join(BACKUP_DIR, old.f));
    console.log(`pruned ${old.f}`);
  }
}

main();
