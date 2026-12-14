import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth } from "@/lib/auth";
import { formatRowWithKapal, handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT l.*, k.kode_kapal AS kapal_kode, k.nama_kapal AS kapal_nama
  FROM tr_lsa_ffa l
  LEFT JOIN ms_kapal k ON k.id = l.kapal_id
`;

function normalizeDbEquipment(value) {
  if (value === "PMK_II") return "PMK";
  return value;
}

export const GET = handleApiRoute(async (request) => {
  await requireAuth();
  const search = request.nextUrl.searchParams.get("search")?.trim() || "";

  const rows = search
    ? await query(
        `${BASE_SELECT}
         WHERE l.qty LIKE ? OR l.bulan_expired LIKE ? OR l.keterangan LIKE ?
         ORDER BY l.next_inspection_date ASC`,
        [`%${search}%`, `%${search}%`, `%${search}%`]
      )
    : await query(`${BASE_SELECT} ORDER BY l.next_inspection_date ASC`);

  return NextResponse.json({ data: rows.map(formatRowWithKapal) });
});

export const POST = handleApiRoute(async (request) => {
  const user = await requireAdmin();
  const body = await request.json();

  if (!body?.kapal_id || !body?.jenis_equipment) {
    throw new ApiError(400, "Kapal dan jenis equipment wajib diisi.");
  }

  const id = crypto.randomUUID();
  await query(
    `INSERT INTO tr_lsa_ffa
      (id, kapal_id, jenis_equipment, qty, last_inspection_date, next_inspection_date,
       bulan_expired, alert_days, status, keterangan, inspected_by)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      body.kapal_id,
      normalizeDbEquipment(body.jenis_equipment),
      body.qty ?? null,
      body.last_inspection_date || null,
      body.next_inspection_date || null,
      body.bulan_expired || null,
      body.alert_days ?? null,
      body.status || null,
      body.keterangan?.trim() || null,
      user.id,
    ]
  );

  const created = await queryOne(`${BASE_SELECT} WHERE l.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: formatRowWithKapal(created) }, { status: 201 });
});
