import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

export const GET = handleApiRoute(async (request) => {
  await requireAuth();
  const search = request.nextUrl.searchParams.get("search")?.trim() || "";

  const rows = search
    ? await query(
        `SELECT * FROM ms_kapal
         WHERE kode_kapal LIKE ? OR nama_kapal LIKE ?
         ORDER BY nama_kapal ASC`,
        [`%${search}%`, `%${search}%`]
      )
    : await query(`SELECT * FROM ms_kapal ORDER BY nama_kapal ASC`);

  return NextResponse.json({ data: rows });
});

export const POST = handleApiRoute(async (request) => {
  const user = await requireAdmin();
  const body = await request.json();

  const kodeKapal = body?.kode_kapal?.trim();
  const namaKapal = body?.nama_kapal?.trim();
  const tipeKapal = body?.tipe_kapal;
  const area = body?.area;
  const ownerGroup = body?.owner_group?.trim() || null;
  const status = body?.status || "Aktif";

  if (!kodeKapal || !namaKapal || !tipeKapal || !area) {
    throw new ApiError(400, "Kode kapal, nama kapal, tipe kapal, dan area wajib diisi.");
  }

  const id = crypto.randomUUID();
  await query(
    `INSERT INTO ms_kapal
      (id, kode_kapal, nama_kapal, tipe_kapal, owner_group, area, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [id, kodeKapal, namaKapal, tipeKapal, ownerGroup, area, status, user.id]
  );

  const created = await queryOne(`SELECT * FROM ms_kapal WHERE id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: created }, { status: 201 });
});
