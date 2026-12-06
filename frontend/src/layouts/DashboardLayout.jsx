
import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  Phone,
  Wallet,
  Headset,
  Settings,
  LogOut,
  Menu,
  X,
  Ship,
  Briefcase,
  FileText,
  Clock3,
  CheckCircle2,
  Link2,
  ChevronRight
} from "lucide-react";
import { api } from "../services/api";
import '../styles/dashboardlayout.css';

const menuItems = {
  admin: [
    { label: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
    { label: "Employees", path: "/admin/employees", icon: Users },
    { label: "Agents", path: "/admin/agents", icon: Briefcase },
    { label: "Customers", path: "/admin/customers", icon: UserPlus },
    { label: "Enquiries", path: "/admin/enquiries", icon: Phone },
    { label: "Shipments", path: "/admin/shipments", icon: Ship },
    { label: "Reports", path: "/admin/reports", icon: Wallet }
  ],
  telecaller: [
    { label: "Dashboard", path: "/telecaller/dashboard", icon: LayoutDashboard },
    { label: "Client Form", path: "/telecaller/client-form", icon: FileText },
    { label: "Client Records", path: "/telecaller/clients", icon: Users },
    { label: "Awaiting Client", path: "/telecaller/clients?status=awaiting_client", icon: Link2 },
    { label: "Pending", path: "/telecaller/clients?status=pending", icon: Clock3 },
    { label: "Deal Closed", path: "/telecaller/clients?status=sent_to_accounts", icon: CheckCircle2 }
  ],
  finance: [
    { label: "Dashboard", path: "/finance/dashboard", icon: LayoutDashboard },
    { label: "Invoices", path: "/finance/invoices", icon: Wallet },
    { label: "Payments", path: "/finance/payments", icon: Wallet },
    { label: "Expenses", path: "/finance/expenses", icon: Settings }
  ],
  customer_service: [
    { label: "Dashboard", path: "/customer-service/dashboard", icon: LayoutDashboard },
    { label: "Customers", path: "/customer-service/customers", icon: Users },
    { label: "Shipments", path: "/customer-service/shipments", icon: Ship },
    { label: "Support", path: "/customer-service/support", icon: Headset }
  ]
};

const roleNames = {
  admin: "Administrator",
  telecaller: "Telecaller",
  finance: "Finance",
  customer_service: "Customer Service"
};

export default function DashboardLayout({ children, user }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const currentPathWithQuery = `${location.pathname}${location.search}`;

  const role = user?.role || "admin";
  const items = menuItems[role] || menuItems.admin;

  const handleLogout = async () => {
    try {
      await api("/auth/logout", { method: "POST" });
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      navigate("/login", { replace: true });
    }
  };

  return (
    <div className="app-layout">
      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-brand">
          <div className="brand-mark">T</div>
          <div className="brand-copy">
            <strong>TRANSTAKE</strong>
            <span>SHIPPING SOLUTIONS</span>
          </div>
          <button
            className="sidebar-close"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu"
          >
            <X size={20} />
          </button>
        </div>

        <div className="sidebar-section-label">WORKSPACE</div>

        <nav className="sidebar-nav">
          {items.map((item) => {
            const Icon = item.icon;
            const hasQuerySiblings =
              !item.path.includes("?") &&
              items.some((other) => other.path.startsWith(`${item.path}?`));

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end
                className={({ isActive }) => {
                  const active = item.path.includes("?")
                    ? currentPathWithQuery === item.path
                    : hasQuerySiblings && location.search
                    ? false
                    : isActive;
                  return `sidebar-link ${active ? "active" : ""}`;
                }}
                onClick={() => setSidebarOpen(false)}
              >
                <Icon size={19} />
                <span>{item.label}</span>
                <ChevronRight className="sidebar-chevron" size={15} />
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-user">
            <div className="user-avatar">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <div className="user-details">
              <strong>{user?.name || "User"}</strong>
              <span>{roleNames[role] || role}</span>
            </div>
          </div>

          <button className="logout-button" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <button
            className="mobile-menu-button"
            onClick={() => setSidebarOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={22} />
          </button>

          <div className="topbar-title">
            <span>TRANSTAKE SHIPPING SOLUTIONS</span>
            <small>Management Workspace</small>
          </div>

          <div className="topbar-user">
            <div className="user-avatar small">
              {user?.name?.charAt(0)?.toUpperCase() || "U"}
            </div>
            <span>{user?.name || "User"}</span>
          </div>
        </header>

        <div className="page-content">
          {children}
        </div>
      </main>
    </div>
  );
}
