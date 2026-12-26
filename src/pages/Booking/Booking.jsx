// src/pages/Booking/Booking.jsx

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Clock3, Map as MapIcon, Route as RouteIcon } from "lucide-react";
import { useSearchParams, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { apiRequest } from "../../lib/api";
import { formatDistance, formatDuration, newRequestId } from "../../lib/format";

import "./Booking.css";

import BookingSteps from "./components/BookingSteps";
import TripTypeToggle from "./components/TripTypeToggle";
import LocationFields from "./components/LocationFields";
import MobileBookingBar from "./components/MobileBookingBar";
import VehicleSelector from "./components/VehicleSelector";
import DateTimeSection from "./components/DateTimeSection";
import PassengerControl from "./components/PassengerControl";
import BookingSummary from "./components/BookingSummary";
import RideBookedPopup from "./components/RideBookedPopup";

import { useVehicles } from "./hooks/useVehicles";
import { useRouteCalculation } from "./hooks/useRouteCalculation";
import { useBookingConfirmation } from "./hooks/useBookingConfirmation";

import { validateBooking } from "./utils/bookingValidation";
import { sendBookingEmail } from "./utils/sendBookingEmail";

// Leaflet is only needed once a route exists.
const RouteMap = lazy(() => import("./components/RouteMap"));

// Quick booking says "Round Trip"; the booking form calls it "Road Trip".
const normalizeTripType = (value) =>
  value === "Round Trip" || value === "Road Trip" ? "Road Trip" : "One Way";

export default function Booking() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { user } = useAuth();

  // ---------- Location state ----------

  const [pickup, setPickup] = useState(
    location.state?.pickup || searchParams.get("pickup") || ""
  );
  const [destination, setDestination] = useState(
    location.state?.destination || searchParams.get("destination") || ""
  );
  const [pickupLocation, setPickupLocation] = useState(
    location.state?.pickupLocation || null
  );
  const [destinationLocation, setDestinationLocation] = useState(
    location.state?.destinationLocation || null
  );

  // ---------- Basic form state ----------

  const [tripType, setTripType] = useState(
    normalizeTripType(location.state?.tripType || searchParams.get("trip"))
  );
  const [returnTime, setReturnTime] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [passengerCount, setPassengerCount] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Same key for retries of one submission, so a double click or a flaky
  // network can't create two bookings.
  const requestIdRef = useRef(newRequestId());

  const isRoadTrip = tripType === "Road Trip";

  // ---------- Vehicles ----------

  const {
    vehicles,
    vehicleId,
    selectedVehicle,
    vehiclesLoading,
    vehiclesError,
    handleVehicleChange,
  } = useVehicles(location.state?.vehicleId || searchParams.get("vehicle"));

  // Clamp to the selected car's capacity without an extra render.
  const maxPassengers = selectedVehicle?.maxPassengers ?? 1;
  const passengers = Math.min(Math.max(1, passengerCount), maxPassengers);

  // ---------- Route calculation ----------

  const {
    route,
    oneWayDistance,
    oneWayDuration,
    returnDistance,
    returnDuration,
    loading: routeLoading,
    error: routeError,
    setError: setRouteError,
    clearRoute,
    calculate,
  } = useRouteCalculation(isRoadTrip);

  const distance =
    oneWayDistance === null
      ? null
      : isRoadTrip
        ? returnDistance === null
          ? null
          : oneWayDistance + returnDistance
        : oneWayDistance;

  const duration =
    oneWayDuration === null
      ? null
      : isRoadTrip
        ? returnDuration === null
          ? null
          : oneWayDuration + returnDuration
        : oneWayDuration;

  // ---------- Fare estimate (the server recalculates on submit) ----------

  const selectedPricePerKm = selectedVehicle
    ? isRoadTrip
      ? selectedVehicle.roadTripPricePerKm
      : selectedVehicle.oneWayPricePerKm
    : null;

  let fare = null;

  if (distance !== null && selectedVehicle && selectedPricePerKm !== null) {
    // Same rounding as the server: distance to 0.1 km, fare rounded up.
    const km = Math.round(distance * 10) / 10;
    fare = isRoadTrip
      ? Math.ceil(km * selectedPricePerKm)
      : Math.ceil(selectedVehicle.baseFare + km * selectedPricePerKm);
  }

  // ---------- Confirmation popup ----------

  const { showRideBookedPopup, closeRideBookedPopup } = useBookingConfirmation();

  // ---------- Auto-calculate the route ----------

  // When both places come from suggestions (or from Quick Booking), calculate
  // straight away so the customer doesn't have to press the button.
  const runCalculation = (
    nextPickupLocation = pickupLocation,
    nextDestinationLocation = destinationLocation
  ) => calculate(pickup, destination, nextPickupLocation, nextDestinationLocation);

  const autoCalculatedRef = useRef(false);
  useEffect(() => {
    if (autoCalculatedRef.current) return;
    if (pickup.trim() && destination.trim() && (pickupLocation || destinationLocation)) {
      autoCalculatedRef.current = true;
      calculate(pickup, destination, pickupLocation, destinationLocation);
    }
    // Run once on arrival from Quick Booking.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Trip type changes need the return leg (or no longer need it).
  const lastTripTypeRef = useRef(tripType);
  useEffect(() => {
    if (lastTripTypeRef.current === tripType) return;
    lastTripTypeRef.current = tripType;
    if (pickup.trim() && destination.trim()) {
      calculate(pickup, destination, pickupLocation, destinationLocation);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [calculate]);

  // ---------- Handlers ----------

  const resetRouteAndMessages = () => {
    clearRoute();
    setRouteError("");
    setError("");
  };

  const handlePickupChange = (value) => {
    setPickup(value);
    setPickupLocation(null);
    resetRouteAndMessages();
  };

  const handleDestinationChange = (value) => {
    setDestination(value);
    setDestinationLocation(null);
    resetRouteAndMessages();
  };

  const handlePickupSelect = (selectedLocation) => {
    setPickupLocation(selectedLocation);
    setError("");
    if (selectedLocation && destination.trim()) {
      calculate(selectedLocation.address || pickup, destination, selectedLocation, destinationLocation);
    }
  };

  const handleDestinationSelect = (selectedLocation) => {
    setDestinationLocation(selectedLocation);
    setError("");
    if (selectedLocation && pickup.trim()) {
      calculate(pickup, selectedLocation.address || destination, pickupLocation, selectedLocation);
    }
  };

  const handleSwap = () => {
    const nextPickup = destination;
    const nextDestination = pickup;
    const nextPickupLocation = destinationLocation;
    const nextDestinationLocation = pickupLocation;

    setPickup(nextPickup);
    setDestination(nextDestination);
    setPickupLocation(nextPickupLocation);
    setDestinationLocation(nextDestinationLocation);
    resetRouteAndMessages();

    if (nextPickup.trim() && nextDestination.trim()) {
      calculate(nextPickup, nextDestination, nextPickupLocation, nextDestinationLocation);
    }
  };

  const handleTripTypeChange = (next) => {
    if (next === tripType) return;
    setTripType(next);
    setReturnTime("");
    resetRouteAndMessages();
  };

  const handleVehicleSelect = (id) => {
    handleVehicleChange(id);
    setError("");
  };

  const decreasePassengers = () => setPassengerCount(Math.max(1, passengers - 1));
  const increasePassengers = () =>
    setPassengerCount(Math.min(maxPassengers, passengers + 1));

  // ---------- Submit booking ----------

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (loading) return;

    setError("");

    const validationError = validateBooking({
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
    });

    if (validationError) {
      setError(validationError);
      return;
    }

    if (!user) {
      navigate("/login", { state: { from: "/booking" } });
      return;
    }

    setLoading(true);

    try {
      const { booking } = await apiRequest("/api/bookings", {
        method: "POST",
        headers: { "Idempotency-Key": requestIdRef.current },
        body: {
          tripType,
          pickup: pickup.trim(),
          destination: destination.trim(),
          pickupLocation: {
            ...route.from,
            placeId: pickupLocation?.placeId || "",
          },
          destinationLocation: {
            ...route.to,
            placeId: destinationLocation?.placeId || "",
          },
          vehicleId: selectedVehicle.id,
          date,
          time,
          returnTime: isRoadTrip ? returnTime : "",
          passengers,
        },
      });

      // Admin email notification (fire-and-forget).
      sendBookingEmail(booking.id, {
        ...booking,
        tripType,
        customer: user.displayName || "",
        email: user.email || "",
        phone: "",
        pickup: pickup.trim(),
        destination: destination.trim(),
        returnTime,
        passengers,
      });

      requestIdRef.current = newRequestId();

      navigate("/my-rides", {
        replace: true,
        state: { justBooked: booking },
      });
    } catch (err) {
      if (err.code === "PROFILE_INCOMPLETE") {
        navigate("/complete-profile", { state: { from: "/booking" } });
        return;
      }
      navigate("/booking/fleet", {
  state: {
    pickup,
    destination,
    pickupLocation,
    destinationLocation,
    tripType,
  },
});

      console.error("Booking creation error:", err);
      setError(err.message || "Unable to create booking. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  // ---------- Render ----------

  const stepsDone = [
    distance !== null,
    Boolean(selectedVehicle),
    Boolean(date && time && (!isRoadTrip || returnTime)),
  ];

  const submitDisabled = vehiclesLoading || !selectedVehicle || vehicles.length === 0;

  return (
    <div className="bk-page">
      <RideBookedPopup open={showRideBookedPopup} onClose={closeRideBookedPopup} />

      <div className="bk-container">
        <header className="bk-header">
          <div>
            <span className="bk-eyebrow">Book a ride</span>
            <h1>Plan your trip</h1>
            <p>Pick your route, choose a car and see the exact fare before you book.</p>
          </div>
          <BookingSteps done={stepsDone} />
        </header>

        <form className="bk-layout" onSubmit={handleSubmit} noValidate>
          <div className="bk-main">
            {/* 1. ROUTE */}
            <section className="bk-card" aria-labelledby="bk-route-title">
              <div className="bk-card-head">
                <span className="bk-card-num">1</span>
                <h2 id="bk-route-title">Where to?</h2>
                <TripTypeToggle tripType={tripType} onChange={handleTripTypeChange} />
              </div>

              <LocationFields
                pickup={pickup}
                destination={destination}
                onPickupChange={handlePickupChange}
                onDestinationChange={handleDestinationChange}
                onPickupSelect={handlePickupSelect}
                onDestinationSelect={handleDestinationSelect}
                onSwap={handleSwap}
                isRoadTrip={isRoadTrip}
                hasRoute={Boolean(route)}
                loading={routeLoading}
                onCalculateRoute={() => runCalculation()}
              />

              {routeError && <p className="bk-alert is-error">{routeError}</p>}

              {routeLoading && route === null && pickup.trim() && destination.trim() && (
                <div className="bk-map-wrap is-loading" aria-hidden="true" />
              )}

              {route && (
                <>
                  <div className="bk-route-stats">
                    <div>
                      <RouteIcon size={16} />
                      <span>
                        <small>{isRoadTrip ? "Total distance" : "Distance"}</small>
                        <strong>{formatDistance(distance)}</strong>
                      </span>
                    </div>
                    <div>
                      <Clock3 size={16} />
                      <span>
                        <small>{isRoadTrip ? "Total drive time" : "Drive time"}</small>
                        <strong>{formatDuration(duration)}</strong>
                      </span>
                    </div>
                    {isRoadTrip && (
                      <div>
                        <MapIcon size={16} />
                        <span>
                          <small>Out · Back</small>
                          <strong>
                            {formatDistance(oneWayDistance)} · {formatDistance(returnDistance)}
                          </strong>
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="bk-map-wrap">
                    <Suspense fallback={<div className="bk-map is-loading" />}>
                      <RouteMap from={route.from} to={route.to} path={route.path} />
                    </Suspense>
                  </div>
                </>
              )}
            </section>

            {/* 2. RIDE */}
            <section className="bk-card" aria-labelledby="bk-ride-title">
              <div className="bk-card-head">
                <span className="bk-card-num">2</span>
                <h2 id="bk-ride-title">Choose your ride</h2>
              </div>

              <VehicleSelector
                vehicles={vehicles}
                vehicleId={vehicleId}
                onSelect={handleVehicleSelect}
                loading={vehiclesLoading}
                error={vehiclesError}
                isRoadTrip={isRoadTrip}
                distance={distance}
                passengers={passengerCount}
              />
            </section>

            {/* 3. SCHEDULE */}
            <section className="bk-card" aria-labelledby="bk-when-title">
              <div className="bk-card-head">
                <span className="bk-card-num">3</span>
                <h2 id="bk-when-title">When and who</h2>
              </div>

              <DateTimeSection
                date={date}
                time={time}
                returnTime={returnTime}
                isRoadTrip={isRoadTrip}
                onDateChange={(e) => {
                  setDate(e.target.value);
                  setError("");
                }}
                onTimeChange={(e) => {
                  setTime(e.target.value);
                  setError("");
                }}
                onReturnTimeChange={(e) => {
                  setReturnTime(e.target.value);
                  setError("");
                }}
              />

              <PassengerControl
                passengers={passengers}
                maxPassengers={maxPassengers}
                onDecrease={decreasePassengers}
                onIncrease={increasePassengers}
                disabled={!selectedVehicle}
              />
            </section>
          </div>

          <BookingSummary
            pickup={pickup}
            destination={destination}
            isRoadTrip={isRoadTrip}
            selectedVehicle={selectedVehicle}
            passengers={passengers}
            distance={distance}
            duration={duration}
            date={date}
            time={time}
            returnTime={returnTime}
            fare={fare}
            selectedPricePerKm={selectedPricePerKm}
            loading={loading}
            disabled={submitDisabled}
            error={error}
          />

          <MobileBookingBar
            fare={fare}
            loading={loading}
            disabled={submitDisabled}
            error={error}
          />
        </form>
      </div>
    </div>
  );
}
