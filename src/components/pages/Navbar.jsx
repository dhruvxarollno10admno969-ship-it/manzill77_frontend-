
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

function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const { user, isAdmin } = useAuth();

  const location = useLocation();
  const navigate = useNavigate();

  // Close menus when the route changes (state update during render is the
  // React-recommended way to reset state on a prop change).
  const [lastPath, setLastPath] = useState(location.pathname);
  if (lastPath !== location.pathname) {
    setLastPath(location.pathname);
    setMenuOpen(false);
    setProfileOpen(false);
  }

  // Close the profile dropdown on outside click or Escape.
  const profileRef = useRef(null);
  useEffect(() => {
    if (!profileOpen) return undefined;

    const onPointerDown = (event) => {
      if (!profileRef.current?.contains(event.target)) setProfileOpen(false);
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") setProfileOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [profileOpen]);

  // Shadow/compact navbar once the page is scrolled.
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Menu helpers
  const closeMenu = () => {
    setMenuOpen(false);
    setProfileOpen(false);
  };

  const isActive = (path) => location.pathname === path;

  // Section navigation
  const handleSectionClick = (event, sectionId) => {
    event.preventDefault();
    closeMenu();

    const hash = `#${sectionId}`;

    if (location.pathname === "/") {
      if (location.hash !== hash) {
        navigate({ pathname: "/", hash });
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

  // Scroll to homepage section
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

  // Close drawer with Escape and prevent background scrolling
  useEffect(() => {
    if (!menuOpen) return;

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

  // Logout
  const handleLogout = async () => {
    try {
      await signOut(auth);
      closeMenu();
      navigate("/");
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  // Admin navigation
  const handleAdminNavigation = () => {
    closeMenu();
    navigate("/admin");
  };

  // Profile details
  const avatarLetter =
    user?.displayName?.charAt(0).toUpperCase() ||
    user?.email?.charAt(0).toUpperCase() ||
    "U";

  const displayName =
    user?.displayName ||
    user?.email?.split("@")[0] ||
    "User";

  // Homepage section link (a plain render helper, not a component, so the
  // links aren't remounted on every render).
  const sectionLink = (section, label) => (
    <a
      key={section}
      href={`/#${section}`}
      className={
        location.pathname === "/" && location.hash === `#${section}`
          ? "active"
          : ""
      }
      onClick={(event) => handleSectionClick(event, section)}
    >
      {label}
    </a>
  );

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
          alt="MANZILL 777 Car Service Platform"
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
              className="profile-button"
              aria-expanded={profileOpen}
              aria-label="Open profile menu"
              onClick={() => setProfileOpen((open) => !open)}
            >
              <span className="profile-avatar">
                {avatarLetter}
              </span>

              <span className="profile-name">
                {displayName}
              </span>

              <ChevronDown
                size={16}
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

                    {isAdmin && (
                      <small className="admin-role-label">
                        Administrator
                      </small>
                    )}
                  </div>
                </div>

                <div className="profile-divider" />

                {isAdmin ? (
                  <button
                    type="button"
                    className="profile-item admin-panel-item"
                    onClick={handleAdminNavigation}
                  >
                    <ShieldCheck size={18} />
                    <span>Admin Panel</span>
                    <ArrowUpRight
                      size={16}
                      className="admin-panel-arrow"
                    />
                  </button>
                ) : (
                  <>
                    <Link
                      to="/profile"
                      className="profile-item"
                      onClick={closeMenu}
                    >
                      <User size={18} />
                      <span>My Profile</span>
                    </Link>

                    <Link
                      to="/my-rides"
                      className="profile-item"
                      onClick={closeMenu}
                    >
                      <Car size={18} />
                      <span>My Rides</span>
                    </Link>

                    <Link
                      to="/settings"
                      className="profile-item"
                      onClick={closeMenu}
                    >
                      <Settings size={18} />
                      <span>Settings</span>
                    </Link>
                  </>
                )}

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

      {/* MOBILE DRAWER OVERLAY */}
      {menuOpen && (
        <>
          <button
            type="button"
            className="mobile-menu-overlay"
            aria-label="Close navigation menu"
            onClick={closeMenu}
          />

          {/* MOBILE SIDE DRAWER */}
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
                      <span>
                        {isAdmin ? "Administrator" : user.email}
                      </span>
                    </div>
                  </div>

                  {isAdmin ? (
                    <button
                      type="button"
                      className="mobile-menu-item admin-mobile-button"
                      onClick={handleAdminNavigation}
                    >
                      <ShieldCheck size={18} />
                      <span>Admin Panel</span>
                      <ArrowUpRight size={16} />
                    </button>
                  ) : (
                    <>
                      <Link
                        to="/profile"
                        onClick={closeMenu}
                        className="mobile-menu-item"
                      >
                        <User size={18} />
                        <span>My Profile</span>
                      </Link>

                      <Link
                        to="/my-rides"
                        onClick={closeMenu}
                        className="mobile-menu-item"
                      >
                        <Car size={18} />
                        <span>My Rides</span>
                      </Link>

                      <Link
                        to="/settings"
                        onClick={closeMenu}
                        className="mobile-menu-item"
                      >
                        <Settings size={18} />
                        <span>Settings</span>
                      </Link>
                    </>
                  )}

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
