// src/pages/Booking/components/RouteMap.jsx
// Loaded lazily: Leaflet is only downloaded once a route exists.
import { useEffect } from "react";
import {
  CircleMarker,
  MapContainer,
  Polyline,
  TileLayer,
  useMap,
} from "react-leaflet";
import "leaflet/dist/leaflet.css";

function FitRoute({ path, from, to }) {
  const map = useMap();

  useEffect(() => {
    const points = path?.length ? path : [from, to];
    map.fitBounds(points, { padding: [36, 36], maxZoom: 14 });
  }, [map, path, from, to]);

  return null;
}

export default function RouteMap({ from, to, path }) {
  const fromPoint = [from.lat, from.lng];
  const toPoint = [to.lat, to.lng];

  return (
    <MapContainer
      className="bk-map"
      center={fromPoint}
      zoom={10}
      scrollWheelZoom={false}
      attributionControl
      zoomControl={false}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />

      {path?.length > 1 && (
        <>
          <Polyline
            positions={path}
            pathOptions={{ color: "#0000ff", weight: 9, opacity: 0.25 }}
          />
          <Polyline
            positions={path}
            pathOptions={{ color: "#6282ff", weight: 4, opacity: 0.95 }}
          />
        </>
      )}

      <CircleMarker
        center={fromPoint}
        radius={8}
        pathOptions={{
          color: "#ffffff",
          weight: 3,
          fillColor: "#0000ff",
          fillOpacity: 1,
        }}
      />
      <CircleMarker
        center={toPoint}
        radius={8}
        pathOptions={{
          color: "#ffffff",
          weight: 3,
          fillColor: "#6282ff",
          fillOpacity: 1,
        }}
      />

      <FitRoute path={path} from={fromPoint} to={toPoint} />
    </MapContainer>
  );
}
