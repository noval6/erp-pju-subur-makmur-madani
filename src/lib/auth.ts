import crypto from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "./prisma";

export type Role = "OWNER" | "ADMIN";

export interface SessionUser {
  id: string;
  username: string;
  displayName: string;
  role: Role;
}

const COOKIE_NAME = "pju_session";
const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [scheme, saltHex, hashHex] = stored.split("$");
  if (scheme !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = crypto.scryptSync(password, Buffer.from(saltHex, "hex"), expected.length);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function sha256(value: string) {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/** Buat sesi baru & pasang cookie. Hanya dipanggil dari Route Handler. */
export async function createSession(userId: string) {
  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await prisma.appSession.create({
    data: { tokenHash: sha256(token), userId, expiresAt },
  });
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function destroySession() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.appSession.deleteMany({ where: { tokenHash: sha256(token) } });
  }
  store.delete(COOKIE_NAME);
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.appSession.findUnique({
    where: { tokenHash: sha256(token) },
    include: { user: true },
  });
  if (!session || session.expiresAt < new Date() || !session.user.active) {
    return null;
  }
  return {
    id: session.user.id,
    username: session.user.username,
    displayName: session.user.displayName,
    role: session.user.role === "OWNER" ? "OWNER" : "ADMIN",
  };
});

type ApiAuthResult =
  | { user: SessionUser; error: null }
  | { user: null; error: NextResponse };

/**
 * Wajib dipanggil di awal setiap Route Handler.
 * `role = "OWNER"` membatasi aksi hanya untuk Owner.
 */
export async function requireApiUser(role?: Role): Promise<ApiAuthResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      user: null,
      error: NextResponse.json({ error: "Sesi habis, silakan login ulang." }, { status: 401 }),
    };
  }
  if (role === "OWNER" && user.role !== "OWNER") {
    return {
      user: null,
      error: NextResponse.json(
        { error: "Hanya Owner yang boleh melakukan aksi ini." },
        { status: 403 }
      ),
    };
  }
  return { user, error: null };
}
