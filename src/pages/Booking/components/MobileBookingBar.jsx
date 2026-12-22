// src/pages/Booking/components/MobileBookingBar.jsx
import { ArrowRight, LoaderCircle } from "lucide-react";
import { formatCurrency } from "../../../lib/format";

/** Fixed bottom bar on small screens so the price and button are always visible. */
export default function MobileBookingBar({ fare, loading, disabled, error }) {
  return (
    <div className="bk-mobile-bar">
      <div className="bk-mobile-bar-fare">
        {error ? (
          <span className="bk-mobile-bar-error">{error}</span>
        ) : (
          <>
            <small>Total fare</small>
            <strong>{fare !== null ? formatCurrency(fare) : "—"}</strong>
          </>
        )}
      </div>
      <button type="submit" className="bk-btn-primary" disabled={disabled || loading}>
        {loading ? <LoaderCircle size={18} className="bk-spin" /> : "Book"}
        {!loading && <ArrowRight size={18} />}
      </button>
    </div>
  );
}
