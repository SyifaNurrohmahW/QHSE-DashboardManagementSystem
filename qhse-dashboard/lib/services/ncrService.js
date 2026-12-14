import { apiFetch } from "@/lib/api-client";

function toDatabasePayload(payload) {
  return {
    kapal_id: payload.kapal_id || null,
    ncr_no: payload.ncrNo?.trim() || payload.ncr_no?.trim() || null,
    tanggal_release: payload.tanggalRelease || payload.tanggal_release || null,
    section: payload.section?.trim() || null,
    status_ncr: payload.statusNcr || payload.status_ncr || null,
    temuan: payload.temuan?.trim() || null,
    akar_masalah:
      payload.akarMasalah?.trim() || payload.akar_masalah?.trim() || null,
    corrective_action:
      payload.correctiveAction?.trim() ||
      payload.corrective_action?.trim() ||
      null,
    preventive_action:
      payload.preventiveAction?.trim() ||
      payload.preventive_action?.trim() ||
      null,
    due_date: payload.dueDate || payload.due_date || null,
    status: payload.status || "open",
  };
}

function fromDatabaseRow(row) {
  return {
    id: row.id,
    kapal_id: row.kapal_id,
    kapal: row.ms_kapal?.nama_kapal || "-",
    kodeKapal: row.ms_kapal?.kode_kapal || "",
    ncrNo: row.ncr_no || "",
    tanggalRelease: row.tanggal_release || "",
    section: row.section || "",
    statusNcr: row.status_ncr || "",
    temuan: row.temuan || "",
    akarMasalah: row.akar_masalah || "",
    correctiveAction: row.corrective_action || "",
    preventiveAction: row.preventive_action || "",
    dueDate: row.due_date || "",
    status: row.status || "open",
    createdBy: row.created_by,
    closedBy: row.closed_by,
    closedAt: row.closed_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getNcrList() {
  const { data } = await apiFetch("/api/ncr");
  return data.map(fromDatabaseRow);
}

export async function getNcrById(id) {
  const { data } = await apiFetch(`/api/ncr/${encodeURIComponent(id)}`);
  return fromDatabaseRow(data);
}

export async function createNcr(payload) {
  const { data } = await apiFetch("/api/ncr", {
    method: "POST",
    body: toDatabasePayload(payload),
  });
  return fromDatabaseRow(data);
}

export async function updateNcr(id, payload) {
  const { data } = await apiFetch(`/api/ncr/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: toDatabasePayload(payload),
  });
  return fromDatabaseRow(data);
}

export async function closeNcr(id) {
  const { data } = await apiFetch(`/api/ncr/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { action: "close" },
  });
  return fromDatabaseRow(data);
}

export async function reopenNcr(id) {
  const { data } = await apiFetch(`/api/ncr/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: { action: "reopen" },
  });
  return fromDatabaseRow(data);
}

export async function deleteNcr(id) {
  await apiFetch(`/api/ncr/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return true;
}

export async function searchNcr(keyword) {
  const searchText = keyword?.trim();
  if (!searchText) {
    return getNcrList();
  }

  const { data } = await apiFetch(
    `/api/ncr?search=${encodeURIComponent(searchText)}`
  );
  return data.map(fromDatabaseRow);
}
