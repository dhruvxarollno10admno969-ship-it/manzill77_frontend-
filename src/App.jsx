
import { lazy, Suspense } from "react";
import { Routes, Route, Outlet } from "react-router-dom";

import Navbar from "./components/pages/Navbar";
import Footer from "./components/pages/Footer";
import PrivateRoute from "./PrivateRoute";
import AdminPrivateRoute from "./admin/AdminPrivateRoute";

import PageLoader from "./components/common/PageLoader";
import ScrollToTop from "./components/common/ScrollToTop";

import Home from "./pages/Home";
import Service from "./components/pages/Service";
import Fleet from "./pages/Fleet";
import Contact from "./pages/Contact";

// ==========================================
// CUSTOMER PAGES
// ==========================================

const Booking = lazy(() => import("./pages/Booking/Booking"));

const FleetSelection = lazy(
  () => import("./pages/Booking/FleetSelection")
);

const Login = lazy(
  () => import("./pages/Authentication/Login")
);

const Signup = lazy(
  () => import("./pages/Authentication/Signup")
);

const CompleteProfile = lazy(
  () => import("./pages/Authentication/CompleteProfile")
);

const Profile = lazy(
  () => import("./pages/profile")
);

const Setting = lazy(
  () => import("./pages/Setting")
);

const MyRides = lazy(
  () => import("./components/pages/MyRides")
);

// ==========================================
// VENDOR PAGES
// ==========================================

const VendorLogin = lazy(
  () => import("./vendor/pages/Login/Login")
);

const VendorDashboard = lazy(
  () => import("./vendor/pages/Dashboard/VendorDashboard")
);

const VendorBookings = lazy(
  () => import("./vendor/pages/Bookings/VendorBookings")
);

const VendorLayout = lazy(
  () => import("./vendor/components/layout/VendorLayout")
);

const VendorPrivateRoute = lazy(
  () => import("./vendor/routes/VendorPrivateRoute")
);

// ==========================================
// ADMIN PAGES
// ==========================================

const AdminLogin = lazy(
  () => import("./admin/pages/AdminLogin")
);

const AdminLayout = lazy(
  () => import("./admin/layout/AdminLayout")
);

const Dashboard = lazy(
  () => import("./admin/pages/Dashboard")
);

const AdminBooking = lazy(
  () => import("./admin/pages/AdminBooking")
);

const AdminCustomers = lazy(
  () => import("./admin/pages/AdminCustomers")
);

const AdminDrivers = lazy(
  () => import("./admin/pages/AdminDriver")
);

const AdminVehicles = lazy(
  () => import("./admin/pages/AdminVehicles")
);

const AdminPricing = lazy(
  () => import("./admin/pages/AdminPricing")
);

const AdminFeedback = lazy(
  () => import("./admin/pages/AdminFeedback")
);

const AdminVendors = lazy(
  () => import("./admin/pages/AdminVendor")
);

const NotFound = lazy(
  () => import("./admin/pages/NotFound")
);

// ==========================================
// CUSTOMER LAYOUT
// ==========================================

function CustomerLayout() {
  return (
    <>
      <Navbar />

      <main id="main-content">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>

      <Footer />
    </>
  );
}

// ==========================================
// ADMIN LAYOUT
// ==========================================

function AdminShell() {
  return (
    <AdminLayout>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </AdminLayout>
  );
}

// ==========================================
// VENDOR LAYOUT
// ==========================================

function VendorShell() {
  return (
    <VendorLayout>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </VendorLayout>
  );
}

// ==========================================
// MAIN APP
// ==========================================

function App() {
  return (
    <>
      <ScrollToTop />

      <Suspense fallback={<PageLoader />}>
        <Routes>

          {/* =====================================
              CUSTOMER WEBSITE
          ====================================== */}

          <Route element={<CustomerLayout />}>
            <Route
              path="/"
              element={<Home />}
            />

            <Route
              path="/login"
              element={<Login />}
            />

            <Route
              path="/signup"
              element={<Signup />}
            />

            <Route
              path="/services"
              element={<Service />}
            />

            <Route
              path="/fleet"
              element={<Fleet />}
            />

            <Route
              path="/contact"
              element={<Contact />}
            />

            <Route element={<PrivateRoute />}>
              <Route
                path="/complete-profile"
                element={<CompleteProfile />}
              />

              <Route
                path="/booking/fleet"
                element={<FleetSelection />}
              />

              <Route
                path="/booking"
                element={<Booking />}
              />

              <Route
                path="/my-rides"
                element={<MyRides />}
              />

              <Route
                path="/profile"
                element={<Profile />}
              />

              <Route
                path="/settings"
                element={<Setting />}
              />
            </Route>
          </Route>

          {/* =====================================
              VENDOR PORTAL
          ====================================== */}

          <Route
            path="/vendor/login"
            element={<VendorLogin />}
          />

          <Route element={<VendorPrivateRoute />}>
            <Route element={<VendorShell />}>

              <Route
                path="/vendor/dashboard"
                element={<VendorDashboard />}
              />

              {/* VENDOR BOOKINGS */}
              <Route
                path="/vendor/bookings"
                element={<VendorBookings />}
              />

            </Route>
          </Route>

          {/* =====================================
              ADMIN PANEL
          ====================================== */}

          <Route
            path="/admin/login"
            element={<AdminLogin />}
          />

          <Route element={<AdminPrivateRoute />}>
            <Route element={<AdminShell />}>

              <Route
                path="/admin"
                element={<Dashboard />}
              />

              <Route
                path="/admin/bookings"
                element={<AdminBooking />}
              />

              <Route
                path="/admin/customers"
                element={<AdminCustomers />}
              />

              <Route
                path="/admin/drivers"
                element={<AdminDrivers />}
              />

              <Route
                path="/admin/vehicles"
                element={<AdminVehicles />}
              />

              <Route
                path="/admin/pricing"
                element={<AdminPricing />}
              />

              <Route
                path="/admin/contact-enquiries"
                element={<AdminFeedback />}
              />

              <Route
                path="/admin/vendors"
                element={<AdminVendors />}
              />

            </Route>
          </Route>

          {/* =====================================
              404 PAGE
          ====================================== */}

          <Route
            path="*"
            element={<NotFound />}
          />

        </Routes>
      </Suspense>
    </>
  );
}

export default App;
