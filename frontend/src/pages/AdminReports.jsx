import { useEffect, useState } from "react";
import { Wallet, RefreshCw, Printer } from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { api } from "../services/api";
import "../styles/adminPages.css";

function BreakdownPanel({ title, subtitle, data, total }) {
  const entries = Object.entries(data || {});

  return (
    <div className="report-panel">
      <h3>{title}</h3>
      <p>{subtitle}</p>

      {entries.length > 0 ? (
        <div className="report-breakdown-list">
          {entries.map(([key, count]) => {
            const pct = total > 0 ? Math.round((count / total) * 100) : 0;
            return (
              <div className="report-bar-row" key={key}>
                <div className="report-bar-label">
                  <span>{key.replace(/_/g, " ")}</span>
                  <span>
                    {count} ({pct}%)
                  </span>
                </div>
                <div className="report-bar-track">
                  <div
                    className="report-bar-fill"
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="admin-empty-box" style={{ minHeight: "140px" }}>
          <p>No records available yet.</p>
        </div>
      )}
    </div>
  );
}

export default function AdminReports() {
  const [user, setUser] = useState(null);
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadReports = async () => {
    try {
      setError("");
      const [meRes, repRes] = await Promise.all([
        api("/auth/me"),
        api("/dashboard/reports"),
      ]);
      setUser(meRes.user);
      setReports(repRes.reports);
    } catch (err) {
      setError(err.message || "Unable to load reports");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, []);

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading reports...</p>
      </div>
    );
  }

  const summary = reports?.summary || {
    totalEmployees: 0,
    activeEmployees: 0,
    totalCustomers: 0,
    activeCustomers: 0,
    totalEnquiries: 0,
    convertedEnquiries: 0,
    totalShipments: 0,
    deliveredShipments: 0,
  };

  return (
    <DashboardLayout user={user}>
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-heading">
            <div className="admin-page-icon">
              <Wallet size={23} />
            </div>
            <div>
              <h1>Reports</h1>
              <p>Operational summary across employees, customers, enquiries, and shipments.</p>
            </div>
          </div>

          <div className="admin-header-actions">
            <button
              className="admin-secondary-btn"
              type="button"
              onClick={loadReports}
            >
              <RefreshCw size={16} />
              <span>Refresh</span>
            </button>
            <button
              className="admin-primary-btn"
              type="button"
              onClick={() => window.print()}
            >
              <Printer size={17} />
              <span>Print Report</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="admin-alert admin-alert-error">
            <span>{error}</span>
          </div>
        )}

        <div className="reports-stats-grid">
          <div className="report-stat-card">
            <span className="report-stat-label">Total Employees</span>
            <div className="report-stat-value">{summary.totalEmployees}</div>
            <span className="report-stat-sub">
              {summary.activeEmployees} active accounts
            </span>
          </div>

          <div className="report-stat-card">
            <span className="report-stat-label">Total Customers</span>
            <div className="report-stat-value">{summary.totalCustomers}</div>
            <span className="report-stat-sub">
              {summary.activeCustomers} active clients
            </span>
          </div>

          <div className="report-stat-card">
            <span className="report-stat-label">Total Enquiries</span>
            <div className="report-stat-value">{summary.totalEnquiries}</div>
            <span className="report-stat-sub">
              {summary.convertedEnquiries} converted leads
            </span>
          </div>

          <div className="report-stat-card">
            <span className="report-stat-label">Total Shipments</span>
            <div className="report-stat-value">{summary.totalShipments}</div>
            <span className="report-stat-sub">
              {summary.deliveredShipments} delivered
            </span>
          </div>
        </div>

        <div className="reports-grid">
          <BreakdownPanel
            title="Shipments by Status"
            subtitle="Distribution of current shipment stages"
            data={reports?.shipmentsByStatus}
            total={summary.totalShipments}
          />

          <BreakdownPanel
            title="Shipments by Mode"
            subtitle="Sea, Air, and Road transport split"
            data={reports?.shipmentsByMode}
            total={summary.totalShipments}
          />

          <BreakdownPanel
            title="Enquiries by Status"
            subtitle="Lead conversion and quote pipeline"
            data={reports?.enquiriesByStatus}
            total={summary.totalEnquiries}
          />

          <BreakdownPanel
            title="Employees by Role"
            subtitle="Workforce breakdown across departments"
            data={reports?.employeesByRole}
            total={summary.totalEmployees}
          />
        </div>
      </div>
    </DashboardLayout>
  );
}
