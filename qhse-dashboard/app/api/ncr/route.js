import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { requireAdmin, requireAuth } from "@/lib/auth";
import { formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT n.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_ncr n
  LEFT JOIN ms_kapal k ON k.id = n.kapal_id
`;

export const GET = handleApiRoute(async (request) => {
  await requireAuth();
  const search = request.nextUrl.searchParams.get("search")?.trim() || "";

  const rows = search
    ? await query(
        `${BASE_SELECT}
         WHERE n.ncr_no LIKE ?
            OR n.section LIKE ?
            OR n.status_ncr LIKE ?
            OR n.temuan LIKE ?
            OR n.akar_masalah LIKE ?
            OR n.corrective_action LIKE ?
            OR n.preventive_action LIKE ?
         ORDER BY n.tanggal_release DESC, n.created_at DESC`,
        Array(7).fill(`%${search}%`)
      )
    : await query(`${BASE_SELECT} ORDER BY n.tanggal_release DESC, n.created_at DESC`);

  return NextResponse.json({ data: rows.map(formatRowWithKapal) });
});

export const POST = handleApiRoute(async (request) => {
  const user = await requireAdmin();
  const body = await request.json();

  const id = crypto.randomUUID();
  await query(
    `INSERT INTO tr_ncr
      (id, kapal_id, ncr_no, tanggal_release, section, status_ncr, temuan,
       akar_masalah, corrective_action, preventive_action, due_date, status, created_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      body.kapal_id || null,
      body.ncr_no?.trim() || null,
      body.tanggal_release || null,
      body.section?.trim() || null,
      body.status_ncr || null,
      body.temuan?.trim() || null,
      body.akar_masalah?.trim() || null,
      body.corrective_action?.trim() || null,
      body.preventive_action?.trim() || null,
      body.due_date || null,
      body.status || "open",
      user.id,
    ]
  );

  const created = await queryOne(`${BASE_SELECT} WHERE n.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(created) }, { status: 201 });
});
