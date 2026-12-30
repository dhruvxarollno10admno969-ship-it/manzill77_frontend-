
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { signOut } from "firebase/auth";
import { auth } from "../../../firebase";

import {
  Menu,
  Bell,
  ChevronDown,
  UserRound,
  Settings,
  LogOut,
  Building2,
} from "lucide-react";

import "../style/VendorTopbar.css"

const pageTitles = [
  { path: "/vendor/dashboard", title: "Dashboard", subtitle: "Your business overview" },
  { path: "/vendor/bookings", title: "Bookings", subtitle: "Manage your bookings" },
  { path: "/vendor/vehicles", title: "My Vehicles", subtitle: "Manage your fleet" },
  { path: "/vendor/drivers", title: "My Drivers", subtitle: "Manage your drivers" },
  { path: "/vendor/documents", title: "Documents", subtitle: "Track verification and expiry" },
  { path: "/vendor/notifications", title: "Notifications", subtitle: "Your latest updates" },
  { path: "/vendor/profile", title: "Business Profile", subtitle: "Manage your business information" },
  { path: "/vendor/settings", title: "Settings", subtitle: "Manage your account preferences" },
];

function VendorTopbar({ onMenuClick }) {
  const location = useLocation();
  const navigate = useNavigate();

  const [dropdownOpen, setDropdownOpen] = useState(false);

  const currentPage =
    pageTitles.find(
      (page) =>
        location.pathname === page.path ||
        location.pathname.startsWith(`${page.path}/`)
    ) || {
      title: "Vendor Portal",
      subtitle: "Welcome to MANZILL77",
    };

  const handleLogout = async () => {
    try {
      await signOut(auth);
      setDropdownOpen(false);
      navigate("/vendor/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <header className="vendor-topbar">
      <div className="vendor-topbar-left">
        <button
          type="button"
          className="vendor-menu-button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
        >
          <Menu size={22} />
        </button>

        <div className="vendor-page-heading">
          <h1>{currentPage.title}</h1>
          <p>{currentPage.subtitle}</p>
        </div>
      </div>

      <div className="vendor-topbar-right">
        <button
          type="button"
          className="vendor-notification-button"
          onClick={() => navigate("/vendor/notifications")}
          aria-label="Notifications"
        >
          <Bell size={20} />
        </button>

        <div className="vendor-profile-wrapper">
          <button
            type="button"
            className="vendor-profile-button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            aria-expanded={dropdownOpen}
          >
            <div className="vendor-profile-avatar">
              <Building2 size={18} />
            </div>

            <div className="vendor-profile-info">
              <strong>Vendor Account</strong>
              <span>Business Partner</span>
            </div>

            <ChevronDown
              size={16}
              className={dropdownOpen ? "vendor-chevron-open" : ""}
            />
          </button>

          {dropdownOpen && (
            <>
              <button
                type="button"
                className="vendor-dropdown-overlay"
                aria-label="Close account menu"
                onClick={() => setDropdownOpen(false)}
              />

              <div className="vendor-profile-dropdown">
                <button
                  type="button"
                  onClick={() => {
                    navigate("/vendor/profile");
                    setDropdownOpen(false);
                  }}
                >
                  <UserRound size={17} />
                  Business Profile
                </button>

                <button
                  type="button"
                  onClick={() => {
                    navigate("/vendor/settings");
                    setDropdownOpen(false);
                  }}
                >
                  <Settings size={17} />
                  Settings
                </button>

                <button
                  type="button"
                  className="vendor-dropdown-logout"
                  onClick={handleLogout}
                >
                  <LogOut size={17} />
                  Logout
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

export default VendorTopbar;
