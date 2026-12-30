
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Building2,
  Plus,
  Search,
  Pencil,
  X,
  Mail,
  Phone,
  MapPin,
  Users,
  UserCheck,
  UserX,
  Clock3,
} from "lucide-react";

import { auth } from "../../firebase";
import "../styles/Vendors.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:6001"
).replace(/\/$/, "");

const VALID_STATUSES = ["Active", "Suspended", "Deactivated"];

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  city: "",
};

function AdminVendors() {
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(null);

  // =====================================================
  // API HELPER
  // =====================================================

  const apiRequest = useCallback(async (endpoint, options = {}) => {
    const currentUser = auth.currentUser;

    if (!currentUser) {
      throw new Error("Admin session expired. Please log in again.");
    }

    const token = await currentUser.getIdToken();

    let response;

    try {
      response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          ...options.headers,
        },
      });
    } catch (networkError) {
      console.error("Vendor API connection error:", networkError);

      throw new Error(
        `Cannot connect to the MANZILL77 backend at ${API_URL}. Check that the backend is running.`
      );
    }

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
      throw new Error(
        data.message || `Request failed with status ${response.status}.`
      );
    }

    return data;
  }, []);

  // =====================================================
  // LOAD VENDORS
  // =====================================================

  const loadVendors = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/vendors");

      setVendors(
        Array.isArray(data.vendors)
          ? data.vendors
          : []
      );
    } catch (err) {
      console.error("Load vendors error:", err);
      setError(err.message || "Unable to load vendors.");
    } finally {
      setLoading(false);
    }
  }, [apiRequest]);

  useEffect(() => {
    loadVendors();
  }, [loadVendors]);

  // =====================================================
  // FILTER VENDORS
  // =====================================================

  const filteredVendors = useMemo(() => {
    const query = search.trim().toLowerCase();

    return vendors.filter((vendor) => {
      const matchesSearch = [
        vendor.name,
        vendor.email,
        vendor.phone,
        vendor.city,
      ]
        .join(" ")
        .toLowerCase()
        .includes(query);

      const matchesStatus =
        statusFilter === "All" ||
        vendor.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [vendors, search, statusFilter]);

  // =====================================================
  // STATISTICS
  // =====================================================

  const activeCount = vendors.filter(
    (vendor) => vendor.status === "Active"
  ).length;

  const suspendedCount = vendors.filter(
    (vendor) => vendor.status === "Suspended"
  ).length;

  const deactivatedCount = vendors.filter(
    (vendor) => vendor.status === "Deactivated"
  ).length;

  // =====================================================
  // OPEN ADD FORM
  // =====================================================

  const openAddForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    setShowForm(true);
  };

  // =====================================================
  // OPEN EDIT FORM
  // =====================================================

  const openEditForm = (vendor) => {
    setEditingId(vendor.id);

    setForm({
      name: vendor.name || "",
      email: vendor.email || "",
      phone: vendor.phone || "",
      city: vendor.city || "",
    });

    setError("");
    setShowForm(true);
  };

  // =====================================================
  // SAVE VENDOR
  // =====================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setError("");

    const vendorData = {
      name: form.name.trim(),
      email: form.email.trim().toLowerCase(),
      phone: form.phone.trim(),
      city: form.city.trim(),
    };

    if (
      !vendorData.name ||
      !vendorData.email ||
      !vendorData.phone ||
      !vendorData.city
    ) {
      setError("Please complete all required fields.");
      return;
    }

    const duplicateEmail = vendors.some(
      (vendor) =>
        vendor.email?.toLowerCase() === vendorData.email &&
        vendor.id !== editingId
    );

    if (duplicateEmail) {
      setError("A vendor with this email address already exists.");
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        const response = await apiRequest(
          `/api/vendors/${editingId}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              name: vendorData.name,
              phone: vendorData.phone,
              city: vendorData.city,
            }),
          }
        );

        setVendors((current) =>
          current.map((vendor) =>
            vendor.id === editingId
              ? response.vendor
              : vendor
          )
        );
      } else {
        const response = await apiRequest("/api/vendors", {
          method: "POST",
          body: JSON.stringify(vendorData),
        });

        setVendors((current) => [
          response.vendor,
          ...current,
        ]);
      }

      setShowForm(false);
      setEditingId(null);
      setForm(EMPTY_FORM);
      setError("");
    } catch (err) {
      console.error("Save vendor error:", err);
      setError(err.message || "Unable to save vendor.");
    } finally {
      setSaving(false);
    }
  };

  // =====================================================
  // CHANGE VENDOR STATUS
  // =====================================================

  const handleStatusChange = async (id, status) => {
    if (updatingStatus || !VALID_STATUSES.includes(status)) {
      return;
    }

    const previousVendor = vendors.find(
      (vendor) => vendor.id === id
    );

    if (!previousVendor || previousVendor.status === status) {
      return;
    }

    setUpdatingStatus(id);
    setError("");

    try {
      const response = await apiRequest(
        `/api/vendors/${id}`,
        {
          method: "PATCH",
          body: JSON.stringify({ status }),
        }
      );

      setVendors((current) =>
        current.map((vendor) =>
          vendor.id === id
            ? response.vendor
            : vendor
        )
      );
    } catch (err) {
      console.error("Vendor status update error:", err);
      setError(err.message || "Unable to update vendor status.");
    } finally {
      setUpdatingStatus(null);
    }
  };

  // =====================================================
  // CLOSE FORM
  // =====================================================

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
  };

  // =====================================================
  // UI
  // =====================================================

  return (
    <div className="admin-vendors">

      {/* PAGE HEADER */}
      <div className="av-page-header">
        <div>
          <span className="av-eyebrow">MANAGEMENT</span>
          <h1>Vendors</h1>
          <p>Manage your transport partners and vendor accounts.</p>
        </div>

        <button
          type="button"
          className="av-primary-button"
          onClick={openAddForm}
        >
          <Plus size={17} />
          Add Vendor
        </button>
      </div>

      {/* PAGE ERROR */}
      {error && !showForm && (
        <div className="av-form-error" role="alert">
          {error}
          <button
            type="button"
            onClick={loadVendors}
            style={{
              marginLeft: 12,
              cursor: "pointer",
              background: "transparent",
              border: 0,
              textDecoration: "underline",
            }}
          >
            Retry
          </button>
        </div>
      )}

      {/* STATISTICS */}
      <div className="av-stats-grid">

        <div className="av-stat-card">
          <div className="av-stat-top">
            Total Vendors
            <span className="av-stat-icon">
              <Users size={18} />
            </span>
          </div>
          <strong>{vendors.length}</strong>
        </div>

        <div className="av-stat-card">
          <div className="av-stat-top">
            Active Vendors
            <span className="av-stat-icon">
              <UserCheck size={18} />
            </span>
          </div>
          <strong>{activeCount}</strong>
        </div>

        <div className="av-stat-card">
          <div className="av-stat-top">
            Suspended Vendors
            <span className="av-stat-icon">
              <Clock3 size={18} />
            </span>
          </div>
          <strong>{suspendedCount}</strong>
        </div>

        <div className="av-stat-card">
          <div className="av-stat-top">
            Deactivated Vendors
            <span className="av-stat-icon">
              <UserX size={18} />
            </span>
          </div>
          <strong>{deactivatedCount}</strong>
        </div>

      </div>

      {/* VENDOR TABLE */}
      <section className="av-table-section">

        <div className="av-table-header">
          <div>
            <h2>All Vendors</h2>
            <p>View and manage registered business partners.</p>
          </div>

          <div className="av-filters">

            <div className="av-search">
              <Search size={16} />

              <input
                type="search"
                placeholder="Search vendors..."
                value={search}
                onChange={(event) =>
                  setSearch(event.target.value)
                }
              />
            </div>

            <select
              value={statusFilter}
              onChange={(event) =>
                setStatusFilter(event.target.value)
              }
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Suspended">Suspended</option>
              <option value="Deactivated">Deactivated</option>
            </select>

          </div>
        </div>

        <div className="av-table-scroll">
          <table className="av-table">

            <thead>
              <tr>
                <th>VENDOR NAME</th>
                <th>EMAIL</th>
                <th>PHONE NUMBER</th>
                <th>CITY</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="6">
                    <div className="av-empty-state">
                      <h3>Loading vendors...</h3>
                      <p>Fetching saved vendor records.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                <>
                  {filteredVendors.map((vendor) => (
                    <tr key={vendor.id}>

                      <td>
                        <div className="av-business-cell">
                          <span className="av-business-icon">
                            <Building2 size={18} />
                          </span>
                          <strong>{vendor.name}</strong>
                        </div>
                      </td>

                      <td>{vendor.email}</td>

                      <td>{vendor.phone}</td>

                      <td>{vendor.city}</td>

                      <td>
                        <span
                          className={`av-status av-status-${(
                            vendor.status || "active"
                          ).toLowerCase()}`}
                        >
                          {vendor.status}
                        </span>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="av-secondary-button"
                          onClick={() => openEditForm(vendor)}
                        >
                          <Pencil size={14} />
                          Edit
                        </button>

                        <select
                          className="av-action-select"
                          aria-label={`Change status for ${vendor.name}`}
                          value={vendor.status}
                          disabled={updatingStatus === vendor.id}
                          onChange={(event) =>
                            handleStatusChange(
                              vendor.id,
                              event.target.value
                            )
                          }
                        >
                          <option value="Active">Active</option>
                          <option value="Suspended">Suspend</option>
                          <option value="Deactivated">Deactivate</option>
                        </select>
                      </td>

                    </tr>
                  ))}

                  {filteredVendors.length === 0 && (
                    <tr>
                      <td colSpan="6">
                        <div className="av-empty-state">

                          <span className="av-empty-icon">
                            <Building2 size={25} />
                          </span>

                          <h3>
                            {search || statusFilter !== "All"
                              ? "No matching vendors"
                              : "No vendors added yet"}
                          </h3>

                          <p>
                            {search || statusFilter !== "All"
                              ? "Try changing your search or filter."
                              : "Add your first vendor to get started."}
                          </p>

                          {!search && statusFilter === "All" && (
                            <button
                              type="button"
                              className="av-primary-button"
                              onClick={openAddForm}
                            >
                              <Plus size={16} />
                              Add First Vendor
                            </button>
                          )}

                        </div>
                      </td>
                    </tr>
                  )}
                </>
              )}

            </tbody>
          </table>
        </div>

        <div className="av-table-footer">
          Showing {filteredVendors.length} of {vendors.length} vendors
        </div>

      </section>

      {/* ADD / EDIT MODAL */}
      {showForm && (
        <div
          className="av-modal-overlay"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              closeForm();
            }
          }}
        >
          <section className="av-modal">

            <div className="av-modal-header">
              <div>
                <h2>
                  {editingId ? "Edit Vendor" : "Add New Vendor"}
                </h2>
                <p>
                  Enter the vendor's basic information.
                </p>
              </div>

              <button
                type="button"
                className="av-modal-close"
                onClick={closeForm}
                aria-label="Close modal"
                disabled={saving}
              >
                <X size={19} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <div className="av-form-grid">

                {/* VENDOR NAME */}
                <div className="av-form-field av-form-full">
                  <label>Vendor Name *</label>

                  <div className="av-form-input">
                    <Building2 size={16} />

                    <input
                      type="text"
                      placeholder="Enter vendor name"
                      value={form.name}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          name: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                {/* EMAIL */}
                <div className="av-form-field av-form-full">
                  <label>Google Account Email *</label>

                  <div className="av-form-input">
                    <Mail size={16} />

                    <input
                      type="email"
                      placeholder="vendor@gmail.com"
                      value={form.email}
                      disabled={Boolean(editingId)}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          email: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <small>
                    {editingId
                      ? "Login email cannot currently be changed."
                      : "This email will be used by the vendor to sign in with Google."}
                  </small>
                </div>

                {/* PHONE */}
                <div className="av-form-field">
                  <label>Phone Number *</label>

                  <div className="av-form-input">
                    <Phone size={16} />

                    <input
                      type="tel"
                      placeholder="Enter phone number"
                      value={form.phone}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          phone: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

                {/* CITY */}
                <div className="av-form-field">
                  <label>City *</label>

                  <div className="av-form-input">
                    <MapPin size={16} />

                    <input
                      type="text"
                      placeholder="Enter city"
                      value={form.city}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          city: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>
                </div>

              </div>

              {error && (
                <div className="av-form-error" role="alert">
                  {error}
                </div>
              )}

              <div className="av-modal-note">
                Vendor details are saved securely through the MANZILL77
                backend. Only authorized administrators can manage vendor
                accounts and access status.
              </div>

              <div className="av-modal-actions">

                <button
                  type="button"
                  className="av-secondary-button"
                  onClick={closeForm}
                  disabled={saving}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="av-primary-button"
                  disabled={saving}
                >
                  {saving
                    ? "Saving..."
                    : editingId
                      ? "Save Changes"
                      : "Add Vendor"}
                </button>

              </div>

            </form>
          </section>
        </div>
      )}

    </div>
  );
}

export default AdminVendors;
