import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireSuperadmin } from "@/lib/auth";
import { formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT sv.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_stf_vir sv
  LEFT JOIN ms_kapal k ON k.id = sv.kapal_id
`;

export const PATCH = handleApiRoute(async (request, context) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = await request.json();

  const existing = await queryOne(`SELECT id FROM tr_stf_vir WHERE id = ? LIMIT 1`, [id]);
  if (!existing) throw new ApiError(404, "Data STF & VIR tidak ditemukan.");

  await query(
    `UPDATE tr_stf_vir
     SET kapal_id = ?, tahun = ?, bulan = ?, tipe_report = ?, target = ?,
         total = ?, keterangan = ?, updated_at = CURRENT_TIMESTAMP(6)
     WHERE id = ?`,
    [
      body.kapal_id,
      Number(body.tahun),
      Number(body.bulan),
      body.tipe_report,
      Number(body.target ?? 0),
      Number(body.total ?? 0),
      body.keterangan?.trim() || null,
      id,
    ]
  );

  const updated = await queryOne(`${BASE_SELECT} WHERE sv.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(updated) });
});

export const DELETE = handleApiRoute(async (_request, context) => {
  await requireSuperadmin();
  const { id } = await context.params;
  await query(`DELETE FROM tr_stf_vir WHERE id = ?`, [id]);
  return NextResponse.json({ success: true });
});
