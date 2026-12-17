
// src/pages/Booking/Booking.jsx

import { useEffect, useState } from "react";
import { useSearchParams, useLocation, useNavigate } from "react-router-dom";

import {
  addDoc,
  collection,
  doc,
  getDoc,
  serverTimestamp,
} from "firebase/firestore";

import { getAuth } from "firebase/auth";
import { db } from "../../firebase";

import "./Booking.css";

import BookingHeader from "./components/BookingHeader";
import BookingTitle from "./components/BookingTitle";
import LocationFields from "./components/LocationFields";
import RouteResults from "./components/RouteResults";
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

const auth = getAuth();

export default function Booking() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();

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
    location.state?.tripType || "One Way"
  );

  const [returnTime, setReturnTime] = useState("");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("");
  const [passengers, setPassengers] = useState(1);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Support both existing and new toggle labels.
  const isRoadTrip =
    tripType === "Road Trip" || tripType === "Round Trip";

  // ---------- Vehicles ----------

  const {
    vehicles,
    vehicleId,
    selectedVehicle,
    vehiclesLoading,
    vehiclesError,
    handleVehicleChange,
  } = useVehicles();

  // ---------- Route calculation ----------

  const {
    oneWayDistance,
    oneWayDuration,
    returnDistance,
    returnDuration,
    loading: routeLoading,
    error: routeError,
    setError: setRouteError,
    clearRoute,
    calculate: calculateRoute,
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

  // ---------- Fare calculation ----------

  const selectedPricePerKm = selectedVehicle
    ? isRoadTrip
      ? selectedVehicle.roadTripPricePerKm
      : selectedVehicle.oneWayPricePerKm
    : null;

  let fare = null;

  if (
    distance !== null &&
    selectedVehicle &&
    selectedPricePerKm !== null
  ) {
    if (isRoadTrip) {
      // Road Trip: per-km fare only.
      fare = Math.ceil(distance * selectedPricePerKm);
    } else {
      // One Way: base fare + per-km fare.
      fare = Math.ceil(
        selectedVehicle.baseFare + distance * selectedPricePerKm
      );
    }
  }

  // ---------- Confirmation popup ----------

  const {
    showRideBookedPopup,
    closeRideBookedPopup,
  } = useBookingConfirmation();

  // ---------- Passenger limit ----------

  useEffect(() => {
    if (!selectedVehicle) {
      setPassengers(1);
      return;
    }

    setPassengers((current) =>
      Math.min(
        Math.max(1, current),
        selectedVehicle.maxPassengers
      )
    );
  }, [vehicleId, selectedVehicle?.maxPassengers]);

  // ---------- Clear route and messages ----------

  const resetRouteAndMessages = () => {
    clearRoute();
    setRouteError("");
    setError("");
    setSuccess("");
  };

  // ---------- Location handlers ----------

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
    setSuccess("");
  };

  const handleDestinationSelect = (selectedLocation) => {
    setDestinationLocation(selectedLocation);
    setError("");
    setSuccess("");
  };

  // ---------- Trip type handler ----------

  const handleTripTypeChange = (next) => {
    if (next === tripType) return;

    setTripType(next);
    setReturnTime("");
    resetRouteAndMessages();
  };

  // ---------- Vehicle handler ----------

  const handleVehicleSelect = (id) => {
    handleVehicleChange(id);
    setError("");
    setSuccess("");
  };

  // ---------- Passenger handlers ----------

  const decreasePassengers = () => {
    setPassengers((current) => Math.max(1, current - 1));
  };

  const increasePassengers = () => {
    if (!selectedVehicle) return;

    setPassengers((current) =>
      Math.min(selectedVehicle.maxPassengers, current + 1)
    );
  };

  // ---------- Submit booking ----------

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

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

    const user = auth.currentUser;

    if (!user) {
      setError("Please log in before creating a booking.");
      return;
    }

    setLoading(true);

    try {
      // ----- Load customer profile -----

      const customerRef = doc(db, "customers", user.uid);
      const customerSnap = await getDoc(customerRef);

      if (!customerSnap.exists()) {
        navigate("/complete-profile", {
          state: { from: "/booking" },
        });
        return;
      }

      const customerData = customerSnap.data();

      const requiredFields = [
        "name",
        "phone",
        "address",
        "city",
        "state",
        "country",
      ];

      const missingFields = requiredFields.filter(
        (field) =>
          !customerData[field] ||
          String(customerData[field]).trim() === ""
      );

      if (missingFields.length > 0) {
        navigate("/complete-profile", {
          state: { from: "/booking" },
        });
        return;
      }

      // ----- Build booking data -----

      const bookingData = {
        uid: user.uid,

        customer: String(customerData.name).trim(),
        email: user.email || "",
        phone: String(customerData.phone).trim(),

        tripType,

        pickup: pickup.trim(),
        destination: destination.trim(),

        // Google Maps selected location details.
        pickupLocation: pickupLocation
          ? {
              lat: Number(pickupLocation.lat),
              lng: Number(pickupLocation.lng),
              placeId: pickupLocation.placeId || "",
            }
          : null,

        destinationLocation: destinationLocation
          ? {
              lat: Number(destinationLocation.lat),
              lng: Number(destinationLocation.lng),
              placeId: destinationLocation.placeId || "",
            }
          : null,

        returnPickup: isRoadTrip ? pickup.trim() : "",

        date,
        time,
        returnTime: isRoadTrip ? returnTime : "",

        vehicle: selectedVehicle.name,
        vehicleId: selectedVehicle.id,

        passengers: Number(passengers),

        oneWayDistance: Number(oneWayDistance.toFixed(1)),

        returnDistance: isRoadTrip
          ? Number(returnDistance.toFixed(1))
          : 0,

        distance: Number(distance.toFixed(1)),

        oneWayDuration: Number(oneWayDuration),

        returnDuration: isRoadTrip
          ? Number(returnDuration)
          : 0,

        duration: Number(duration),

        fare: Number(fare),

        baseFare: isRoadTrip
          ? 0
          : Number(selectedVehicle.baseFare),

        toll: 0,

        pricePerKm: Number(selectedPricePerKm),

        oneWayPricePerKm: Number(
          selectedVehicle.oneWayPricePerKm
        ),

        roadTripPricePerKm: Number(
          selectedVehicle.roadTripPricePerKm
        ),

        status: "Pending",
        notificationShown: false,

        bookedAt: new Date().toISOString(),
        createdAt: serverTimestamp(),
      };

      // ----- Save booking to Firestore -----

      const bookingRef = await addDoc(
        collection(db, "bookings"),
        bookingData
      );

      console.log("Booking created:", bookingRef.id);

      // ----- Send booking email -----

      await sendBookingEmail(bookingRef.id, bookingData);

      // ----- Success -----

      setSuccess("Booking request submitted successfully!");

      alert("Booking request submitted successfully!");

      navigate("/");
    } catch (err) {
      console.error("Booking creation error:", err);

      setError(
        err?.code === "permission-denied"
          ? "Firebase permission denied. Check your Firestore security rules."
          : err?.message ||
              "Unable to create booking. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  // ---------- Render ----------

  return (
    <main className="booking-page">

      <RideBookedPopup
        open={showRideBookedPopup}
        onClose={closeRideBookedPopup}
      />

      <BookingHeader />

      <section className="booking-container">

        <BookingTitle />

        <form
          className="booking-layout"
          onSubmit={handleSubmit}
        >

          <div className="booking-form">

            {/* JOURNEY */}

            <div className="booking-block">

              <div className="booking-block-header">
                <span>01</span>
                <h2>Journey</h2>
              </div>

              <LocationFields
                tripType={tripType}
                onTripTypeChange={handleTripTypeChange}
                pickup={pickup}
                destination={destination}
                onPickupChange={handlePickupChange}
                onDestinationChange={handleDestinationChange}
                onPickupSelect={handlePickupSelect}
                onDestinationSelect={handleDestinationSelect}
                isRoadTrip={isRoadTrip}
                loading={routeLoading}
                onCalculateRoute={() =>
                  calculateRoute(pickup, destination)
                }
                error={routeError || error}
                success={success}
              />

            </div>

            {/* ROUTE RESULTS */}

            <RouteResults
              distance={distance}
              duration={duration}
              isRoadTrip={isRoadTrip}
              oneWayDistance={oneWayDistance}
              returnDistance={returnDistance}
            />

            {/* VEHICLES */}

            <div className="booking-block">

              <div className="booking-block-header">
                <span>02</span>
                <h2>Choose your ride</h2>
              </div>

              <VehicleSelector
                vehicles={vehicles}
                vehicleId={vehicleId}
                onSelect={handleVehicleSelect}
                loading={vehiclesLoading}
                error={vehiclesError}
                isRoadTrip={isRoadTrip}
              />

            </div>

            {/* DATE AND TIME */}

            <div className="booking-block">

              <div className="booking-block-header">
                <span>03</span>
                <h2>Date &amp; Time</h2>
              </div>

              <DateTimeSection
                date={date}
                time={time}
                returnTime={returnTime}
                isRoadTrip={isRoadTrip}
                onDateChange={(e) => {
                  setDate(e.target.value);
                  setError("");
                  setSuccess("");
                }}
                onTimeChange={(e) => {
                  setTime(e.target.value);
                  setError("");
                  setSuccess("");
                }}
                onReturnTimeChange={(e) => {
                  setReturnTime(e.target.value);
                  setError("");
                  setSuccess("");
                }}
              />

            </div>

            {/* PASSENGERS */}

            <div className="booking-block">

              <div className="booking-block-header">
                <span>04</span>
                <h2>Passengers</h2>
              </div>

              <PassengerControl
                passengers={passengers}
                maxPassengers={selectedVehicle?.maxPassengers ?? 1}
                onDecrease={decreasePassengers}
                onIncrease={increasePassengers}
                disabled={!selectedVehicle}
              />

            </div>

          </div>

          {/* BOOKING SUMMARY */}

          <BookingSummary
            pickup={pickup}
            destination={destination}
            isRoadTrip={isRoadTrip}
            tripType={tripType}
            selectedVehicle={selectedVehicle}
            passengers={passengers}
            distance={distance}
            duration={duration}
            returnTime={returnTime}
            fare={fare}
            selectedPricePerKm={selectedPricePerKm}
            loading={loading}
            vehiclesLoading={vehiclesLoading}
            vehiclesCount={vehicles.length}
            onSubmit={handleSubmit}
          />

        </form>

      </section>

    </main>
  );
}
