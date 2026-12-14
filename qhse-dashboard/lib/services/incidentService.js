import { apiFetch } from "@/lib/api-client";

function normalizeStatus(status) {
  const normalized = String(status || "open")
    .trim()
    .toLowerCase()
    .replaceAll(" ", "_")
    .replaceAll("-", "_");

  const statusMap = {
    open: "open",
    on_progress: "on_progress",
    progress: "on_progress",
    closed: "closed",
    close: "closed",
    overdue: "overdue",
  };

  return statusMap[normalized] || normalized || "open";
}

function calculateDowntimeDays(start, end) {
  if (!start || !end) return null;

  const startDate = new Date(start);
  const endDate = new Date(end);
  if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) return null;

  const diff = endDate.getTime() - startDate.getTime();
  if (diff < 0) return null;

  return Number((diff / (1000 * 60 * 60 * 24)).toFixed(2));
}

function toDatabasePayload(payload) {
  const calculatedDuration = calculateDowntimeDays(payload.start, payload.end);

  return {
    no_insiden: payload.id || payload.no_insiden,
    no_referensi_client: payload.ref || null,
    tugboat_id: payload.tugboat_id || null,
    barge_id: payload.barge_id || null,
    tugboat_name: payload.tugboat || payload.tugboat_name || null,
    barge_name: payload.barge || payload.barge_name || null,
    tanggal_mulai: payload.start || null,
    tanggal_selesai: payload.end || null,
    durasi_downtime: calculatedDuration,
    koordinat: payload.coord || null,
    level: payload.level || null,
    kategori_insiden: payload.category || null,
    lokasi: payload.location || null,
    responsibility: payload.resp || null,
    owner_group: payload.owner || null,
    deskripsi: payload.desc || null,
    status: normalizeStatus(payload.status),
  };
}

function fromDatabaseRow(row) {
  return {
    dbId: row.id,
    id: row.no_insiden,
    ref: row.no_referensi_client || "",
    tugboat_id: row.tugboat_id,
    barge_id: row.barge_id,
    tugboat: row.tugboat_name || "",
    barge: row.barge_name || "",
    start: row.tanggal_mulai || "",
    end: row.tanggal_selesai || "",
    duration: row.durasi_downtime ?? "",
    coord: row.koordinat || "",
    level: row.level || "",
    category: row.kategori_insiden || "",
    location: row.lokasi || "",
    resp: row.responsibility || "",
    owner: row.owner_group || "",
    desc: row.deskripsi || "",
    status: normalizeStatus(row.status),
  };
}

export async function getIncidentList() {
  const { data } = await apiFetch("/api/incident");
  return data.map(fromDatabaseRow);
}

export async function getIncidentById(noInsiden) {
  const { data } = await apiFetch(`/api/incident/${encodeURIComponent(noInsiden)}`);
  return fromDatabaseRow(data);
}

export async function createIncident(payload) {
  const { data } = await apiFetch("/api/incident", {
    method: "POST",
    body: toDatabasePayload(payload),
  });
  return fromDatabaseRow(data);
}

export async function updateIncident(noInsiden, payload) {
  const { data } = await apiFetch(`/api/incident/${encodeURIComponent(noInsiden)}`, {
    method: "PATCH",
    body: toDatabasePayload(payload),
  });
  return fromDatabaseRow(data);
}

export async function deleteIncident(noInsiden) {
  await apiFetch(`/api/incident/${encodeURIComponent(noInsiden)}`, {
    method: "DELETE",
  });
  return true;
}

export async function searchIncident(keyword) {
  const searchText = keyword?.trim();
  if (!searchText) {
    return getIncidentList();
  }

  const { data } = await apiFetch(
    `/api/incident?search=${encodeURIComponent(searchText)}`
  );
  return data.map(fromDatabaseRow);
}
