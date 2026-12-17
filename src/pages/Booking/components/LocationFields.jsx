
import {
  MapPin,
  ArrowUpRight,
  ArrowDown,
  Navigation2,
  Route,
} from "lucide-react";

import TripTypeToggle from "./TripTypeToggle";
import LocationAutocomplete from "../../../components/pages/Hero/Quickbooking/LocationAutocomplete.jsx";
// D:\Abhi\cab\cab_service2\src\components\pages\Hero\Quickbooking\LocationAutocomplete.jsx

import "../styles/LocationFields.css";

export default function LocationFields({
  tripType,
  onTripTypeChange,
  pickup,
  destination,
  onPickupChange,
  onDestinationChange,
  onPickupSelect,
  onDestinationSelect,
  isRoadTrip,
  loading,
  onCalculateRoute,
  error,
  success,
}) {
  return (
    <div className="location-fields">

      {/* TRIP TYPE */}

      <div className="journey-type-section">
        <div className="journey-type-heading">
          <Route size={17} />
          <span>Choose your journey</span>
        </div>

        <TripTypeToggle
          tripType={tripType}
          onChange={onTripTypeChange}
        />
      </div>

      {/* LOCATION INPUTS */}

      <div className="journey-location-card">

        {/* PICKUP */}

        <div className="journey-location-item">

          <div className="journey-icon pickup-icon">
            <Navigation2 size={19} />
          </div>

          <div className="journey-input-content">

            <span className="journey-label">
              PICKUP LOCATION
            </span>

            <LocationAutocomplete
              label=""
              value={pickup}
              onChange={onPickupChange}
              onSelect={onPickupSelect}
              placeholder="Enter your pickup location"
              allowCurrentLocation={true}
            />

          </div>

        </div>

        {/* CONNECTING LINE */}

        <div className="journey-connector">
          <span></span>
          <span></span>
          <span></span>
        </div>

        {/* DESTINATION */}

        <div className="journey-location-item">

          <div className="journey-icon destination-icon">
            <MapPin size={19} />
          </div>

          <div className="journey-input-content">

            <span className="journey-label">
              DESTINATION
            </span>

            <LocationAutocomplete
              label=""
              value={destination}
              onChange={onDestinationChange}
              onSelect={onDestinationSelect}
              placeholder="Where would you like to go?"
            />

          </div>

        </div>

      </div>

      {/* ROUND TRIP INFORMATION */}

      {isRoadTrip && (
        <div className="journey-return-card">

          <div className="return-icon">
            <ArrowDown size={19} />
          </div>

          <div className="return-content">
            <strong>Return journey included</strong>

            <span>
              {destination || "Destination"} → {pickup || "Pickup"}
            </span>
          </div>

          <span className="return-badge">
            Round Trip
          </span>

        </div>
      )}

      {/* STATUS */}

      {error && (
        <div className="journey-message journey-error">
          {error}
        </div>
      )}

      {success && (
        <div className="journey-message journey-success">
          {success}
        </div>
      )}

      {/* CALCULATE ROUTE */}

      <button
        type="button"
        className="calculate-route"
        onClick={onCalculateRoute}
        disabled={loading || !pickup.trim() || !destination.trim()}
      >
        <span>
          {loading ? "Calculating your route..." : "Calculate Route"}
        </span>

        {loading ? (
          <span className="route-loading-dot"></span>
        ) : (
          <ArrowUpRight size={19} />
        )}
      </button>

    </div>
  );
}
