import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth } from "@/lib/auth";
import { formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT s.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_security_record s
  LEFT JOIN ms_kapal k ON k.id = s.kapal_id
`;

export const GET = handleApiRoute(async () => {
  await requireAuth();
  const rows = await query(
    `${BASE_SELECT} ORDER BY s.tahun DESC, s.bulan DESC, s.no_urut ASC`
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
    `INSERT INTO tr_security_record
      (id, kapal_id, tahun, bulan, no_urut, tanggal, deskripsi, keterangan, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      body.kapal_id || null,
      Number(body.tahun),
      Number(body.bulan),
      body.no_urut ?? null,
      body.tanggal || null,
      body.deskripsi?.trim() || null,
      body.keterangan?.trim() || null,
      body.status || "open",
      user.id,
    ]
  );

  const created = await queryOne(`${BASE_SELECT} WHERE s.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(created) }, { status: 201 });
});
