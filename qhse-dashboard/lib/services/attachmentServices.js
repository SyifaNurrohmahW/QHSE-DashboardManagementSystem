import { apiFetch } from "@/lib/api-client";
import { getCurrentUser } from "@/lib/services/authService";

export const ATTACHMENT_MODULE_OPTIONS = [
  { label: "Incident Report", value: "incident" },
  { label: "Hazard Report", value: "hazard_report" },
  { label: "NCR", value: "ncr" },
  { label: "Security Record", value: "security_record" },
  { label: "STF & VIR", value: "stf_vir" },
  { label: "LSA & FFA", value: "lsa_ffa" },
];

function formatRoleName(role) {
  const labels = {
    superadmin: "Super Admin",
    admin: "Admin",
    viewer: "Viewer",
  };
  return labels[role] || role || "";
}

function getDisplayNameFromUser(user, role = "") {
  const metadata = user?.user_metadata || {};
  return (
    metadata.full_name ||
    metadata.name ||
    metadata.display_name ||
    formatRoleName(role) ||
    user?.email?.split("@")[0] ||
    "User"
  );
}

function isUuid(value) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    String(value || "")
  );
}

export async function getCurrentAttachmentUploaderName() {
  const user = await getCurrentUser();
  if (!user) throw new Error("User belum login.");
  return getDisplayNameFromUser(user, user.role);
}

function resolveUploadedBy(row) {
  if (row.uploader_name) return row.uploader_name;
  if (row.uploader_role) return formatRoleName(row.uploader_role);
  if (row.uploader_email) return row.uploader_email.split("@")[0];
  if (!row.uploaded_by) return "-";
  if (isUuid(row.uploaded_by)) return "Super Admin";
  return row.uploaded_by;
}

function fromDatabaseRow(row) {
  return {
    id: row.id,
    moduleName: row.module_name,
    recordId: row.record_id,
    fileName: row.file_name,
    fileUrl: row.file_url,
    uploadedBy: resolveUploadedBy(row),
    uploadedAt: row.uploaded_at,
  };
}

export async function getAttachments() {
  const { data } = await apiFetch("/api/attachments");
  return (data || []).map(fromDatabaseRow);
}

export async function getAttachmentsByRecord(moduleName, recordId) {
  const { data } = await apiFetch(
    `/api/attachments?moduleName=${encodeURIComponent(
      moduleName
    )}&recordId=${encodeURIComponent(recordId)}`
  );
  return (data || []).map(fromDatabaseRow);
}

export async function uploadAttachment({ moduleName, recordId, file }) {
  if (!moduleName) throw new Error("Module wajib dipilih.");
  if (!recordId) throw new Error("Record wajib dipilih.");
  if (!file) throw new Error("File wajib dipilih.");

  const formData = new FormData();
  formData.append("moduleName", moduleName);
  formData.append("recordId", recordId);
  formData.append("file", file);

  const { data } = await apiFetch("/api/attachments", {
    method: "POST",
    body: formData,
  });

  return fromDatabaseRow(data);
}

export async function deleteAttachment(id) {
  await apiFetch(`/api/attachments/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  return true;
}

export async function getAttachmentRecordOptions(moduleName) {
  if (!moduleName) return [];
  const { data } = await apiFetch(
    `/api/attachments?optionsModule=${encodeURIComponent(moduleName)}`
  );
  return data || [];
}
