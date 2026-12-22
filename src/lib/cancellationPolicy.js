import { useEffect, useState } from "react";
import { apiRequest } from "./api";

// One request per page load; the policy rarely changes.
let pending = null;

export function loadCancellationPolicy() {
  if (!pending) {
    pending = apiRequest("/api/bookings/cancellation-policy", { auth: false })
      .then(({ policy }) => policy)
      .catch((error) => {
        pending = null; // allow a retry next time
        throw error;
      });
  }
  return pending;
}

/** The live cancellation policy, or null while loading / if unavailable. */
export function useCancellationPolicy() {
  const [policy, setPolicy] = useState(null);

  useEffect(() => {
    let active = true;
    loadCancellationPolicy()
      .then((value) => active && setPolicy(value))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  return policy;
}

/** One-line summary, e.g. for the booking page. */
export function summarizePolicy(policy) {
  if (!policy) return "";
  if (!policy.enabled) return "Free cancellation any time before pickup.";

  const freeTier = policy.rules.find((rule) => rule.percent === 0 && rule.hoursBefore > 0);
  const parts = [];
  if (policy.freeWhilePending) parts.push("Free cancellation until your ride is confirmed");
  if (freeTier) {
    parts.push(
      `${policy.freeWhilePending ? "then free" : "Free"} up to ${freeTier.hoursBefore} hours before pickup`
    );
  }
  return parts.length
    ? `${parts.join(", ")}. Later cancellations may be charged.`
    : "Cancellation charges apply based on how close to pickup you cancel.";
}
