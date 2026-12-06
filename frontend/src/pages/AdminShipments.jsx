import { useEffect, useState } from "react";
import {
  Ship,
  Plus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  ChevronUp,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { api } from "../services/api";
import "../styles/adminPages.css";

const initialForm = {
  trackingNumber: "",
  customerId: "",
  customerName: "",
  mode: "sea",
  origin: "",
  destination: "",
  cargoDescription: "",
  weight: "",
  status: "booked",
  estimatedDelivery: "",
};

export default function AdminShipments() {
  const [user, setUser] = useState(null);
  const [shipments, setShipments] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [form, setForm] = useState(initialForm);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const loadData = async () => {
    try {
      const [meRes, shipRes, custRes] = await Promise.all([
        api("/auth/me"),
        api("/shipments"),
        api("/customers"),
      ]);
      setUser(meRes.user);
      setShipments(shipRes.shipments || []);
      setCustomers(custRes.customers || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setForm(initialForm);
  };

  const handleEdit = (shipment) => {
    setEditingId(shipment._id);
    setForm({
      trackingNumber: shipment.trackingNumber || "",
      customerId: shipment.customer?._id || "",
      customerName: shipment.customerName || "",
      mode: shipment.mode || "sea",
      origin: shipment.origin || "",
      destination: shipment.destination || "",
      cargoDescription: shipment.cargoDescription || "",
      weight: shipment.weight || "",
      status: shipment.status || "booked",
      estimatedDelivery: shipment.estimatedDelivery
        ? new Date(shipment.estimatedDelivery).toISOString().slice(0, 10)
        : "",
    });
    setShowForm(true);
    setFeedback({ type: "", message: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCustomerSelect = (customerId) => {
    const selected = customers.find((c) => c._id === customerId);
    setForm((prev) => ({
      ...prev,
      customerId,
      customerName: selected ? selected.companyName : prev.customerName,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });

    try {
      setSubmitting(true);
      const endpoint = editingId ? `/shipments/${editingId}` : "/shipments";
      const method = editingId ? "PUT" : "POST";

      const res = await api(endpoint, {
        method,
        body: JSON.stringify(form),
      });

      resetForm();
      setFeedback({ type: "success", message: res.message });

      const shipRes = await api("/shipments");
      setShipments(shipRes.shipments || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const res = await api(`/shipments/${id}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus }),
      });
      setShipments((prev) =>
        prev.map((item) => (item._id === id ? res.shipment : item))
      );
      setFeedback({ type: "success", message: res.message });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await api(`/shipments/${id}`, { method: "DELETE" });
      setShipments((prev) => prev.filter((item) => item._id !== id));
      if (editingId === id) resetForm();
      setFeedback({ type: "success", message: res.message });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  const filteredShipments = shipments.filter((item) => {
    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.trackingNumber?.toLowerCase().includes(q) ||
      item.customerName?.toLowerCase().includes(q) ||
      item.origin?.toLowerCase().includes(q) ||
      item.destination?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading shipments...</p>
      </div>
    );
  }

  return (
    <DashboardLayout user={user}>
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-heading">
            <div className="admin-page-icon">
              <Ship size={23} />
            </div>
            <div>
              <h1>Shipments</h1>
              <p>Create, track, and update cargo shipments across sea, air, and road.</p>
            </div>
          </div>

          <div className="admin-header-actions">
            <button
              className="admin-secondary-btn"
              type="button"
              onClick={loadData}
            >
              <RefreshCw size={16} />
              <span>Refresh</span>
            </button>
            <button
              className="admin-primary-btn"
              type="button"
              onClick={() => {
                if (editingId) resetForm();
                setShowForm((prev) => !prev);
              }}
            >
              {showForm ? <ChevronUp size={18} /> : <Plus size={18} />}
              <span>{showForm ? "Hide Form" : "Create Shipment"}</span>
            </button>
          </div>
        </div>

        {feedback.message && (
          <div className={`admin-alert admin-alert-${feedback.type || "success"}`}>
            <span>{feedback.message}</span>
            <button
              type="button"
              className="admin-alert-close"
              onClick={() => setFeedback({ type: "", message: "" })}
            >
              <X size={16} />
            </button>
          </div>
        )}

        {showForm && (
          <div className="admin-form-card">
            <div className="admin-form-card-header">
              <div>
                <h2>{editingId ? "Edit Shipment" : "Create New Shipment"}</h2>
                <p>Enter booking details, route, transport mode, and delivery timeline.</p>
              </div>
              {editingId && (
                <button
                  type="button"
                  className="admin-secondary-btn"
                  onClick={resetForm}
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <form onSubmit={handleSubmit}>
              <div className="admin-form-grid">
                <div className="admin-form-field">
                  <label>Tracking Number (optional)</label>
                  <input
                    type="text"
                    disabled={Boolean(editingId)}
                    placeholder="Auto-generated if left blank"
                    value={form.trackingNumber}
                    onChange={(e) =>
                      setForm({ ...form, trackingNumber: e.target.value })
                    }
                  />
                </div>

                {customers.length > 0 && (
                  <div className="admin-form-field">
                    <label>Select Customer (optional)</label>
                    <select
                      value={form.customerId}
                      onChange={(e) => handleCustomerSelect(e.target.value)}
                    >
                      <option value="">-- Enter manually --</option>
                      {customers.map((c) => (
                        <option key={c._id} value={c._id}>
                          {c.companyName}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="admin-form-field">
                  <label>Customer / Company Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Global Exports Pvt Ltd"
                    value={form.customerName}
                    onChange={(e) =>
                      setForm({ ...form, customerName: e.target.value })
                    }
                  />
                </div>

                <div className="admin-form-field">
                  <label>Shipping Mode</label>
                  <select
                    value={form.mode}
                    onChange={(e) => setForm({ ...form, mode: e.target.value })}
                  >
                    <option value="sea">Sea Freight</option>
                    <option value="air">Air Freight</option>
                    <option value="road">Road Transport</option>
                  </select>
                </div>

                <div className="admin-form-field">
                  <label>Origin Port / City *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mundra Port"
                    value={form.origin}
                    onChange={(e) => setForm({ ...form, origin: e.target.value })}
                  />
                </div>

                <div className="admin-form-field">
                  <label>Destination Port / City *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rotterdam"
                    value={form.destination}
                    onChange={(e) =>
                      setForm({ ...form, destination: e.target.value })
                    }
                  />
                </div>

                <div className="admin-form-field">
                  <label>Weight / Volume</label>
                  <input
                    type="text"
                    placeholder="e.g. 12,500 kg / 1x 40ft"
                    value={form.weight}
                    onChange={(e) => setForm({ ...form, weight: e.target.value })}
                  />
                </div>

                <div className="admin-form-field">
                  <label>Estimated Delivery</label>
                  <input
                    type="date"
                    value={form.estimatedDelivery}
                    onChange={(e) =>
                      setForm({ ...form, estimatedDelivery: e.target.value })
                    }
                  />
                </div>

                <div className="admin-form-field">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                  >
                    <option value="booked">Booked</option>
                    <option value="in_transit">In Transit</option>
                    <option value="customs_clearance">Customs Clearance</option>
                    <option value="delivered">Delivered</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>

                <div className="admin-form-field full">
                  <label>Cargo Description</label>
                  <textarea
                    placeholder="Describe goods, HS code, or container details"
                    value={form.cargoDescription}
                    onChange={(e) =>
                      setForm({ ...form, cargoDescription: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="admin-form-actions">
                <button
                  type="button"
                  className="admin-secondary-btn"
                  onClick={resetForm}
                >
                  Clear
                </button>
                <button
                  type="submit"
                  className="admin-primary-btn"
                  disabled={submitting}
                >
                  <Plus size={17} />
                  <span>
                    {submitting
                      ? "Saving..."
                      : editingId
                      ? "Update Shipment"
                      : "Create Shipment"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}

        <div className="admin-card">
          <div className="admin-toolbar">
            <div className="admin-toolbar-left">
              <div className="admin-search-box">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Search tracking #, customer, origin or destination..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="admin-filter-select"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="booked">Booked</option>
                <option value="in_transit">In Transit</option>
                <option value="customs_clearance">Customs Clearance</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <span className="admin-count-pill">
              {filteredShipments.length} Shipment
              {filteredShipments.length === 1 ? "" : "s"}
            </span>
          </div>

          {filteredShipments.length > 0 ? (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Tracking #</th>
                    <th>Customer</th>
                    <th>Mode</th>
                    <th>Route</th>
                    <th>Est. Delivery</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredShipments.map((shipment) => (
                    <tr key={shipment._id}>
                      <td>
                        <span className="admin-cell-title">
                          {shipment.trackingNumber}
                        </span>
                        {shipment.weight && (
                          <span className="admin-cell-sub">{shipment.weight}</span>
                        )}
                      </td>
                      <td>
                        <span className="admin-cell-title">
                          {shipment.customerName}
                        </span>
                        {shipment.cargoDescription && (
                          <span className="admin-cell-sub">
                            {shipment.cargoDescription}
                          </span>
                        )}
                      </td>
                      <td>
                        <span className="admin-badge badge-role">
                          {shipment.mode}
                        </span>
                      </td>
                      <td>
                        {shipment.origin} → {shipment.destination}
                      </td>
                      <td>
                        {shipment.estimatedDelivery
                          ? new Date(shipment.estimatedDelivery).toLocaleDateString(
                              "en-IN",
                              {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                              }
                            )
                          : "—"}
                      </td>
                      <td>
                        <select
                          className="admin-inline-select"
                          value={shipment.status}
                          onChange={(e) =>
                            handleStatusChange(shipment._id, e.target.value)
                          }
                        >
                          <option value="booked">Booked</option>
                          <option value="in_transit">In Transit</option>
                          <option value="customs_clearance">Customs Clearance</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-icon-btn"
                            title="Edit shipment"
                            onClick={() => handleEdit(shipment)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn danger"
                            title="Delete shipment"
                            onClick={() => handleDelete(shipment._id)}
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty-box">
              <div className="admin-empty-icon">
                <Ship size={30} />
              </div>
              <h3>No shipments found</h3>
              <p>
                Book your first shipment using the form above.
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
