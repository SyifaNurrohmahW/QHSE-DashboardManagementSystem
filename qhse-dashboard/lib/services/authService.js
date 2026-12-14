import { apiFetch } from "@/lib/api-client";

export async function loginWithEmail(email, password) {
  return apiFetch("/api/auth/login", {
    method: "POST",
    body: { email, password },
  });
}

export async function logoutUser() {
  await apiFetch("/api/auth/logout", {
    method: "POST",
  });
  return true;
}

export async function getCurrentUser() {
  const data = await apiFetch("/api/auth/session");
  return data?.user || null;
}

export async function getCurrentSession() {
  const data = await apiFetch("/api/auth/session");
  return data?.session || null;
}

export async function getCurrentUserRole() {
  const data = await apiFetch("/api/auth/session");
  return data?.user?.role || null;
}

export async function updateCurrentUserPassword(oldPassword, newPassword) {
  await apiFetch("/api/auth/change-password", {
    method: "POST",
    body: { oldPassword, newPassword },
  });
  return true;
}

export async function resetPassword() {
  throw new Error(
    "Reset password via email belum aktif setelah migrasi dari Supabase. Hubungi superadmin untuk reset password."
  );
}
