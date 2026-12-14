import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth } from "@/lib/auth";
import { formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT sv.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_stf_vir sv
  LEFT JOIN ms_kapal k ON k.id = sv.kapal_id
`;

export const GET = handleApiRoute(async () => {
  await requireAuth();
  const rows = await query(
    `${BASE_SELECT} ORDER BY sv.tahun DESC, sv.bulan DESC, sv.created_at DESC`
  );
  return NextResponse.json({ data: rows.map(formatRowWithKapal) });
});

export const POST = handleApiRoute(async (request) => {
  const user = await requireAdmin();
  const body = await request.json();

  if (!body?.kapal_id || !body?.tahun || !body?.bulan || !body?.tipe_report) {
    throw new ApiError(400, "Kapal, tahun, bulan, dan tipe report wajib diisi.");
  }

  const id = crypto.randomUUID();
  await query(
    `INSERT INTO tr_stf_vir
      (id, kapal_id, tahun, bulan, tipe_report, target, total, keterangan, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      body.kapal_id,
      Number(body.tahun),
      Number(body.bulan),
      body.tipe_report,
      Number(body.target ?? 0),
      Number(body.total ?? 0),
      body.keterangan?.trim() || null,
      user.id,
    ]
  );

  const created = await queryOne(`${BASE_SELECT} WHERE sv.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(created) }, { status: 201 });
});
