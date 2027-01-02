import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CalendarDays,
  CarFront,
  Check,
  CheckCircle2,
  Clock3,
  IndianRupee,
  MapPin,
  RefreshCw,
  Search,
  X,
  XCircle,
  AlertCircle,
  UserRound,
  Phone,
  ArrowRight,
  Route,
  Users,
} from "lucide-react";

import { apiRequest } from "../../../lib/api";
import "./style/VendorBookings.css";

const STATUS_OPTIONS = [
  "All",
  "Pending",
  "Confirmed",
  "Completed",
  "Cancelled",
];

const money = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN")}`;

const formatDate = (value) => {
  if (!value) return "Not provided";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatTime = (value) => {
  if (!value) return "";

  if (/^\d{1,2}:\d{2}/.test(String(value))) {
    const [hours, minutes] = String(value).split(":");
    const date = new Date();
    date.setHours(Number(hours), Number(minutes), 0, 0);

    return date.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const getBookingId = (booking) =>
  booking.bookingNumber ||
  booking.bookingId ||
  booking.id ||
  booking._id ||
  "N/A";

const getCustomerName = (booking) =>
  booking.customerName ||
  booking.userName ||
  booking.name ||
  booking.customer?.name ||
  "Customer";

const getCustomerPhone = (booking) =>
  booking.customerPhone ||
  booking.phone ||
  booking.customer?.phone ||
  "Not provided";

const getPickup = (booking) =>
  booking.pickupLocation ||
  booking.pickup ||
  booking.from ||
  booking.route?.pickup ||
  "Pickup not provided";

const getDrop = (booking) =>
  booking.dropLocation ||
  booking.destination ||
  booking.drop ||
  booking.to ||
  booking.route?.destination ||
  "Destination not provided";

const getFare = (booking) =>
  booking.totalFare ??
  booking.finalFare ??
  booking.estimatedFare ??
  booking.fare ??
  booking.pricing?.total ??
  0;

const getVehicle = (booking) =>
  booking.vehicleName ||
  booking.vehicle?.name ||
  booking.vehicle?.model ||
  booking.carName ||
  "Vehicle details unavailable";

const getStatus = (booking) => booking.status || "Pending";

const extractBookings = (response) => {
  const candidates = [
    response?.bookings,
    response?.data?.bookings,
    response?.data,
    response,
  ];

  for (const candidate of candidates) {
    if (Array.isArray(candidate)) return candidate;
  }

  return [];
};

function VendorBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState("All");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [actionLoading, setActionLoading] = useState("");
  const [rejectingBooking, setRejectingBooking] = useState(null);
  const [rejectionReason, setRejectionReason] = useState("");
  const [actionError, setActionError] = useState("");

  const loadBookings = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }

    setError("");

    try {
      const response = await apiRequest("/api/bookings/vendor/my");
      setBookings(extractBookings(response));
    } catch (err) {
      setError(err.message || "Unable to load your bookings.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const filteredBookings = useMemo(() => {
    const term = search.trim().toLowerCase();

    return bookings.filter((booking) => {
      const matchesStatus =
        activeFilter === "All" ||
        getStatus(booking).toLowerCase() === activeFilter.toLowerCase();

      const searchable = [
        getBookingId(booking),
        getCustomerName(booking),
        getCustomerPhone(booking),
        getPickup(booking),
        getDrop(booking),
        getVehicle(booking),
      ]
        .join(" ")
        .toLowerCase();

      return matchesStatus && (!term || searchable.includes(term));
    });
  }, [bookings, activeFilter, search]);

  const stats = useMemo(
    () => ({
      total: bookings.length,
      pending: bookings.filter(
        (booking) => getStatus(booking) === "Pending"
      ).length,
      confirmed: bookings.filter(
        (booking) => getStatus(booking) === "Confirmed"
      ).length,
      completed: bookings.filter(
        (booking) => getStatus(booking) === "Completed"
      ).length,
    }),
    [bookings]
  );

  const updateStatus = async (booking, status, reason = "") => {
  const id = booking.id || booking._id;

  if (!id) {
    setActionError("This booking does not have a valid booking ID.");
    return;
  }

  const actionKey = `${id}-${status}`;

  setActionLoading(actionKey);
  setActionError("");

  try {
    const body =
      status === "Rejected"
        ? {
            status: "Rejected",
            rejectionReason: reason,
          }
        : {
            status,
          };

    await apiRequest(`/api/bookings/${encodeURIComponent(id)}/status`, {
      method: "PATCH",
      body,
    });

    setRejectingBooking(null);
    setRejectionReason("");

    if (
      selectedBooking?.id === id ||
      selectedBooking?._id === id
    ) {
      setSelectedBooking(null);
    }

    await loadBookings(true);
  } catch (err) {
    setActionError(
      err.message || "Unable to update booking status."
    );
  } finally {
    setActionLoading("");
  }
};
  const submitRejection = async () => {
    const reason = rejectionReason.trim();

    if (reason.length < 3) {
      setActionError("Please enter a rejection reason (at least 3 characters).");
      return;
    }

    if (!rejectingBooking) return;

    await updateStatus(rejectingBooking, "Rejected", reason);
  };

  const openRejectDialog = (booking) => {
    setActionError("");
    setRejectionReason("");
    setRejectingBooking(booking);
  };

  const closeRejectDialog = () => {
    if (actionLoading) return;

    setRejectingBooking(null);
    setRejectionReason("");
    setActionError("");
  };

  const renderStatus = (status) => (
    <span className={`vb-status vb-status-${String(status).toLowerCase()}`}>
      <span className="vb-status-dot" />
      {status}
    </span>
  );

  const renderBookingCard = (booking) => {
    const status = getStatus(booking);
    const id = booking.id || booking._id;
    const pending = status === "Pending";
    const confirmed = status === "Confirmed";
    const busy = actionLoading.startsWith(`${id}-`);

    return (
      <article className="vb-booking-card" key={id || getBookingId(booking)}>
        <div className="vb-card-top">
          <div>
            <span className="vb-booking-label">BOOKING ID</span>
            <h3>#{getBookingId(booking)}</h3>
          </div>

          {renderStatus(status)}
        </div>

        <div className="vb-route">
          <div className="vb-route-point">
            <span className="vb-route-icon vb-pickup-icon">
              <MapPin size={16} />
            </span>
            <div>
              <span>Pickup</span>
              <strong>{getPickup(booking)}</strong>
            </div>
          </div>

          <div className="vb-route-line" />

          <div className="vb-route-point">
            <span className="vb-route-icon vb-drop-icon">
              <MapPin size={16} />
            </span>
            <div>
              <span>Drop</span>
              <strong>{getDrop(booking)}</strong>
            </div>
          </div>
        </div>

        <div className="vb-card-info">
          <div>
            <UserRound size={15} />
            <span>{getCustomerName(booking)}</span>
          </div>

          <div>
            <CarFront size={15} />
            <span>{getVehicle(booking)}</span>
          </div>

          <div>
            <CalendarDays size={15} />
            <span>
              {formatDate(
                booking.pickupDate || booking.travelDate || booking.date
              )}
            </span>
          </div>

          <div>
            <IndianRupee size={15} />
            <strong>{money(getFare(booking))}</strong>
          </div>
        </div>

        <div className="vb-card-footer">
          <button
            type="button"
            className="vb-details-btn"
            onClick={() => {
              setActionError("");
              setSelectedBooking(booking);
            }}
          >
            View details <ArrowRight size={15} />
          </button>

          <div className="vb-card-actions">
            {pending && (
              <>
                <button
                  type="button"
                  className="vb-reject-btn"
                  disabled={busy}
                  onClick={() => openRejectDialog(booking)}
                >
                  <X size={15} /> Reject
                </button>

                <button
                  type="button"
                  className="vb-accept-btn"
                  disabled={busy}
                  onClick={() => updateStatus(booking, "Confirmed")}
                >
                  {actionLoading === `${id}-Confirmed` ? (
                    <RefreshCw className="vb-spin" size={15} />
                  ) : (
                    <Check size={15} />
                  )}
                  Accept
                </button>
              </>
            )}

            {confirmed && (
              <button
                type="button"
                className="vb-complete-btn"
                disabled={busy}
                onClick={() => updateStatus(booking, "Completed")}
              >
                {actionLoading === `${id}-Completed` ? (
                  <RefreshCw className="vb-spin" size={15} />
                ) : (
                  <CheckCircle2 size={15} />
                )}
                Complete trip
              </button>
            )}
          </div>
        </div>
      </article>
    );
  };

  return (
    <main className="vb-page">
      <header className="vb-header">
        <div>
          <div className="vb-eyebrow">VENDOR PANEL</div>
          <h1>Bookings</h1>
          <p>Manage the trips assigned to your vendor account.</p>
        </div>

        <button
          type="button"
          className="vb-refresh-btn"
          onClick={() => loadBookings(true)}
          disabled={refreshing || loading}
        >
          <RefreshCw size={16} className={refreshing ? "vb-spin" : ""} />
          Refresh
        </button>
      </header>

      <section className="vb-stats">
        <div className="vb-stat-card">
          <span className="vb-stat-icon vb-stat-purple">
            <Route size={19} />
          </span>
          <div>
            <span>Total bookings</span>
            <strong>{stats.total}</strong>
          </div>
        </div>

        <div className="vb-stat-card">
          <span className="vb-stat-icon vb-stat-orange">
            <Clock3 size={19} />
          </span>
          <div>
            <span>Pending</span>
            <strong>{stats.pending}</strong>
          </div>
        </div>

        <div className="vb-stat-card">
          <span className="vb-stat-icon vb-stat-blue">
            <CarFront size={19} />
          </span>
          <div>
            <span>Confirmed</span>
            <strong>{stats.confirmed}</strong>
          </div>
        </div>

        <div className="vb-stat-card">
          <span className="vb-stat-icon vb-stat-green">
            <CheckCircle2 size={19} />
          </span>
          <div>
            <span>Completed</span>
            <strong>{stats.completed}</strong>
          </div>
        </div>
      </section>

      <section className="vb-content">
        <div className="vb-toolbar">
          <div className="vb-toolbar-title">
            <h2>Assigned bookings</h2>
            <span>{filteredBookings.length} results</span>
          </div>

          <div className="vb-search">
            <Search size={17} />
            <input
              type="search"
              placeholder="Search booking, customer or route..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        <div className="vb-filters">
          {STATUS_OPTIONS.map((status) => (
            <button
              type="button"
              key={status}
              className={activeFilter === status ? "active" : ""}
              onClick={() => setActiveFilter(status)}
            >
              {status}
              {status === "All" && <span>{stats.total}</span>}
              {status === "Pending" && <span>{stats.pending}</span>}
              {status === "Confirmed" && <span>{stats.confirmed}</span>}
              {status === "Completed" && <span>{stats.completed}</span>}
            </button>
          ))}
        </div>

        {error && (
          <div className="vb-error">
            <AlertCircle size={18} />
            <span>{error}</span>
            <button type="button" onClick={() => loadBookings()}>
              Try again
            </button>
          </div>
        )}

        {actionError && !rejectingBooking && (
          <div className="vb-error">
            <AlertCircle size={18} />
            <span>{actionError}</span>
            <button type="button" onClick={() => setActionError("")}>
              Dismiss
            </button>
          </div>
        )}

        {loading ? (
          <div className="vb-loading">
            <span className="vb-loader" />
            <p>Loading your bookings...</p>
          </div>
        ) : !error && filteredBookings.length === 0 ? (
          <div className="vb-empty">
            <span>
              <CalendarDays size={27} />
            </span>
            <h3>No bookings found</h3>
            <p>
              {search || activeFilter !== "All"
                ? "Try changing your search or status filter."
                : "Bookings assigned to your vendor account will appear here."}
            </p>
            {(search || activeFilter !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setActiveFilter("All");
                }}
              >
                Clear filters
              </button>
            )}
          </div>
        ) : (
          <div className="vb-booking-list">
            {filteredBookings.map(renderBookingCard)}
          </div>
        )}
      </section>

      {selectedBooking && (
        <div
          className="vb-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setSelectedBooking(null);
            }
          }}
        >
          <section className="vb-modal vb-details-modal">
            <div className="vb-modal-header">
              <div>
                <span>BOOKING DETAILS</span>
                <h2>#{getBookingId(selectedBooking)}</h2>
              </div>
              <button
                type="button"
                className="vb-modal-close"
                onClick={() => setSelectedBooking(null)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="vb-modal-body">
              <div className="vb-detail-status">
                {renderStatus(getStatus(selectedBooking))}
              </div>

              <div className="vb-detail-route">
                <div>
                  <span className="vb-detail-dot pickup" />
                  <section>
                    <small>Pickup location</small>
                    <strong>{getPickup(selectedBooking)}</strong>
                  </section>
                </div>
                <div>
                  <span className="vb-detail-dot drop" />
                  <section>
                    <small>Drop location</small>
                    <strong>{getDrop(selectedBooking)}</strong>
                  </section>
                </div>
              </div>

              <div className="vb-detail-grid">
                <div>
                  <small>Customer</small>
                  <strong>{getCustomerName(selectedBooking)}</strong>
                </div>
                <div>
                  <small>Phone</small>
                  <strong>{getCustomerPhone(selectedBooking)}</strong>
                </div>
                <div>
                  <small>Vehicle</small>
                  <strong>{getVehicle(selectedBooking)}</strong>
                </div>
                <div>
                  <small>Trip type</small>
                  <strong>
                    {selectedBooking.tripType || "Not provided"}
                  </strong>
                </div>
                <div>
                  <small>Pickup date</small>
                  <strong>
                    {formatDate(
                      selectedBooking.pickupDate ||
                        selectedBooking.travelDate ||
                        selectedBooking.date
                    )}
                  </strong>
                </div>
                <div>
                  <small>Pickup time</small>
                  <strong>
                    {formatTime(
                      selectedBooking.pickupTime ||
                        selectedBooking.time
                    ) || "Not provided"}
                  </strong>
                </div>
                <div>
                  <small>Passengers</small>
                  <strong>
                    {selectedBooking.passengers ??
                      selectedBooking.passengerCount ??
                      "Not provided"}
                  </strong>
                </div>
                <div>
                  <small>Total fare</small>
                  <strong className="vb-detail-fare">
                    {money(getFare(selectedBooking))}
                  </strong>
                </div>
              </div>

              {selectedBooking.vendorRejectionReason && (
                <div className="vb-rejection-note">
                  <strong>Previous rejection reason</strong>
                  <p>{selectedBooking.vendorRejectionReason}</p>
                </div>
              )}
            </div>

            <div className="vb-modal-footer">
              <button
                type="button"
                className="vb-details-close-btn"
                onClick={() => setSelectedBooking(null)}
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {rejectingBooking && (
        <div className="vb-modal-backdrop">
          <section className="vb-modal vb-reject-modal">
            <div className="vb-modal-header">
              <div>
                <span>BOOKING REJECTION</span>
                <h2>Reject booking?</h2>
              </div>
              <button
                type="button"
                className="vb-modal-close"
                onClick={closeRejectDialog}
                disabled={Boolean(actionLoading)}
              >
                <X size={19} />
              </button>
            </div>

            <div className="vb-modal-body">
              <div className="vb-warning">
                <AlertCircle size={19} />
                <p>
                  This booking will be returned to Admin as Pending so it can
                  be assigned to another vendor.
                </p>
              </div>

              <label className="vb-reason-label" htmlFor="vb-rejection-reason">
                Rejection reason
              </label>
              <textarea
                id="vb-rejection-reason"
                rows={4}
                maxLength={500}
                placeholder="Explain why you cannot accept this booking..."
                value={rejectionReason}
                onChange={(event) => {
                  setRejectionReason(event.target.value);
                  setActionError("");
                }}
              />

              <div className="vb-reason-bottom">
                <span>Minimum 3 characters</span>
                <span>{rejectionReason.length}/500</span>
              </div>

              {actionError && (
                <div className="vb-inline-error">
                  <AlertCircle size={15} />
                  {actionError}
                </div>
              )}
            </div>

            <div className="vb-modal-footer">
              <button
                type="button"
                className="vb-details-close-btn"
                onClick={closeRejectDialog}
                disabled={Boolean(actionLoading)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="vb-confirm-reject-btn"
                onClick={submitRejection}
                disabled={
                  Boolean(actionLoading) || rejectionReason.trim().length < 3
                }
              >
                {actionLoading ? (
                  <RefreshCw className="vb-spin" size={15} />
                ) : (
                  <XCircle size={16} />
                )}
                Confirm rejection
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}

export default VendorBookings;