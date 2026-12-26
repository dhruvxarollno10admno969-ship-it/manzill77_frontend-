
export const getVehicleName = (data) =>
  data.name || data.vehicleName || data.model || data.title || "Car";

export const getVehicleSeats = (data) =>
  Number(
    data.seats ??
      data.capacity ??
      data.maxPassengers ??
      data.passengers ??
      4
  );

export const getVehicleBaseFare = (data) =>
  Number(data.baseFare ?? data.basePrice ?? 50);

export const getVehicleLuggage = (data) =>
  Number(
    data.luggage ??
      data.maxLuggage ??
      data.luggageCapacity ??
      0
  );

export const normalizeVehicle = (vehicleDoc) => {
  const data = vehicleDoc.data();

  const legacyPrice = Number(
    data.pricePerKm ?? data.price ?? data.ratePerKm ?? 12
  );

  const oneWayPricePerKm = Number(
    data.oneWayPricePerKm ??
      data.pricePerKm ??
      data.price ??
      data.ratePerKm ??
      12
  );

  const roadTripPricePerKm = Number(
    data.roadTripPricePerKm ??
      data.pricePerKm ??
      data.price ??
      data.ratePerKm ??
      12
  );

  const maxPassengers = getVehicleSeats(data);
  const baseFare = getVehicleBaseFare(data);
  const luggage = getVehicleLuggage(data);

  return {
    id: vehicleDoc.id,
    name: getVehicleName(data),

    description:
      data.description ||
      data.details ||
      "Comfortable ride for your journey",

    oneWayPricePerKm: Number.isFinite(oneWayPricePerKm)
      ? oneWayPricePerKm
      : legacyPrice,

    roadTripPricePerKm: Number.isFinite(roadTripPricePerKm)
      ? roadTripPricePerKm
      : legacyPrice,

    baseFare,
    maxPassengers,
    luggage,

    seats: `${maxPassengers} seats`,

    image:
      data.image ||
      data.imageUrl ||
      data.photoURL ||
      "",

    available:
      data.available !== false &&
      data.isAvailable !== false &&
      (!data.status || data.status === "Available"),
  };
};

export const isVehicleBookable = (item) =>
  item.available &&
  Number.isFinite(item.oneWayPricePerKm) &&
  item.oneWayPricePerKm >= 0 &&
  Number.isFinite(item.roadTripPricePerKm) &&
  item.roadTripPricePerKm >= 0 &&
  Number.isFinite(item.baseFare) &&
  item.baseFare >= 0 &&
  Number.isFinite(item.maxPassengers) &&
  item.maxPassengers >= 1;
