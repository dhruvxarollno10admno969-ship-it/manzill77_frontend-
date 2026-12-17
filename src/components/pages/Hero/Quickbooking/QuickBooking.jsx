
import { useState } from "react";
import { MapPin, ArrowUpRight } from "lucide-react";
import { useNavigate } from "react-router-dom";

import LocationAutocomplete from "./LocationAutocomplete";
import "./quickbooking.css";

function QuickBooking() {
  const navigate = useNavigate();

  const [pickup, setPickup] = useState("");
  const [destination, setDestination] = useState("");

  const [pickupLocation, setPickupLocation] = useState(null);
  const [destinationLocation, setDestinationLocation] = useState(null);

  const [tripType, setTripType] = useState("One Way");
  const [error, setError] = useState("");

  // Handle trip selection
  const handleTripChange = (type) => {
    setTripType(type);
    setError("");
  };

  // Find a ride
  const handleSubmit = (e) => {
    e.preventDefault();
    setError("");

    if (!pickup.trim() || !destination.trim()) {
      setError("Please enter both pickup and destination.");
      return;
    }

    if (pickup.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setError("Pickup and destination cannot be the same.");
      return;
    }

    navigate("/booking", {
      state: {
        pickup,
        destination,
        pickupLocation,
        destinationLocation,
        tripType,
      },
    });
  };

  return (
    <form className="booking-card" onSubmit={handleSubmit}>

      {/* HEADER */}

      <div className="booking-header">
        <div>
          <span>QUICK BOOKING</span>
          <h2>Where are you going?</h2>
        </div>

        <MapPin size={22} />
      </div>

      {/* TRIP TYPE */}

      <div className="quick-trip-selector">
        <button
          type="button"
          className={tripType === "One Way" ? "active" : ""}
          onClick={() => handleTripChange("One Way")}
        >
          One Way
        </button>

        <button
          type="button"
          className={tripType === "Round Trip" ? "active" : ""}
          onClick={() => handleTripChange("Round Trip")}
        >
          Round Trip
        </button>
      </div>

      {/* PICKUP */}

      <div className="quick-location-field">
        <span className="input-dot pickup"></span>

        <LocationAutocomplete
          label="Pickup Location"
          value={pickup}
          onChange={setPickup}
          onSelect={setPickupLocation}
          placeholder="Enter pickup location"
          allowCurrentLocation={true}
        />
      </div>

      {/* CONNECTING LINE */}

      <div className="location-line"></div>

      {/* DESTINATION */}

      <div className="quick-location-field">
        <span className="input-dot destination"></span>

        <LocationAutocomplete
          label="Destination"
          value={destination}
          onChange={setDestination}
          onSelect={setDestinationLocation}
          placeholder="Enter destination"
        />
      </div>

      {/* ERROR */}

      {error && (
        <p className="quick-booking-error">
          {error}
        </p>
      )}

      {/* BUTTON */}

      <button
        type="submit"
        className="booking-button"
      >
        Find a Ride
        <ArrowUpRight size={18} />
      </button>

    </form>
  );
}

export default QuickBooking;
