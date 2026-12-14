import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAuth } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

export const GET = handleApiRoute(async () => {
  await requireAuth();
  const rows = await query(
    `SELECT * FROM tr_manpower ORDER BY tahun DESC, bulan DESC, kategori ASC`
  );
  return NextResponse.json({ data: rows });
});

export const POST = handleApiRoute(async (request) => {
  const user = await requireAuth();
  const body = await request.json();

  if (!body?.tahun || !body?.bulan || !body?.kategori) {
    throw new ApiError(400, "Tahun, bulan, dan kategori manpower wajib diisi.");
  }

  const id = crypto.randomUUID();
  await query(
    `INSERT INTO tr_manpower
      (id, tahun, bulan, kategori, jumlah_orang, keterangan, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      Number(body.tahun),
      Number(body.bulan),
      body.kategori,
      Number(body.jumlah_orang ?? 0),
      body.keterangan?.trim() || null,
      user.id,
    ]
  );

  const created = await queryOne(`SELECT * FROM tr_manpower WHERE id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: created }, { status: 201 });
});
