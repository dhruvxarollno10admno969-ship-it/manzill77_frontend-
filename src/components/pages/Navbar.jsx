
import { useEffect, useRef, useState } from "react";

import {
  Menu,
  X,
  ArrowUpRight,
  User,
  ChevronDown,
  Car,
  Settings,
  LogOut,
  ShieldCheck,
  LayoutDashboard,
} from "lucide-react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { signOut } from "firebase/auth";

import { auth } from "../../firebase";
import { useAuth } from "../../context/AuthContext";
import "../styles/navbar.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:6001"
).replace(/\/$/, "");

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [vendorAccount, setVendorAccount] = useState(null);

  const { user, isAdmin } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  const profileRef = useRef(null);

  // Close menus when the route changes.
  const [lastPath, setLastPath] = useState(location.pathname);

  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setMenuOpen(false);
    setProfileOpen(false);
  }

  // Verify whether the logged-in user is an active vendor.
  useEffect(() => {
    let active = true;

    const verifyVendor = async () => {
      setVendorAccount(null);

      if (!user || isAdmin) return;

      try {
        const token = await user.getIdToken();

        const response = await fetch(`${API_URL}/api/vendors/auth`, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
          },
        });

        const data = await response.json().catch(() => ({}));

        if (
          active &&
          response.ok &&
          data.success &&
          data.vendor
        ) {
          setVendorAccount(data.vendor);
        }
      } catch (error) {
        console.error("Vendor verification error:", error);
      }
    };

    verifyVendor();

    return () => {
      active = false;
    };
  }, [user, isAdmin]);

  // Close profile dropdown on outside click or Escape.
  useEffect(() => {
    if (!profileOpen) return undefined;

    const onPointerDown = (event) => {
      if (!profileRef.current?.contains(event.target)) {
        setProfileOpen(false);
      }
    };

    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  // Navbar scroll effect.
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 8);
    };

    onScroll();

    window.addEventListener("scroll", onScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  // Close menus.
  const closeMenu = () => {
    setMenuOpen(false);
    setProfileOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  // Homepage section navigation.
  const handleSectionClick = (event, sectionId) => {
    event.preventDefault();
    closeMenu();

    const hash = `#${sectionId}`;

    if (location.pathname === "/") {
      if (location.hash !== hash) {
        navigate({
          pathname: "/",
          hash,
        });
      } else {
        document.getElementById(sectionId)?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }

      return;
    }

    navigate({
      pathname: "/",
      hash,
    });
  };

  // Scroll to homepage section after navigation.
  useEffect(() => {
    if (location.pathname !== "/" || !location.hash) return;

    const sectionId = decodeURIComponent(
      location.hash.substring(1)
    );

    const frame = requestAnimationFrame(() => {
      document.getElementById(sectionId)?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    });

    return () => cancelAnimationFrame(frame);
  }, [location.pathname, location.hash]);

  // Mobile drawer: Escape and background scrolling.
  useEffect(() => {
    if (!menuOpen) return undefined;

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        closeMenu();
      }
    };

    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [menuOpen]);

  // Logout.
  const handleLogout = async () => {
    try {
      await signOut(auth);
      setVendorAccount(null);
      closeMenu();
      navigate("/");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Admin navigation.
  const handleAdminNavigation = () => {
    closeMenu();
    navigate("/admin");
  };

  // Vendor navigation.
  const handleVendorNavigation = () => {
    closeMenu();
    navigate("/vendor/dashboard");
  };

  // Determine account role.
  const isVendor = Boolean(vendorAccount && !isAdmin);

  const accountRole = isAdmin
    ? "Administrator"
    : isVendor
      ? "Verified Vendor"
      : "Customer";

  // Prefer the vendor business name for vendor accounts.
  const displayName = isAdmin
    ? user?.displayName || user?.email?.split("@")[0] || "Admin"
    : isVendor
      ? vendorAccount.name
      : user?.displayName || user?.email?.split("@")[0] || "User";

  const avatarLetter =
    displayName?.trim()?.charAt(0)?.toUpperCase() || "U";

  // Homepage section link helper.
  const sectionLink = (section, label) => (
    <a
      key={section}
      href={`/#${section}`}
      className={
        location.pathname === "/" &&
        location.hash === `#${section}`
          ? "active"
          : ""
      }
      onClick={(event) => handleSectionClick(event, section)}
    >
      {label}
    </a>
  );

  // Shared account menu items for desktop and mobile.
  const renderAccountLinks = (mobile = false) => {
    const itemClass = mobile
      ? "mobile-menu-item"
      : "profile-item";

    if (isAdmin) {
      return (
        <button
          type="button"
          className={`${itemClass} ${
            mobile ? "admin-mobile-button" : "admin-panel-item"
          }`}
          onClick={handleAdminNavigation}
        >
          <ShieldCheck size={18} />
          <span>Admin Panel</span>
          <ArrowUpRight size={16} />
        </button>
      );
    }

    if (isVendor) {
      return (
        <button
          type="button"
          className={`${itemClass} ${
            mobile ? "vendor-mobile-button" : "vendor-panel-item"
          }`}
          onClick={handleVendorNavigation}
        >
          <LayoutDashboard size={18} />
          <span>Vendor Dashboard</span>
          <ArrowUpRight size={16} />
        </button>
      );
    }

    return (
      <>
        <Link
          to="/profile"
          className={itemClass}
          onClick={closeMenu}
        >
          <User size={18} />
          <span>My Profile</span>
        </Link>

        <Link
          to="/my-rides"
          className={itemClass}
          onClick={closeMenu}
        >
          <Car size={18} />
          <span>My Rides</span>
        </Link>

        <Link
          to="/settings"
          className={itemClass}
          onClick={closeMenu}
        >
          <Settings size={18} />
          <span>Settings</span>
        </Link>
      </>
    );
  };

  return (
    <header className={`navbar ${scrolled ? "is-scrolled" : ""}`}>

      {/* LOGO */}
      <Link
        to="/"
        className="navbar-logo"
        onClick={closeMenu}
      >
        <img
          src="/car.png"
          alt="MANZILL77 Car Service Platform"
          className="navbar-logo-image"
        />
      </Link>

      {/* DESKTOP NAVIGATION */}
      <nav className="navbar-links">
        <Link
          to="/"
          className={isActive("/") && !location.hash ? "active" : ""}
        >
          Home
        </Link>

        {sectionLink("services", "Services")}
        {sectionLink("fleet", "Fleet")}
        {sectionLink("about", "About")}
        {sectionLink("testimonials", "Reviews")}
        {sectionLink("contact", "Contact")}
      </nav>

      {/* DESKTOP ACTIONS */}
      <div className="navbar-actions">
        {!user ? (
          <>
            <Link to="/login" className="navbar-login">
              Log in
            </Link>

            <Link to="/signup" className="navbar-signup">
              Sign up
            </Link>
          </>
        ) : (
          <div className="profile-wrapper" ref={profileRef}>
            <button
              type="button"
              className="profile-button profile-icon-only"
              aria-expanded={profileOpen}
              aria-label="Open profile menu"
              aria-haspopup="true"
              onClick={() => setProfileOpen((open) => !open)}
            >
              <span className="profile-avatar">
                {avatarLetter}
              </span>

              <ChevronDown
                size={15}
                className={profileOpen ? "rotate-icon" : ""}
              />
            </button>

            {profileOpen && (
              <div className="profile-dropdown">
                <div className="profile-header">
                  <div className="profile-avatar large">
                    {avatarLetter}
                  </div>

                  <div className="profile-user-info">
                    <strong>{displayName}</strong>
                    <span>{user.email}</span>

                    <small
                      className={
                        isAdmin
                          ? "admin-role-label"
                          : isVendor
                            ? "vendor-role-label"
                            : "customer-role-label"
                      }
                    >
                      {accountRole}
                    </small>
                  </div>
                </div>

                <div className="profile-divider" />

                {renderAccountLinks(false)}

                <div className="profile-divider" />

                <button
                  type="button"
                  className="profile-item logout-item"
                  onClick={handleLogout}
                >
                  <LogOut size={18} />
                  <span>Logout</span>
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* MOBILE MENU BUTTON */}
      <button
        type="button"
        className="navbar-menu"
        aria-label={menuOpen ? "Close navigation" : "Open navigation"}
        aria-expanded={menuOpen}
        aria-controls="mobile-navigation"
        onClick={() => {
          setMenuOpen((open) => !open);
          setProfileOpen(false);
        }}
      >
        {menuOpen ? <X size={25} /> : <Menu size={25} />}
      </button>

      {/* MOBILE DRAWER */}
      {menuOpen && (
        <>
          <button
            type="button"
            className="mobile-menu-overlay"
            aria-label="Close navigation menu"
            onClick={closeMenu}
          />

          <aside
            id="mobile-navigation"
            className="mobile-menu"
            aria-label="Mobile navigation"
          >
            <div className="mobile-drawer-header">
              <span>Navigation</span>

              <button
                type="button"
                className="mobile-drawer-close"
                aria-label="Close menu"
                onClick={closeMenu}
              >
                <X size={22} />
              </button>
            </div>

            <nav className="mobile-nav-links">
              <Link to="/" onClick={closeMenu}>
                Home
              </Link>

              {sectionLink("services", "Services")}
              {sectionLink("fleet", "Fleet")}
              {sectionLink("about", "About")}
              {sectionLink("testimonials", "Reviews")}
              {sectionLink("contact", "Contact")}
            </nav>

            <div className="mobile-actions">
              {!user ? (
                <>
                  <Link
                    to="/login"
                    onClick={closeMenu}
                    className="navbar-login"
                  >
                    Log in
                  </Link>

                  <Link
                    to="/signup"
                    onClick={closeMenu}
                    className="navbar-signup"
                  >
                    Sign up
                  </Link>
                </>
              ) : (
                <>
                  <div className="mobile-account-info">
                    <span className="profile-avatar">
                      {avatarLetter}
                    </span>

                    <div>
                      <strong>{displayName}</strong>
                      <span>{accountRole}</span>
                    </div>
                  </div>

                  {renderAccountLinks(true)}

                  <button
                    type="button"
                    onClick={handleLogout}
                    className="mobile-menu-item logout-item"
                  >
                    <LogOut size={18} />
                    <span>Logout</span>
                  </button>
                </>
              )}
            </div>
          </aside>
        </>
      )}
    </header>
  );
}

export default Navbar;
