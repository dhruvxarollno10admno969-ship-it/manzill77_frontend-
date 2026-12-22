
import { useEffect, useState } from "react";
import "../styles/Drivers.css";

import {
  collection,
  onSnapshot,
  addDoc,
  updateDoc,
  doc,
  serverTimestamp,
  runTransaction,
} from "firebase/firestore";

import { auth, db } from "../../firebase";

const AdminDrivers = () => {
  // =========================================================
  // STATE
  // =========================================================

  const [drivers, setDrivers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [search, setSearch] = useState("");

  const [selectedDriverId, setSelectedDriverId] = useState(null);
  const setSelectedDriver = (driver) =>
    setSelectedDriverId(driver?.firebaseId ?? null);
  const [driverToDelete, setDriverToDelete] = useState(null);

  const [showAddDriver, setShowAddDriver] = useState(false);

  const [loading, setLoading] = useState(true);
  const [firebaseError, setFirebaseError] = useState("");

  const [savingDriver, setSavingDriver] = useState(false);
  const [deletingDriver, setDeletingDriver] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const [licenceFile, setLicenceFile] = useState(null);
  const [licencePreview, setLicencePreview] = useState("");
  const [uploadError, setUploadError] = useState("");

  const [newDriver, setNewDriver] = useState({
    name: "",
    email: "",
    phone: "",
    status: "Active",
  });

  // =========================================================
  // CLEAN UP PREVIEW URL
  // =========================================================

  useEffect(() => {
    return () => {
      if (licencePreview) {
        URL.revokeObjectURL(licencePreview);
      }
    };
  }, [licencePreview]);

  // =========================================================
  // REAL-TIME DRIVERS
  // =========================================================

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "drivers"),
      (snapshot) => {
        const driverList = snapshot.docs.map((firebaseDoc) => {
          const data = firebaseDoc.data();

          return {
            firebaseId: firebaseDoc.id,
            id: data.id || "N/A",
            name: data.name || "",
            email: data.email || "",
            phone: data.phone || "",
            licenceImage: data.licenceImage || "",
            status: data.status || "Inactive",
            vehicleId: data.vehicleId || "",
            joined: data.joined || "",
            createdAt: data.createdAt || null,
          };
        });

        driverList.sort((a, b) => {
          const aTime = a.createdAt?.seconds || 0;
          const bTime = b.createdAt?.seconds || 0;
          return bTime - aTime;
        });

        setDrivers(driverList);
        setLoading(false);
        setFirebaseError("");
      },
      (error) => {
        console.error("Firebase drivers listener error:", error);

        setFirebaseError(
          "Unable to load drivers from Firebase. Please check your Firebase configuration and Firestore rules.",
        );

        setLoading(false);
      },
    );

    return () => unsubscribe();
  }, []);

  // =========================================================
  // REAL-TIME VEHICLES
  // =========================================================

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, "vehicles"),
      (snapshot) => {
        const vehicleList = snapshot.docs.map((firebaseDoc) => {
          const data = firebaseDoc.data();

          return {
            firebaseId: firebaseDoc.id,
            id: data.id || "",
            name: data.name || "",
            number: data.number || "",
            type: data.type || "Sedan",
            driverId: data.driverId || "",
            driver: data.driver || "Unassigned",
            status: data.status || "Available",
            location: data.location || "",
            createdAt: data.createdAt || null,
          };
        });

        setVehicles(vehicleList);
      },
      (error) => {
        console.error("Firebase vehicles listener error:", error);
      },
    );

    return () => unsubscribe();
  }, []);

  // =========================================================
  // GET ASSIGNED VEHICLE
  // =========================================================

  const getDriverVehicle = (driver) => {
    if (!driver?.vehicleId) return null;

    return (
      vehicles.find(
        (vehicle) => vehicle.firebaseId === driver.vehicleId,
      ) || null
    );
  };

  // =========================================================
  // DRIVERS WITH VEHICLES
  // =========================================================

  const driversWithVehicles = drivers.map((driver) => {
    const vehicle = getDriverVehicle(driver);

    return {
      ...driver,
      assignedVehicle: vehicle,
      vehicleName: vehicle?.name || "",
      vehicleNumber: vehicle?.number || "",
    };
  });

  // =========================================================
  // KEEP SELECTED DRIVER UPDATED
  // =========================================================

  useEffect(() => {
    if (!selectedDriver) return;

    const latestDriver = driversWithVehicles.find(
      (driver) => driver.firebaseId === selectedDriver.firebaseId
    );

    if (latestDriver) {
      setSelectedDriver(latestDriver);
    } else {
      setSelectedDriver(null);
    }
  }, [drivers, vehicles]);

  // =========================================================
  // SEARCH
  // =========================================================

  const filteredDrivers = driversWithVehicles.filter((driver) => {
    const query = search.toLowerCase().trim();

    if (!query) return true;

    return (
      driver.name.toLowerCase().includes(query) ||
      driver.id.toLowerCase().includes(query) ||
      driver.email.toLowerCase().includes(query) ||
      driver.phone.toLowerCase().includes(query) ||
      driver.vehicleName.toLowerCase().includes(query) ||
      driver.vehicleNumber.toLowerCase().includes(query)
    );
  });

  // =========================================================
  // COUNTS
  // =========================================================

  const totalDrivers = drivers.length;

  const activeDrivers = drivers.filter(
    (driver) => driver.status === "Active",
  ).length;

  const inactiveDrivers = totalDrivers - activeDrivers;

  // =========================================================
  // INITIALS
  // =========================================================

  const getInitials = (name) => {
    if (!name) return "DR";

    return name
      .split(" ")
      .filter(Boolean)
      .map((word) => word[0])
      .join("")
      .slice(0, 2)
      .toUpperCase();
  };

  // =========================================================
  // GENERATE DRIVER ID
  // =========================================================

  const generateDriverId = () => {
    let highestNumber = 0;

    drivers.forEach((driver) => {
      const match = String(driver.id).match(/^DRV-(\d+)$/);

      if (match) {
        highestNumber = Math.max(
          highestNumber,
          parseInt(match[1], 10),
        );
      }
    });

    return `DRV-${String(highestNumber + 1).padStart(3, "0")}`;
  };

  // =========================================================
  // RESET LICENCE
  // =========================================================

  const resetLicence = () => {
    setLicenceFile(null);
    setLicencePreview("");
    setUploadError("");
  };

  // =========================================================
  // LICENCE FILE VALIDATION
  // =========================================================

  const handleLicenceChange = (e) => {
    const file = e.target.files?.[0];

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp",
    ];

    if (!allowedTypes.includes(file.type)) {
      setUploadError(
        "Only JPG, PNG and WEBP images are allowed.",
      );
      e.target.value = "";
      return;
    }

    if (file.size > 1024 * 1024) {
      setUploadError(
        "Driving licence image must be 1 MB or smaller.",
      );
      e.target.value = "";
      return;
    }

    setUploadError("");
    setLicenceFile(file);
    setLicencePreview(URL.createObjectURL(file));
  };

  // =========================================================
  // ADD DRIVER
  // =========================================================

  const handleAddDriver = async (e) => {
    e.preventDefault();

    if (savingDriver) return;

    const name = newDriver.name.trim();
    const email = newDriver.email.trim();
    const phone = newDriver.phone.trim();

    if (!name || !email || !phone) {
      setUploadError("Please fill in all driver fields.");
      return;
    }

    if (!licenceFile) {
      setUploadError(
        "Please upload the driver's driving licence photo.",
      );
      return;
    }

    try {
      setSavingDriver(true);
      setUploadError("");

      const currentUser = auth.currentUser;

      if (!currentUser) {
        throw new Error(
          "Admin session expired. Please sign in again.",
        );
      }

      // Firebase authentication token
      const idToken = await currentUser.getIdToken();

      // Prepare image upload
      const formData = new FormData();
      formData.append("image", licenceFile);

      const apiBaseUrl = (
        import.meta.env.VITE_API_URL || "http://localhost:5000"
      ).replace(/\/+$/, "");

      // Upload licence to Express backend
      const uploadResponse = await fetch(
        `${apiBaseUrl}/api/drivers/upload-licence`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
          body: formData,
        },
      );

      let uploadResult;

      try {
        uploadResult = await uploadResponse.json();
      } catch {
        throw new Error(
          "The server returned an invalid upload response.",
        );
      }

      if (
        !uploadResponse.ok ||
        !uploadResult.success ||
        !uploadResult.imageUrl
      ) {
        throw new Error(
          uploadResult.message || "Driving licence upload failed.",
        );
      }

      // Generate driver details
      const today = new Date();

      const joined = today.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      });

      const driverId = generateDriverId();

      // Save driver to Firestore
      await addDoc(collection(db, "drivers"), {
        id: driverId,
        name,
        email,
        phone,
        licenceImage: uploadResult.imageUrl,
        status: newDriver.status,
        vehicleId: "",
        joined,
        createdAt: serverTimestamp(),
      });

      setNewDriver({
        name: "",
        email: "",
        phone: "",
        status: "Active",
      });

      resetLicence();
      setShowAddDriver(false);
    } catch (error) {
      console.error("Error adding driver:", error);

      setUploadError(
        error.message || "Failed to add driver. Please try again.",
      );
    } finally {
      setSavingDriver(false);
    }
  };

  // =========================================================
  // DELETE DRIVER
  // =========================================================

  const handleDelete = async () => {
    if (!driverToDelete || deletingDriver) return;

    try {
      setDeletingDriver(true);

      const driverRef = doc(
        db,
        "drivers",
        driverToDelete.firebaseId,
      );

      await runTransaction(db, async (transaction) => {
        const driverSnapshot = await transaction.get(driverRef);

        if (!driverSnapshot.exists()) {
          throw new Error("Driver no longer exists.");
        }

        const driverData = driverSnapshot.data();
        const assignedVehicleId = driverData.vehicleId || "";

        let vehicleRef = null;
        let vehicleSnapshot = null;

        if (assignedVehicleId) {
          vehicleRef = doc(db, "vehicles", assignedVehicleId);
          vehicleSnapshot = await transaction.get(vehicleRef);
        }

        if (
          vehicleSnapshot?.exists() &&
          vehicleSnapshot.data().driverId === driverToDelete.firebaseId
        ) {
          transaction.update(vehicleRef, {
            driverId: "",
            driver: "Unassigned",
            updatedAt: serverTimestamp(),
          });
        }

        transaction.delete(driverRef);
      });

      if (
        selectedDriver?.firebaseId === driverToDelete.firebaseId
      ) {
        setSelectedDriver(null);
      }

      setDriverToDelete(null);
    } catch (error) {
      console.error("Error deleting driver:", error);

      alert(
        error.message || "Failed to remove driver. Please try again.",
      );
    } finally {
      setDeletingDriver(false);
    }
  };

  // =========================================================
  // TOGGLE DRIVER STATUS
  // =========================================================

  const handleToggleStatus = async (driver) => {
    if (!driver || updatingStatus) return;

    try {
      setUpdatingStatus(true);

      const newStatus =
        driver.status === "Active" ? "Inactive" : "Active";

      await updateDoc(doc(db, "drivers", driver.firebaseId), {
        status: newStatus,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error("Error updating driver status:", error);
      alert("Failed to update driver status.");
    } finally {
      setUpdatingStatus(false);
    }
  };

  // =========================================================
  // OPEN ADD DRIVER
  // =========================================================

  const openAddDriver = () => {
    setNewDriver({
      name: "",
      email: "",
      phone: "",
      status: "Active",
    });

    resetLicence();
    setShowAddDriver(true);
  };

  // =========================================================
  // CLOSE ADD DRIVER
  // =========================================================

  const closeAddDriver = () => {
    if (savingDriver) return;

    setShowAddDriver(false);
    resetLicence();
  };

  // =========================================================
  // RENDER
  // =========================================================

  return (
    <div className="driver-content">
      {/* HEADER */}

      <div className="driver-page-header">
        <div>
          <span className="driver-page-label">
            DRIVER MANAGEMENT
          </span>

          <h1>Drivers</h1>

          <p>Manage and view all registered drivers.</p>
        </div>

        <div className="driver-total">
          <span>Total Drivers</span>
          <strong>{totalDrivers}</strong>
        </div>
      </div>

      {/* SUMMARY */}

      <div className="driver-summary">
        <div className="driver-summary-active">
          ● {activeDrivers} Active Drivers
        </div>

        <div className="driver-summary-inactive">
          ● {inactiveDrivers} Inactive Drivers
        </div>
      </div>

      {/* FIREBASE ERROR */}

      {firebaseError && (
        <div className="driver-error">
          {firebaseError}
        </div>
      )}

      {/* TOOLBAR */}

      <div className="driver-tools">
        <div className="driver-search">
          <span>⌕</span>

          <input
            type="text"
            placeholder="Search drivers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <button
          type="button"
          className="driver-add-button"
          onClick={openAddDriver}
        >
          + Add Driver
        </button>
      </div>

      {/* TABLE */}

      <div className="driver-table-card">
        <div className="driver-table-scroll">
          {loading ? (
            <div className="driver-loading">
              Loading drivers...
            </div>
          ) : (
            <table className="driver-table">
              <thead>
                <tr>
                  <th>DRIVER ID</th>
                  <th>DRIVER</th>
                  <th>DRIVING LICENCE</th>
                  <th>PHONE</th>
                  <th>VEHICLE</th>
                  <th>STATUS</th>
                  <th>ACTION</th>
                </tr>
              </thead>

              <tbody>
                {filteredDrivers.length === 0 ? (
                  <tr>
                    <td colSpan="7" className="driver-empty">
                      <div>
                        <strong>No drivers found</strong>

                        <span>
                          {drivers.length === 0
                            ? "No drivers have been added yet."
                            : "Try searching with a different name or ID."}
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  filteredDrivers.map((driver) => (
                    <tr
                      key={driver.firebaseId}
                      className="driver-row"
                      onClick={() => setSelectedDriver(driver)}
                    >
                      <td>
                        <span className="driver-id">
                          {driver.id}
                        </span>
                      </td>

                      <td>
                        <div className="driver-user">
                          <div className="driver-avatar">
                            {getInitials(driver.name)}
                          </div>

                          <div>
                            <strong>{driver.name}</strong>
                            <span>Driver</span>
                          </div>
                        </div>
                      </td>

                      <td>
                        {driver.licenceImage ? (
                          <button
                            type="button"
                            className="driver-licence-btn"
                            onClick={(e) => {
                              e.stopPropagation();

                              window.open(
                                driver.licenceImage,
                                "_blank",
                                "noopener,noreferrer",
                              );
                            }}
                          >
                            View Licence ↗
                          </button>
                        ) : (
                          <span className="driver-licence-missing">
                            Not uploaded
                          </span>
                        )}
                      </td>

                      <td>
                        <span className="driver-phone">
                          {driver.phone}
                        </span>
                      </td>

                      <td>
                        <div className="driver-vehicle">
                          {driver.assignedVehicle ? (
                            <>
                              <strong>
                                {driver.assignedVehicle.name}
                              </strong>
                              <span>
                                {driver.assignedVehicle.number}
                              </span>
                            </>
                          ) : (
                            <>
                              <strong>Unassigned</strong>
                              <span>No vehicle</span>
                            </>
                          )}
                        </div>
                      </td>

                      <td>
                        <span
                          className={`driver-status ${
                            driver.status === "Active"
                              ? "status-active"
                              : "status-inactive"
                          }`}
                        >
                          <i></i>
                          {driver.status}
                        </span>
                      </td>

                      <td>
                        <div
                          className="driver-actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="driver-edit-btn"
                            onClick={() => setSelectedDriver(driver)}
                          >
                            View
                          </button>

                          <button
                            type="button"
                            className="driver-delete-btn"
                            onClick={() => setDriverToDelete(driver)}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>

        <div className="driver-table-footer">
          Showing <strong>{filteredDrivers.length}</strong> of{" "}
          <strong>{drivers.length}</strong> drivers
        </div>
      </div>

      {/* DRIVER DETAILS DRAWER */}

      {selectedDriver && (
        <>
          <div
            className="driver-drawer-overlay"
            onClick={() => setSelectedDriver(null)}
          ></div>

          <aside className="driver-drawer drawer-open">
            <div className="drawer-header">
              <div>
                <span>DRIVER DETAILS</span>
                <h2>Driver Profile</h2>
              </div>

              <button
                type="button"
                className="drawer-close"
                onClick={() => setSelectedDriver(null)}
              >
                ×
              </button>
            </div>

            {/* PROFILE */}

            <div className="drawer-profile">
              <div className="drawer-avatar">
                {getInitials(selectedDriver.name)}
              </div>

              <h3>{selectedDriver.name}</h3>

              <span className="drawer-driver-id">
                {selectedDriver.id}
              </span>

              <span
                className={`driver-status ${
                  selectedDriver.status === "Active"
                    ? "status-active"
                    : "status-inactive"
                }`}
              >
                <i></i>
                {selectedDriver.status}
              </span>
            </div>

            {/* CONTACT INFORMATION */}

            <div className="drawer-section">
              <h4>Contact Information</h4>

              <div className="drawer-info">
                <div className="drawer-info-item">
                  <span>Email</span>
                  <strong>{selectedDriver.email}</strong>
                </div>

                <div className="drawer-info-item">
                  <span>Phone</span>
                  <strong>{selectedDriver.phone}</strong>
                </div>
              </div>
            </div>

            {/* DRIVING LICENCE */}

            <div className="drawer-section">
              <h4>Driving Licence</h4>

              {selectedDriver.licenceImage ? (
                <a
                  href={selectedDriver.licenceImage}
                  target="_blank"
                  rel="noreferrer"
                  className="drawer-licence-link"
                >
                  <img
                    src={selectedDriver.licenceImage}
                    alt={`${selectedDriver.name} driving licence`}
                    className="drawer-licence-image"
                  />

                  <span>
                    Click image to view full size ↗
                  </span>
                </a>
              ) : (
                <p className="drawer-licence-empty">
                  No driving licence uploaded.
                </p>
              )}
            </div>

            {/* VEHICLE */}

            <div className="drawer-section">
              <h4>Assigned Vehicle</h4>

              <div className="drawer-info">
                <div className="drawer-info-item">
                  <span>Vehicle</span>
                  <strong>
                    {selectedDriver.assignedVehicle?.name ||
                      "Unassigned"}
                  </strong>
                </div>

                <div className="drawer-info-item">
                  <span>Vehicle Number</span>
                  <strong>
                    {selectedDriver.assignedVehicle?.number || "—"}
                  </strong>
                </div>

                <div className="drawer-info-item">
                  <span>Vehicle Type</span>
                  <strong>
                    {selectedDriver.assignedVehicle?.type || "—"}
                  </strong>
                </div>

                <div className="drawer-info-item">
                  <span>Vehicle Status</span>
                  <strong>
                    {selectedDriver.assignedVehicle?.status || "—"}
                  </strong>
                </div>
              </div>
            </div>

            {/* ACCOUNT */}

            <div className="drawer-section">
              <h4>Account Information</h4>

              <div className="drawer-info">
                <div className="drawer-info-item">
                  <span>Driver ID</span>
                  <strong>{selectedDriver.id}</strong>
                </div>

                <div className="drawer-info-item">
                  <span>Joined</span>
                  <strong>{selectedDriver.joined || "—"}</strong>
                </div>
              </div>
            </div>

            {/* ACTIONS */}

            <div className="drawer-actions">
              <button
                type="button"
                className="drawer-edit-btn"
                disabled={updatingStatus}
                onClick={() => handleToggleStatus(selectedDriver)}
              >
                {updatingStatus
                  ? "Updating..."
                  : selectedDriver.status === "Active"
                    ? "Set Inactive"
                    : "Set Active"}
              </button>

              <button
                type="button"
                className="drawer-delete-btn"
                onClick={() => setDriverToDelete(selectedDriver)}
              >
                Remove Driver
              </button>
            </div>
          </aside>
        </>
      )}

      {/* ADD DRIVER MODAL */}

      {showAddDriver && (
        <div
          className="add-driver-overlay"
          onClick={closeAddDriver}
        >
          <div
            className="add-driver-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="add-driver-header">
              <div>
                <span>DRIVER MANAGEMENT</span>
                <h2>Add Driver</h2>
              </div>

              <button
                type="button"
                className="add-driver-close"
                onClick={closeAddDriver}
                disabled={savingDriver}
              >
                ×
              </button>
            </div>

            <form onSubmit={handleAddDriver}>
              {/* NAME */}

              <div className="driver-form-group">
                <label htmlFor="driver-name">
                  Driver Name
                </label>

                <input
                  id="driver-name"
                  type="text"
                  placeholder="Enter driver name"
                  value={newDriver.name}
                  onChange={(e) =>
                    setNewDriver({
                      ...newDriver,
                      name: e.target.value,
                    })
                  }
                  required
                />
              </div>

              {/* EMAIL */}

              <div className="driver-form-group">
                <label htmlFor="driver-email">
                  Email
                </label>

                <input
                  id="driver-email"
                  type="email"
                  placeholder="driver@example.com"
                  value={newDriver.email}
                  onChange={(e) =>
                    setNewDriver({
                      ...newDriver,
                      email: e.target.value,
                    })
                  }
                  required
                />
              </div>

              {/* PHONE */}

              <div className="driver-form-group">
                <label htmlFor="driver-phone">
                  Phone
                </label>

                <input
                  id="driver-phone"
                  type="text"
                  placeholder="+91 98765 43210"
                  value={newDriver.phone}
                  onChange={(e) =>
                    setNewDriver({
                      ...newDriver,
                      phone: e.target.value,
                    })
                  }
                  required
                />
              </div>

              {/* DRIVING LICENCE UPLOAD */}

              <div className="driver-form-group">
                <label>Driving Licence Photo</label>

                <div className="licence-upload-box">
                  <input
                    id="licence-upload"
                    className="licence-file-input"
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleLicenceChange}
                  />

                  <label
                    htmlFor="licence-upload"
                    className="licence-upload-button"
                  >
                    <span className="licence-upload-icon">
                      ↑
                    </span>

                    <span>
                      {licenceFile
                        ? "Change Licence Photo"
                        : "Choose Licence Photo"}
                    </span>
                  </label>

                  <p className="licence-upload-hint">
                    JPG, PNG or WEBP · Maximum size 1 MB
                  </p>

                  {licenceFile && (
                    <div className="licence-selected-file">
                      <span className="licence-file-name">
                        {licenceFile.name}
                      </span>

                      <span className="licence-file-size">
                        {(licenceFile.size / 1024).toFixed(0)} KB
                      </span>
                    </div>
                  )}

                  {licencePreview && (
                    <div className="licence-preview">
                      <img
                        src={licencePreview}
                        alt="Driving licence preview"
                      />
                    </div>
                  )}

                  {uploadError && (
                    <p className="licence-upload-error">
                      {uploadError}
                    </p>
                  )}
                </div>
              </div>

              {/* STATUS */}

              <div className="driver-form-group">
                <label htmlFor="driver-status">
                  Status
                </label>

                <select
                  id="driver-status"
                  value={newDriver.status}
                  onChange={(e) =>
                    setNewDriver({
                      ...newDriver,
                      status: e.target.value,
                    })
                  }
                >
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>

              {/* VEHICLE INFORMATION */}

              <div className="driver-form-note">
                This driver will initially have
                <strong> no vehicle assigned.</strong>
                <br />
                You can manually assign a vehicle from the Vehicles page.
              </div>

              {/* DRIVER ID */}

              <div className="driver-form-note">
                Driver ID will be automatically generated as{" "}
                <strong>{generateDriverId()}</strong>
              </div>

              {/* FORM ACTIONS */}

              <div className="add-driver-actions">
                <button
                  type="button"
                  className="add-driver-cancel"
                  onClick={closeAddDriver}
                  disabled={savingDriver}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="add-driver-submit"
                  disabled={savingDriver}
                >
                  {savingDriver
                    ? "Uploading & Adding..."
                    : "Add Driver"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE MODAL */}

      {driverToDelete && (
        <div className="delete-modal-overlay">
          <div className="delete-modal">
            <div className="delete-icon">!</div>

            <h3>Remove Driver?</h3>

            <p>
              Are you sure you want to remove{" "}
              <strong>{driverToDelete.name}</strong>?
              <br />

              {getDriverVehicle(driverToDelete) && (
                <>
                  Their assigned vehicle will become
                  <strong> Unassigned</strong>.
                  <br />
                </>
              )}

              This action cannot be undone.
            </p>

            <div className="delete-modal-actions">
              <button
                type="button"
                className="cancel-delete"
                disabled={deletingDriver}
                onClick={() => setDriverToDelete(null)}
              >
                Cancel
              </button>

              <button
                type="button"
                className="confirm-delete"
                disabled={deletingDriver}
                onClick={handleDelete}
              >
                {deletingDriver ? "Removing..." : "Remove Driver"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDrivers;
