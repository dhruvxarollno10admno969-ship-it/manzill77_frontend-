import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import PageLoader from "../components/common/PageLoader";

function AdminPrivateRoute() {
  const { user, isAdmin, loading } = useAuth();

  if (loading) return <PageLoader label="Checking admin access..." />;

  if (!user || !isAdmin) return <Navigate to="/admin/login" replace />;

  return <Outlet />;
}

export default AdminPrivateRoute;
