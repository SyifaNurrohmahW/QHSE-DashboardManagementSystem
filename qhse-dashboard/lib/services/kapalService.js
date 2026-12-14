import { apiFetch } from "@/lib/api-client";

function normalizeKapalPayload(payload) {
  return {
    kode_kapal: (payload.kode_kapal ?? payload.kodeKapal)?.trim(),
    nama_kapal: (payload.nama_kapal ?? payload.namaKapal)?.trim(),
    tipe_kapal: payload.tipe_kapal ?? payload.tipeKapal,
    area: payload.area ?? payload.areaOperasi,
    owner_group: (payload.owner_group ?? payload.ownerGroup)?.trim() || null,
    status: payload.status || "Aktif",
  };
}

export function mapKapalFromRow(row) {
  return {
    id: row.id,
    kodeKapal: row.kode_kapal || "",
    namaKapal: row.nama_kapal || "",
    tipeKapal: row.tipe_kapal || "",
    ownerGroup: row.owner_group || "",
    areaOperasi: row.area || "",
    status: row.status || "Aktif",
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function getKapalList() {
  const { data } = await apiFetch("/api/kapal");
  return data.map(mapKapalFromRow);
}

export async function getKapalById(id) {
  const { data } = await apiFetch(`/api/kapal/${encodeURIComponent(id)}`);
  return mapKapalFromRow(data);
}

export async function createKapal(payload) {
  const { data } = await apiFetch("/api/kapal", {
    method: "POST",
    body: normalizeKapalPayload(payload),
  });
  return mapKapalFromRow(data);
}

export async function updateKapal(id, payload) {
  const { data } = await apiFetch(`/api/kapal/${encodeURIComponent(id)}`, {
    method: "PATCH",
    body: normalizeKapalPayload(payload),
  });
  return mapKapalFromRow(data);
}

export async function getKapalUsage(id) {
  const { data } = await apiFetch(
    `/api/kapal/${encodeURIComponent(id)}?usage=true`
  );
  return data || [];
}

export async function deleteKapal(id) {
  await apiFetch(`/api/kapal/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return true;
}

export async function searchKapal(keyword) {
  const searchText = keyword?.trim() || "";
  const url = searchText
    ? `/api/kapal?search=${encodeURIComponent(searchText)}`
    : "/api/kapal";
  const { data } = await apiFetch(url);
  return data.map(mapKapalFromRow);
}

export async function getKapalOptions() {
  const { data } = await apiFetch("/api/kapal");

  return data.map((item) => ({
    label: item.kode_kapal
      ? `${item.nama_kapal} (${item.kode_kapal})`
      : item.nama_kapal,
    value: item.id,
    nama_kapal: item.nama_kapal,
    kode_kapal: item.kode_kapal,
    tipe_kapal: item.tipe_kapal,
    area: item.area,
  }));
}
