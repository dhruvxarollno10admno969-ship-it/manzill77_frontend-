// src/pages/Booking/utils/routeApi.js

export async function getCoordinates(locationName) {
  const response = await fetch(
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&countrycodes=in&q=${encodeURIComponent(
      locationName
    )}`,
    { headers: { Accept: "application/json" } }
  );

  if (!response.ok) {
    throw new Error("Location search failed. Please try again.");
  }

  const data = await response.json();

  if (!data.length) {
    throw new Error(
      `We couldn't find "${locationName}". Try picking a suggestion from the list.`
    );
  }

  return {
    latitude: Number(data[0].lat),
    longitude: Number(data[0].lon),
  };
}

export async function getDrivingRoute(start, end, { withGeometry = false } = {}) {
  const url =
    `https://router.project-osrm.org/route/v1/driving/` +
    `${start.longitude},${start.latitude};${end.longitude},${end.latitude}` +
    (withGeometry ? `?overview=simplified&geometries=geojson` : `?overview=false`);

  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Route calculation failed. Please try again.");
  }

  const data = await response.json();

  if (data.code !== "Ok" || !data.routes?.length) {
    throw new Error("No driving route was found between these places.");
  }

  return {
    distance: data.routes[0].distance / 1000,
    duration: Math.ceil(data.routes[0].duration / 60),
    // [lat, lng] pairs for drawing the route on a map.
    path: withGeometry
      ? (data.routes[0].geometry?.coordinates || []).map(([lng, lat]) => [lat, lng])
      : null,
  };
}
