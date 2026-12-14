import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth } from "@/lib/auth";
import { formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT h.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_hazard_report h
  LEFT JOIN ms_kapal k ON k.id = h.kapal_id
`;

export const GET = handleApiRoute(async () => {
  await requireAuth();
  const rows = await query(
    `${BASE_SELECT}
     ORDER BY (h.tanggal IS NULL) ASC, h.tanggal DESC, h.tahun DESC, h.bulan DESC`
  );
  return NextResponse.json({ data: rows.map(formatRowWithKapal) });
});

export const POST = handleApiRoute(async (request) => {
  const user = await requireAdmin();
  const body = await request.json();

  if (!body?.tahun || !body?.bulan) {
    throw new ApiError(400, "Tahun dan bulan wajib diisi.");
  }

  const id = crypto.randomUUID();
  await query(
    `INSERT INTO tr_hazard_report
      (id, kapal_id, tahun, bulan, target, total_report, keterangan, created_by, tanggal)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      body.kapal_id || null,
      Number(body.tahun),
      Number(body.bulan),
      Number(body.target ?? 0),
      Number(body.total_report ?? 0),
      body.keterangan?.trim() || null,
      user.id,
      body.tanggal || null,
    ]
  );

  const created = await queryOne(`${BASE_SELECT} WHERE h.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(created) }, { status: 201 });
});
