
// src/pages/Booking/Booking.jsx

import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CarFront,
  CheckCircle2,
  Clock3,
  LockKeyhole,
  MapPin,
  Users,
  Luggage,
  Minus,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { useSearchParams, useLocation, useNavigate } from "react-router-dom";

import { useAuth } from "../../context/AuthContext";
import { formatDistance, formatDuration } from "../../lib/format";

import "./Booking.css";

import TripTypeToggle from "./components/TripTypeToggle";
import LocationFields from "./components/LocationFields";
import VehicleSelector from "./components/VehicleSelector";
import DateTimeSection from "./components/DateTimeSection";
import PassengerControl from "./components/PassengerControl";

import { useVehicles } from "./hooks/useVehicles";
import { useRouteCalculation } from "./hooks/useRouteCalculation";
import { validateBooking } from "./utils/bookingValidation";

const RouteMap = lazy(() => import("./components/RouteMap"));

const DEFAULT_EXTRA_LUGGAGE_CHARGE = 100;

const normalizeTripType = (value) =>
  value === "Round Trip" || value === "Road Trip" ? "Road Trip" : "One Way";

const formatDate = (value) => {
  if (!value) return "Not selected";

  return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "Not selected";

  const [hours, minutes] = value.split(":");
  const date = new Date();
  date.setHours(Number(hours), Number(minutes));

  return date.toLocaleTimeString("en-IN", {
    hour: "numeric",
    minute: "2-digit",
  });
};

const formatCurrency = (amount) =>
  `₹${Number(amount || 0).toLocaleString("en-IN")}`;

