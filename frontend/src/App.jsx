
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import AdminEmployees from "./pages/AdminEmployees";
import AdminAgents from "./pages/AdminAgents";
import AdminCustomers from "./pages/AdminCustomers";
import AdminEnquiries from "./pages/AdminEnquiries";
import AdminShipments from "./pages/AdminShipments";
import AdminReports from "./pages/AdminReports";
import TelecallerClientForm from "./pages/TelecallerClientForm";
import TelecallerClients from "./pages/TelecallerClients";
import PublicClientRequirementForm from "./pages/PublicClientRequirementForm";
import ProtectedRoute from "./components/ProtectedRoute";

const dashboardRoutes = [
  { path: "/admin/dashboard", role: "admin" },
  { path: "/telecaller/dashboard", role: "telecaller" },
  { path: "/finance/dashboard", role: "finance" },
  {
    path: "/customer-service/dashboard",
    role: "customer_service"
  }
];

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/"
          element={<Navigate to="/login" replace />}
        />

        <Route path="/login" element={<Login />} />
        <Route
          path="/client-requirements/:token"
          element={<PublicClientRequirementForm />}
        />

        {dashboardRoutes.map((item) => (
          <Route
            key={item.path}
            path={item.path}
            element={
              <ProtectedRoute allowedRoles={[item.role]}>
                <Dashboard />
              </ProtectedRoute>
            }
          />
        ))}

        <Route
          path="/admin/employees"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminEmployees />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/agents"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminAgents />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/customers"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminCustomers />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/enquiries"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminEnquiries />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/shipments"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminShipments />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin/reports"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminReports />
            </ProtectedRoute>
          }
        />

        <Route
          path="/telecaller/client-form"
          element={
            <ProtectedRoute allowedRoles={["telecaller"]}>
              <TelecallerClientForm />
            </ProtectedRoute>
          }
        />

        <Route
          path="/telecaller/clients"
          element={
            <ProtectedRoute allowedRoles={["telecaller"]}>
              <TelecallerClients />
            </ProtectedRoute>
          }
        />

        <Route
          path="/telecaller/enquiries"
          element={<Navigate to="/telecaller/client-form" replace />}
        />

        <Route
          path="/telecaller/customers"
          element={<Navigate to="/telecaller/clients" replace />}
        />

        <Route
          path="*"
          element={<Navigate to="/login" replace />}
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
