import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import type { Role } from "@/lib/plc";
import { estRole } from "@/lib/plc";

export const SESSION_COOKIE = "pmbok_session";
const SESSION_DURATION_SEC = 60 * 60 * 24 * 7;

function sessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret === "change-me-in-production") {
    if (process.env.NODE_ENV === "production") {
      throw new Error("SESSION_SECRET doit être défini en production.");
    }
    return new TextEncoder().encode("secret-de-developpement-uniquement");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(motDePasse: string): Promise<string> {
  return bcrypt.hash(motDePasse, 12);
}

export async function verifyPassword(
  motDePasse: string,
  hash: string,
): Promise<boolean> {
  return bcrypt.compare(motDePasse, hash);
}

export interface SessionPayload {
  userId: string;
  email: string;
  nom: string;
  role: Role;
}

export async function createSessionToken(
  payload: SessionPayload,
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DURATION_SEC}s`)
    .sign(sessionSecret());
}

export async function verifySessionToken(
  token: string,
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, sessionSecret());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.email !== "string" ||
      typeof payload.nom !== "string" ||
      typeof payload.role !== "string" ||
      !estRole(payload.role)
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      email: payload.email,
      nom: payload.nom,
      role: payload.role,
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = await verifySessionToken(token);
  if (!payload) return null;

  const user = await db.user.findFirst({
    where: { id: payload.userId, actif: true },
  });
  if (!user || !estRole(user.role)) return null;

  return {
    userId: user.id,
    email: user.email,
    nom: user.nom,
    role: user.role,
  };
}

export async function requireUser(): Promise<SessionPayload> {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  return user;
}

export async function setSessionCookie(token: string): Promise<void> {
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DURATION_SEC,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}
