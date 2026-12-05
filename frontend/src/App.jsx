import { useEffect, useState } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import ProtectedRoute from "./components/ProtectedRoute";
import { api } from "./services/api";
const panels = [
  { path: "/admin/dashboard", role: "admin" },
  { path: "/telecaller/dashboard", role: "telecaller" },
  { path: "/finance/dashboard", role: "finance" },
  { path: "/customer-service/dashboard", role: "customer_service" },
];
function DashboardWrapper({ role }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    api("/auth/me")
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader" />
        <p>Loading dashboard...</p>
      </div>
    );
  }
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  if (user.role !== role) {
    const routes = {
      admin: "/admin/dashboard",
      telecaller: "/telecaller/dashboard",
      finance: "/finance/dashboard",
      customer_service: "/customer-service/dashboard",
    };
    return <Navigate to={routes[user.role] || "/login"} replace />;
  }
  return <Dashboard user={user} />;
}
function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<Login />} />
        {panels.map((panel) => (
          <Route
            key={panel.path}
            path={panel.path}
            element={
              <ProtectedRoute allowedRoles={[panel.role]}>
                <DashboardWrapper role={panel.role} />
              </ProtectedRoute>
            }
          />
        ))}
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
export default App;
