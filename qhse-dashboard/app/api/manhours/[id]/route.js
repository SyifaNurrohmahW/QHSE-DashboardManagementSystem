import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth, requireSuperadmin } from "@/lib/auth";
import { computeManhoursFields, formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT m.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_manhours m
  LEFT JOIN ms_kapal k ON k.id = m.kapal_id
`;

export const GET = handleApiRoute(async (_request, context) => {
  await requireAuth();
  const { id } = await context.params;
  const row = await queryOne(`${BASE_SELECT} WHERE m.id = ? LIMIT 1`, [id]);
  if (!row) throw new ApiError(404, "Data manhours tidak ditemukan.");
  return NextResponse.json({ data: formatRowWithKapal(row) });
});

export const PATCH = handleApiRoute(async (request, context) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = await request.json();

  const existing = await queryOne(`SELECT id FROM tr_manhours WHERE id = ? LIMIT 1`, [id]);
  if (!existing) throw new ApiError(404, "Data manhours tidak ditemukan.");

  const calc = computeManhoursFields(body);

  await query(
    `UPDATE tr_manhours
     SET kapal_id = ?, tahun = ?, bulan = ?, area = ?, avg_no_of_crews = ?,
         manhours = ?, keterangan = ?, tipe_kapal = ?, standard_crew = ?,
         allowance_percent = ?, days_in_month = ?, updated_at = CURRENT_TIMESTAMP(6)
     WHERE id = ?`,
    [
      body.kapal_id,
      Number(body.tahun),
      Number(body.bulan),
      body.area,
      calc.avgCrews,
      calc.manhours,
      body.keterangan?.trim() || null,
      body.tipe_kapal,
      body.standard_crew ?? null,
      calc.allowancePercent,
      calc.daysInMonth,
      id,
    ]
  );

  const updated = await queryOne(`${BASE_SELECT} WHERE m.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(updated) });
});

export const DELETE = handleApiRoute(async (_request, context) => {
  await requireSuperadmin();
  const { id } = await context.params;
  await query(`DELETE FROM tr_manhours WHERE id = ?`, [id]);
  return NextResponse.json({ success: true });
});
