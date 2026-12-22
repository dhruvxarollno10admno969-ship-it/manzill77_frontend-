import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { X, CircleAlert, ShieldCheck, ChevronDown, LoaderCircle } from "lucide-react";
import { apiRequest } from "../../lib/api";
import { formatCurrency } from "../../lib/format";
import { useCancellationPolicy } from "../../lib/cancellationPolicy";
import "../styles/CancelRideModal.css";

const REASONS = [
  "My plans changed",
  "I booked by mistake",
  "I found another ride",
  "Pickup time or place has changed",
  "Waiting too long for confirmation",
  "Other",
];

/**
 * Customer cancellation dialog: shows the exact charge (from the server)
 * before the customer confirms, and asks why they're cancelling.
 */
function CancelRideModal({ ride, pickup, destination, date, onClose, onCancelled }) {
  const policy = useCancellationPolicy();
  const [quote, setQuote] = useState(null);
  const [quoteError, setQuoteError] = useState("");
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [showPolicy, setShowPolicy] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const dialogRef = useRef(null);

  useEffect(() => {
    let active = true;
    apiRequest(`/api/bookings/${ride.id}/cancellation`)
      .then(({ cancellation }) => active && setQuote(cancellation))
      .catch((err) => active && setQuoteError(err.message));
    return () => {
      active = false;
    };
  }, [ride.id]);

  // Escape closes; lock page scroll while open.
  useEffect(() => {
    const onKey = (event) => event.key === "Escape" && !submitting && onClose();
    window.addEventListener("keydown", onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.focus();
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
    };
  }, [onClose, submitting]);

  const fullReason = reason === "Other" ? details.trim() : [reason, details.trim()].filter(Boolean).join(" — ");
  const charge = quote?.charge || 0;
  const canSubmit = Boolean(quote?.allowed) && Boolean(reason) && fullReason.length >= 3 && !submitting;

  const submit = async (event) => {
    event.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    setError("");

    try {
      const result = await apiRequest(`/api/bookings/${ride.id}/cancel`, {
        method: "POST",
        body: { reason: fullReason, expectedCharge: charge },
      });
      onCancelled(result);
    } catch (err) {
      // The charge went up while the dialog was open: show the new amount
      // and let the customer decide again.
      if (err.code === "CHARGE_CHANGED" && err.details) {
        setQuote((previous) => ({ ...previous, ...err.details }));
      }
      setError(err.message);
      setSubmitting(false);
    }
  };

  return (
    <div className="cancel-ride-overlay" onClick={() => !submitting && onClose()}>
      <form
        ref={dialogRef}
        tabIndex={-1}
        className="cancel-ride-dialog"
        onClick={(event) => event.stopPropagation()}
        onSubmit={submit}
        role="dialog"
        aria-modal="true"
        aria-labelledby="cancel-ride-title"
      >
        <header className="cancel-ride-header">
          <div>
            <span>CANCEL RIDE</span>
            <h2 id="cancel-ride-title">Cancel this ride?</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" disabled={submitting}>
            <X size={18} />
          </button>
        </header>

        <div className="cancel-ride-summary">
          <p>
            <b>{pickup}</b>
            <span>→</span>
            <b>{destination}</b>
          </p>
          <small>
            {date}
            {ride.time ? ` · ${ride.time}` : ""} · {formatCurrency(ride.fare)}
          </small>
        </div>

        {/* CHARGE */}
        {!quote && !quoteError && (
          <div className="cancel-ride-charge is-loading">
            <LoaderCircle size={18} className="cancel-ride-spin" /> Checking cancellation charges…
          </div>
        )}

        {quoteError && (
          <div className="cancel-ride-charge is-blocked">
            <CircleAlert size={18} />
            <p>{quoteError}</p>
          </div>
        )}

        {quote && !quote.allowed && (
          <div className="cancel-ride-charge is-blocked">
            <CircleAlert size={18} />
            <div>
              <p>{quote.message}</p>
              <Link to="/contact" onClick={onClose}>
                Contact support
              </Link>
            </div>
          </div>
        )}

        {quote?.allowed && charge === 0 && (
          <div className="cancel-ride-charge is-free">
            <ShieldCheck size={18} />
            <div>
              <strong>Free cancellation</strong>
              <p>{quote.rule || "No charge applies."}</p>
            </div>
          </div>
        )}

        {quote?.allowed && charge > 0 && (
          <div className="cancel-ride-charge is-charged">
            <CircleAlert size={18} />
            <div>
              <strong>Cancellation charge: {formatCurrency(charge)}</strong>
              <p>
                {quote.percent}% of your {formatCurrency(quote.fare)} fare ({quote.rule.toLowerCase()}
                ). Our team will contact you to settle it.
              </p>
            </div>
          </div>
        )}

        {/* POLICY */}
        {policy && (
          <div className="cancel-ride-policy">
            <button
              type="button"
              onClick={() => setShowPolicy((value) => !value)}
              aria-expanded={showPolicy}
            >
              View cancellation policy
              <ChevronDown size={15} className={showPolicy ? "is-open" : ""} />
            </button>
            {showPolicy && (
              <ul>
                {policy.freeWhilePending && (
                  <li>
                    <span>Before your ride is confirmed</span>
                    <b>Free</b>
                  </li>
                )}
                {policy.rules.map((rule) => (
                  <li key={rule.label}>
                    <span>{rule.label}</span>
                    <b>{!policy.enabled || rule.percent === 0 ? "Free" : `${rule.percent}% of fare`}</b>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* REASON */}
        {quote?.allowed && (
          <fieldset className="cancel-ride-reasons">
            <legend>Why are you cancelling?</legend>
            {REASONS.map((item) => (
              <label key={item} className={reason === item ? "is-selected" : ""}>
                <input
                  type="radio"
                  name="cancel-reason"
                  value={item}
                  checked={reason === item}
                  onChange={() => setReason(item)}
                />
                {item}
              </label>
            ))}
            {reason && (
              <textarea
                rows={2}
                maxLength={250}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={reason === "Other" ? "Tell us why (required)" : "Anything else? (optional)"}
                aria-label="Cancellation details"
              />
            )}
          </fieldset>
        )}

        {error && (
          <p className="cancel-ride-error" role="alert">
            <CircleAlert size={15} /> {error}
          </p>
        )}

        <footer className="cancel-ride-actions">
          <button type="button" className="cancel-ride-keep" onClick={onClose} disabled={submitting}>
            Keep my ride
          </button>
          {quote?.allowed && (
            <button type="submit" className="cancel-ride-confirm" disabled={!canSubmit}>
              {submitting
                ? "Cancelling…"
                : charge > 0
                  ? `Cancel · ${formatCurrency(charge)} charge`
                  : "Cancel ride"}
            </button>
          )}
        </footer>
      </form>
    </div>
  );
}

export default CancelRideModal;
