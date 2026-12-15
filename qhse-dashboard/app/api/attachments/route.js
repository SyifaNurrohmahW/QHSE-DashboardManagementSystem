import crypto from "node:crypto";
import { del, put } from "@vercel/blob";
import { NextResponse } from "next/server";
import { query, queryOne } from "@/lib/db";
import { ApiError, requireAuth } from "@/lib/auth";
import { handleApiRoute } from "@/lib/api-response";

const BASE_SELECT = `
  SELECT a.*, u.full_name AS uploader_name, u.role AS uploader_role, u.email AS uploader_email
  FROM tr_attachments a
  LEFT JOIN ms_users u ON u.id = a.uploaded_by
`;

function sanitizeFileName(fileName) {
  return String(fileName || "file")
    .toLowerCase()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9._-]/g, "");
}

function getBlobPath(moduleName, recordId, fileName) {
  const cleanModule = String(moduleName || "general")
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9_-]/g, "");
  return `attachments/${cleanModule}/${recordId}/${Date.now()}-${sanitizeFileName(fileName)}`;
}

async function fetchModuleRecordOptions(moduleName) {
  switch (moduleName) {
    case "incident": {
      const rows = await query(
        `SELECT id, no_insiden, tanggal_mulai, deskripsi FROM tr_insiden ORDER BY tanggal_mulai DESC`
      );
      return rows.map((item) => ({
        value: item.id,
        label: item.no_insiden || item.id,
        description: item.deskripsi || "",
      }));
    }
    case "hazard_report": {
      const rows = await query(
        `SELECT h.id, h.tahun, h.bulan, k.nama_kapal, k.kode_kapal
         FROM tr_hazard_report h
         LEFT JOIN ms_kapal k ON k.id = h.kapal_id
         ORDER BY h.tahun DESC, h.bulan DESC`
      );
      return rows.map((item) => ({
        value: item.id,
        label: `${item.nama_kapal || "Kapal"} - ${item.bulan}/${item.tahun}`,
        description: item.kode_kapal || "",
      }));
    }
    case "ncr": {
      const rows = await query(
        `SELECT n.id, n.ncr_no, n.tanggal_release, n.section, k.nama_kapal
         FROM tr_ncr n
         LEFT JOIN ms_kapal k ON k.id = n.kapal_id
         ORDER BY n.tanggal_release DESC`
      );
      return rows.map((item) => ({
        value: item.id,
        label: item.ncr_no || item.id,
        description: `${item.nama_kapal || "-"} • ${item.section || "-"}`,
      }));
    }
    case "security_record": {
      const rows = await query(
        `SELECT s.id, s.tahun, s.bulan, s.no_urut, k.nama_kapal
         FROM tr_security_record s
         LEFT JOIN ms_kapal k ON k.id = s.kapal_id
         ORDER BY s.tanggal DESC`
      );
      return rows.map((item) => ({
        value: item.id,
        label: `SEC-${item.tahun}-${String(item.no_urut || 0).padStart(3, "0")}`,
        description: `${item.nama_kapal || "-"} • Bulan ${item.bulan}`,
      }));
    }
    case "stf_vir": {
      const rows = await query(
        `SELECT sv.id, sv.tahun, sv.bulan, sv.tipe_report, k.nama_kapal
         FROM tr_stf_vir sv
         LEFT JOIN ms_kapal k ON k.id = sv.kapal_id
         ORDER BY sv.tahun DESC, sv.bulan DESC`
      );
      return rows.map((item) => ({
        value: item.id,
        label: `${item.tipe_report || "STF/VIR"} - ${item.bulan}/${item.tahun}`,
        description: item.nama_kapal || "-",
      }));
    }
    case "lsa_ffa": {
      const rows = await query(
        `SELECT l.id, l.jenis_equipment, l.next_inspection_date, k.nama_kapal
         FROM tr_lsa_ffa l
         LEFT JOIN ms_kapal k ON k.id = l.kapal_id
         ORDER BY l.next_inspection_date ASC`
      );
      return rows.map((item) => ({
        value: item.id,
        label: item.jenis_equipment || item.id,
        description: `${item.nama_kapal || "-"} • ${item.next_inspection_date || "-"}`,
      }));
    }
    default:
      return [];
  }
}

export const GET = handleApiRoute(async (request) => {
  await requireAuth();
  const params = request.nextUrl.searchParams;
  const optionsModule = params.get("optionsModule");

  if (optionsModule) {
    const options = await fetchModuleRecordOptions(optionsModule);
    return NextResponse.json({ data: options });
  }

  const moduleName = params.get("moduleName");
  const recordId = params.get("recordId");

  const rows =
    moduleName && recordId
      ? await query(
          `${BASE_SELECT}
           WHERE a.module_name = ? AND a.record_id = ?
           ORDER BY a.uploaded_at DESC`,
          [moduleName, recordId]
        )
      : await query(`${BASE_SELECT} ORDER BY a.uploaded_at DESC`);

  return NextResponse.json({ data: rows });
});

export const POST = handleApiRoute(async (request) => {
  const user = await requireAuth();

  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    throw new ApiError(
      500,
      "Vercel Blob belum dikonfigurasi (BLOB_STORE_ID atau BLOB_READ_WRITE_TOKEN tidak ditemukan)."
    );
  }

  const formData = await request.formData();
  const moduleName = formData.get("moduleName");
  const recordId = formData.get("recordId");
  const file = formData.get("file");

  if (!moduleName) throw new ApiError(400, "Module wajib dipilih.");
  if (!recordId) throw new ApiError(400, "Record wajib dipilih.");
  if (!file || typeof file === "string") {
    throw new ApiError(400, "File wajib dipilih.");
  }

  const blobPath = getBlobPath(moduleName, recordId, file.name);
  const blob = await put(blobPath, file, {
    access: "public",
    addRandomSuffix: false,
  });

  const id = crypto.randomUUID();
  try {
    await query(
      `INSERT INTO tr_attachments
        (id, module_name, record_id, file_name, file_url, uploaded_by)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [id, String(moduleName), String(recordId), file.name, blob.url, user.id]
    );
  } catch (dbError) {
    await del(blob.url).catch(() => {});
    throw dbError;
  }

  const created = await queryOne(`${BASE_SELECT} WHERE a.id = ? LIMIT 1`, [id]);
  return NextResponse.json({ data: created }, { status: 201 });
});
