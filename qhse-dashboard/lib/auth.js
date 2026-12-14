import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import { queryOne } from "@/lib/db";

export const SESSION_COOKIE_NAME = "qhse_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

export class ApiError extends Error {
  constructor(status, message, extras = {}) {
    super(message);
    this.status = status;
    Object.assign(this, extras);
  }
}

function getSecretKey() {
  const secret = process.env.AUTH_SECRET || process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("AUTH_SECRET environment variable is missing.");
  }
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(user) {
  return new SignJWT({
    sub: user.id,
    email: user.email,
    role: user.role,
    full_name: user.full_name,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getSecretKey());
}

export async function verifySessionToken(token) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    return payload;
  } catch {
    return null;
  }
}

export async function setSessionCookie(user) {
  const token = await signSessionToken(user);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export function formatSessionUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    role: row.role,
    user_metadata: {
      full_name: row.full_name,
      name: row.full_name,
    },
  };
}

export async function getSessionUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const payload = await verifySessionToken(token);
  if (!payload?.sub) return null;

  const user = await queryOne(
    `SELECT id, full_name, email, role, is_active
     FROM ms_users
     WHERE id = ? AND is_active = TRUE
     LIMIT 1`,
    [payload.sub]
  );

  return formatSessionUser(user);
}

export async function requireAuth() {
  const user = await getSessionUser();
  if (!user) {
    throw new ApiError(401, "User belum login atau sesi telah berakhir.");
  }
  return user;
}

export async function requireAdmin() {
  const user = await requireAuth();
  if (!["superadmin", "admin", "admin_qhse"].includes(user.role)) {
    throw new ApiError(403, "Anda tidak memiliki akses untuk mengubah data ini.");
  }
  return user;
}

export async function requireSuperadmin() {
  const user = await requireAuth();
  if (user.role !== "superadmin") {
    throw new ApiError(403, "Hanya superadmin yang dapat menghapus data ini.");
  }
  return user;
}
