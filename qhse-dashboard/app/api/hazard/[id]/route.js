import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth, requireSuperadmin } from "@/lib/auth";
import { formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT h.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_hazard_report h
  LEFT JOIN ms_kapal k ON k.id = h.kapal_id
`;

export const GET = handleApiRoute(async (_request, context) => {
  await requireAuth();
  const { id } = await context.params;
  const row = await queryOne(`${BASE_SELECT} WHERE h.id = ? LIMIT 1`, [id]);
  if (!row) throw new ApiError(404, "Hazard report tidak ditemukan.");
  return NextResponse.json({ data: formatRowWithKapal(row) });
});

export const PATCH = handleApiRoute(async (request, context) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = await request.json();

  const existing = await queryOne(`SELECT id FROM tr_hazard_report WHERE id = ? LIMIT 1`, [id]);
  if (!existing) throw new ApiError(404, "Hazard report tidak ditemukan.");

  await query(
    `UPDATE tr_hazard_report
     SET kapal_id = ?, tahun = ?, bulan = ?, target = ?, total_report = ?,
         keterangan = ?, tanggal = ?, updated_at = CURRENT_TIMESTAMP(6)
     WHERE id = ?`,
    [
      body.kapal_id || null,
      Number(body.tahun),
      Number(body.bulan),
      Number(body.target ?? 0),
      Number(body.total_report ?? 0),
      body.keterangan?.trim() || null,
      body.tanggal || null,
      id,
    ]
  );

  const updated = await queryOne(`${BASE_SELECT} WHERE h.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(updated) });
});

export const DELETE = handleApiRoute(async (_request, context) => {
  await requireSuperadmin();
  const { id } = await context.params;
  await query(`DELETE FROM tr_hazard_report WHERE id = ?`, [id]);
  return NextResponse.json({ success: true });
});
