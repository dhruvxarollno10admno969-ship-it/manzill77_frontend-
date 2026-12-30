
import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  CalendarCheck,
  CarFront,
  Users,
  FileText,
  Bell,
  Building2,
  Settings,
  LogOut,
  X,
  ArrowLeft,
} from "lucide-react";

import { signOut } from "firebase/auth";
import { auth } from "../../../firebase";

import "../style/VendorSidebar.css"

const navigationItems = [
  {
    label: "OVERVIEW",
    items: [
      {
        name: "Dashboard",
        path: "/vendor/dashboard",
        icon: LayoutDashboard,
      },
      {
        name: "Bookings",
        path: "/vendor/bookings",
        icon: CalendarCheck,
      },
    ],
  },
  {
    label: "FLEET MANAGEMENT",
    items: [
      {
        name: "My Vehicles",
        path: "/vendor/vehicles",
        icon: CarFront,
      },
      {
        name: "My Drivers",
        path: "/vendor/drivers",
        icon: Users,
      },
      {
        name: "Documents",
        path: "/vendor/documents",
        icon: FileText,
      },
    ],
  },
  {
    label: "ACCOUNT",
    items: [
      {
        name: "Notifications",
        path: "/vendor/notifications",
        icon: Bell,
      },
      {
        name: "Business Profile",
        path: "/vendor/profile",
        icon: Building2,
      },
      {
        name: "Settings",
        path: "/vendor/settings",
        icon: Settings,
      },
    ],
  },
];

function VendorSidebar({ isOpen, onClose }) {
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await signOut(auth);
      onClose?.();
      navigate("/vendor/login", { replace: true });
    } catch (error) {
      console.error("Vendor logout failed:", error);
    }
  };

  return (
    <>
      {isOpen && (
        <button
          type="button"
          className="vendor-sidebar-overlay"
          onClick={onClose}
          aria-label="Close sidebar"
        />
      )}

      <aside
        className={`vendor-sidebar ${isOpen ? "vendor-sidebar-open" : ""}`}
      >
        {/* BRAND */}
        <div className="vendor-sidebar-brand">
          <div className="vendor-brand-mark">M</div>

          <div className="vendor-brand-text">
            <strong>MANZILL77</strong>
            <span>VENDOR PORTAL</span>
          </div>

          <button
            type="button"
            className="vendor-sidebar-close"
            onClick={onClose}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        {/* NAVIGATION */}
        <nav className="vendor-navigation">
          {navigationItems.map((group) => (
            <div className="vendor-nav-group" key={group.label}>
              <p className="vendor-navigation-label">
                {group.label}
              </p>

              {group.items.map((item) => {
                const Icon = item.icon;

                return (
                  <NavLink
                    key={item.path}
                    to={item.path}
                    end
                    onClick={onClose}
                    className={({ isActive }) =>
                      `vendor-nav-link ${
                        isActive ? "vendor-nav-link-active" : ""
                      }`
                    }
                  >
                    <Icon size={19} strokeWidth={1.8} />
                    <span>{item.name}</span>
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        {/* BOTTOM SECTION */}
        <div className="vendor-sidebar-bottom">
          <button
            type="button"
            className="vendor-sidebar-action"
            onClick={() => navigate("/")}
          >
            <ArrowLeft size={18} />
            <span>Back to Website</span>
          </button>

          <button
            type="button"
            className="vendor-sidebar-logout"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>

          <div className="vendor-sidebar-version">
            MANZILL77 · VENDOR PORTAL
          </div>
        </div>
      </aside>
    </>
  );
}

export default VendorSidebar;
