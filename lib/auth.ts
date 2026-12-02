import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export type AppRole = "ADMIN" | "CUSTOMER" | "RESTAURANT" | "RIDER";
export const SESSION_COOKIE = "cravely_session";
const SESSION_SECRET = process.env.AUTH_SECRET || process.env.DEMO_SESSION_SECRET || process.env.DATABASE_URL || "cravely-local-development-secret";

export type Session = { userId: string; username: string; role: AppRole; expiresAt: number; name?: string; email?: string };

function signature(value: string) {
  return createHmac("sha256", SESSION_SECRET).update(value).digest("base64url");
}

export function createSessionToken(session: Session) {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return payload + "." + signature(payload);
}

export function verifySessionToken(token?: string): Session | null {
  if (!token) return null;
  const [payload, supplied] = token.split(".");
  if (!payload || !supplied) return null;
  const expected = signature(payload);
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const session = JSON.parse(Buffer.from(payload, "base64url").toString()) as Session;
    if (!session.userId || !session.username || !session.role || session.expiresAt < Date.now()) return null;
    return session;
  } catch {
    return null;
  }
}

export async function getSession() {
  const jar = await cookies();
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value);
}