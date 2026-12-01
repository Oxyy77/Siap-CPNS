import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { query } from "./db";
import type { UserProfile, UserRole, UserSession } from "./types";

export const SESSION_COOKIE_NAME = "siap_cpns_session";
const SESSION_MAX_AGE = 60 * 60 * 24 * 14; // 14 days

function getAuthSecret(): Uint8Array {
  const secret =
    process.env.AUTH_SECRET || "dev-fallback-secret-change-in-production-32ch";
  return new TextEncoder().encode(secret);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string | null): boolean {
  if (!storedHash || !storedHash.startsWith("scrypt:")) return false;
  const parts = storedHash.split(":");
  if (parts.length !== 3) return false;
  const [, salt, hexHash] = parts;
  const derived = scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, "hex");
  if (derived.length !== expected.length) return false;
  return timingSafeEqual(derived, expected);
}

export async function createSessionToken(user: UserSession): Promise<string> {
  return new SignJWT({
    email: user.email,
    name: user.name,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(getAuthSecret());
}

export async function verifySessionToken(
  token: string | undefined
): Promise<UserSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getAuthSecret());
    if (!payload.sub || typeof payload.email !== "string") return null;
    const role: UserRole = payload.role === "ADMIN" ? "ADMIN" : "USER";
    return {
      id: payload.sub,
      email: payload.email,
      name: typeof payload.name === "string" ? payload.name : null,
      role,
    };
  } catch {
    return null;
  }
}

export async function setSessionCookie(user: UserSession): Promise<void> {
  const token = await createSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export async function getSession(): Promise<UserSession | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  return verifySessionToken(token);
}

export async function getCurrentUserWithProfile(): Promise<{
  user: UserSession;
  profile: UserProfile | null;
} | null> {
  const session = await getSession();
  if (!session) return null;

  const userRes = await query<{
    id: string;
    email: string;
    name: string | null;
    role: UserRole;
  }>(`SELECT id, email, name, role FROM users WHERE id = $1 LIMIT 1`, [
    session.id,
  ]);
  if (userRes.rowCount === 0) return null;

  const u = userRes.rows[0];
  const profRes = await query<UserProfile>(
    `SELECT user_id, jenjang, prodi_id, prodi, tahun_lahir,
            to_char(tanggal_lahir, 'YYYY-MM-DD') as tanggal_lahir,
            domisili, status_khusus, is_pppk, punya_str, target_skor,
            current_streak, longest_streak,
            to_char(last_active_date, 'YYYY-MM-DD') as last_active_date
     FROM user_profiles WHERE user_id = $1 LIMIT 1`,
    [u.id]
  );

  return {
    user: u,
    profile: profRes.rows[0] ?? null,
  };
}

export async function requireUser(): Promise<UserSession> {
  const session = await getSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  const exists = await query<{ id: string; email: string; name: string | null; role: UserRole }>(
    `SELECT id, email, name, role FROM users WHERE id = $1 LIMIT 1`,
    [session.id]
  );
  if (exists.rowCount === 0) {
    throw new Error("UNAUTHORIZED");
  }
  return exists.rows[0];
}

export async function requireAdmin(): Promise<UserSession> {
  const user = await requireUser();
  if (user.role !== "ADMIN") {
    throw new Error("FORBIDDEN");
  }
  return user;
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(
    process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET
  );
}

