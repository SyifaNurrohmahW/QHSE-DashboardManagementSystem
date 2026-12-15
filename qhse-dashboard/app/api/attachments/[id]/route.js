import { del } from "@vercel/blob";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAuth } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

export const DELETE = handleApiRoute(async (_request, context) => {
  const user = await requireAuth();
  const { id } = await context.params;

  const existing = await queryOne(
    `SELECT * FROM tr_attachments WHERE id = ? LIMIT 1`,
    [id]
  );
  if (!existing) {
    throw new ApiError(404, "Attachment tidak ditemukan.");
  }

  if (
    user.role !== "superadmin" &&
    !["admin", "admin_qhse"].includes(user.role) &&
    existing.uploaded_by !== user.id
  ) {
    throw new ApiError(403, "Anda tidak memiliki akses untuk menghapus lampiran ini.");
  }

  await query(`DELETE FROM tr_attachments WHERE id = ?`, [id]);

  if (
    existing.file_url &&
    existing.file_url.includes("blob.vercel-storage.com") &&
    (process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
  ) {
    await del(existing.file_url).catch(() => {});
  }

  return NextResponse.json({ success: true });
});
