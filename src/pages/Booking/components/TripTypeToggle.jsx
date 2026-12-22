// src/pages/Booking/components/TripTypeToggle.jsx
import { ArrowRight, Repeat } from "lucide-react";

// Internally the round trip is stored as "Road Trip" (existing bookings and
// the admin panel use that value); customers see "Round Trip".
const OPTIONS = [
  { value: "One Way", label: "One way", icon: ArrowRight },
  { value: "Road Trip", label: "Round trip", icon: Repeat },
];

export default function TripTypeToggle({ tripType, onChange }) {
  return (
    <div className="bk-segment" role="radiogroup" aria-label="Trip type">
      {OPTIONS.map(({ value, label, icon: Icon }) => (
        <button
          key={value}
          type="button"
          role="radio"
          aria-checked={tripType === value}
          className={tripType === value ? "is-active" : ""}
          onClick={() => onChange(value)}
        >
          <Icon size={15} />
          {label}
        </button>
      ))}
    </div>
  );
}
