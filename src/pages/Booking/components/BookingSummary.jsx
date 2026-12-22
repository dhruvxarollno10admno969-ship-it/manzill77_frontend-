// src/pages/Booking/components/BookingSummary.jsx
import { AlertCircle, ArrowRight, LoaderCircle, ShieldCheck } from "lucide-react";
import { formatCurrency, formatDistance, formatDuration } from "../../../lib/format";
import { useCancellationPolicy, summarizePolicy } from "../../../lib/cancellationPolicy";

const tripLabel = (isRoadTrip) => (isRoadTrip ? "Round trip" : "One way");

const prettyDate = (value) =>
  value
    ? new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
        weekday: "short",
        day: "numeric",
        month: "short",
      })
    : null;

const prettyTime = (value) => {
  if (!value) return null;
  const [h, m] = value.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
};

export default function BookingSummary({
  pickup,
  destination,
  isRoadTrip,
  selectedVehicle,
  passengers,
  distance,
  duration,
  date,
  time,
  returnTime,
  fare,
  selectedPricePerKm,
  loading,
  disabled,
  error,
}) {
  const km = distance !== null ? Math.round(distance * 10) / 10 : null;
  const baseFare = isRoadTrip ? 0 : selectedVehicle?.baseFare ?? 0;
  const when = [prettyDate(date), prettyTime(time)].filter(Boolean).join(" · ");
  const cancellationText = summarizePolicy(useCancellationPolicy());

  return (
    <aside className="bk-summary" aria-label="Booking summary">
      <div className="bk-summary-head">
        <span className="bk-eyebrow">Your trip</span>
        <span className="bk-badge">{tripLabel(isRoadTrip)}</span>
      </div>

      <ol className="bk-timeline">
        <li>
          <span className="bk-pin is-pickup" aria-hidden="true" />
          <div>
            <small>Pickup</small>
            <strong>{pickup || "Add a pickup address"}</strong>
          </div>
        </li>
        <li>
          <span className="bk-pin is-drop" aria-hidden="true" />
          <div>
            <small>Destination</small>
            <strong>{destination || "Add a destination"}</strong>
          </div>
        </li>
        {isRoadTrip && (
          <li>
            <span className="bk-pin is-pickup" aria-hidden="true" />
            <div>
              <small>Return to pickup{returnTime ? ` · ${prettyTime(returnTime)}` : ""}</small>
              <strong>{pickup || "Your pickup address"}</strong>
            </div>
          </li>
        )}
      </ol>

      <dl className="bk-facts">
        <div>
          <dt>When</dt>
          <dd>{when || "—"}</dd>
        </div>
        <div>
          <dt>Car</dt>
          <dd>{selectedVehicle?.name || "—"}</dd>
        </div>
        <div>
          <dt>Passengers</dt>
          <dd>{passengers}</dd>
        </div>
        <div>
          <dt>Distance</dt>
          <dd>{km !== null ? formatDistance(km) : "—"}</dd>
        </div>
        <div>
          <dt>Drive time</dt>
          <dd>{duration !== null ? formatDuration(duration) : "—"}</dd>
        </div>
      </dl>

      <div className="bk-fare">
        {fare !== null ? (
          <>
            {!isRoadTrip && (
              <div className="bk-fare-line">
                <span>Base fare</span>
                <span>{formatCurrency(baseFare)}</span>
              </div>
            )}
            <div className="bk-fare-line">
              <span>
                {formatDistance(km)} × ₹{selectedPricePerKm}/km
              </span>
              <span>{formatCurrency(fare - baseFare)}</span>
            </div>
            <div className="bk-fare-total">
              <span>Total</span>
              <strong>{formatCurrency(fare)}</strong>
            </div>
          </>
        ) : (
          <p className="bk-fare-empty">
            {selectedVehicle
              ? "Add your route to see the fare."
              : "Choose a car to see the fare."}
          </p>
        )}
      </div>

      {error && (
        <p className="bk-alert is-error" role="alert">
          <AlertCircle size={16} />
          {error}
        </p>
      )}

      <button type="submit" className="bk-btn-primary" disabled={disabled || loading}>
        {loading ? (
          <>
            <LoaderCircle size={18} className="bk-spin" />
            Booking your ride...
          </>
        ) : (
          <>
            Confirm booking
            <ArrowRight size={18} />
          </>
        )}
      </button>

      <p className="bk-fineprint">
        <ShieldCheck size={14} />
        <span>
          {cancellationText || "Free cancellation until your ride is confirmed."}{" "}
          Tolls and parking, if any, are paid separately.
        </span>
      </p>
    </aside>
  );
}
