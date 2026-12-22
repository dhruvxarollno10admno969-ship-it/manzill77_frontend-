
  import { useEffect, useRef, useState } from "react";
  import { setOptions, importLibrary } from "@googlemaps/js-api-loader";
  import { MapPin, LocateFixed, LoaderCircle, X } from "lucide-react";
  import "./LocationAutocomplete.css";

  // Google Maps initialization (only once)
  let googleMapsReady;

  const loadGoogleMaps = async () => {
    if (!googleMapsReady) {
      setOptions({
        key: import.meta.env.VITE_GOOGLE_MAPS_API_KEY,
        v: "weekly",
      });

      googleMapsReady = importLibrary("places");
    }

    return googleMapsReady;
  };

  function LocationAutocomplete({
    label,
    value,
    onChange,
    onSelect,
    placeholder = "Search location...",
    allowCurrentLocation = false,
  }) {
    const [suggestions, setSuggestions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [locationLoading, setLocationLoading] = useState(false);
    const [error, setError] = useState("");
    const [isOpen, setIsOpen] = useState(false);
    const skipNextSearch = useRef(false);
    // Only search after the user types: a prefilled value (e.g. coming from
    // Quick Booking) shouldn't pop the suggestion list open.
    const userTyped = useRef(false);
    const hasQuery = Boolean(value && value.trim().length >= 3);
    // Google Places autocomplete
    useEffect(() => {
      // handleSelect already cleared the list; don't search the chosen address.
      if (skipNextSearch.current) {
        skipNextSearch.current = false;
        return;
      }

      if (!userTyped.current) return;

      // Short input: the list is hidden at render time (see hasQuery).
      if (!value || value.trim().length < 3) return;

      let cancelled = false;

      const timer = setTimeout(async () => {
        try {
          setLoading(true);
          setError("");

          await loadGoogleMaps();

          const { AutocompleteSuggestion } =
            await importLibrary("places");

          const response =
            await AutocompleteSuggestion.fetchAutocompleteSuggestions({
              input: value,
              includedRegionCodes: ["in"],
            });

          if (cancelled) return;

          const results = response.suggestions
            .filter((item) => item.placePrediction)
            .slice(0, 5);

          setSuggestions(results);
          setIsOpen(true);
        } catch (err) {
          console.error("Google Places error:", err);

          if (!cancelled) {
            setSuggestions([]);
            setError("Unable to load location suggestions.");
          }
        } finally {
          if (!cancelled) {
            setLoading(false);
          }
        }
      }, 350);

      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }, [value]);

    // Select a suggested location
    const handleSelect = async (prediction) => {
      try {
        setLoading(true);
        setError("");

        const place = prediction.toPlace();

        await place.fetchFields({
          fields: ["formattedAddress", "location", "displayName"],
        });

        const selectedLocation = {
          address:
            place.formattedAddress ||
            place.displayName?.text ||
            "",
          lat: place.location?.lat() ?? null,
          lng: place.location?.lng() ?? null,
          placeId: place.id || "",
        };

        skipNextSearch.current = true;
        onChange(selectedLocation.address);
        onSelect?.(selectedLocation);

        setSuggestions([]);
        setIsOpen(false);
      } catch (err) {
        console.error("Location selection error:", err);
        setError("Unable to select this location.");
      } finally {
        setLoading(false);
      }
    };

    // Get user's current location
    const handleCurrentLocation = () => {
      if (!navigator.geolocation) {
        setError("Your browser does not support location.");
        return;
      }

      setLocationLoading(true);
      setError("");

      navigator.geolocation.getCurrentPosition(
        async (position) => {
          try {
            const lat = position.coords.latitude;
            const lng = position.coords.longitude;

            await loadGoogleMaps();

            const { Geocoder } = await importLibrary("geocoding");

            const geocoder = new Geocoder();

            const response = await geocoder.geocode({
              location: { lat, lng },
            });

            const address =
              response.results?.[0]?.formatted_address;

            if (!address) {
              throw new Error("Address not found.");
            }

            const selectedLocation = {
              address,
              lat,
              lng,
              placeId: response.results[0].place_id || "",
            };

            onChange(address);
            onSelect?.(selectedLocation);

            setSuggestions([]);
            setIsOpen(false);
          } catch (err) {
            console.error("Reverse geocoding error:", err);
            setError("Unable to find your current address.");
          } finally {
            setLocationLoading(false);
          }
        },
        (err) => {
          console.error("Geolocation error:", err);

          const messages = {
            1: "Please allow location access in your browser.",
            2: "Your current location is unavailable.",
            3: "Location request timed out.",
          };

          setError(
            messages[err.code] || "Unable to get your location."
          );

          setLocationLoading(false);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );
    };

    const handleInputChange = (e) => {
      userTyped.current = true;
      onChange(e.target.value);
      onSelect?.(null);
      setError("");
    };

    const handleClear = () => {
      onChange("");
      onSelect?.(null);
      setSuggestions([]);
      setIsOpen(false);
      setError("");
    };

    return (
      <div className="location-autocomplete">
  <label>{label}</label>

  {/* INPUT + SUGGESTIONS */}
  <div className="location-input-wrapper">

    <div className="location-search-box">
      <input
        type="text"
        value={value}
        placeholder={placeholder}
        onChange={handleInputChange}
        onFocus={() => {
          if (suggestions.length > 0) setIsOpen(true);
        }}
        autoComplete="off"
      />

      {loading ? (
        <LoaderCircle className="location-loader" size={19} />
      ) : value ? (
        <button
          type="button"
          className="location-clear"
          onClick={handleClear}
          aria-label="Clear location"
        >
          <X size={17} />
        </button>
      ) : null}
    </div>

    {isOpen && hasQuery && suggestions.length > 0 && (
      <div className="location-suggestions">
        {suggestions.map((item, index) => {
          const prediction = item.placePrediction;

          return (
            <button
              type="button"
              className="location-suggestion"
              key={prediction.placeId || index}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelect(prediction)}
            >
              <span className="suggestion-icon">
                <MapPin size={17} />
              </span>

              <span className="suggestion-text">
                {prediction.text.toString()}
              </span>
            </button>
          );
        })}
      </div>
    )}
  </div>

  {/* CURRENT LOCATION */}
  {allowCurrentLocation && (
    <button
      type="button"
      className="current-location-button"
      onClick={handleCurrentLocation}
      disabled={locationLoading}
    >
      {locationLoading ? (
        <LoaderCircle size={17} className="location-loader" />
      ) : (
        <LocateFixed size={17} />
      )}

      {locationLoading
        ? "Detecting location..."
        : "Use my current location"}
    </button>
  )}

  {error && (
    <p className="location-error">{error}</p>
  )}
</div>
    );
  }

  export default LocationAutocomplete;
