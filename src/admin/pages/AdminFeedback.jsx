
import { useEffect, useState } from "react";

import {
  collection,
  getDocs,
  orderBy,
  query,
  deleteDoc,
  doc,
  updateDoc,
  serverTimestamp,
} from "firebase/firestore";

import { db } from "../../firebase";

import {
  MessageSquareQuote,
  RefreshCw,
  Mail,
  Phone,
  CalendarDays,
  UserRound,
  Trash2,
  CircleCheck,
  RotateCcw,
} from "lucide-react";

import "./AdminFeedback.css";

function AdminFeedback() {
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [updatingId, setUpdatingId] = useState(null);
  const [statusFilter, setStatusFilter] = useState("all");

  // ================= FETCH CONTACT ENQUIRIES =================

  const loadEnquiries = async () => {
    const snapshot = await getDocs(
      query(collection(db, "contactEnquiries"), orderBy("createdAt", "desc"))
    );
    return snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
  };

  const handleLoadError = (err) => {
    console.error("Error loading contact enquiries:", err);
    setError(err.message || "Unable to load contact enquiries.");
  };

  // Refresh button
  const fetchFeedback = async () => {
    setLoading(true);
    setError("");
    try {
      setFeedback(await loadEnquiries());
    } catch (err) {
      handleLoadError(err);
    } finally {
      setLoading(false);
    }
  };

  // Initial load (loading already starts as true)
  useEffect(() => {
    let active = true;
    loadEnquiries()
      .then((data) => active && setFeedback(data))
      .catch((err) => active && handleLoadError(err))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, []);

  // ================= DELETE ENQUIRY =================

  const handleDelete = async (enquiryId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this contact enquiry? This action cannot be undone."
    );

    if (!confirmed || deletingId) return;

    try {
      setDeletingId(enquiryId);
      setError("");

      // Delete selected enquiry from Firestore
      await deleteDoc(
        doc(db, "contactEnquiries", enquiryId)
      );

      // Immediately update the UI
      setFeedback((previousFeedback) =>
        previousFeedback.filter(
          (item) => item.id !== enquiryId
        )
      );
    } catch (err) {
      console.error("Error deleting contact enquiry:", err);

      setError(
        err.message || "Unable to delete this enquiry. Please try again."
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ================= MARK HANDLED / REOPEN =================

  const isHandled = (item) => item.status === "handled";

  const toggleHandled = async (item) => {
    const status = isHandled(item) ? "new" : "handled";
    setUpdatingId(item.id);
    setError("");
    try {
      await updateDoc(doc(db, "contactEnquiries", item.id), {
        status,
        handledAt: status === "handled" ? serverTimestamp() : null,
      });
      setFeedback((previous) =>
        previous.map((entry) => (entry.id === item.id ? { ...entry, status } : entry))
      );
    } catch (err) {
      setError(err.message || "Unable to update this enquiry.");
    } finally {
      setUpdatingId(null);
    }
  };

  const counts = {
    all: feedback.length,
    new: feedback.filter((item) => !isHandled(item)).length,
    handled: feedback.filter(isHandled).length,
  };

  const visible = feedback.filter((item) =>
    statusFilter === "all" ? true : statusFilter === "handled" ? isHandled(item) : !isHandled(item)
  );

  const whatsappLink = (phone) => {
    let digits = String(phone || "").replace(/\D/g, "");
    if (/^[6-9]\d{9}$/.test(digits)) digits = `91${digits}`;
    return digits.length >= 10 ? `https://wa.me/${digits}` : "";
  };

  // ================= FORMAT DATE =================

  const formatDate = (timestamp) => {
    if (!timestamp?.toDate) {
      return "Date unavailable";
    }

    return timestamp.toDate().toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // ================= UI =================

  return (
    <div className="admin-feedback-page">

      {/* HEADER */}

      <div className="admin-feedback-header">
        <div>
          <span className="admin-feedback-eyebrow">
            CUSTOMER EXPERIENCE
          </span>

          <h1>Contact Enquiries</h1>

          <p>
            Read customer messages and manage enquiries submitted
            through your website.
          </p>
        </div>

        <button
          type="button"
          className="feedback-refresh-btn"
          onClick={fetchFeedback}
          disabled={loading || Boolean(deletingId)}
        >
          <RefreshCw
            size={17}
            className={loading ? "feedback-spin" : ""}
          />

          Refresh
        </button>
      </div>

      {/* ERROR */}

      {error && (
        <div className="feedback-error">
          <strong>Something went wrong</strong>
          <span>{error}</span>
        </div>
      )}

      {/* LOADING */}

      {loading && (
        <div className="feedback-loading">
          <div className="feedback-loader" />

          <span>Loading contact enquiries...</span>
        </div>
      )}

      {/* EMPTY STATE */}

      {!loading && !error && feedback.length === 0 && (
        <div className="feedback-empty">
          <div className="feedback-empty-icon">
            <MessageSquareQuote size={28} />
          </div>

          <h2>No contact enquiries yet</h2>

          <p>
            When someone submits the Contact Us form on your
            website, their details will appear here.
          </p>
        </div>
      )}

      {/* ENQUIRY LIST */}

      {!loading && feedback.length > 0 && (
        <div className="feedback-filters" role="tablist" aria-label="Filter enquiries">
          {[
            ["all", "All"],
            ["new", "New"],
            ["handled", "Handled"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={statusFilter === value}
              className={statusFilter === value ? "active" : ""}
              onClick={() => setStatusFilter(value)}
            >
              {label}
              <span>{counts[value]}</span>
            </button>
          ))}
        </div>
      )}

      {!loading && feedback.length > 0 && visible.length === 0 && (
        <div className="feedback-empty">
          <h2>No {statusFilter} enquiries</h2>
          <p>Try another filter.</p>
        </div>
      )}

      {!loading && visible.length > 0 && (
        <div className="admin-feedback-list">

          {visible.map((item) => (
            <article
              className={`admin-feedback-card ${isHandled(item) ? "is-handled" : ""}`}
              key={item.id}
            >
              <span className={`feedback-status ${isHandled(item) ? "handled" : "new"}`}>
                {isHandled(item) ? "Handled" : "New"}
              </span>

              {/* CUSTOMER DETAILS */}

              <div className="feedback-contact">

                {/* CUSTOMER NAME */}

                <div>
                  <span>
                    <UserRound size={14} />
                    CUSTOMER NAME
                  </span>

                  <strong>
                    {item.name || item.fullName || "Not provided"}
                  </strong>
                </div>

                {/* PHONE */}

                <div>
                  <span>
                    <Phone size={14} />
                    PHONE
                  </span>

                  <strong>
                    {item.phone || "Not provided"}
                  </strong>
                </div>

                {/* EMAIL */}

                <div>
                  <span>
                    <Mail size={14} />
                    EMAIL
                  </span>

                  <strong>
                    {item.email || "Not provided"}
                  </strong>
                </div>

                {/* SUBMITTED DATE */}

                <div>
                  <span>
                    <CalendarDays size={14} />
                    SUBMITTED
                  </span>

                  <strong>
                    {formatDate(item.createdAt)}
                  </strong>
                </div>

              </div>

              {/* CUSTOMER MESSAGE */}

              <div className="feedback-message">
                <MessageSquareQuote
                  size={20}
                  strokeWidth={1.5}
                />

                <div>
                  <span className="feedback-message-label">
                    CUSTOMER MESSAGE
                  </span>

                  <p>
                    {item.message || "No message provided."}
                  </p>
                </div>
              </div>

              {/* DELETE ACTION */}

              <div className="feedback-actions">
                {item.email && (
                  <a className="feedback-reply" href={`mailto:${item.email}`}>
                    <Mail size={15} /> Email
                  </a>
                )}
                {whatsappLink(item.phone) && (
                  <a
                    className="feedback-reply"
                    href={whatsappLink(item.phone)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <Phone size={15} /> WhatsApp
                  </a>
                )}
                <button
                  type="button"
                  className="feedback-handled"
                  onClick={() => toggleHandled(item)}
                  disabled={updatingId === item.id || Boolean(deletingId)}
                >
                  {isHandled(item) ? <RotateCcw size={15} /> : <CircleCheck size={15} />}
                  {updatingId === item.id
                    ? "Saving..."
                    : isHandled(item)
                      ? "Reopen"
                      : "Mark as Handled"}
                </button>
                <button
                  type="button"
                  className="feedback-delete"
                  onClick={() => handleDelete(item.id)}
                  disabled={Boolean(deletingId)}
                  aria-label={`Delete enquiry from ${item.name || "customer"}`}
                >
                  {deletingId === item.id ? (
                    <>
                      <span className="feedback-delete-spinner" />
                      Deleting...
                    </>
                  ) : (
                    <>
                      <Trash2 size={16} />
                      Delete Enquiry
                    </>
                  )}
                </button>
              </div>

            </article>
          ))}

        </div>
      )}

    </div>
  );
}

export default AdminFeedback;
