// src/pages/Booking/components/VehicleSelector.jsx
import { useState } from "react";
import { CarFront, Check, Users } from "lucide-react";
import { formatCurrency } from "../../../lib/format";
import { resolveMediaUrl } from "../../../lib/media";

const estimateFare = (vehicle, distance, isRoadTrip) => {
  if (distance === null || distance === undefined) return null;
  const km = Math.round(distance * 10) / 10;
  return isRoadTrip
    ? Math.ceil(km * vehicle.roadTripPricePerKm)
    : Math.ceil(vehicle.baseFare + km * vehicle.oneWayPricePerKm);
};

function VehiclePhoto({ src, name }) {
  const [failed, setFailed] = useState(false);
  const url = resolveMediaUrl(src);

  if (!url || failed) {
    return (
      <span className="bk-car-photo is-placeholder">
        <CarFront size={34} strokeWidth={1.4} />
      </span>
    );
  }

  return (
    <span className="bk-car-photo">
      <img src={url} alt={name} loading="lazy" onError={() => setFailed(true)} />
    </span>
  );
}

export default function VehicleSelector({
  vehicles,
  vehicleId,
  onSelect,
  loading,
  error,
  isRoadTrip,
  distance = null,
  passengers,
}) {
  if (loading) {
    return (
      <div className="bk-cars">
        {[0, 1].map((i) => (
          <div key={i} className="bk-car is-skeleton" aria-hidden="true" />
        ))}
      </div>
    );
  }

  if (error) return <p className="bk-alert is-error">{error}</p>;

  if (vehicles.length === 0) {
    return (
      <div className="bk-empty">
        <CarFront size={28} />
        <p>No cars are available right now.</p>
        <small>Please check back a little later.</small>
      </div>
    );
  }

  return (
    <div className="bk-cars" role="radiogroup" aria-label="Choose a car">
      {vehicles.map((item) => {
        const rate = isRoadTrip ? item.roadTripPricePerKm : item.oneWayPricePerKm;
        const total = estimateFare(item, distance, isRoadTrip);
        const selected = vehicleId === item.id;
        const tooSmall = passengers > item.maxPassengers;

        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={selected}
            className={`bk-car ${selected ? "is-selected" : ""}`}
            onClick={() => onSelect(item.id)}
          >
            <VehiclePhoto src={item.image} name={item.name} />

            <span className="bk-car-body">
              <span className="bk-car-name">{item.name}</span>
              <span className="bk-car-meta">
                <Users size={13} />
                Up to {item.maxPassengers}
                {tooSmall && <em> · too small</em>}
              </span>
            </span>

            <span className="bk-car-price">
              {total !== null ? (
                <>
                  <strong>{formatCurrency(total)}</strong>
                  <small>₹{rate}/km</small>
                </>
              ) : (
                <>
                  <strong>₹{rate}</strong>
                  <small>per km</small>
                </>
              )}
            </span>

            <span className="bk-car-check" aria-hidden="true">
              <Check size={13} strokeWidth={3} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
