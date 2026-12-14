import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth, requireSuperadmin } from "@/lib/auth";
import { formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT l.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_lsa_ffa l
  LEFT JOIN ms_kapal k ON k.id = l.kapal_id
`;

function normalizeDbEquipment(value) {
  if (value === "PMK_II") return "PMK";
  return value;
}

export const GET = handleApiRoute(async (_request, context) => {
  await requireAuth();
  const { id } = await context.params;
  const row = await queryOne(`${BASE_SELECT} WHERE l.id = ? LIMIT 1`, [id]);
  if (!row) throw new ApiError(404, "Data LSA & FFA tidak ditemukan.");
  return NextResponse.json({ data: formatRowWithKapal(row) });
});

export const PATCH = handleApiRoute(async (request, context) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = await request.json();

  const existing = await queryOne(`SELECT id FROM tr_lsa_ffa WHERE id = ? LIMIT 1`, [id]);
  if (!existing) throw new ApiError(404, "Data LSA & FFA tidak ditemukan.");

  await query(
    `UPDATE tr_lsa_ffa
     SET kapal_id = ?, jenis_equipment = ?, qty = ?, last_inspection_date = ?,
         next_inspection_date = ?, bulan_expired = ?, alert_days = ?, status = ?,
         keterangan = ?, updated_at = CURRENT_TIMESTAMP(6)
     WHERE id = ?`,
    [
      body.kapal_id,
      normalizeDbEquipment(body.jenis_equipment),
      body.qty ?? null,
      body.last_inspection_date || null,
      body.next_inspection_date || null,
      body.bulan_expired || null,
      body.alert_days ?? null,
      body.status || null,
      body.keterangan?.trim() || null,
      id,
    ]
  );

  const updated = await queryOne(`${BASE_SELECT} WHERE l.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(updated) });
});

export const DELETE = handleApiRoute(async (_request, context) => {
  await requireSuperadmin();
  const { id } = await context.params;
  await query(`DELETE FROM tr_lsa_ffa WHERE id = ?`, [id]);
  return NextResponse.json({ success: true });
});
