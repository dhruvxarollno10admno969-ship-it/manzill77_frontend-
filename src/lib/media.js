/**
 * Older vehicle records store absolute upload URLs from a developer machine
 * (e.g. http://localhost:5000/uploads/...). Rewrite any /uploads/ URL to a
 * same-origin path so images load wherever the site is served.
 */
export function resolveMediaUrl(url) {
  if (!url || typeof url !== "string") return "";

  const trimmed = url.trim();
  const uploadsIndex = trimmed.indexOf("/uploads/");

  if (uploadsIndex !== -1) {
    const base = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "");
    return `${base}${trimmed.slice(uploadsIndex)}`;
  }

  return trimmed;
}
