// src/pages/Booking/components/RideBookedPopup.jsx
import { CircleCheck } from "lucide-react";
import { Link } from "react-router-dom";

export default function RideBookedPopup({ open, onClose }) {
  if (!open) return null;

  return (
    <div className="bk-modal-backdrop" onClick={onClose}>
      <div
        className="bk-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="bk-modal-title"
        onClick={(event) => event.stopPropagation()}
      >
        <span className="bk-modal-icon">
          <CircleCheck size={30} />
        </span>
        <h2 id="bk-modal-title">Your ride is confirmed!</h2>
        <p>Our team has accepted your booking. You can see the details in My Rides.</p>
        <div className="bk-modal-actions">
          <button type="button" className="bk-btn-secondary" onClick={onClose}>
            Close
          </button>
          <Link to="/my-rides" className="bk-btn-primary" onClick={onClose}>
            View my rides
          </Link>
        </div>
      </div>
    </div>
  );
}
