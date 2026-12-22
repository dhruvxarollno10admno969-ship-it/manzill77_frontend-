import { auth } from "../firebase";

// Same-origin by default: nginx proxies /api to the backend in production,
// and the Vite dev server proxies it locally (see vite.config.js).
export const API_BASE_URL = (import.meta.env.VITE_BACKEND_URL || "").replace(
  /\/+$/,
  ""
);

export class ApiError extends Error {
  constructor(message, { status, code, details } = {}) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Call the MANZILL77 API. Attaches the signed-in user's Firebase ID token
 * when `auth` is true (the default) and turns error responses into ApiError.
 */
export async function apiRequest(
  path,
  { method = "GET", body, headers = {}, auth: withAuth = true, signal } = {}
) {
  const finalHeaders = { ...headers };
  const isForm = typeof FormData !== "undefined" && body instanceof FormData;

  if (body !== undefined && !isForm) {
    finalHeaders["Content-Type"] = "application/json";
  }

  if (withAuth && auth.currentUser) {
    finalHeaders.Authorization = `Bearer ${await auth.currentUser.getIdToken()}`;
  }

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error.name === "AbortError") throw error;
    throw new ApiError(
      "Could not reach the server. Check your connection and try again.",
      { code: "NETWORK" }
    );
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new ApiError(data.message || `Request failed (${response.status}).`, {
      status: response.status,
      code: data.code,
      details: data.details,
    });
  }

  return data;
}