export default function Booking() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const { user } = useAuth();

  // --------------------------------------------------
  // FLOW STATE
  // --------------------------------------------------

  const [currentStep, setCurrentStep] = useState(1);
  const [bookingStage, setBookingStage] = useState("vehicles");

  // bookingStage: "vehicles" | "payment"

  // --------------------------------------------------
  // LOCATION STATE
  // --------------------------------------------------

  const [pickup, setPickup] = useState(
    location.state?.pickup || searchParams.get("pickup") || "",
  );

  const [destination, setDestination] = useState(
    location.state?.destination || searchParams.get("destination") || "",
  );

  const [pickupLocation, setPickupLocation] = useState(
    location.state?.pickupLocation || null,
  );

  const [destinationLocation, setDestinationLocation] = useState(
    location.state?.destinationLocation || null,
  );

  // --------------------------------------------------
  // TRIP DETAILS
  // --------------------------------------------------

  const [tripType, setTripType] = useState(
    normalizeTripType(location.state?.tripType || searchParams.get("trip")),
  );

  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [returnTime, setReturnTime] = useState("");
  const [passengerCount, setPassengerCount] = useState(1);

  const [error, setError] = useState("");

  // --------------------------------------------------
  // EXTRA LUGGAGE & TERMS
  // --------------------------------------------------

  const [extraLuggageBags, setExtraLuggageBags] = useState(0);
  const [termsAccepted, setTermsAccepted] = useState(false);

  const isRoadTrip = tripType === "Road Trip";

  // --------------------------------------------------
  // VEHICLES
  // --------------------------------------------------

  const {
    vehicles,
    vehicleId,
    selectedVehicle,
    vehiclesLoading,
    vehiclesError,
    handleVehicleChange,
  } = useVehicles(location.state?.vehicleId || searchParams.get("vehicle"));

  const maxPassengers = Math.max(
    1,
    Number(selectedVehicle?.maxPassengers ?? 7),
  );

  useEffect(() => {
    setPassengerCount((currentCount) =>
      Math.min(Math.max(1, currentCount), maxPassengers),
    );
  }, [maxPassengers]);

  const passengers = Math.min(
    Math.max(1, passengerCount),
    maxPassengers,
  );

  // --------------------------------------------------
  // ROUTE CALCULATION
  // --------------------------------------------------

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

  // --------------------------------------------------
  // FARE CALCULATION
  // --------------------------------------------------

  const selectedPricePerKm = selectedVehicle
    ? Number(
        isRoadTrip
          ? selectedVehicle.roadTripPricePerKm
          : selectedVehicle.oneWayPricePerKm,
      )
    : null;

  let fare = null;

  if (
    distance !== null &&
    selectedVehicle &&
    Number.isFinite(selectedPricePerKm)
  ) {
    const km = Math.round(distance * 10) / 10;
    const baseFare = Number(selectedVehicle.baseFare || 0);

    fare = isRoadTrip
      ? Math.ceil(km * selectedPricePerKm)
      : Math.ceil(baseFare + km * selectedPricePerKm);
  }

  // Vehicle-specific charge takes priority.
  // Default extra luggage charge is ₹100 per bag.
  const configuredLuggageCharge = Number(
    selectedVehicle?.extraLuggageChargePerBag ??
      selectedVehicle?.extraLuggageCharge ??
      DEFAULT_EXTRA_LUGGAGE_CHARGE,
  );

  const extraLuggageChargePerBag =
    Number.isFinite(configuredLuggageCharge) && configuredLuggageCharge >= 0
      ? configuredLuggageCharge
      : DEFAULT_EXTRA_LUGGAGE_CHARGE;

  const extraLuggageTotal =
    extraLuggageBags * extraLuggageChargePerBag;

  const finalFare =
    fare !== null ? fare + extraLuggageTotal : null;

  const includedLuggage = selectedVehicle?.luggage ?? "Not specified";

  // --------------------------------------------------
  // INITIAL ROUTE CALCULATION
  // --------------------------------------------------

  const autoCalculatedRef = useRef(false);

  useEffect(() => {
    if (autoCalculatedRef.current) return;

    if (
      pickup.trim() &&
      destination.trim() &&
      (pickupLocation || destinationLocation)
    ) {
      autoCalculatedRef.current = true;

      calculate(
        pickup,
        destination,
        pickupLocation,
        destinationLocation,
      );
    }

    // Initial calculation only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Recalculate when trip type changes.
  const lastTripTypeRef = useRef(tripType);

  useEffect(() => {
    if (lastTripTypeRef.current === tripType) return;

    lastTripTypeRef.current = tripType;

    if (pickup.trim() && destination.trim()) {
      calculate(
        pickup,
        destination,
        pickupLocation,
        destinationLocation,
      );
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tripType]);

  // --------------------------------------------------
  // COMMON HELPERS
  // --------------------------------------------------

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
      calculate(
        selectedLocation.address || pickup,
        destination,
        selectedLocation,
        destinationLocation,
      );
    }
  };

  const handleDestinationSelect = (selectedLocation) => {
    setDestinationLocation(selectedLocation);
    setError("");

    if (selectedLocation && pickup.trim()) {
      calculate(
        pickup,
        selectedLocation.address || destination,
        pickupLocation,
        selectedLocation,
      );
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
      calculate(
        nextPickup,
        nextDestination,
        nextPickupLocation,
        nextDestinationLocation,
      );
    }
  };

  const handleTripTypeChange = (nextTripType) => {
    if (nextTripType === tripType) return;

    setTripType(nextTripType);
    setReturnTime("");
    resetRouteAndMessages();
  };

  const handleVehicleSelect = (id) => {
    handleVehicleChange(id);

    // Reset vehicle-specific selections when the vehicle changes.
    setExtraLuggageBags(0);
    setTermsAccepted(false);
    setError("");
  };

  const decreasePassengers = () => {
    setPassengerCount((currentCount) =>
      Math.max(1, Math.min(currentCount, maxPassengers) - 1),
    );
  };

  const increasePassengers = () => {
    setPassengerCount((currentCount) =>
      Math.min(maxPassengers, currentCount + 1),
    );
  };

  const handleExtraLuggageToggle = (event) => {
    setExtraLuggageBags(event.target.checked ? 1 : 0);
    setError("");
  };

  const decreaseExtraLuggage = () => {
    setExtraLuggageBags((current) => Math.max(1, current - 1));
  };

  const increaseExtraLuggage = () => {
    setExtraLuggageBags((current) => current + 1);
  };

  // --------------------------------------------------
  // STEP 1 VALIDATION
  // --------------------------------------------------

  const handleContinueToVehicles = (event) => {
    event.preventDefault();
    setError("");

    if (!pickup.trim()) {
      setError("Please enter your pickup location.");
      return;
    }

    if (!destination.trim()) {
      setError("Please enter your destination.");
      return;
    }

    if (pickup.trim().toLowerCase() === destination.trim().toLowerCase()) {
      setError("Pickup and destination cannot be the same.");
      return;
    }

    if (distance === null || !route) {
      setError("Please wait for your route to be calculated.");
      return;
    }

    if (!date || !time) {
      setError("Please select your pickup date and time.");
      return;
    }

    if (isRoadTrip && !returnTime) {
      setError("Please select your return pickup time.");
      return;
    }

    setCurrentStep(2);
    setBookingStage("vehicles");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  // --------------------------------------------------
  // STEP 2 VALIDATION
  // --------------------------------------------------

  const handleContinueToPayment = () => {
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

    if (!Number.isInteger(extraLuggageBags) || extraLuggageBags < 0) {
      setError("Please select a valid number of extra luggage bags.");
      return;
    }

    if (!termsAccepted) {
      setError("Please accept the Terms & Conditions before continuing.");
      return;
    }

    if (!user) {
      navigate("/login", {
        state: { from: "/booking" },
      });
      return;
    }

    if (!user.email) {
      setError("Your account email is required before checkout.");
      return;
    }

    // This only opens the checkout UI.
    // It does NOT create a booking or mark payment as successful.
    setBookingStage("payment");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToTripDetails = () => {
    setCurrentStep(1);
    setBookingStage("vehicles");
    setError("");

    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleBackToVehicles = () => {
    setBookingStage("vehicles");
    setError("");
  };

  // --------------------------------------------------
  // RENDER
  // --------------------------------------------------

  const stepOneComplete = currentStep === 2;
  const stepTwoComplete = bookingStage === "payment";

  const submitDisabled =
    vehiclesLoading ||
    !selectedVehicle ||
    vehicles.length === 0 ||
    fare === null;

  return (
    <div className="bk-page">
      <div className="bk-container">
        {/* HEADER */}
        <header className="bk-header">
          <div>
            <span className="bk-eyebrow">MANZILL77 · RIDE BOOKING</span>

            <h1>
              {currentStep === 1
                ? "Plan your trip"
                : bookingStage === "payment"
                  ? "Review your booking"
                  : "Choose your ride"}
            </h1>

            <p>
              {currentStep === 1
                ? "Enter your journey details to find the right ride."
                : bookingStage === "payment"
                  ? "Review your trip before moving to secure payment."
                  : "Choose the vehicle that fits your journey."}
            </p>
          </div>

          <div className="bk-flow-steps">
            <div
              className={`bk-flow-step ${
                currentStep === 1 ? "is-active" : "is-done"
              }`}
            >
              <span>
                {stepOneComplete ? <CheckCircle2 size={16} /> : "1"}
              </span>
              <small>Trip details</small>
            </div>

            <div className="bk-flow-line" />

            <div
              className={`bk-flow-step ${
                currentStep === 2 ? "is-active" : ""
              } ${stepTwoComplete ? "is-done" : ""}`}
            >
              <span>
                {stepTwoComplete ? <CheckCircle2 size={16} /> : "2"}
              </span>
              <small>Choose ride</small>
            </div>

            <div className="bk-flow-line" />

            <div
              className={`bk-flow-step ${
                bookingStage === "payment" ? "is-active" : ""
              }`}
            >
              <span>3</span>
              <small>Payment</small>
            </div>
          </div>
        </header>

        {/* =================================================
            STEP 1 — TRIP DETAILS
        ================================================= */}

        {currentStep === 1 && (
          <form
            className="bk-step-one"
            onSubmit={handleContinueToVehicles}
            noValidate
          >
            {/* LEFT — LIVE TRIP SUMMARY */}
            <aside className="bk-trip-sidebar bk-step-one-summary">
              <div className="bk-trip-sidebar-heading">
                <div>
                  <span className="bk-eyebrow">TRIP SUMMARY</span>
                  <h2>Your Trip</h2>
                </div>
              </div>

              <div className="bk-trip-route">
                <div className="bk-trip-point">
                  <span className="bk-trip-dot is-pickup" />
                  <div>
                    <small>PICKUP</small>
                    <strong>{pickup || "Add your pickup location"}</strong>
                  </div>
                </div>

                <div className="bk-trip-point">
                  <span className="bk-trip-dot is-destination" />
                  <div>
                    <small>DESTINATION</small>
                    <strong>{destination || "Add your destination"}</strong>
                  </div>
                </div>
              </div>

              <div className="bk-trip-facts">
                <div>
                  <CalendarDays size={17} />
                  <span>
                    <small>Pickup date</small>
                    <strong>{formatDate(date)}</strong>
                  </span>
                </div>

                <div>
                  <Clock3 size={17} />
                  <span>
                    <small>Pickup time</small>
                    <strong>{formatTime(time)}</strong>
                  </span>
                </div>

                {isRoadTrip && (
                  <div>
                    <Clock3 size={17} />
                    <span>
                      <small>Return pickup</small>
                      <strong>{formatTime(returnTime)}</strong>
                    </span>
                  </div>
                )}

                <div>
                  <Users size={17} />
                  <span>
                    <small>Passengers</small>
                    <strong>{passengers} passenger(s)</strong>
                  </span>
                </div>

                <div>
                  <MapPin size={17} />
                  <span>
                    <small>Trip type · Distance</small>
                    <strong>
                      {tripType} ·{" "}
                      {route ? formatDistance(distance) : "Route pending"}
                    </strong>
                  </span>
                </div>

                {route && (
                  <div>
                    <Clock3 size={17} />
                    <span>
                      <small>Estimated drive time</small>
                      <strong>{formatDuration(duration)}</strong>
                    </span>
                  </div>
                )}
              </div>
            </aside>

            {/* RIGHT — TRIP DETAILS FORM */}
            <main className="bk-step-one-main">
              <section className="bk-card" aria-labelledby="bk-route-title">
                <div className="bk-card-head">
                  <span className="bk-card-num">1</span>
                  <h2 id="bk-route-title">Where are you going?</h2>

                  <TripTypeToggle
                    tripType={tripType}
                    onChange={handleTripTypeChange}
                  />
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
                  onCalculateRoute={() =>
                    calculate(
                      pickup,
                      destination,
                      pickupLocation,
                      destinationLocation,
                    )
                  }
                />

                {routeError && (
                  <p className="bk-alert is-error">{routeError}</p>
                )}

                {routeLoading &&
                  !route &&
                  pickup.trim() &&
                  destination.trim() && (
                    <div className="bk-map-wrap is-loading" aria-hidden="true" />
                  )}

                {route && (
                  <div className="bk-map-wrap">
                    <div className="bk-route-stats">
                      <div>
                        <span>
                          <small>
                            {isRoadTrip ? "Total distance" : "Distance"}
                          </small>
                          <strong>{formatDistance(distance)}</strong>
                        </span>
                      </div>

                      <div>
                        <span>
                          <small>
                            {isRoadTrip ? "Total drive time" : "Drive time"}
                          </small>
                          <strong>{formatDuration(duration)}</strong>
                        </span>
                      </div>

                      {isRoadTrip && (
                        <div>
                          <span>
                            <small>Out · Back</small>
                            <strong>
                              {formatDistance(oneWayDistance)} ·{" "}
                              {formatDistance(returnDistance)}
                            </strong>
                          </span>
                        </div>
                      )}
                    </div>

                    <Suspense
                      fallback={<div className="bk-map is-loading" />}
                    >
                      <RouteMap
                        from={route.from}
                        to={route.to}
                        path={route.path}
                      />
                    </Suspense>
                  </div>
                )}
              </section>

              <section className="bk-card" aria-labelledby="bk-schedule-title">
                <div className="bk-card-head">
                  <span className="bk-card-num">2</span>
                  <h2 id="bk-schedule-title">When are you travelling?</h2>
                </div>

                <DateTimeSection
                  date={date}
                  time={time}
                  returnTime={returnTime}
                  isRoadTrip={isRoadTrip}
                  onDateChange={(event) => {
                    setDate(event.target.value);
                    setError("");
                  }}
                  onTimeChange={(event) => {
                    setTime(event.target.value);
                    setError("");
                  }}
                  onReturnTimeChange={(event) => {
                    setReturnTime(event.target.value);
                    setError("");
                  }}
                />

                <PassengerControl
                  passengers={passengers}
                  maxPassengers={maxPassengers}
                  onDecrease={decreasePassengers}
                  onIncrease={increasePassengers}
                  disabled={false}
                />
              </section>

              {error && (
                <p className="bk-alert is-error" role="alert">
                  {error}
                </p>
              )}

              <div className="bk-step-actions">
                <div className="bk-step-actions-note">
                  <LockKeyhole size={16} />
                  <span>
                    Your trip details are used to calculate vehicle fares.
                  </span>
                </div>

                <button className="bk-btn-primary" type="submit">
                  Find a ride <ArrowRight size={18} />
                </button>
              </div>
            </main>
          </form>
        )}

        {/* =================================================
            STEP 2 — YOUR TRIP + VEHICLES / PAYMENT
        ================================================= */}

        {currentStep === 2 && (
          <div className="bk-step-two">
            {/* LEFT — YOUR TRIP SUMMARY */}
            <aside className="bk-trip-sidebar">
              <div className="bk-trip-sidebar-heading">
                <div>
                  <span className="bk-eyebrow">TRIP SUMMARY</span>
                  <h2>Your Trip</h2>
                </div>

                <button
                  type="button"
                  className="bk-edit-trip"
                  onClick={handleBackToTripDetails}
                >
                  Edit
                </button>
              </div>

              <div className="bk-trip-route">
                <div className="bk-trip-point">
                  <span className="bk-trip-dot is-pickup" />
                  <div>
                    <small>PICKUP</small>
                    <strong>{pickup || "Not selected"}</strong>
                  </div>
                </div>

                <div className="bk-trip-point">
                  <span className="bk-trip-dot is-destination" />
                  <div>
                    <small>DESTINATION</small>
                    <strong>{destination || "Not selected"}</strong>
                  </div>
                </div>
              </div>

              <div className="bk-trip-facts">
                <div>
                  <CalendarDays size={17} />
                  <span>
                    <small>Pickup date</small>
                    <strong>{formatDate(date)}</strong>
                  </span>
                </div>

                <div>
                  <Clock3 size={17} />
                  <span>
                    <small>Pickup time</small>
                    <strong>{formatTime(time)}</strong>
                  </span>
                </div>

                {isRoadTrip && (
                  <div>
                    <Clock3 size={17} />
                    <span>
                      <small>Return pickup</small>
                      <strong>{formatTime(returnTime)}</strong>
                    </span>
                  </div>
                )}

                <div>
                  <Users size={17} />
                  <span>
                    <small>Passengers</small>
                    <strong>{passengers} passenger(s)</strong>
                  </span>
                </div>

                <div>
                  <MapPin size={17} />
                  <span>
                    <small>Trip type · Distance</small>
                    <strong>
                      {tripType} · {formatDistance(distance)}
                    </strong>
                  </span>
                </div>
              </div>

              <div className="bk-trip-selected-car">
                <CarFront size={19} />
                <div>
                  <small>SELECTED VEHICLE</small>
                  <strong>
                    {selectedVehicle?.name || "Choose a vehicle"}
                  </strong>
                </div>
              </div>

              <div className="bk-trip-total">
                <span>Estimated fare</span>
                <strong>
                  {finalFare !== null ? formatCurrency(finalFare) : "—"}
                </strong>
                <small>Includes selected extra luggage charges.</small>
                <small>Final fare is subject to server-side verification.</small>
              </div>
            </aside>

            {/* RIGHT — VEHICLES OR CHECKOUT */}
            <main className="bk-step-content">
              {bookingStage === "vehicles" && (
                <section className="bk-card bk-vehicle-stage">
                  <div className="bk-card-head">
                    <span className="bk-card-num">2</span>
                    <div className="bk-card-title-group">
                      <h2>Choose your vehicle</h2>
                      <p>Select a vehicle for your journey.</p>
                    </div>
                  </div>

                  <VehicleSelector
                    vehicles={vehicles}
                    vehicleId={vehicleId}
                    onSelect={handleVehicleSelect}
                    loading={vehiclesLoading}
                    error={vehiclesError}
                    isRoadTrip={isRoadTrip}
                    distance={distance}
                    passengers={passengers}
                  />

                  {/* PASSENGER SELECTOR */}
                  <div className="bk-step-two-passengers">
                    <div className="bk-step-two-passengers-info">
                      <h3>Passenger capacity</h3>
                      <p>
                        {selectedVehicle
                          ? `${selectedVehicle.name} supports up to ${maxPassengers} passengers.`
                          : "Select a vehicle to set passenger capacity."}
                      </p>
                    </div>

                    <PassengerControl
                      passengers={passengers}
                      maxPassengers={maxPassengers}
                      onDecrease={decreasePassengers}
                      onIncrease={increasePassengers}
                      disabled={!selectedVehicle}
                    />
                  </div>

                  {/* EXTRA LUGGAGE ADD-ON */}
                  <section
                    className={`bk-extra-luggage ${
                      extraLuggageBags > 0 ? "is-selected" : ""
                    }`}
                    aria-labelledby="bk-extra-luggage-title"
                  >
                    <div className="bk-extra-luggage-header">
                      <div className="bk-extra-luggage-icon">
                        <Luggage size={23} />
                      </div>

                      <div className="bk-extra-luggage-heading">
                        <h3 id="bk-extra-luggage-title">Extra luggage</h3>
                        <p>
                          Add extra bags if your luggage exceeds the included
                          vehicle capacity.
                        </p>
                      </div>

                      <label className="bk-extra-luggage-toggle">
                        <input
                          type="checkbox"
                          checked={extraLuggageBags > 0}
                          disabled={!selectedVehicle}
                          onChange={handleExtraLuggageToggle}
                          aria-label="Add extra luggage"
                        />
                        <span className="bk-extra-luggage-switch" />
                      </label>
                    </div>

                    <div className="bk-extra-luggage-info">
                      <div>
                        <span>Included luggage</span>
                        <strong>{includedLuggage} bag(s)</strong>
                      </div>

                      <div>
                        <span>Extra bag charge</span>
                        <strong>
                          {formatCurrency(extraLuggageChargePerBag)} / bag
                        </strong>
                      </div>
                    </div>

                    {extraLuggageBags > 0 && (
                      <div className="bk-extra-luggage-quantity">
                        <div>
                          <strong>Additional bags</strong>
                          <small>
                            {formatCurrency(extraLuggageTotal)} extra
                          </small>
                        </div>

                        <div className="bk-luggage-stepper">
                          <button
                            type="button"
                            onClick={decreaseExtraLuggage}
                            disabled={extraLuggageBags <= 1}
                            aria-label="Remove one extra luggage bag"
                          >
                            <Minus size={16} />
                          </button>

                          <strong>{extraLuggageBags}</strong>

                          <button
                            type="button"
                            onClick={increaseExtraLuggage}
                            aria-label="Add one extra luggage bag"
                          >
                            <Plus size={16} />
                          </button>
                        </div>
                      </div>
                    )}

                    {!selectedVehicle && (
                      <p className="bk-extra-luggage-hint">
                        Select a vehicle first to add extra luggage.
                      </p>
                    )}
                  </section>

                  {/* TERMS & CONDITIONS */}
                  <section
                    className="bk-terms-section"
                    aria-labelledby="bk-terms-title"
                  >
                    <div className="bk-terms-heading">
                      <ShieldCheck size={21} />
                      <div>
                        <h3 id="bk-terms-title">Terms & Conditions</h3>
                        <p>Please review the booking conditions.</p>
                      </div>
                    </div>

                    <div className="bk-terms-list">
                      <details>
                        <summary>1. Booking and journey rules</summary>
                        <div className="bk-terms-content">
                          <p>
                            Please provide accurate pickup, destination,
                            passenger, and travel details. The customer should
                            be available at the selected pickup location and
                            time.
                          </p>
                          <p>
                            Any change to the journey details may affect the
                            final fare and must be confirmed with MANZILL77.
                          </p>
                        </div>
                      </details>

                      <details>
                        <summary>2. Fare and additional charges</summary>
                        <div className="bk-terms-content">
                          <ul>
                            <li>
                              <strong>One Way:</strong> Base fare plus the
                              applicable per-kilometre rate. Toll charges are
                              included.
                            </li>
                            <li>
                              <strong>Road Trip:</strong> Applicable
                              per-kilometre rate. Toll charges are extra.
                            </li>
                            <li>
                              Parking charges are extra.
                            </li>
                            <li>
                              Additional kilometres beyond the agreed journey
                              may be charged separately.
                            </li>
                            <li>
                              Extra luggage is charged at the displayed
                              per-bag rate.
                            </li>
                          </ul>
                        </div>
                      </details>

                      <details>
                        <summary>3. Passenger and luggage policy</summary>
                        <div className="bk-terms-content">
                          <p>
                            Passenger count must not exceed the selected
                            vehicle's maximum seating capacity.
                          </p>
                          <p>
                            Each vehicle has an included luggage capacity.
                            Additional bags must be selected during booking
                            and are subject to available vehicle space.
                          </p>
                        </div>
                      </details>

                      <details>
                        <summary>4. Cancellation policy</summary>
                        <div className="bk-terms-content">
                          <p>
                            Cancellation is free when requested more than
                            1.5 hours before the scheduled pickup time.
                          </p>
                          <p>
                            Cancellations made within 1.5 hours of pickup
                            are subject to a 3% cancellation charge.
                          </p>
                        </div>
                      </details>
                    </div>

                    <label className="bk-terms-accept">
                      <input
                        type="checkbox"
                        checked={termsAccepted}
                        onChange={(event) => {
                          setTermsAccepted(event.target.checked);
                          setError("");
                        }}
                      />

                      <span>
                        I have read and agree to the Terms & Conditions and
                        booking policies.
                      </span>
                    </label>

                    {!termsAccepted && (
                      <p className="bk-terms-required">
                        Acceptance is required before checkout.
                      </p>
                    )}
                  </section>

                  {/* FARE PREVIEW */}
                  {selectedVehicle && fare !== null && (
                    <div className="bk-fare-preview">
                      <div>
                        <span>Trip fare</span>
                        <strong>{formatCurrency(fare)}</strong>
                      </div>

                      <div>
                        <span>
                          Extra luggage ({extraLuggageBags} bag
                          {extraLuggageBags === 1 ? "" : "s"})
                        </span>
                        <strong>
                          {formatCurrency(extraLuggageTotal)}
                        </strong>
                      </div>

                      <div className="bk-fare-preview-total">
                        <span>Estimated total</span>
                        <strong>{formatCurrency(finalFare)}</strong>
                      </div>
                    </div>
                  )}

                  {error && (
                    <p className="bk-alert is-error" role="alert">
                      {error}
                    </p>
                  )}

                  <div className="bk-vehicle-actions">
                    <button
                      type="button"
                      className="bk-btn-secondary"
                      onClick={handleBackToTripDetails}
                    >
                      <ArrowLeft size={17} /> Back
                    </button>

                    <button
                      type="button"
                      className="bk-btn-primary"
                      disabled={submitDisabled}
                      onClick={handleContinueToPayment}
                    >
                      Continue to checkout <ArrowRight size={18} />
                    </button>
                  </div>
                </section>
              )}

              {/* CHECKOUT */}
              {bookingStage === "payment" && (
                <section className="bk-card bk-checkout-stage">
                  <div className="bk-card-head">
                    <span className="bk-card-num">3</span>
                    <div className="bk-card-title-group">
                      <h2>Secure checkout</h2>
                      <p>Review your selected ride before payment.</p>
                    </div>
                  </div>

                  <div className="bk-checkout-vehicle">
                    <div className="bk-checkout-vehicle-icon">
                      <CarFront size={28} />
                    </div>

                    <div>
                      <small>YOUR SELECTED VEHICLE</small>
                      <h3>{selectedVehicle?.name || "Vehicle"}</h3>
                      <p>
                        {passengers} passenger(s) · {formatDistance(distance)}
                      </p>
                      {extraLuggageBags > 0 && (
                        <p>
                          {extraLuggageBags} extra luggage bag(s)
                        </p>
                      )}
                    </div>

                    <strong>
                      {finalFare !== null ? formatCurrency(finalFare) : "—"}
                    </strong>
                  </div>

                  {/* CHECKOUT FARE BREAKDOWN */}
                  <div className="bk-checkout-fare-breakdown">
                    <h3>Fare breakdown</h3>

                    <div>
                      <span>Trip fare</span>
                      <strong>{formatCurrency(fare)}</strong>
                    </div>

                    <div>
                      <span>
                        Extra luggage ({extraLuggageBags} bag
                        {extraLuggageBags === 1 ? "" : "s"})
                      </span>
                      <strong>{formatCurrency(extraLuggageTotal)}</strong>
                    </div>

                    <div className="bk-checkout-fare-total">
                      <span>Total estimated fare</span>
                      <strong>{formatCurrency(finalFare)}</strong>
                    </div>
                  </div>

                  <div className="bk-checkout-notice">
                    <LockKeyhole size={22} />

                    <div>
                      <strong>Payment gateway setup required</strong>
                      <p>
                        Your trip and vehicle selection are ready. The payment
                        gateway must be connected before a real payment can be
                        collected and your booking can be confirmed.
                      </p>
                    </div>
                  </div>

                  {error && (
                    <p className="bk-alert is-error" role="alert">
                      {error}
                    </p>
                  )}

                  <div className="bk-vehicle-actions">
                    <button
                      type="button"
                      className="bk-btn-secondary"
                      onClick={handleBackToVehicles}
                    >
                      <ArrowLeft size={17} /> Change vehicle
                    </button>

                    <button
                      type="button"
                      className="bk-btn-primary"
                      disabled
                      title="Connect a payment gateway before enabling payment"
                    >
                      Continue to payment <LockKeyhole size={17} />
                    </button>
                  </div>
                </section>
              )}
            </main>
          </div>
        )}
      </div>
    </div>
  );
}
