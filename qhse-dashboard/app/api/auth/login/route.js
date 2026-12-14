import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { queryOne } from "@/lib/db";
import { ApiError, formatSessionUser, setSessionCookie } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

export const POST = handleApiRoute(async (request) => {
  const body = await request.json();
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");

  if (!email || !password) {
    throw new ApiError(400, "Email dan password wajib diisi.");
  }

  const user = await queryOne(
    `SELECT id, full_name, email, password_hash, role, is_active
     FROM ms_users
     WHERE LOWER(email) = ?
     LIMIT 1`,
    [email]
  );

  if (!user || !user.is_active) {
    throw new ApiError(401, "Email atau password salah.");
  }

  if (!user.password_hash) {
    throw new ApiError(
      401,
      "Akun belum memiliki password lokal. Hubungi superadmin."
    );
  }

  const isPasswordValid = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordValid) {
    throw new ApiError(401, "Email atau password salah.");
  }

  await setSessionCookie(user);

  const sessionUser = formatSessionUser(user);
  return NextResponse.json({
    user: sessionUser,
    session: { user: sessionUser },
  });
});
