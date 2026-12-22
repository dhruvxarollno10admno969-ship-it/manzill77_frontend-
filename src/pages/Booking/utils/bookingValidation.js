// src/pages/Booking/utils/bookingValidation.js

// Minimum notice for a same-day booking (the server enforces the same rule).
export const MIN_LEAD_MINUTES = 30;

const pad = (n) => String(n).padStart(2, "0");

export function getLocalToday() {
  const today = new Date();
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
}

/** Earliest bookable time today as HH:mm. */
export function getEarliestTimeToday() {
  const t = new Date(Date.now() + MIN_LEAD_MINUTES * 60000);
  return `${pad(t.getHours())}:${pad(t.getMinutes())}`;
}

/**
 * Returns an error string, or null if everything is valid.
 */
export function validateBooking({
  pickup,
  destination,
  distance,
  returnDistance,
  returnDuration,
  isRoadTrip,
  selectedVehicle,
  date,
  time,
  returnTime,
  passengers,
}) {
  if (!pickup.trim() || !destination.trim()) {
    return "Please enter pickup and destination.";
  }

  if (distance === null || !Number.isFinite(distance)) {
    return "Please calculate the route before continuing.";
  }

  if (isRoadTrip && (returnDistance === null || returnDuration === null)) {
    return "Please calculate both legs of the Road Trip.";
  }

  if (!selectedVehicle) {
    return "Please select an available vehicle.";
  }

  if (!date || !time) {
    return "Please select your pickup date and time.";
  }

  const today = getLocalToday();

  if (date < today) {
    return "Pickup date cannot be in the past.";
  }

  if (date === today && time < getEarliestTimeToday()) {
    return `Pickup time must be at least ${MIN_LEAD_MINUTES} minutes from now.`;
  }

  if (isRoadTrip) {
    if (!returnTime) return "Please select your return time for the Road Trip.";
    if (returnTime <= time) {
      return "Return time must be later than pickup time on the same day.";
    }
  }

  if (passengers < 1 || passengers > selectedVehicle.maxPassengers) {
    return "Passenger count exceeds the selected car's capacity.";
  }

  return null;
}
