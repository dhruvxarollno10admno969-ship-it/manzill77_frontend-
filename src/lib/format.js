const inr = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

export const formatCurrency = (value) =>
  Number.isFinite(Number(value)) ? inr.format(Number(value)) : "--";

export function formatDuration(minutes) {
  const total = Number(minutes);
  if (!Number.isFinite(total)) return "--";
  if (total < 60) return `${total} min`;
  const h = Math.floor(total / 60);
  const m = total % 60;
  return m ? `${h} hr ${m} min` : `${h} hr`;
}

export const formatDistance = (km) =>
  Number.isFinite(Number(km)) ? `${Number(km).toFixed(1)} km` : "--";

export function newRequestId() {
  if (typeof crypto !== "undefined" && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  // Fallback for very old browsers.
  return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
    (+c ^ (Math.random() * 16) >> (+c / 4)).toString(16)
  );
}
