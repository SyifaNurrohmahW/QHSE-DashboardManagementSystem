import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAuth } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

function canMutateOwnOrAdmin(user, row) {
  return (
    ["superadmin", "admin", "admin_qhse"].includes(user.role) ||
    row.created_by === user.id
  );
}

export const GET = handleApiRoute(async (_request, context) => {
  await requireAuth();
  const { id } = await context.params;
  const row = await queryOne(`SELECT * FROM tr_manpower WHERE id = ? LIMIT 1`, [id]);
  if (!row) throw new ApiError(404, "Data manpower tidak ditemukan.");
  return NextResponse.json({ data: row });
});

export const PATCH = handleApiRoute(async (request, context) => {
  const user = await requireAuth();
  const { id } = await context.params;
  const body = await request.json();

  const existing = await queryOne(`SELECT * FROM tr_manpower WHERE id = ? LIMIT 1`, [id]);
  if (!existing) throw new ApiError(404, "Data manpower tidak ditemukan.");

  if (!canMutateOwnOrAdmin(user, existing)) {
    throw new ApiError(403, "Anda tidak memiliki akses untuk mengubah data ini.");
  }

  await query(
    `UPDATE tr_manpower
     SET tahun = ?, bulan = ?, kategori = ?, jumlah_orang = ?, keterangan = ?,
         updated_at = CURRENT_TIMESTAMP(6)
     WHERE id = ?`,
    [
      Number(body.tahun),
      Number(body.bulan),
      body.kategori,
      Number(body.jumlah_orang ?? 0),
      body.keterangan?.trim() || null,
      id,
    ]
  );

  const updated = await queryOne(`SELECT * FROM tr_manpower WHERE id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: updated });
});

export const DELETE = handleApiRoute(async (_request, context) => {
  const user = await requireAuth();
  const { id } = await context.params;

  const existing = await queryOne(`SELECT * FROM tr_manpower WHERE id = ? LIMIT 1`, [id]);
  if (!existing) throw new ApiError(404, "Data manpower tidak ditemukan.");

  if (user.role !== "superadmin" && existing.created_by !== user.id) {
    throw new ApiError(403, "Anda tidak memiliki akses untuk menghapus data ini.");
  }

  await query(`DELETE FROM tr_manpower WHERE id = ?`, [id]);
  return NextResponse.json({ success: true });
});
