import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAdmin, requireAuth, requireSuperadmin } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

const KAPAL_RELATIONS = [
  { table: "tr_insiden", column: "tugboat_id", label: "Incident sebagai Tugboat" },
  { table: "tr_insiden", column: "barge_id", label: "Incident sebagai Barge" },
  { table: "tr_hazard_report", column: "kapal_id", label: "Hazard Report" },
  { table: "tr_ncr", column: "kapal_id", label: "NCR" },
  { table: "tr_security_record", column: "kapal_id", label: "Security Record" },
  { table: "tr_stf_vir", column: "kapal_id", label: "STF & VIR" },
  { table: "tr_lsa_ffa", column: "kapal_id", label: "LSA & FFA" },
  { table: "tr_manhours", column: "kapal_id", label: "Manhours" },
];

async function findKapalUsage(id) {
  const results = await Promise.all(
    KAPAL_RELATIONS.map(async (relation) => {
      const row = await queryOne(
        `SELECT COUNT(*) AS total FROM \`${relation.table}\` WHERE \`${relation.column}\` = ?`,
        [id]
      );
      return { ...relation, count: Number(row?.total || 0) };
    })
  );

  return results.filter((item) => item.count > 0);
}

export const GET = handleApiRoute(async (request, context) => {
  await requireAuth();
  const { id } = await context.params;
  const includeUsage = request.nextUrl.searchParams.get("usage") === "true";

  if (includeUsage) {
    const usage = await findKapalUsage(id);
    return NextResponse.json({ data: usage });
  }

  const row = await queryOne(`SELECT * FROM ms_kapal WHERE id = ? LIMIT 1`, [id]);
  if (!row) {
    throw new ApiError(404, "Kapal tidak ditemukan.");
  }

  return NextResponse.json({ data: row });
});

export const PATCH = handleApiRoute(async (request, context) => {
  await requireAdmin();
  const { id } = await context.params;
  const body = await request.json();

  const existing = await queryOne(`SELECT id FROM ms_kapal WHERE id = ? LIMIT 1`, [id]);
  if (!existing) {
    throw new ApiError(404, "Kapal tidak ditemukan.");
  }

  await query(
    `UPDATE ms_kapal
     SET kode_kapal = ?, nama_kapal = ?, tipe_kapal = ?, owner_group = ?, area = ?, status = ?,
         updated_at = CURRENT_TIMESTAMP(6)
     WHERE id = ?`,
    [
      body?.kode_kapal?.trim(),
      body?.nama_kapal?.trim(),
      body?.tipe_kapal,
      body?.owner_group?.trim() || null,
      body?.area,
      body?.status || "Aktif",
      id,
    ]
  );

  const updated = await queryOne(`SELECT * FROM ms_kapal WHERE id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: updated });
});

export const DELETE = handleApiRoute(async (_request, context) => {
  await requireSuperadmin();
  const { id } = await context.params;

  const usage = await findKapalUsage(id);
  if (usage.length > 0) {
    const usageText = usage.map((item) => `${item.label} (${item.count})`).join(", ");
    throw new ApiError(
      409,
      `Kapal belum bisa dihapus karena masih dipakai di: ${usageText}. Hapus atau pindahkan data terkait terlebih dahulu.`,
      { code: "KAPAL_IN_USE", usage }
    );
  }

  await query(`DELETE FROM ms_kapal WHERE id = ?`, [id]);
  return NextResponse.json({ success: true });
});
