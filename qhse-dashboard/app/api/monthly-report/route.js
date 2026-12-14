import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

function toDbJenisLaporan(value) {
  if (!value || value === "monthly" || value === "bulanan") return "bulanan";
  if (value === "quarterly" || value === "triwulan") return "triwulan";
  if (value === "yearly" || value === "tahunan") return "tahunan";
  return value;
}

export const GET = handleApiRoute(async (request) => {
  await requireAuth();
  const params = request.nextUrl.searchParams;
  const source = params.get("source") || "tr_laporan";
  const tahun = params.get("tahun");
  const bulan = params.get("bulan");

  if (source === "manhours_calc") {
    const rows = await query(`SELECT tahun, bulan, avg_no_of_crews FROM tr_manhours`);
    return NextResponse.json({ data: rows });
  }

  if (
    source === "vw_monthly_manhours" ||
    source === "vw_monthly_manpower_summary" ||
    source === "vw_monthly_report"
  ) {
    if (tahun && bulan) {
      const row = await queryOne(
        `SELECT * FROM \`${source}\` WHERE tahun = ? AND bulan = ? LIMIT 1`,
        [Number(tahun), Number(bulan)]
      );
      return NextResponse.json({ data: row });
    }

    const rows = await query(
      `SELECT * FROM \`${source}\` ORDER BY tahun DESC, bulan DESC`
    );
    return NextResponse.json({ data: rows });
  }

  if (tahun && bulan) {
    const jenis = toDbJenisLaporan(params.get("jenis_laporan"));
    const row = await queryOne(
      `SELECT * FROM tr_laporan
       WHERE tahun = ? AND bulan = ? AND jenis_laporan IN (?, ?)
       ORDER BY generated_at DESC
       LIMIT 1`,
      [Number(tahun), Number(bulan), jenis, params.get("jenis_laporan") || "monthly"]
    );
    return NextResponse.json({ data: row });
  }

  const rows = await query(
    `SELECT * FROM tr_laporan ORDER BY tahun DESC, bulan DESC, generated_at DESC`
  );
  return NextResponse.json({ data: rows });
});

export const POST = handleApiRoute(async (request) => {
  const user = await requireAdmin();
  const body = await request.json();

  if (!body?.tahun || !body?.bulan) {
    throw new ApiError(400, "Tahun dan bulan wajib diisi.");
  }

  const id = crypto.randomUUID();
  await query(
    `INSERT INTO tr_laporan
      (id, tahun, bulan, jenis_laporan, total_manhours, total_insiden,
       total_hazard_report, total_ncr, total_stf_vir, total_security_record,
       catatan, generated_by, total_manpower_fleet, total_manpower_shore, total_manpower_all)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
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
      user.id,
      Number(body.total_manpower_fleet ?? 0),
      Number(body.total_manpower_shore ?? 0),
      Number(body.total_manpower_all ?? 0),
    ]
  );

  const created = await queryOne(`SELECT * FROM tr_laporan WHERE id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: created }, { status: 201 });
});
