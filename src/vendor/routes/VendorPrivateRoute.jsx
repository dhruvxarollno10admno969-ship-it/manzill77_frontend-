
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

import "./VendorPrivateRoute.css";

function VendorPrivateRoute() {
  const { user, loading, isAdmin } = useAuth();

  // Wait until Firebase finishes checking authentication.
  if (loading) {
    return (
      <div className="vendor-route-loading">
        <div className="vendor-route-spinner" />
        <p>Checking your account...</p>
      </div>
    );
  }

  // Not logged in: redirect to vendor login.
  if (!user) {
    return <Navigate to="/vendor/login" replace />;
  }

  // Admin accounts should use the Admin Panel.
  if (isAdmin) {
    return <Navigate to="/admin" replace />;
  }

  // Temporary frontend protection.
  // Backend vendor role and account status verification
  // must be implemented before production access.
  return <Outlet />;
}

export default VendorPrivateRoute;
