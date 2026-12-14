import bcrypt from "bcryptjs";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAuth } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

export const POST = handleApiRoute(async (request) => {
  const sessionUser = await requireAuth();
  const body = await request.json();
  const oldPassword = String(body?.oldPassword || "");
  const newPassword = String(body?.newPassword || "");

  if (!oldPassword || !newPassword) {
    throw new ApiError(400, "Password lama dan password baru wajib diisi.");
  }

  if (newPassword.length < 8) {
    throw new ApiError(400, "Password baru minimal 8 karakter.");
  }

  const user = await queryOne(
    `SELECT id, password_hash FROM ms_users WHERE id = ? LIMIT 1`,
    [sessionUser.id]
  );

  if (!user || !user.password_hash) {
    throw new ApiError(400, "Data akun tidak ditemukan. Silakan login ulang.");
  }

  const isValid = await bcrypt.compare(oldPassword, user.password_hash);
  if (!isValid) {
    throw new ApiError(400, "Password lama tidak sesuai.");
  }

  const nextHash = await bcrypt.hash(newPassword, 10);
  await query(
    `UPDATE ms_users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP(6) WHERE id = ?`,
    [nextHash, sessionUser.id]
  );

  return NextResponse.json({ success: true });
});
