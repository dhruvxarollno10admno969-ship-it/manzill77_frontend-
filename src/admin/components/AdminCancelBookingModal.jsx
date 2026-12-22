import { useEffect, useState } from "react";
import { X, CircleAlert } from "lucide-react";
import { apiRequest } from "../../lib/api";
import { formatCurrency } from "../../lib/format";

const REASONS = [
  "Customer requested cancellation",
  "No driver available",
  "Vehicle unavailable",
  "Unable to reach customer",
  "Duplicate booking",
  "Customer did not show up",
  "Other",
];

/**
 * Cancel (or decline) a booking as admin. Shows what the cancellation
 * policy would charge and lets the admin apply or waive it.
 */
function AdminCancelBookingModal({ booking, onClose, onCancelled }) {
  const isPending = booking.status === "Pending";
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [reason, setReason] = useState(isPending ? "No driver available" : REASONS[0]);
  const [details, setDetails] = useState("");
  const [applyCharge, setApplyCharge] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest(`/api/bookings/${booking.id}/cancellation`)
      .then(({ cancellation }) => active && setQuote(cancellation))
      .catch((err) => active && setQuoteError(err.message));
    return () => {
      active = false;
    };
  }, [booking.id]);

  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && !submitting && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, submitting]);

  const fullReason = reason === "Other" ? details.trim() : [reason, details.trim()].filter(Boolean).join(" — ");
  const canSubmit = !submitting && fullReason.length >= 3 && (!quote || quote.allowed);
  const policyCharge = quote?.charge || 0;

  const submit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");
    try {
      const result = await apiRequest(`/api/bookings/${booking.id}/cancel`, {
        method: "POST",
        body: { reason: fullReason, applyCharge: applyCharge && policyCharge > 0 },
      });
      onCancelled(result);
    } catch (err) {
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="admin-modal-overlay" onClick={() => !submitting && onClose()}>
      <form
        className="admin-modal"
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-cancel-title"
      >
        <div className="admin-modal-header">
          <div>
            <span>{isPending ? "DECLINE BOOKING" : "CANCEL RIDE"}</span>
            <h3 id="admin-cancel-title">
              {booking.customer} · {booking.date} {booking.time}
            </h3>
          </div>
          <button type="button" className="admin-modal-close" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <label className="admin-modal-field">
          <span>Reason (shown to the customer)</span>
          <select value={reason} onChange={(e) => setReason(e.target.value)} autoFocus>
            {REASONS.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>

        <label className="admin-modal-field">
          <span>{reason === "Other" ? "Describe the reason" : "Details (optional)"}</span>
          <textarea
            rows={2}
            maxLength={250}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder={reason === "Other" ? "Why is this ride being cancelled?" : "Add a note"}
          />
        </label>

        <div className="admin-modal-charge">
          {!quote && !quoteError && <p>Checking cancellation policy…</p>}
          {quoteError && <p className="is-error">{quoteError}</p>}
          {quote && !quote.allowed && <p className="is-error">{quote.message}</p>}
          {quote?.allowed && (
            <>
              <div className="admin-modal-charge-row">
                <span>Policy</span>
                <strong>{quote.rule || "—"}</strong>
              </div>
              <div className="admin-modal-charge-row">
                <span>Policy charge</span>
                <strong>
                  {policyCharge > 0
                    ? `${formatCurrency(policyCharge)} (${quote.percent}% of ${formatCurrency(quote.fare)})`
                    : "None"}
                </strong>
              </div>
              {policyCharge > 0 && (
                <label className="admin-modal-check">
                  <input
                    type="checkbox"
                    checked={applyCharge}
                    onChange={(e) => setApplyCharge(e.target.checked)}
                  />
                  <span>
                    Charge the customer {formatCurrency(policyCharge)}
                    <small>
                      Leave unticked when the business is cancelling; the charge is recorded as
                      waived.
                    </small>
                  </span>
                </label>
              )}
            </>
          )}
        </div>

        {error && (
          <p className="admin-modal-error" role="alert">
            <CircleAlert size={15} /> {error}
          </p>
        )}

        <div className="admin-modal-actions">
          <button type="button" className="admin-modal-secondary" onClick={onClose} disabled={submitting}>
            Keep booking
          </button>
          <button type="submit" className="admin-modal-danger" disabled={!canSubmit}>
            {submitting ? "Cancelling…" : isPending ? "Decline booking" : "Cancel ride"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default AdminCancelBookingModal;
