
import { useEffect, useState } from "react";
import {
  Package,
  Users,
  FileText,
  Wallet,
  TrendingUp,
  Clock3,
  ArrowUpRight,
  Activity
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { api } from "../services/api";
import "../styles/dashboard.css";

const roleContent = {
  admin: {
    title: "Admin Dashboard",
    subtitle: "Here's an overview of your business operations.",
    cards: [
      { title: "Total Employees", value: "—", icon: Users },
      { title: "Total Customers", value: "—", icon: Users },
      { title: "Active Shipments", value: "—", icon: Package },
      { title: "Pending Enquiries", value: "—", icon: FileText }
    ]
  },
  telecaller: {
    title: "Telecaller Dashboard",
    subtitle: "Manage enquiries, leads and customer follow-ups.",
    cards: [
      { title: "Total Enquiries", value: "—", icon: FileText },
      { title: "Follow-ups", value: "—", icon: Clock3 },
      { title: "Converted Customers", value: "—", icon: Users },
      { title: "Pending Leads", value: "—", icon: TrendingUp }
    ]
  },
  finance: {
    title: "Finance Dashboard",
    subtitle: "Monitor invoices, payments and financial activity.",
    cards: [
      { title: "Total Invoices", value: "—", icon: FileText },
      { title: "Received Payments", value: "—", icon: Wallet },
      { title: "Pending Payments", value: "—", icon: Clock3 },
      { title: "Total Expenses", value: "—", icon: TrendingUp }
    ]
  },
  customer_service: {
    title: "Customer Service Dashboard",
    subtitle: "Stay updated with customers and shipment queries.",
    cards: [
      { title: "Total Customers", value: "—", icon: Users },
      { title: "Active Shipments", value: "—", icon: Package },
      { title: "Open Queries", value: "—", icon: Activity },
      { title: "Pending Updates", value: "—", icon: Clock3 }
    ]
  }
};

export default function Dashboard() {
  const [user, setUser] = useState(null);
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    Promise.all([
      api("/auth/me"),
      api("/dashboard/overview").catch(() => null),
    ])
      .then(([meData, overviewData]) => {
        if (!active) return;
        setUser(meData.user);
        if (overviewData) setOverview(overviewData);
      })
      .catch((error) => {
        console.error("Unable to load user:", error);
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
        <div className="loader"></div>
        <p>Loading dashboard...</p>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  const baseContent = roleContent[user.role] || roleContent.admin;
  const stats = overview?.stats;
  const recentActivity = overview?.recentActivity || [];

  const cards =
    user.role === "admin" && stats
      ? [
          { title: "Total Employees", value: stats.totalEmployees, icon: Users },
          { title: "Total Customers", value: stats.totalCustomers, icon: Users },
          { title: "Active Shipments", value: stats.activeShipments, icon: Package },
          { title: "Pending Enquiries", value: stats.pendingEnquiries, icon: FileText },
        ]
      : baseContent.cards;

  const content = { ...baseContent, cards };

  return (
    <DashboardLayout user={user}>
      <div className="dashboard-page">
        <div className="dashboard-heading">
          <div>
            <span className="dashboard-eyebrow">OVERVIEW</span>
            <h1>{content.title}</h1>
            <p>{content.subtitle}</p>
          </div>

          <div className="dashboard-date">
            <Clock3 size={16} />
            {new Date().toLocaleDateString("en-IN", {
              day: "2-digit",
              month: "short",
              year: "numeric"
            })}
          </div>
        </div>

        <div className="welcome-banner">
          <div className="welcome-content">
            <span>WELCOME BACK</span>
            <h2>Hello, {user.name}!</h2>
            <p>
              Welcome to your TranStake workspace.
              Manage your daily operations from one place.
            </p>
          </div>

          <div className="welcome-icon">
            <Package size={55} />
          </div>
        </div>

        <div className="dashboard-section-heading">
          <div>
            <h2>Business Overview</h2>
            <p>Your workspace at a glance</p>
          </div>
          <span className="overview-label">
            <Activity size={15} />
            Live overview
          </span>
        </div>

        <div className="dashboard-stats">
          {content.cards.map((card) => {
            const Icon = card.icon;

            return (
              <div className="stat-card" key={card.title}>
                <div className="stat-card-top">
                  <div className="stat-icon">
                    <Icon size={21} />
                  </div>
                  <ArrowUpRight size={17} className="stat-arrow" />
                </div>

                <div className="stat-value">{card.value}</div>
                <div className="stat-title">{card.title}</div>
                <div className="stat-caption">
                  {card.value === "—"
                    ? "Data will appear when records are added"
                    : "Updated live from workspace records"}
                </div>
              </div>
            );
          })}
        </div>

        <div className="dashboard-bottom-grid">
          <div className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h3>Recent Activity</h3>
                <p>Latest updates from your workspace</p>
              </div>
              <Activity size={20} />
            </div>

            {recentActivity.length > 0 ? (
              <div className="recent-activity-list">
                {recentActivity.map((item) => (
                  <div className="activity-item" key={item.id}>
                    <div className="activity-left">
                      <span className="activity-badge">{item.type}</span>
                      <div className="activity-info">
                        <strong>{item.title}</strong>
                        <span>{item.meta}</span>
                      </div>
                    </div>
                    <span className="activity-time">
                      {new Date(item.createdAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                      })}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty-state">
                <div className="empty-state-icon">
                  <Activity size={25} />
                </div>
                <strong>No activity yet</strong>
                <p>
                  Recent updates and activities will appear here.
                </p>
              </div>
            )}
          </div>

          <div className="dashboard-panel quick-panel">
            <div className="panel-heading">
              <div>
                <h3>Workspace Information</h3>
                <p>Your account details</p>
              </div>
              <Users size={20} />
            </div>

            <div className="workspace-details">
              <div>
                <span>Account Name</span>
                <strong>{user.name}</strong>
              </div>
              <div>
                <span>Email Address</span>
                <strong>{user.email || "Not available"}</strong>
              </div>
              <div>
                <span>Account Role</span>
                <strong>
                  {user.role.replace("_", " ").toUpperCase()}
                </strong>
              </div>
              <div>
                <span>Account Status</span>
                <strong className="account-status">
                  {user.status || "Active"}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
