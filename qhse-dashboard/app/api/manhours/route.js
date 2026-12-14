import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth } from "@/lib/auth";
import { computeManhoursFields, formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT m.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_manhours m
  LEFT JOIN ms_kapal k ON k.id = m.kapal_id
`;

export const GET = handleApiRoute(async (request) => {
  await requireAuth();
  const search = request.nextUrl.searchParams.get("search")?.trim() || "";

  const rows = search
    ? await query(
        `${BASE_SELECT}
         WHERE m.keterangan LIKE ?
         ORDER BY m.tahun DESC, m.bulan DESC, m.created_at DESC`,
        [`%${search}%`]
      )
    : await query(
        `${BASE_SELECT}
         ORDER BY m.tahun DESC, m.bulan DESC, m.created_at DESC`
      );

  return NextResponse.json({ data: rows.map(formatRowWithKapal) });
});

export const POST = handleApiRoute(async (request) => {
  const user = await requireAdmin();
  const body = await request.json();

  if (!body?.kapal_id || !body?.tahun || !body?.bulan || !body?.area || !body?.tipe_kapal) {
    throw new ApiError(400, "Kapal, tahun, bulan, area, dan tipe kapal wajib diisi.");
  }

  const calc = computeManhoursFields(body);
  const id = crypto.randomUUID();

  await query(
    `INSERT INTO tr_manhours
      (id, kapal_id, tahun, bulan, area, avg_no_of_crews, manhours, keterangan,
       created_by, tipe_kapal, standard_crew, allowance_percent, days_in_month)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      body.kapal_id,
      Number(body.tahun),
      Number(body.bulan),
      body.area,
      calc.avgCrews,
      calc.manhours,
      body.keterangan?.trim() || null,
      user.id,
      body.tipe_kapal,
      body.standard_crew ?? null,
      calc.allowancePercent,
      calc.daysInMonth,
    ]
  );

  const created = await queryOne(`${BASE_SELECT} WHERE m.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(created) }, { status: 201 });
});
