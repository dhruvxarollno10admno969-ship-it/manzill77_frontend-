import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { createPortal } from "react-dom";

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
  MoreVertical,
  Check,
  Ban,
  Power,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { auth } from "../../firebase";
import "../styles/Vendors.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:6001"
).replace(/\/$/, "");

const VALID_STATUSES = ["Active", "Suspended", "Deactivated"];
const ENTRIES_PER_PAGE = 10;

const EMPTY_FORM = {
  name: "",
  email: "",
  phone: "",
  city: "",
};

const MENU_WIDTH = 205;
const MENU_HEIGHT = 170;

function AdminVendors() {
  const [vendors, setVendors] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [currentPage, setCurrentPage] = useState(1);

  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);

  const [openMenuId, setOpenMenuId] = useState(null);
  const [menuPosition, setMenuPosition] = useState({
    top: 0,
    left: 0,
  });

  const menuAnchorRef = useRef(null);
  const menuRef = useRef(null);

  const [form, setForm] = useState(EMPTY_FORM);
  const [error, setError] = useState("");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(null);

  // =========================================
  // API HELPER
  // =========================================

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

  // =========================================
  // CLOSE FLOATING MENU
  // =========================================

  const closeVendorMenu = useCallback(() => {
    setOpenMenuId(null);
    menuAnchorRef.current = null;
  }, []);

  // =========================================
  // OPEN FLOATING MENU
  // =========================================

  const toggleVendorMenu = (event, vendorId) => {
    event.stopPropagation();

    if (openMenuId === vendorId) {
      closeVendorMenu();
      return;
    }

    const button = event.currentTarget;
    const rect = button.getBoundingClientRect();

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const openBelow =
      viewportHeight - rect.bottom >= MENU_HEIGHT + 16;

    let top = openBelow
      ? rect.bottom + 8
      : rect.top - MENU_HEIGHT - 8;

    let left = rect.right - MENU_WIDTH;

    // Keep the menu inside the visible screen.
    top = Math.max(
      8,
      Math.min(top, viewportHeight - MENU_HEIGHT - 8)
    );

    left = Math.max(
      8,
      Math.min(left, viewportWidth - MENU_WIDTH - 8)
    );

    menuAnchorRef.current = button;

    setMenuPosition({ top, left });
    setOpenMenuId(vendorId);
  };

  // =========================================
  // OUTSIDE CLICK, ESCAPE, SCROLL AND RESIZE
  // =========================================

  useEffect(() => {
    if (!openMenuId) return;

    const handleOutsideClick = (event) => {
      const clickedTrigger =
        menuAnchorRef.current?.contains(event.target);

      const clickedMenu =
        menuRef.current?.contains(event.target);

      if (!clickedTrigger && !clickedMenu) {
        closeVendorMenu();
      }
    };

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeVendorMenu();
      }
    };

    const handleViewportChange = () => {
      closeVendorMenu();
    };

    document.addEventListener("mousedown", handleOutsideClick);
    document.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleViewportChange);
    window.addEventListener("scroll", handleViewportChange, true);

    return () => {
      document.removeEventListener("mousedown", handleOutsideClick);
      document.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleViewportChange);
      window.removeEventListener("scroll", handleViewportChange, true);
    };
  }, [openMenuId, closeVendorMenu]);

  // =========================================
  // LOAD VENDORS
  // =========================================

  const loadVendors = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/vendors");

      setVendors(
        Array.isArray(data.vendors) ? data.vendors : []
      );

      setCurrentPage(1);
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

  // =========================================
  // RESET PAGE WHEN SEARCH/FILTER CHANGES
  // =========================================

  useEffect(() => {
    setCurrentPage(1);
    closeVendorMenu();
  }, [search, statusFilter, closeVendorMenu]);

  // =========================================
  // FILTER VENDORS
  // =========================================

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

  // =========================================
  // PAGINATION
  // =========================================

  const totalPages = Math.ceil(
    filteredVendors.length / ENTRIES_PER_PAGE
  );

  const paginatedVendors = useMemo(() => {
    const startIndex = (currentPage - 1) * ENTRIES_PER_PAGE;

    return filteredVendors.slice(
      startIndex,
      startIndex + ENTRIES_PER_PAGE
    );
  }, [filteredVendors, currentPage]);

  const startEntry =
    filteredVendors.length === 0
      ? 0
      : (currentPage - 1) * ENTRIES_PER_PAGE + 1;

  const endEntry = Math.min(
    currentPage * ENTRIES_PER_PAGE,
    filteredVendors.length
  );

  useEffect(() => {
    if (totalPages > 0 && currentPage > totalPages) {
      setCurrentPage(totalPages);
    }

    if (totalPages === 0 && currentPage !== 1) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  // =========================================
  // STATISTICS
  // =========================================

  const activeCount = vendors.filter(
    (vendor) => vendor.status === "Active"
  ).length;

  const suspendedCount = vendors.filter(
    (vendor) => vendor.status === "Suspended"
  ).length;

  const deactivatedCount = vendors.filter(
    (vendor) => vendor.status === "Deactivated"
  ).length;

  // =========================================
  // OPEN ADD FORM
  // =========================================

  const openAddForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
    closeVendorMenu();
    setShowForm(true);
  };

  // =========================================
  // OPEN EDIT FORM
  // =========================================

  const openEditForm = (vendor) => {
    setEditingId(vendor.id);

    setForm({
      name: vendor.name || "",
      email: vendor.email || "",
      phone: vendor.phone || "",
      city: vendor.city || "",
    });

    setError("");
    closeVendorMenu();
    setShowForm(true);
  };

  // =========================================
  // SAVE VENDOR
  // =========================================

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

        setCurrentPage(1);
        setSearch("");
        setStatusFilter("All");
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

  // =========================================
  // CHANGE VENDOR STATUS
  // =========================================

  const handleStatusChange = async (id, status) => {
    if (
      updatingStatus ||
      !VALID_STATUSES.includes(status)
    ) {
      return;
    }

    const previousVendor = vendors.find(
      (vendor) => vendor.id === id
    );

    if (!previousVendor || previousVendor.status === status) {
      closeVendorMenu();
      return;
    }

    setUpdatingStatus(id);
    closeVendorMenu();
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

  // =========================================
  // STATUS MENU LABELS
  // =========================================

  const getStatusAction = (status) => {
    switch (status) {
      case "Active":
        return {
          label: "Activate Vendor",
          icon: <Check size={15} />,
        };

      case "Suspended":
        return {
          label: "Suspend Vendor",
          icon: <Ban size={15} />,
        };

      default:
        return {
          label: "Deactivate Vendor",
          icon: <Power size={15} />,
        };
    }
  };

  // =========================================
  // CLOSE FORM
  // =========================================

  const closeForm = () => {
    if (saving) return;

    setShowForm(false);
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError("");
  };

  // =========================================
  // FLOATING STATUS MENU PORTAL
  // =========================================

  const activeMenuVendor = vendors.find(
    (vendor) => vendor.id === openMenuId
  );

  const floatingMenu =
    openMenuId && activeMenuVendor && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={menuRef}
            className="av-action-dropdown av-floating-dropdown"
            style={{
              top: `${menuPosition.top}px`,
              left: `${menuPosition.left}px`,
            }}
            role="menu"
            aria-label={`Status actions for ${activeMenuVendor.name}`}
          >
            <span className="av-action-dropdown-title">
              CHANGE STATUS
            </span>

            {VALID_STATUSES.map((status) => {
              const action = getStatusAction(status);
              const isCurrent =
                activeMenuVendor.status === status;

              return (
                <button
                  type="button"
                  key={status}
                  role="menuitem"
                  className={`av-dropdown-item ${
                    isCurrent ? "is-current" : ""
                  }`}
                  disabled={
                    isCurrent ||
                    updatingStatus === activeMenuVendor.id
                  }
                  onClick={() =>
                    handleStatusChange(activeMenuVendor.id, status)
                  }
                >
                  {action.icon}
                  <span>{action.label}</span>

                  {isCurrent && (
                    <Check
                      size={14}
                      className="av-current-check"
                    />
                  )}
                </button>
              );
            })}
          </div>,
          document.body
        )
      : null;

  // =========================================
  // UI
  // =========================================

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
                  {paginatedVendors.map((vendor) => (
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

                      {/* EDIT + THREE DOT MENU */}
                      <td>
                        <div className="av-action-cell">
                          <button
                            type="button"
                            className="av-secondary-button"
                            onClick={() => openEditForm(vendor)}
                          >
                            <Pencil size={14} />
                            Edit
                          </button>

                          <button
                            type="button"
                            className="av-more-button"
                            aria-label={`More actions for ${vendor.name}`}
                            aria-haspopup="menu"
                            aria-expanded={openMenuId === vendor.id}
                            disabled={
                              updatingStatus === vendor.id
                            }
                            onClick={(event) =>
                              toggleVendorMenu(event, vendor.id)
                            }
                          >
                            <MoreVertical size={19} />
                          </button>
                        </div>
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

        {/* PAGINATION FOOTER */}
        <div className="av-table-footer">
          <span>
            Showing {startEntry}–{endEntry} of{" "}
            {filteredVendors.length} vendors
          </span>

          {totalPages > 1 && (
            <div className="av-pagination">
              <button
                type="button"
                aria-label="Previous page"
                disabled={currentPage === 1}
                onClick={() =>
                  setCurrentPage((page) =>
                    Math.max(1, page - 1)
                  )
                }
              >
                <ChevronLeft size={16} />
              </button>

              {Array.from(
                { length: totalPages },
                (_, index) => index + 1
              ).map((page) => (
                <button
                  type="button"
                  key={page}
                  className={
                    currentPage === page ? "active" : ""
                  }
                  aria-current={
                    currentPage === page ? "page" : undefined
                  }
                  onClick={() => {
                    closeVendorMenu();
                    setCurrentPage(page);
                  }}
                >
                  {page}
                </button>
              ))}

              <button
                type="button"
                aria-label="Next page"
                disabled={currentPage === totalPages}
                onClick={() => {
                  closeVendorMenu();
                  setCurrentPage((page) =>
                    Math.min(totalPages, page + 1)
                  );
                }}
              >
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* FLOATING MENU IS RENDERED OUTSIDE THE TABLE */}
      {floatingMenu}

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
                <p>Enter the vendor's basic information.</p>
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