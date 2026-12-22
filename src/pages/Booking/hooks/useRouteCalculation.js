// src/pages/Booking/hooks/useRouteCalculation.js
import { useCallback, useRef, useState } from "react";
import { getCoordinates, getDrivingRoute } from "../utils/routeApi";

const toPoint = (location) =>
  location &&
  Number.isFinite(Number(location.lat)) &&
  Number.isFinite(Number(location.lng))
    ? { latitude: Number(location.lat), longitude: Number(location.lng) }
    : null;

export function useRouteCalculation(isRoadTrip) {
  const [route, setRoute] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const requestRef = useRef(0);

  const clearRoute = useCallback(() => {
    requestRef.current += 1; // ignore any in-flight calculation
    setRoute(null);
    setLoading(false);
  }, []);

  /**
   * Calculate the route. Uses the coordinates from the selected Google Places
   * suggestion when available, otherwise geocodes the typed text.
   */
  const calculate = useCallback(
    async (pickup, destination, pickupLocation, destinationLocation) => {
      if (!pickup.trim() || !destination.trim()) {
        setError("Enter both pickup and destination.");
        return;
      }

      const requestId = ++requestRef.current;
      setLoading(true);
      setError("");
      setRoute(null);

      try {
        const [from, to] = await Promise.all([
          toPoint(pickupLocation) || getCoordinates(pickup.trim()),
          toPoint(destinationLocation) || getCoordinates(destination.trim()),
        ]);

        if (
          Math.abs(from.latitude - to.latitude) < 1e-4 &&
          Math.abs(from.longitude - to.longitude) < 1e-4
        ) {
          throw new Error("Pickup and destination cannot be the same place.");
        }

        const [outbound, back] = await Promise.all([
          getDrivingRoute(from, to, { withGeometry: true }),
          isRoadTrip ? getDrivingRoute(to, from) : null,
        ]);

        if (requestId !== requestRef.current) return;

        setRoute({
          from: { lat: from.latitude, lng: from.longitude },
          to: { lat: to.latitude, lng: to.longitude },
          path: outbound.path,
          oneWayDistance: outbound.distance,
          oneWayDuration: outbound.duration,
          returnDistance: back ? back.distance : null,
          returnDuration: back ? back.duration : null,
        });
      } catch (err) {
        if (requestId !== requestRef.current) return;
        setRoute(null);
        setError(err.message || "Something went wrong while calculating the route.");
      } finally {
        if (requestId === requestRef.current) setLoading(false);
      }
    },
    [isRoadTrip]
  );

  return {
    route,
    oneWayDistance: route?.oneWayDistance ?? null,
    oneWayDuration: route?.oneWayDuration ?? null,
    returnDistance: route?.returnDistance ?? null,
    returnDuration: route?.returnDuration ?? null,
    loading,
    error,
    setError,
    clearRoute,
    calculate,
  };
}
