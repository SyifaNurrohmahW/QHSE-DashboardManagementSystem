import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth, requireSuperadmin } from "@/lib/auth";
import { handleApiRoute, toMysqlDatetime } from "@/lib/api-response";

export const GET = handleApiRoute(async (_request, context) => {
  await requireAuth();
  const { id } = await context.params;
  const noInsiden = decodeURIComponent(id);

  const row = await queryOne(
    `SELECT * FROM tr_insiden WHERE no_insiden = ? OR id = ? LIMIT 1`,
    [noInsiden, noInsiden]
  );
  if (!row) throw new ApiError(404, "Data insiden tidak ditemukan.");
  return NextResponse.json({ data: row });
});

export const PATCH = handleApiRoute(async (request, context) => {
  await requireAdmin();
  const { id } = await context.params;
  const noInsiden = decodeURIComponent(id);
  const body = await request.json();

  const existing = await queryOne(
    `SELECT id FROM tr_insiden WHERE no_insiden = ? OR id = ? LIMIT 1`,
    [noInsiden, noInsiden]
  );
  if (!existing) throw new ApiError(404, "Data insiden tidak ditemukan.");

  await query(
    `UPDATE tr_insiden
     SET no_insiden = ?, no_referensi_client = ?, tugboat_id = ?, barge_id = ?,
         tugboat_name = ?, barge_name = ?, tanggal_mulai = ?, tanggal_selesai = ?,
         durasi_downtime = ?, koordinat = ?, level = ?, kategori_insiden = ?,
         lokasi = ?, responsibility = ?, owner_group = ?, deskripsi = ?, status = ?,
         updated_at = CURRENT_TIMESTAMP(6)
     WHERE id = ?`,
    [
      body.no_insiden || noInsiden,
      body.no_referensi_client || null,
      body.tugboat_id || null,
      body.barge_id || null,
      body.tugboat_name || null,
      body.barge_name || null,
      toMysqlDatetime(body.tanggal_mulai),
      toMysqlDatetime(body.tanggal_selesai),
      body.durasi_downtime ?? null,
      body.koordinat || null,
      body.level || null,
      body.kategori_insiden,
      body.lokasi || null,
      body.responsibility || null,
      body.owner_group || null,
      body.deskripsi,
      body.status || "open",
      existing.id,
    ]
  );

  const updated = await queryOne(`SELECT * FROM tr_insiden WHERE id = ? LIMIT 1`, [existing.id]);
  return NextResponse.json({ data: updated });
});

export const DELETE = handleApiRoute(async (_request, context) => {
  await requireSuperadmin();
  const { id } = await context.params;
  const noInsiden = decodeURIComponent(id);
  await query(`DELETE FROM tr_insiden WHERE no_insiden = ? OR id = ?`, [noInsiden, noInsiden]);
  return NextResponse.json({ success: true });
});
