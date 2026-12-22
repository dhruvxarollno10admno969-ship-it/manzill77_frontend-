
import {
  Search,
  MoreHorizontal,
  Check,
  X,
  CalendarDays,
  Clock3,
  User,
  Phone,
  Mail,
  MapPin,
  Car,
  Users,
  IndianRupee,
  CircleCheck,
  CircleX,
  CircleAlert,
  MessageCircle,
  Route,
  Ban,
  Wallet,
} from "lucide-react";

import { useMemo, useState, useEffect } from "react";

import {
  collection,
  onSnapshot,
  updateDoc,
  doc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../../firebase";
import { apiRequest } from "../../lib/api";
import { formatCurrency } from "../../lib/format";
import AdminCancelBookingModal from "../components/AdminCancelBookingModal";

import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

import "../styles/adminbooking.css";

// =====================================================
// HELPERS
// =====================================================

const formatDateValue = (value) => {
  if (!value) return "—";

  if (typeof value?.toDate === "function") {
    return value.toDate().toLocaleString("en-IN");
  }

  if (value instanceof Date) {
    return value.toLocaleString("en-IN");
  }

  return String(value);
};

const getTime = (value) => {
  if (!value) return 0;

  if (typeof value?.toDate === "function") {
    return value.toDate().getTime();
  }

  if (value instanceof Date) {
    return value.getTime();
  }

  if (typeof value === "string") {
    const time = new Date(value).getTime();
    return Number.isNaN(time) ? 0 : time;
  }

  if (typeof value === "number") {
    return value;
  }

  return 0;
};

// Local YYYY-MM-DD, to compare with the booking's pickup date.
const localISODate = (date = new Date()) => {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
};

const DATE_FILTERS = {
  all: "All dates",
  today: "Pickup today",
  upcoming: "Upcoming pickups",
  past: "Past pickups",
};

const CHARGE_STATUS_LABEL = {
  due: "Charge due",
  collected: "Charge collected",
  waived: "Charge waived",
};

// =====================================================
// COMPONENT
// =====================================================

function StatusIcon({ status }) {
  if (status === "Confirmed" || status === "Completed") {
    return <CircleCheck size={14} />;
  }

  if (status === "Cancelled") {
    return <CircleX size={14} />;
  }

  return <CircleAlert size={14} />;
}

function AdminBooking() {
  const [activeTab, setActiveTab] = useState("All Bookings");
  const [search, setSearch] = useState("");
  const [selectedBooking, setSelectedBooking] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [dateFilter, setDateFilter] = useState("all");
  const [cancelTarget, setCancelTarget] = useState(null);
  const [completeTarget, setCompleteTarget] = useState(null);
  const [chargeUpdating, setChargeUpdating] = useState(false);

  // =====================================================
  // LOAD BOOKINGS FROM FIREBASE
  // =====================================================

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "bookings"),
      (snapshot) => {
        const bookingData = snapshot.docs.map((document) => {
          const data = document.data();

          return {
            ...data,
            id: document.id,

            customer:
              data.customer ||
              data.name ||
              "Unknown Customer",

            // Keep the actual saved customer phone number.
            phone: data.phone || "",

            email: data.email || "",

            pickup:
              data.pickup ||
              data.pickupLocation ||
              "—",

            destination:
              data.destination ||
              data.dropoff ||
              data.destinationLocation ||
              "—",

            vehicle:
              data.vehicle ||
              data.vehicleType ||
              "Not selected",

            passengers: Number(data.passengers) || 1,

            date:
              data.date ||
              data.bookingDate ||
              "—",

            time:
              data.time ||
              data.bookingTime ||
              "—",

            // One Way / Road Trip
            tripType: data.tripType || "One Way",

            returnPickup:
              data.returnPickup ||
              data.pickup ||
              "",

            returnTime: data.returnTime || "",

            oneWayDistance: Number(data.oneWayDistance) || 0,
            returnDistance: Number(data.returnDistance) || 0,
            totalDistance:
              Number(data.totalDistance) ||
              Number(data.distance) ||
              0,

            fare: Number(
              data.fare ?? data.totalFare ?? 0
            ),

            baseFare: Number(data.baseFare ?? 0),

            toll: Number(
              data.toll ?? data.tollCharges ?? 0
            ),

            status: data.status || "Pending",

            bookedAt: data.bookedAt || null,
            createdAt: data.createdAt || null,
          };
        });

        bookingData.sort(
          (a, b) => getTime(b.createdAt) - getTime(a.createdAt)
        );

        setBookings(bookingData);

        // Keep the open details drawer synchronized with Firebase.
        setSelectedBooking((previous) => {
          if (!previous) return null;

          return (
            bookingData.find(
              (booking) => booking.id === previous.id
            ) || null
          );
        });

        setLoading(false);
      },
      (firebaseError) => {
        console.error("Bookings Firestore error:", firebaseError);

        setError("Unable to load bookings from Firebase.");

        toast.error("Unable to load bookings from Firebase.");

        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // =====================================================
  // BOOKING COUNTS
  // =====================================================

  const counts = useMemo(
    () => ({
      all: bookings.length,

      pending: bookings.filter(
        (booking) => booking.status === "Pending"
      ).length,

      confirmed: bookings.filter(
        (booking) => booking.status === "Confirmed"
      ).length,

      completed: bookings.filter(
        (booking) => booking.status === "Completed"
      ).length,

      cancelled: bookings.filter(
        (booking) => booking.status === "Cancelled"
      ).length,

      chargesDue: bookings
        .filter((booking) => booking.cancellationChargeStatus === "due")
        .reduce((total, booking) => total + (Number(booking.cancellationCharge) || 0), 0),
    }),
    [bookings]
  );

  // =====================================================
  // SEARCH AND FILTER
  // =====================================================

  const filteredBookings = useMemo(() => {
    let result = [...bookings];

    if (activeTab !== "All Bookings") {
      result = result.filter(
        (booking) => booking.status === activeTab
      );
    }

    if (dateFilter !== "all") {
      const today = localISODate();
      result = result.filter((booking) => {
        const date = /^\d{4}-\d{2}-\d{2}$/.test(booking.date) ? booking.date : "";
        if (!date) return false;
        if (dateFilter === "today") return date === today;
        if (dateFilter === "upcoming") return date >= today;
        return date < today;
      });

      // Upcoming pickups read best soonest-first.
      if (dateFilter === "upcoming") {
        result.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
      }
    }

    if (search.trim()) {
      const value = search.toLowerCase().trim();

      result = result.filter((booking) =>
        [
          booking.id,
          booking.customer,
          booking.phone,
          booking.email,
          booking.pickup,
          booking.destination,
          booking.vehicle,
          booking.tripType,
          booking.status,
        ]
          .join(" ")
          .toLowerCase()
          .includes(value)
      );
    }

    return result;
  }, [bookings, activeTab, search, dateFilter]);

  // =====================================================
  // UPDATE BOOKING STATUS
  // =====================================================

  const updateBookingStatus = async (bookingId, newStatus) => {
    try {
      setUpdatingId(bookingId);
      setError("");

      const bookingRef = doc(db, "bookings", bookingId);

      await updateDoc(bookingRef, {
        status: newStatus,
        updatedAt: serverTimestamp(),
        ...(newStatus === "Confirmed" ? { confirmedAt: serverTimestamp() } : {}),
        ...(newStatus === "Completed" ? { completedAt: serverTimestamp() } : {}),
      });

      if (newStatus === "Confirmed") {
        toast.success("Ride confirmed successfully!");
      } else if (newStatus === "Completed") {
        toast.success("Ride marked as completed!");
      }

      return true;
    } catch (firebaseError) {
      console.error("Failed to update booking:", firebaseError);

      setError(
        "Unable to update booking. Check your Firebase permissions."
      );

      toast.error(
        "Unable to update booking. Check Firebase permissions."
      );

      return false;
    } finally {
      setUpdatingId(null);
    }
  };

  // =====================================================
  // ACCEPT BOOKING
  // =====================================================
  
const handleAccept = async (id) => {
  const booking = bookings.find((item) => item.id === id);

  if (!booking) {
    toast.error("Booking not found.");
    return;
  }

  // IMPORTANT: Open the tab BEFORE awaiting Firebase.
  const whatsappWindow = window.open("about:blank", "_blank");

  if (!whatsappWindow) {
    toast.warning(
      "Pop-up blocked. Please allow pop-ups for this website."
    );
  }

  // Update Firebase
  const success = await updateBookingStatus(id, "Confirmed");

  if (!success) {
    if (whatsappWindow) whatsappWindow.close();
    return;
  }

  const confirmedBooking = {
    ...booking,
    status: "Confirmed",
  };

  setSelectedBooking((previous) =>
    previous?.id === id ? confirmedBooking : previous
  );

  // Redirect the already-open tab to WhatsApp
  if (whatsappWindow) {
    handleWhatsAppConfirmation(
      confirmedBooking,
      whatsappWindow
    );
  }
};



  // =====================================================
  // DECLINE / CANCEL BOOKING (through the backend, which
  // applies the cancellation policy and records the reason)
  // =====================================================

  const handleDecline = (id) => {
    const booking = bookings.find((item) => item.id === id);
    if (booking) setCancelTarget(booking);
  };

  const handleCancelled = (result) => {
    const booking = result.booking || {};
    setCancelTarget(null);
    toast.success(
      booking.cancellationCharge > 0
        ? `Booking cancelled. ${formatCurrency(booking.cancellationCharge)} charge recorded as due.`
        : "Booking cancelled."
    );
  };

  // =====================================================
  // COMPLETE BOOKING
  // =====================================================

  const handleComplete = async (id) => {
    setCompleteTarget(null);
    await updateBookingStatus(id, "Completed");
  };

  // =====================================================
  // CANCELLATION CHARGE: due / collected / waived
  // =====================================================

  const updateChargeStatus = async (booking, status) => {
    setChargeUpdating(true);
    try {
      await apiRequest(`/api/admin/bookings/${booking.id}/cancellation-charge`, {
        method: "POST",
        body: { status },
      });
      toast.success(
        status === "collected"
          ? "Cancellation charge marked as collected."
          : status === "waived"
            ? "Cancellation charge waived."
            : "Cancellation charge reinstated."
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setChargeUpdating(false);
    }
  };

  // =====================================================
  // MANUAL WHATSAPP CONFIRMATION
  // =====================================================

  
const handleWhatsAppConfirmation = (
  booking,
  existingWindow = null
) => {
  if (booking.status !== "Confirmed") {
    toast.warning("Only confirmed bookings can receive a confirmation message.");
    return;
  }

  let phoneNumber = String(booking.phone || "").replace(/\D/g, "");

  if (/^[6-9]\d{9}$/.test(phoneNumber)) {
    phoneNumber = `91${phoneNumber}`;
  }

  if (/^0[6-9]\d{9}$/.test(phoneNumber)) {
    phoneNumber = `91${phoneNumber.slice(1)}`;
  }

  if (!/^91[6-9]\d{9}$/.test(phoneNumber)) {
    if (existingWindow) existingWindow.close();

    toast.error(
      "Customer phone number is missing or invalid."
    );
    return;
  }

  const isRoadTrip = String(booking.tripType)
    .toLowerCase()
    .includes("road");

  const message = [
    `Hello ${booking.customer}!`,
    "",
    "Your MANZILL77 ride is confirmed!",
    "",
    `Booking ID: ${booking.id}`,
    `Trip Type: ${booking.tripType}`,
    `Pickup: ${booking.pickup}`,
    `Destination: ${booking.destination}`,
    ...(isRoadTrip
      ? [
          `Return to: ${booking.returnPickup || booking.pickup}`,
          `Return Time: ${booking.returnTime || "As discussed"}`,
        ]
      : []),
    `Date: ${booking.date}`,
    `Pickup Time: ${booking.time}`,
    `Vehicle: ${booking.vehicle}`,
    `Passengers: ${booking.passengers}`,
    ...(booking.totalDistance
      ? [`Total Distance: ${booking.totalDistance} km`]
      : []),
    `Total Fare: ₹${Number(booking.fare || 0).toLocaleString("en-IN")}`,
    "",
    "Thank you for choosing MANZILL77.",
    "Have a safe journey!",
  ].join("\n");

  const whatsappUrl =
    `https://wa.me/${phoneNumber}?text=${encodeURIComponent(message)}`;

  if (existingWindow) {
    existingWindow.location.href = whatsappUrl;
  } else {
    // For manually clicking the WhatsApp button
    window.open(whatsappUrl, "_blank");
  }

  toast.success("WhatsApp confirmation message is ready!");
};


  // =====================================================
  // CURRENT DATE
  // =====================================================

  const currentDate = new Date().toLocaleDateString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  // =====================================================
  // LOADING
  // =====================================================

  if (loading) {
    return (
      <div className="admin-bookings-page">
        <ToastContainer
          position="top-right"
          autoClose={3000}
          theme="dark"
          newestOnTop
        />

        <div className="booking-page-header">
          <div>
            <span className="booking-eyebrow">MANAGEMENT</span>
            <h1>Bookings</h1>
            <p>Loading real-time bookings...</p>
          </div>
        </div>

        <div className="booking-empty">
          <CalendarDays size={30} />
          <strong>Loading bookings...</strong>
          <span>Connecting to Firebase.</span>
        </div>
      </div>
    );
  }

  // =====================================================
  // PAGE
  // =====================================================

  return (
    <div className="admin-bookings-page">

      <ToastContainer
        position="top-right"
        autoClose={3000}
        theme="dark"
        newestOnTop
        closeOnClick
        pauseOnHover
      />

      {/* HEADER */}

      <div className="booking-page-header">
        <div>
          <span className="booking-eyebrow">MANAGEMENT</span>
          <h1>Bookings</h1>
          <p>
            View and manage all customer ride bookings in real time.
          </p>
        </div>

        <div className="booking-header-date">
          <CalendarDays size={15} />
          {currentDate}
        </div>
      </div>

      {/* ERROR */}

      {error && (
        <div
          style={{
            padding: "14px 18px",
            marginBottom: "20px",
            borderRadius: "10px",
            background: "#fff5f5",
            color: "#dc2626",
            border: "1px solid #fecaca",
          }}
        >
          {error}
        </div>
      )}

      {/* STAT CARDS */}

      <div className="booking-stats-grid">

        <div className="booking-stat-card">
          <div className="booking-stat-icon">
            <CalendarDays size={18} />
          </div>
          <div className="booking-stat-content">
            <strong>{counts.all}</strong>
            <span>Total Bookings</span>
          </div>
          <div className="booking-stat-growth positive">LIVE</div>
        </div>

        <div className="booking-stat-card">
          <div className="booking-stat-icon">
            <CircleCheck size={18} />
          </div>
          <div className="booking-stat-content">
            <strong>{counts.confirmed}</strong>
            <span>Confirmed</span>
          </div>
          <div className="booking-stat-growth positive">LIVE</div>
        </div>

        <div className="booking-stat-card">
          <div className="booking-stat-icon">
            <Clock3 size={18} />
          </div>
          <div className="booking-stat-content">
            <strong>{counts.pending}</strong>
            <span>Pending</span>
          </div>
          <div className="booking-stat-growth warning">LIVE</div>
        </div>

        <div className="booking-stat-card">
          <div className="booking-stat-icon">
            <X size={18} />
          </div>
          <div className="booking-stat-content">
            <strong>{counts.cancelled}</strong>
            <span>
              Cancelled
              {counts.chargesDue > 0 && ` · ${formatCurrency(counts.chargesDue)} due`}
            </span>
          </div>
          <div className="booking-stat-growth danger">LIVE</div>
        </div>

      </div>

      {/* BOOKING TABLE */}

      <section className="booking-table-panel">

        {/* TABS */}

        <div className="booking-tabs">
          {[
            ["All Bookings", counts.all],
            ["Pending", counts.pending],
            ["Confirmed", counts.confirmed],
            ["Completed", counts.completed],
            ["Cancelled", counts.cancelled],
          ].map(([tab, count]) => (
            <button
              key={tab}
              className={
                activeTab === tab
                  ? "booking-tab active"
                  : "booking-tab"
              }
              onClick={() => setActiveTab(tab)}
            >
              {tab}
              <span>{count}</span>
            </button>
          ))}
        </div>

        {/* TOOLBAR */}

        <div className="booking-toolbar">
          <div className="booking-search">
            <Search size={16} />
            <input
              type="text"
              placeholder="Search by name, booking ID, route..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <label className="booking-filter-button">
            <CalendarDays size={15} />
            <select
              value={dateFilter}
              onChange={(event) => setDateFilter(event.target.value)}
              aria-label="Filter by pickup date"
            >
              {Object.entries(DATE_FILTERS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* TABLE */}

        <div className="booking-table-wrapper">
          <table className="booking-table">
            <thead>
              <tr>
                <th>BOOKING ID</th>
                <th>CUSTOMER</th>
                <th>ROUTE</th>
                <th>VEHICLE</th>
                <th>DATE & TIME</th>
                <th>FARE</th>
                <th>STATUS</th>
                <th>ACTIONS</th>
              </tr>
            </thead>

            <tbody>
              {filteredBookings.map((booking) => {
                const isUpdating = updatingId === booking.id;

                return (
                  <tr
                    key={booking.id}
                    className={
                      selectedBooking?.id === booking.id
                        ? "booking-row-selected"
                        : ""
                    }
                    onClick={() => setSelectedBooking(booking)}
                  >

                    <td>
                      <button
                        className="booking-id"
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelectedBooking(booking);
                        }}
                      >
                        {booking.id}
                      </button>
                    </td>

                    <td>
                      <div className="booking-customer">
                        <strong>{booking.customer}</strong>
                        <span>{booking.phone || "Phone not provided"}</span>
                      </div>
                    </td>

                    <td>
                      <div className="booking-route">
                        <span>{booking.pickup}</span>
                        <span className="route-arrow">→</span>
                        <span>{booking.destination}</span>
                      </div>
                      <small>{booking.tripType}</small>
                    </td>

                    <td>
                      <div className="booking-vehicle">
                        <strong>{booking.vehicle}</strong>
                        <span>{booking.passengers} passengers</span>
                      </div>
                    </td>

                    <td>
                      <div className="booking-datetime">
                        <strong>{booking.date}</strong>
                        <span>{booking.time}</span>
                      </div>
                    </td>

                    <td>
                      <strong className="booking-fare">
                        ₹{Number(booking.fare || 0).toLocaleString("en-IN")}
                      </strong>
                    </td>

                    <td>
                      <span
                        className={`booking-status ${String(
                          booking.status
                        ).toLowerCase()}`}
                      >
                        <StatusIcon status={booking.status} />
                        {booking.status}
                      </span>
                      {booking.status === "Cancelled" &&
                        CHARGE_STATUS_LABEL[booking.cancellationChargeStatus] && (
                          <small
                            className={`booking-charge-tag ${booking.cancellationChargeStatus}`}
                          >
                            {CHARGE_STATUS_LABEL[booking.cancellationChargeStatus]}
                            {booking.cancellationChargeStatus !== "waived" &&
                              ` · ${formatCurrency(booking.cancellationCharge)}`}
                          </small>
                        )}
                    </td>

                    <td onClick={(event) => event.stopPropagation()}>
                      <div className="booking-actions">

                        {booking.status === "Pending" && (
                          <>
                            <button
                              className="booking-action accept"
                              title="Accept booking"
                              aria-label="Accept booking"
                              disabled={isUpdating}
                              onClick={() => handleAccept(booking.id)}
                            >
                              {isUpdating ? (
                                <span>...</span>
                              ) : (
                                <Check size={15} />
                              )}
                            </button>

                            <button
                              className="booking-action decline"
                              title="Decline booking"
                              aria-label="Decline booking"
                              disabled={isUpdating}
                              onClick={() => handleDecline(booking.id)}
                            >
                              <X size={15} />
                            </button>
                          </>
                        )}

                        {booking.status === "Confirmed" && (
                          <button
                            className="booking-action whatsapp"
                            title="Send WhatsApp confirmation"
                            onClick={() =>
                              handleWhatsAppConfirmation(booking)
                            }
                          >
                            <MessageCircle size={16} />
                          </button>
                        )}

                        <button
                          className="booking-more"
                          disabled={isUpdating}
                          onClick={() => setSelectedBooking(booking)}
                        >
                          <MoreHorizontal size={17} />
                        </button>

                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredBookings.length === 0 && (
            <div className="booking-empty">
              <CalendarDays size={30} />
              <strong>No bookings found</strong>
              <span>
                There are currently no bookings matching your search.
              </span>
            </div>
          )}
        </div>

        {/* FOOTER */}

        <div className="booking-table-footer">
          <span>
            Showing {filteredBookings.length} of {bookings.length} bookings
          </span>
        </div>

      </section>

      {/* BOOKING DETAILS DRAWER */}

      {selectedBooking && (
        <>
          <div
            className="booking-drawer-overlay"
            onClick={() => setSelectedBooking(null)}
          />

          <aside className="booking-details-drawer">

            {/* DRAWER HEADER */}

            <div className="booking-drawer-header">
              <div>
                <span>BOOKING DETAILS</span>
                <h2>{selectedBooking.id}</h2>
              </div>

              <button
                className="booking-drawer-close"
                onClick={() => setSelectedBooking(null)}
              >
                <X size={19} />
              </button>
            </div>

            {/* STATUS */}

            <div className="booking-drawer-status">
              <span
                className={`booking-status ${String(
                  selectedBooking.status
                ).toLowerCase()}`}
              >
                <StatusIcon status={selectedBooking.status} />
                {selectedBooking.status}
              </span>

              <span>
                Booked on {formatDateValue(selectedBooking.bookedAt)}
              </span>
            </div>

            {/* CUSTOMER */}

            <div className="booking-detail-section">
              <div className="booking-detail-title">
                <User size={16} />
                Customer Information
              </div>

              <div className="booking-detail-list">
                <div>
                  <User size={15} />
                  <span>{selectedBooking.customer}</span>
                </div>

                <div>
                  <Phone size={15} />
                  <span>{selectedBooking.phone || "Not provided"}</span>
                </div>

                <div>
                  <Mail size={15} />
                  <span>{selectedBooking.email || "Not provided"}</span>
                </div>
              </div>
            </div>

            {/* TRIP */}

            <div className="booking-detail-section">
              <div className="booking-detail-title">
                <MapPin size={16} />
                Trip Details
              </div>

              <div className="booking-trip">
                <div className="trip-location">
                  <span className="trip-dot pickup" />
                  <div>
                    <small>Pickup</small>
                    <strong>{selectedBooking.pickup}</strong>
                  </div>
                </div>

                <div className="trip-line" />

                <div className="trip-location">
                  <span className="trip-dot destination" />
                  <div>
                    <small>Destination</small>
                    <strong>{selectedBooking.destination}</strong>
                  </div>
                </div>

                {String(selectedBooking.tripType)
                  .toLowerCase()
                  .includes("road") && (
                  <>
                    <div className="trip-line" />

                    <div className="trip-location">
                      <span className="trip-dot pickup" />
                      <div>
                        <small>Return to</small>
                        <strong>
                          {selectedBooking.returnPickup ||
                            selectedBooking.pickup}
                        </strong>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="booking-trip-meta">
                <div>
                  <Route size={15} />
                  <span>{selectedBooking.tripType}</span>
                </div>

                <div>
                  <CalendarDays size={15} />
                  <span>{selectedBooking.date}</span>
                </div>

                <div>
                  <Clock3 size={15} />
                  <span>Pickup: {selectedBooking.time}</span>
                </div>

                {String(selectedBooking.tripType)
                  .toLowerCase()
                  .includes("road") && (
                  <div>
                    <Clock3 size={15} />
                    <span>
                      Return: {selectedBooking.returnTime || "—"}
                    </span>
                  </div>
                )}

                <div>
                  <Car size={15} />
                  <span>{selectedBooking.vehicle}</span>
                </div>

                <div>
                  <Users size={15} />
                  <span>{selectedBooking.passengers} passengers</span>
                </div>

                {selectedBooking.totalDistance > 0 && (
                  <div>
                    <Route size={15} />
                    <span>
                      {selectedBooking.totalDistance} km total
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* FARE */}

            <div className="booking-detail-section">
              <div className="booking-detail-title">
                <IndianRupee size={16} />
                Fare Details
              </div>

              <div className="fare-details">
                <div>
                  <span>Base Fare</span>
                  <strong>
                    ₹{Number(
                      selectedBooking.baseFare || 0
                    ).toLocaleString("en-IN")}
                  </strong>
                </div>

                <div>
                  <span>
                    Distance Fare
                    {selectedBooking.totalDistance > 0 &&
                      Number(selectedBooking.pricePerKm) > 0 &&
                      ` (${selectedBooking.totalDistance} km × ₹${selectedBooking.pricePerKm})`}
                  </span>
                  <strong>
                    {formatCurrency(
                      Math.max(
                        0,
                        selectedBooking.fare -
                          selectedBooking.baseFare -
                          selectedBooking.toll
                      )
                    )}
                  </strong>
                </div>

                <div>
                  <span>Toll Charges</span>
                  <strong>
                    ₹{Number(
                      selectedBooking.toll || 0
                    ).toLocaleString("en-IN")}
                  </strong>
                </div>

                <div className="fare-total">
                  <span>Total Fare</span>
                  <strong>
                    ₹{Number(
                      selectedBooking.fare || 0
                    ).toLocaleString("en-IN")}
                  </strong>
                </div>
              </div>
            </div>

            {/* CANCELLATION */}

            {selectedBooking.status === "Cancelled" && (
              <div className="booking-detail-section">
                <div className="booking-detail-title">
                  <Ban size={16} />
                  Cancellation
                </div>

                <div className="fare-details">
                  <div>
                    <span>Cancelled by</span>
                    <strong>
                      {selectedBooking.cancelledBy === "admin"
                        ? "Admin"
                        : selectedBooking.cancelledBy === "customer"
                          ? "Customer"
                          : "—"}
                    </strong>
                  </div>
                  <div>
                    <span>When</span>
                    <strong>{formatDateValue(selectedBooking.cancelledAt)}</strong>
                  </div>
                  <div>
                    <span>Reason</span>
                    <strong>{selectedBooking.cancellationReason || "Not given"}</strong>
                  </div>
                  {selectedBooking.cancellationRule && (
                    <div>
                      <span>Policy</span>
                      <strong>{selectedBooking.cancellationRule}</strong>
                    </div>
                  )}
                  {Number(selectedBooking.cancellationPolicyCharge) > 0 && (
                    <div className="fare-total">
                      <span>
                        Cancellation charge
                        {selectedBooking.cancellationChargeStatus &&
                          ` · ${CHARGE_STATUS_LABEL[selectedBooking.cancellationChargeStatus] || ""}`}
                      </span>
                      <strong>
                        {selectedBooking.cancellationChargeStatus === "waived" ? (
                          <s>{formatCurrency(selectedBooking.cancellationPolicyCharge)}</s>
                        ) : (
                          formatCurrency(selectedBooking.cancellationCharge)
                        )}
                      </strong>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* DRAWER ACTIONS */}

            <div className="booking-drawer-actions">
              <span>Actions</span>

              {selectedBooking.status === "Pending" && (
                <>
                  <button
                    className="drawer-accept"
                    disabled={updatingId === selectedBooking.id}
                    onClick={() => handleAccept(selectedBooking.id)}
                  >
                    <Check size={16} />
                    {updatingId === selectedBooking.id
                      ? "Updating..."
                      : "Accept Booking"}
                  </button>

                  <button
                    className="drawer-decline"
                    disabled={updatingId === selectedBooking.id}
                    onClick={() => handleDecline(selectedBooking.id)}
                  >
                    <X size={16} />
                    Decline Booking
                  </button>
                </>
              )}

              {selectedBooking.status === "Confirmed" && (
                <>
                  <button
                    className="drawer-whatsapp"
                    onClick={() =>
                      handleWhatsAppConfirmation(selectedBooking)
                    }
                  >
                    <MessageCircle size={17} />
                    Send WhatsApp Confirmation
                  </button>

                  <button
                    className="drawer-complete"
                    disabled={updatingId === selectedBooking.id}
                    onClick={() => setCompleteTarget(selectedBooking)}
                  >
                    <Check size={16} />
                    {updatingId === selectedBooking.id
                      ? "Updating..."
                      : "Mark as Completed"}
                  </button>

                  <button
                    className="drawer-decline"
                    disabled={updatingId === selectedBooking.id}
                    onClick={() => setCancelTarget(selectedBooking)}
                  >
                    <Ban size={16} />
                    Cancel Ride
                  </button>
                </>
              )}

              {selectedBooking.status === "Cancelled" &&
                Number(selectedBooking.cancellationPolicyCharge) > 0 && (
                  <>
                    {selectedBooking.cancellationChargeStatus === "due" && (
                      <>
                        <button
                          className="drawer-accept"
                          disabled={chargeUpdating}
                          onClick={() => updateChargeStatus(selectedBooking, "collected")}
                        >
                          <Wallet size={16} />
                          Mark Charge Collected
                        </button>
                        <button
                          className="drawer-edit"
                          disabled={chargeUpdating}
                          onClick={() => updateChargeStatus(selectedBooking, "waived")}
                        >
                          Waive Charge
                        </button>
                      </>
                    )}

                    {selectedBooking.cancellationChargeStatus !== "due" && (
                      <button
                        className="drawer-edit"
                        disabled={chargeUpdating}
                        onClick={() => updateChargeStatus(selectedBooking, "due")}
                      >
                        {selectedBooking.cancellationChargeStatus === "waived"
                          ? "Reinstate Charge"
                          : "Mark Charge Unpaid"}
                      </button>
                    )}
                  </>
                )}

              {selectedBooking.status === "Completed" && (
                <p className="booking-drawer-note">This ride is complete. No actions remaining.</p>
              )}
            </div>

          </aside>
        </>
      )}

      {cancelTarget && (
        <AdminCancelBookingModal
          booking={cancelTarget}
          onClose={() => setCancelTarget(null)}
          onCancelled={handleCancelled}
        />
      )}

      {completeTarget && (
        <div className="admin-modal-overlay" onClick={() => setCompleteTarget(null)}>
          <div
            className="admin-modal"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-complete-title"
          >
            <div className="admin-modal-header">
              <div>
                <span>COMPLETE RIDE</span>
                <h3 id="admin-complete-title">Mark this ride as completed?</h3>
              </div>
            </div>
            <p className="admin-modal-text">
              {completeTarget.customer}: {completeTarget.pickup} → {completeTarget.destination},{" "}
              {completeTarget.date} {completeTarget.time}. The fare of{" "}
              {formatCurrency(completeTarget.fare)} will count towards revenue.
            </p>
            <div className="admin-modal-actions">
              <button className="admin-modal-secondary" onClick={() => setCompleteTarget(null)}>
                Not yet
              </button>
              <button
                className="admin-modal-primary"
                onClick={() => handleComplete(completeTarget.id)}
                autoFocus
              >
                Mark as completed
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminBooking;
