import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireSuperadmin } from "@/lib/auth";
import { formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT s.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_security_record s
  LEFT JOIN ms_kapal k ON k.id = s.kapal_id
`;

export const PATCH = handleApiRoute(async (request, context) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = await request.json();

  const existing = await queryOne(`SELECT id FROM tr_security_record WHERE id = ? LIMIT 1`, [id]);
  if (!existing) throw new ApiError(404, "Security record tidak ditemukan.");

  await query(
    `UPDATE tr_security_record
     SET kapal_id = ?, tahun = ?, bulan = ?, no_urut = ?, tanggal = ?,
         deskripsi = ?, keterangan = ?, status = ?, updated_at = CURRENT_TIMESTAMP(6)
     WHERE id = ?`,
    [
      body.kapal_id || null,
      Number(body.tahun),
      Number(body.bulan),
      body.no_urut ?? null,
      body.tanggal || null,
      body.deskripsi?.trim() || null,
      body.keterangan?.trim() || null,
      body.status || "open",
      id,
    ]
  );

  const updated = await queryOne(`${BASE_SELECT} WHERE s.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(updated) });
});

export const DELETE = handleApiRoute(async (_request, context) => {
  await requireSuperadmin();
  const { id } = await context.params;
  await query(`DELETE FROM tr_security_record WHERE id = ?`, [id]);
  return NextResponse.json({ success: true });
});
