import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import PageLoader from "./components/common/PageLoader";

function PrivateRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <PageLoader label="Checking your account..." />;

  // Remember where the user was going (and any booking state) so login can
  // send them back.
  return user ? (
    <Outlet />
  ) : (
    <Navigate
      to="/login"
      replace
      state={{ from: location.pathname + location.search, fromState: location.state }}
    />
  );
}

export default PrivateRoute;
