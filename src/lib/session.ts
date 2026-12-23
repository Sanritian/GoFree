import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

export const SESSION_COOKIE = "gofree_admin";
const SESSION_TTL_MS = 7 * 24 * 3600 * 1000;

/**
 * 会话签名密钥：优先读环境变量 AUTH_SECRET；
 * 没配就自动生成随机密钥并保存到 data/.auth-secret（不入库、不进 git，重启后不变）。
 */
function loadOrCreateSecret(): string {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.trim() !== "") {
    return process.env.AUTH_SECRET.trim();
  }
  const file = "data/.auth-secret";
  try {
    if (existsSync(file)) {
      const saved = readFileSync(file, "utf8").trim();
      if (saved.length >= 16) return saved;
    }
    mkdirSync(dirname(file), { recursive: true });
    const generated = randomBytes(32).toString("base64url");
    writeFileSync(file, generated, { mode: 0o600 });
    return generated;
  } catch {
    // 极端情况下（只读文件系统）退回进程内随机值：重启后需重新登录，但不影响安全
    return randomBytes(32).toString("base64url");
  }
}

let cachedSecret: string | null = null;
function secret(): string {
  if (!cachedSecret) cachedSecret = loadOrCreateSecret();
  return cachedSecret;
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function createSessionToken(username: string, now = Date.now()): string {
  const payload = Buffer.from(
    JSON.stringify({ u: username, exp: now + SESSION_TTL_MS }),
  ).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(
  token: string | undefined,
  now = Date.now(),
): { username: string } | null {
  if (!token) return null;
  const dot = token.lastIndexOf(".");
  if (dot <= 0) return null;
  const payload = token.slice(0, dot);
  const sig = token.slice(dot + 1);
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      u?: string;
      exp?: number;
    };
    if (!data.u || typeof data.exp !== "number" || data.exp < now) return null;
    return { username: data.u };
  } catch {
    return null;
  }
}
