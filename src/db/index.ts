import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import * as schema from "./schema";

export const DATABASE_URL = process.env.DATABASE_URL ?? "file:data/gofree.db";

if (DATABASE_URL.startsWith("file:")) {
  const filePath = DATABASE_URL.slice("file:".length);
  const dir = dirname(filePath);
  if (dir && dir !== ".") {
    mkdirSync(dir, { recursive: true });
  }
}

const client = createClient({ url: DATABASE_URL });

export const db = drizzle(client, { schema });
