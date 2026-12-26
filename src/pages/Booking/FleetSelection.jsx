
import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  CarFront,
  Check,
  Luggage,
  MapPin,
  Users,
} from "lucide-react";

import { useVehicles } from "./hooks/useVehicles";
import {
  getCoordinates,
  getDrivingRoute,
} from "./utils/routeApi";

import { formatCurrency } from "../../lib/format";
import { resolveMediaUrl } from "../../lib/media";

import "./FleetSelection.css";

const isValidLocation = (location) =>
  location &&
  Number.isFinite(Number(location.lat)) &&
  Number.isFinite(Number(location.lng));

const convertLocation = (location) => ({
  latitude: Number(location.lat),
  longitude: Number(location.lng),
});

function VehicleImage({ src, name }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUrl = resolveMediaUrl(src);

  if (!imageUrl || imageFailed) {
    return (
      <div className="fleet-car-placeholder">
        <CarFront size={58} strokeWidth={1.2} />
      </div>
    );
  }

  return (
    <div className="fleet-car-image">
      <img
        src={imageUrl}
        alt={name}
        loading="lazy"
        onError={() => setImageFailed(true)}
      />
    </div>
  );
}

export default function FleetSelection() {
  const navigate = useNavigate();
  const location = useLocation();

  const journey = location.state || {};

  const {
    pickup,
    destination,
    pickupLocation,
    destinationLocation,
    tripType = "One Way",
  } = journey;

  const {
    vehicles,
    vehiclesLoading,
    vehiclesError,
  } = useVehicles();

  const [distance, setDistance] = useState(null);
  const [distanceLoading, setDistanceLoading] = useState(false);
  const [distanceError, setDistanceError] = useState("");
  const [selectedVehicleId, setSelectedVehicleId] = useState("");

  const isRoundTrip =
    tripType === "Round Trip" || tripType === "Road Trip";

  // Sort vehicles by price without changing the original array.
  const sortedVehicles = useMemo(() => {
    return [...vehicles].sort((a, b) => {
      const priceA = isRoundTrip
        ? a.roadTripPricePerKm
        : a.oneWayPricePerKm;

      const priceB = isRoundTrip
        ? b.roadTripPricePerKm
        : b.oneWayPricePerKm;

      return priceA - priceB;
    });
  }, [vehicles, isRoundTrip]);

  // Calculate journey distance for estimated fares.
  useEffect(() => {
    if (!pickup?.trim() || !destination?.trim()) return;

    let cancelled = false;

    const calculateDistance = async () => {
      setDistance(null);
      setDistanceError("");
      setDistanceLoading(true);

      try {
        const [from, to] = await Promise.all([
          isValidLocation(pickupLocation)
            ? Promise.resolve(convertLocation(pickupLocation))
            : getCoordinates(pickup.trim()),

          isValidLocation(destinationLocation)
            ? Promise.resolve(convertLocation(destinationLocation))
            : getCoordinates(destination.trim()),
        ]);

        const outboundRoute = await getDrivingRoute(from, to);

        let totalDistance = outboundRoute.distance;

        if (isRoundTrip) {
          const returnRoute = await getDrivingRoute(to, from);
          totalDistance += returnRoute.distance;
        }

        if (!cancelled) {
          setDistance(totalDistance);
        }
      } catch (error) {
        console.error("Fleet distance calculation error:", error);

        if (!cancelled) {
          setDistanceError(
            "Could not calculate the journey distance. Please try again."
          );
        }
      } finally {
        if (!cancelled) {
          setDistanceLoading(false);
        }
      }
    };

    calculateDistance();

    return () => {
      cancelled = true;
    };
  }, [
    pickup,
    destination,
    pickupLocation,
    destinationLocation,
    isRoundTrip,
  ]);

  // Return to QuickBooking if journey information is missing.
  if (!pickup?.trim() || !destination?.trim()) {
    return (
      <main className="fleet-page">
        <div className="fleet-empty-page">
          <MapPin size={36} />
          <h2>Journey details not found</h2>
          <p>Please enter your pickup and destination first.</p>

          <button
            type="button"
            onClick={() => navigate("/")}
          >
            Back to home
          </button>
        </div>
      </main>
    );
  }

  const calculateFare = (vehicle) => {
    if (distance === null) return null;

    const fare = isRoundTrip
      ? distance * vehicle.roadTripPricePerKm
      : vehicle.baseFare +
        distance * vehicle.oneWayPricePerKm;

    return Math.ceil(fare);
  };

  const handleSelectVehicle = (vehicle) => {
    setSelectedVehicleId(vehicle.id);

    navigate("/booking", {
      state: {
        ...journey,
        vehicleId: vehicle.id,
      },
    });
  };

  return (
    <main className="fleet-page">
      <div className="fleet-container">

        {/* Back button */}
        <button
          type="button"
          className="fleet-back-button"
          onClick={() => navigate(-1)}
        >
          <ArrowLeft size={17} />
          Back
        </button>

        {/* Page heading */}
        <header className="fleet-heading">
          <span className="fleet-eyebrow">
            MANZILL77 FLEET
          </span>

          <h1>
            Choose your <span>perfect ride.</span>
          </h1>

          <p>
            Travel comfortably. Choose the vehicle that suits your journey.
          </p>
        </header>

        {/* Journey summary */}
        <section className="fleet-journey">
          <div className="fleet-journey-route">

            <div className="fleet-route-point">
              <span className="fleet-route-dot pickup-dot" />

              <div>
                <small>PICKUP LOCATION</small>
                <strong>{pickup}</strong>
              </div>
            </div>

            <div className="fleet-route-line" />

            <div className="fleet-route-point">
              <span className="fleet-route-dot destination-dot" />

              <div>
                <small>DESTINATION</small>
                <strong>{destination}</strong>
              </div>
            </div>

          </div>

          <div className="fleet-journey-info">
            <span className="fleet-trip-type">
              {tripType}
            </span>

            <span className="fleet-distance">
              {distanceLoading
                ? "Calculating distance..."
                : distance !== null
                  ? `${distance.toFixed(1)} km`
                  : "Distance unavailable"}
            </span>
          </div>
        </section>

        {/* Vehicle section heading */}
        <div className="fleet-section-heading">
          <div>
            <h2>Available vehicles</h2>
            <p>Find the right car for your trip.</p>
          </div>

          <span className="fleet-count">
            {vehiclesLoading
              ? "Loading..."
              : `${vehicles.length} vehicles`}
          </span>
        </div>

        {/* Loading */}
        {vehiclesLoading && (
          <div className="fleet-grid">
            {[1, 2, 3].map((item) => (
              <div
                className="fleet-card fleet-skeleton"
                key={item}
              />
            ))}
          </div>
        )}

        {/* Vehicle loading error */}
        {!vehiclesLoading && vehiclesError && (
          <div className="fleet-message fleet-error">
            <CarFront size={32} />
            <h3>Unable to load vehicles</h3>
            <p>{vehiclesError}</p>
          </div>
        )}

        {/* No vehicles */}
        {!vehiclesLoading &&
          !vehiclesError &&
          vehicles.length === 0 && (
            <div className="fleet-message">
              <CarFront size={36} />
              <h3>No vehicles available</h3>
              <p>Please check again later.</p>
            </div>
          )}

        {/* Distance calculation error */}
        {distanceError && (
          <p className="fleet-distance-error">
            {distanceError}
          </p>
        )}

        {/* Vehicle cards */}
        {!vehiclesLoading &&
          !vehiclesError &&
          vehicles.length > 0 && (
            <div className="fleet-grid">
              {sortedVehicles.map((vehicle) => {
                const fare = calculateFare(vehicle);

                const selected =
                  selectedVehicleId === vehicle.id;

                const rate = isRoundTrip
                  ? vehicle.roadTripPricePerKm
                  : vehicle.oneWayPricePerKm;

                const luggageCapacity =
                  vehicle.luggage ??
                  vehicle.maxLuggage ??
                  vehicle.luggageCapacity;

                return (
                  <article
                    className={`fleet-card ${
                      selected ? "is-selected" : ""
                    }`}
                    key={vehicle.id}
                  >
                    <div className="fleet-card-top">
                      <span className="fleet-category">
                        {vehicle.name}
                      </span>

                      {selected && (
                        <span className="fleet-selected">
                          <Check size={13} />
                          Selected
                        </span>
                      )}
                    </div>

                    <VehicleImage
                      src={vehicle.image}
                      name={vehicle.name}
                    />

                    <div className="fleet-card-content">
                      <h3>{vehicle.name}</h3>

                      <p className="fleet-description">
                        {vehicle.description}
                      </p>

                      <div className="fleet-specifications">
                        <span>
                          <Users size={16} />
                          {vehicle.maxPassengers} Passengers
                        </span>

                        <span>
                          <Luggage size={16} />
                          {luggageCapacity ?? "—"} Luggage
                        </span>
                      </div>

                      <div className="fleet-price">
                        <div>
                          <small>ESTIMATED FARE</small>

                          {fare !== null ? (
                            <strong>
                              {formatCurrency(fare)}
                            </strong>
                          ) : (
                            <strong>
                              {distanceLoading
                                ? "Calculating..."
                                : "Unavailable"}
                            </strong>
                          )}
                        </div>

                        <span>
                          ₹{rate}/km
                        </span>
                      </div>

                      <button
                        type="button"
                        className="fleet-select-button"
                        disabled={fare === null}
                        onClick={() =>
                          handleSelectVehicle(vehicle)
                        }
                      >
                        Select Car
                        <ArrowRight size={17} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

        <footer className="fleet-footer">
          <span>MANZILL77</span>
          <p>Your journey. Your comfort. Your choice.</p>
        </footer>

      </div>
    </main>
  );
}
