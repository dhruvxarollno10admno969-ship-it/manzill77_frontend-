import { lazy, Suspense } from "react";
import { Routes, Route, Outlet } from "react-router-dom";

import Navbar from "./components/pages/Navbar";
import Footer from "./components/pages/Footer";
import PrivateRoute from "./PrivateRoute";
import AdminPrivateRoute from "./admin/AdminPrivateRoute";
import PageLoader from "./components/common/PageLoader";
import ScrollToTop from "./components/common/ScrollToTop";

// Home is the landing page, so it ships in the main bundle. Everything else
// is split out and loaded on demand; the admin panel is never downloaded by
// regular customers.
// Service, Fleet and Contact are sections of Home, so they're already loaded.
import Home from "./pages/Home";
import Service from "./components/pages/Service";
import Fleet from "./pages/Fleet";
import Contact from "./pages/Contact";

const Booking = lazy(() => import("./pages/Booking/Booking"));
const Login = lazy(() => import("./pages/Authentication/Login"));
const Signup = lazy(() => import("./pages/Authentication/Signup"));
const CompleteProfile = lazy(() => import("./pages/Authentication/CompleteProfile"));
const Profile = lazy(() => import("./pages/profile"));
const Setting = lazy(() => import("./pages/Setting"));
const MyRides = lazy(() => import("./components/pages/MyRides"));

const AdminLogin = lazy(() => import("./admin/pages/AdminLogin"));
const AdminLayout = lazy(() => import("./admin/layout/AdminLayout"));
const Dashboard = lazy(() => import("./admin/pages/Dashboard"));
const AdminBooking = lazy(() => import("./admin/pages/AdminBooking"));
const AdminCustomers = lazy(() => import("./admin/pages/AdminCustomers"));
const AdminDrivers = lazy(() => import("./admin/pages/AdminDriver"));
const AdminVehicles = lazy(() => import("./admin/pages/AdminVehicles"));
const AdminPricing = lazy(() => import("./admin/pages/AdminPricing"));
const AdminFeedback = lazy(() => import("./admin/pages/AdminFeedback"));
const NotFound = lazy(() => import("./admin/pages/NotFound"));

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

function AdminShell() {
  return (
    <AdminLayout>
      <Suspense fallback={<PageLoader />}>
        <Outlet />
      </Suspense>
    </AdminLayout>
  );
}

function App() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Customer website */}
          <Route element={<CustomerLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/services" element={<Service />} />
            <Route path="/fleet" element={<Fleet />} />
            <Route path="/contact" element={<Contact />} />

            <Route element={<PrivateRoute />}>
              <Route path="/complete-profile" element={<CompleteProfile />} />
              <Route path="/booking" element={<Booking />} />
              <Route path="/my-rides" element={<MyRides />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/settings" element={<Setting />} />
            </Route>
          </Route>

          {/* Admin panel */}
          <Route path="/admin/login" element={<AdminLogin />} />

          <Route element={<AdminPrivateRoute />}>
            <Route element={<AdminShell />}>
              <Route path="/admin" element={<Dashboard />} />
              <Route path="/admin/bookings" element={<AdminBooking />} />
              <Route path="/admin/customers" element={<AdminCustomers />} />
              <Route path="/admin/drivers" element={<AdminDrivers />} />
              <Route path="/admin/vehicles" element={<AdminVehicles />} />
              <Route path="/admin/pricing" element={<AdminPricing />} />
              <Route path="/admin/contact-enquiries" element={<AdminFeedback />} />
            </Route>
          </Route>

          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;
