
// src/pages/Booking/components/VehicleSelector.jsx

import { useState } from "react";
import {
  CarFront,
  Check,
  ChevronDown,
  Luggage,
  Users,
  Receipt,
  Route,
} from "lucide-react";

import { formatCurrency } from "../../../lib/format";
import { resolveMediaUrl } from "../../../lib/media";

const EXTRA_KM_RATE = 15;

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
        <CarFront size={38} strokeWidth={1.4} />
      </span>
    );
  }

  return (
    <span className="bk-car-photo">
      <img
        src={url}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
      />
    </span>
  );
}

function VehicleDetails({ vehicle, isRoadTrip }) {
  const extraLuggageCharge =
    vehicle.extraLuggageChargePerBag ??
    vehicle.extraLuggageCharge;

  const tollText =
    typeof vehicle.tollTaxIncluded === "boolean"
      ? vehicle.tollTaxIncluded
        ? "Included"
        : "Charged separately"
      : "As per route and trip type";

  return (
    <details className="bk-car-details">
      <summary>
        <span>
          <Luggage size={15} />
          Vehicle & fare information
        </span>

        <ChevronDown size={17} className="bk-details-chevron" />
      </summary>

      <div className="bk-car-details-content">
        <div className="bk-detail-row">
          <span>
            <Users size={15} />
            Passenger capacity
          </span>
          <strong>{vehicle.maxPassengers} passengers</strong>
        </div>

        <div className="bk-detail-row">
          <span>
            <Luggage size={15} />
            Included luggage
          </span>
          <strong>
            {vehicle.luggage ?? "Not specified"} bags
          </strong>
        </div>

        <div className="bk-detail-row">
          <span>
            <Luggage size={15} />
            Extra luggage
          </span>
          <strong>
            {extraLuggageCharge != null
              ? `${formatCurrency(extraLuggageCharge)} / bag`
              : "Confirm before booking"}
          </strong>
        </div>

        <div className="bk-detail-row">
          <span>
            <Receipt size={15} />
            Toll tax
          </span>
          <strong>{tollText}</strong>
        </div>

        <div className="bk-detail-row">
          <span>
            <Route size={15} />
            Extra distance
          </span>
          <strong>₹{EXTRA_KM_RATE} / km</strong>
        </div>

        <p className="bk-details-note">
          {isRoadTrip
            ? "Road trip fare is calculated using the applicable per-kilometre rate. Extra distance charges apply beyond the included distance."
            : "One-way fare is calculated using the applicable base fare and per-kilometre rate. Extra distance charges apply beyond the included distance."}
        </p>
      </div>
    </details>
  );
}

export default function VehicleSelector({
  vehicles = [],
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
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="bk-car is-skeleton"
            aria-hidden="true"
          />
        ))}
      </div>
    );
  }

  if (error) {
    return <p className="bk-alert is-error">{error}</p>;
  }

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
    <div
      className="bk-cars"
      role="radiogroup"
      aria-label="Choose a vehicle"
    >
      {vehicles.map((item) => {
        const rate = isRoadTrip
          ? item.roadTripPricePerKm
          : item.oneWayPricePerKm;

        const total = estimateFare(item, distance, isRoadTrip);

        const selected = vehicleId === item.id;
        const tooSmall = passengers > item.maxPassengers;

        return (
          <article
            key={item.id}
            className={`bk-car ${selected ? "is-selected" : ""}`}
          >
            <button
              type="button"
              role="radio"
              aria-checked={selected}
              className="bk-car-select"
              onClick={() => onSelect(item.id)}
            >
              <VehiclePhoto
                src={item.image}
                name={item.name}
              />

              <span className="bk-car-body">
                <span className="bk-car-name">
                  {item.name}
                </span>

                <span className="bk-car-meta">
                  <Users size={13} />
                  Up to {item.maxPassengers} passengers
                  {tooSmall && (
                    <em> · Not enough seats</em>
                  )}
                </span>

                <span className="bk-car-meta">
                  <Luggage size={13} />
                  {item.luggage ?? "N/A"} luggage bags
                </span>
              </span>

              <span className="bk-car-price">
                {total !== null ? (
                  <>
                    <strong>{formatCurrency(total)}</strong>
                    <small>Estimated fare</small>
                  </>
                ) : (
                  <>
                    <strong>₹{rate}</strong>
                    <small>Per km</small>
                  </>
                )}
              </span>
            </button>

            <VehicleDetails
              vehicle={item}
              isRoadTrip={isRoadTrip}
            />
          </article>
        );
      })}
    </div>
  );
}
