// src/pages/Booking/components/LocationFields.jsx
import { ArrowUpDown, LoaderCircle, RefreshCw } from "lucide-react";
import LocationAutocomplete from "../../../components/pages/Hero/Quickbooking/LocationAutocomplete.jsx";

export default function LocationFields({
  pickup,
  destination,
  onPickupChange,
  onDestinationChange,
  onPickupSelect,
  onDestinationSelect,
  onSwap,
  isRoadTrip,
  hasRoute,
  loading,
  onCalculateRoute,
}) {
  const canCalculate = pickup.trim() && destination.trim();

  return (
    <div className="bk-locations">
      <div className="bk-location-stack">
        <div className="bk-location-row">
          <span className="bk-pin is-pickup" aria-hidden="true" />
          <LocationAutocomplete
            label="Pickup"
            value={pickup}
            onChange={onPickupChange}
            onSelect={onPickupSelect}
            placeholder="Enter pickup address"
            allowCurrentLocation
          />
        </div>

        <div className="bk-location-row">
          <span className="bk-pin is-drop" aria-hidden="true" />
          <LocationAutocomplete
            label={isRoadTrip ? "Destination (then back to pickup)" : "Destination"}
            value={destination}
            onChange={onDestinationChange}
            onSelect={onDestinationSelect}
            placeholder="Where are you going?"
          />
        </div>

        <button
          type="button"
          className="bk-swap"
          onClick={onSwap}
          disabled={!pickup && !destination}
          aria-label="Swap pickup and destination"
          title="Swap pickup and destination"
        >
          <ArrowUpDown size={16} />
        </button>
      </div>

      {!hasRoute && (
        <button
          type="button"
          className="bk-btn-secondary"
          onClick={onCalculateRoute}
          disabled={loading || !canCalculate}
        >
          {loading ? (
            <>
              <LoaderCircle size={16} className="bk-spin" />
              Calculating route...
            </>
          ) : (
            <>
              <RefreshCw size={16} />
              Calculate route
            </>
          )}
        </button>
      )}
    </div>
  );
}
