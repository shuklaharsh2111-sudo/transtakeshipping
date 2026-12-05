
import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "../services/api";

export default function ProtectedRoute({ children, allowedRoles }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    const checkAuth = async () => {
      try {
        const data = await api("/auth/me");

        if (active) {
          setUser(data.user);
        }
      } catch (error) {
        if (active) {
          setUser(null);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    checkAuth();

    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading TranStake...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!allowedRoles.includes(user.role)) {
    const routes = {
      admin: "/admin/dashboard",
      telecaller: "/telecaller/dashboard",
      finance: "/finance/dashboard",
      customer_service: "/customer-service/dashboard",
    };

    return (
      <Navigate
        to={routes[user.role] || "/login"}
        replace
      />
    );
  }

  return children;
}
