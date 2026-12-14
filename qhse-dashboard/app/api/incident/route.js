import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth } from "@/lib/auth";
import { handleApiRoute, toMysqlDatetime } from "@/lib/api-response";

export const GET = handleApiRoute(async (request) => {
  await requireAuth();
  const search = request.nextUrl.searchParams.get("search")?.trim() || "";

  const rows = search
    ? await query(
        `SELECT * FROM tr_insiden
         WHERE no_insiden LIKE ?
            OR no_referensi_client LIKE ?
            OR tugboat_name LIKE ?
            OR barge_name LIKE ?
            OR kategori_insiden LIKE ?
            OR lokasi LIKE ?
            OR deskripsi LIKE ?
         ORDER BY tanggal_mulai DESC`,
        Array(7).fill(`%${search}%`)
      )
    : await query(`SELECT * FROM tr_insiden ORDER BY tanggal_mulai DESC`);

  return NextResponse.json({ data: rows });
});

export const POST = handleApiRoute(async (request) => {
  const user = await requireAdmin();
  const body = await request.json();

  if (!body?.no_insiden || !body?.tanggal_mulai || !body?.kategori_insiden || !body?.deskripsi) {
    throw new ApiError(
      400,
      "Nomor insiden, tanggal mulai, kategori insiden, dan deskripsi wajib diisi."
    );
  }

  const id = crypto.randomUUID();
  await query(
    `INSERT INTO tr_insiden
      (id, no_insiden, no_referensi_client, tugboat_id, barge_id, tugboat_name, barge_name,
       tanggal_mulai, tanggal_selesai, durasi_downtime, koordinat, level, kategori_insiden,
       lokasi, responsibility, owner_group, deskripsi, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      body.no_insiden,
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
      user.id,
    ]
  );

  const created = await queryOne(`SELECT * FROM tr_insiden WHERE id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: created }, { status: 201 });
});
