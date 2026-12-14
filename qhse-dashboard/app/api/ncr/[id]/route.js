import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth, requireSuperadmin } from "@/lib/auth";
import { formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT n.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_ncr n
  LEFT JOIN ms_kapal k ON k.id = n.kapal_id
`;

export const GET = handleApiRoute(async (_request, context) => {
  await requireAuth();
  const { id } = await context.params;
  const row = await queryOne(`${BASE_SELECT} WHERE n.id = ? LIMIT 1`, [id]);
  if (!row) throw new ApiError(404, "Data NCR tidak ditemukan.");
  return NextResponse.json({ data: formatRowWithKapal(row) });
});

export const PATCH = handleApiRoute(async (request, context) => {
  const user = await requireAdmin();
  const { id } = await context.params;
  const body = await request.json();

  const existing = await queryOne(`SELECT id FROM tr_ncr WHERE id = ? LIMIT 1`, [id]);
  if (!existing) throw new ApiError(404, "Data NCR tidak ditemukan.");

  if (body?.action === "close") {
    await query(
      `UPDATE tr_ncr
       SET status = 'closed', closed_by = ?, closed_at = CURRENT_TIMESTAMP(6),
           updated_at = CURRENT_TIMESTAMP(6)
       WHERE id = ?`,
      [user.id, id]
    );
  } else if (body?.action === "reopen") {
    await query(
      `UPDATE tr_ncr
       SET status = 'open', closed_by = NULL, closed_at = NULL,
           updated_at = CURRENT_TIMESTAMP(6)
       WHERE id = ?`,
      [id]
    );
  } else {
    await query(
      `UPDATE tr_ncr
       SET kapal_id = ?, ncr_no = ?, tanggal_release = ?, section = ?, status_ncr = ?,
           temuan = ?, akar_masalah = ?, corrective_action = ?, preventive_action = ?,
           due_date = ?, status = ?, updated_at = CURRENT_TIMESTAMP(6)
       WHERE id = ?`,
      [
        body.kapal_id || null,
        body.ncr_no?.trim() || null,
        body.tanggal_release || null,
        body.section?.trim() || null,
        body.status_ncr || null,
        body.temuan?.trim() || null,
        body.akar_masalah?.trim() || null,
        body.corrective_action?.trim() || null,
        body.preventive_action?.trim() || null,
        body.due_date || null,
        body.status || "open",
        id,
      ]
    );
  }

  const updated = await queryOne(`${BASE_SELECT} WHERE n.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(updated) });
});

export const DELETE = handleApiRoute(async (_request, context) => {
  await requireSuperadmin();
  const { id } = await context.params;
  await query(`DELETE FROM tr_ncr WHERE id = ?`, [id]);
  return NextResponse.json({ success: true });
});
