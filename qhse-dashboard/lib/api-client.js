export async function apiFetch(url, options = {}) {
  const { headers: customHeaders, body, ...rest } = options;
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  const response = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    ...rest,
    headers: {
      ...(isFormData ? {} : { "Content-Type": "application/json" }),
      ...(customHeaders || {}),
    },
    body:
      body !== undefined && body !== null && !isFormData && typeof body !== "string"
        ? JSON.stringify(body)
        : body,
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const error = new Error(
      payload?.error || payload?.message || `Request failed (${response.status})`
    );
    if (payload?.code) error.code = payload.code;
    if (payload?.usage) error.usage = payload.usage;
    error.status = response.status;
    throw error;
  }

  return payload;
}
