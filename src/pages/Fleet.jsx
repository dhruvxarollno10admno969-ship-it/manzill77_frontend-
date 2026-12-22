import { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { ArrowUpRight, Users, BriefcaseBusiness, CarFront } from "lucide-react";
import { Link } from "react-router-dom";

import { db } from "../firebase";
import { resolveMediaUrl } from "../lib/media";
import Title from "../components/pages/Title";
import "./fleet.css";
import "../components/styles/Title.css";

function FleetImage({ src, name, type }) {
  const [failed, setFailed] = useState(false);
  const url = resolveMediaUrl(src);

  if (!url || failed) {
    return (
      <div className="fleet-image-placeholder">
        <CarFront size={56} strokeWidth={1.4} />
        <span>{type || "Photo coming soon"}</span>
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={name || "MANZILL vehicle"}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  );
}

const firstDefined = (...values) =>
  values.find((value) => value !== undefined && value !== null && value !== "");

function Fleet() {
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const vehiclesRef = collection(db, "vehicles");

    const unsubscribe = onSnapshot(
      vehiclesRef,
      (snapshot) => {
        setVehicles(
          snapshot.docs.map((item) => ({
            id: item.id,
            ...item.data(),
          })),
        );

        setLoading(false);
        setError("");
      },
      (firebaseError) => {
        console.error("Fleet Firestore error:", firebaseError);
        setError("Unable to load vehicles. Please try again later.");
        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, []);

  return (
    <div className="fleet-page" id="fleet">
      <section className="fleet-section">
        {/* REUSABLE SECTION TITLE */}
        <Title
          className="fleet-section-title"
          label="MANZILL 77 / OUR FLEET"
          title="Find your"
          highlight="perfect ride."
          description="From everyday city rides to premium long-distance journeys, travel your way with MANZILL 77. Comfort, space and reliability for wherever your journey takes you."
          align="left"
        />

        {/* LOADING STATE */}
        {loading && <div className="fleet-message">Loading our fleet...</div>}

        {/* ERROR STATE */}
        {!loading && error && (
          <div className="fleet-message fleet-error">{error}</div>
        )}

        {/* EMPTY STATE */}
        {!loading && !error && vehicles.length === 0 && (
          <div className="fleet-message">
            <CarFront size={38} />

            <h2>Our fleet is getting ready.</h2>

            <p>
              New vehicles will appear here when they are added through the
              MANZILL 77 admin panel.
            </p>
          </div>
        )}

        {/* FIREBASE VEHICLES */}
        {!loading && !error && vehicles.length > 0 && (
          <div className="fleet-grid">
            {vehicles.map((vehicle, index) => (
              <article
                className={`fleet-card ${index === 0 ? "featured" : ""}`}
                key={vehicle.id}
              >
                {/* VEHICLE IMAGE */}
                <div className="fleet-image">
                  <FleetImage
                    src={vehicle.image || vehicle.imageUrl}
                    name={vehicle.name}
                    type={vehicle.type}
                  />

                  {vehicle.category && (
                    <span className="fleet-tag">{vehicle.category}</span>
                  )}

                  <span className="fleet-image-number">77</span>
                </div>

                {/* VEHICLE NAME AND PRICE */}
                <div className="fleet-info">
                  <div className="fleet-title-group">
                    <span className="fleet-type">MANZILL COLLECTION</span>

                    <h2>{vehicle.name || vehicle.type || "Vehicle"}</h2>
                  </div>

                  <p className="fleet-price">
                    ₹{firstDefined(vehicle.oneWayPricePerKm, vehicle.pricePerKm, vehicle.price, 0)}
                    <span>/ km</span>
                  </p>
                </div>

                {/* DESCRIPTION */}
                {vehicle.description && (
                  <p className="fleet-description">{vehicle.description}</p>
                )}

                {/* VEHICLE FEATURES */}
                <div className="fleet-features">
                  <span>
                    <Users size={15} />
                    {firstDefined(vehicle.seats, vehicle.capacity, vehicle.maxPassengers, vehicle.passengers, "—")} Passengers
                  </span>

                  <span>
                    <BriefcaseBusiness size={15} />
                    {vehicle.luggage ?? "—"} Bags
                  </span>
                </div>

                {/* AVAILABILITY AND BOOKING */}
                <div className="fleet-card-bottom">
                  <span className="fleet-price-note">
                    {vehicle.status === "Available"
                      ? "Available for booking"
                      : vehicle.status === "On Trip"
                        ? "Currently on a trip"
                        : vehicle.status === "Maintenance"
                          ? "Under maintenance"
                          : vehicle.status || "Availability unknown"}
                  </span>

                  {vehicle.status === "Available" ? (
                    <Link
                      to={`/booking?vehicle=${encodeURIComponent(vehicle.id)}`}
                      className="fleet-book-button"
                      aria-label={`Book ${
                        vehicle.name || vehicle.type || "vehicle"
                      }`}
                    >
                      Book ride
                      <ArrowUpRight size={17} />
                    </Link>
                  ) : (
                    <span className="fleet-unavailable">Unavailable</span>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}

        {/* BOTTOM NOTE */}
        <div className="fleet-footer-note">
          <span className="fleet-footer-line" />

          <p>YOUR JOURNEY. YOUR COMFORT. YOUR MANZILL.</p>

          <span className="fleet-footer-line" />
        </div>
      </section>
    </div>
  );
}

export default Fleet;
