import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth, requireSuperadmin } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

function toDbJenisLaporan(value) {
  if (!value || value === "monthly" || value === "bulanan") return "bulanan";
  if (value === "quarterly" || value === "triwulan") return "triwulan";
  if (value === "yearly" || value === "tahunan") return "tahunan";
  return value;
}

export const GET = handleApiRoute(async (_request, context) => {
  await requireAuth();
  const { id } = await context.params;
  const row = await queryOne(`SELECT * FROM tr_laporan WHERE id = ? LIMIT 1`, [id]);
  if (!row) throw new ApiError(404, "Laporan tidak ditemukan.");
  return NextResponse.json({ data: row });
});

export const PATCH = handleApiRoute(async (request, context) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = await request.json();

  const existing = await queryOne(`SELECT id FROM tr_laporan WHERE id = ? LIMIT 1`, [id]);
  if (!existing) throw new ApiError(404, "Laporan tidak ditemukan.");

  await query(
    `UPDATE tr_laporan
     SET tahun = ?, bulan = ?, jenis_laporan = ?, total_manhours = ?, total_insiden = ?,
         total_hazard_report = ?, total_ncr = ?, total_stf_vir = ?, total_security_record = ?,
         catatan = ?, total_manpower_fleet = ?, total_manpower_shore = ?, total_manpower_all = ?,
         generated_at = CURRENT_TIMESTAMP(6)
     WHERE id = ?`,
    [
      Number(body.tahun),
      Number(body.bulan),
      toDbJenisLaporan(body.jenis_laporan),
      Number(body.total_manhours ?? 0),
      Number(body.total_insiden ?? 0),
      Number(body.total_hazard_report ?? 0),
      Number(body.total_ncr ?? 0),
      Number(body.total_stf_vir ?? 0),
      Number(body.total_security_record ?? 0),
      body.catatan?.trim() || null,
      Number(body.total_manpower_fleet ?? 0),
      Number(body.total_manpower_shore ?? 0),
      Number(body.total_manpower_all ?? 0),
      id,
    ]
  );

  const updated = await queryOne(`SELECT * FROM tr_laporan WHERE id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: updated });
});

export const DELETE = handleApiRoute(async (_request, context) => {
  await requireSuperadmin();
  const { id } = await context.params;
  await query(`DELETE FROM tr_laporan WHERE id = ?`, [id]);
  return NextResponse.json({ success: true });
});
