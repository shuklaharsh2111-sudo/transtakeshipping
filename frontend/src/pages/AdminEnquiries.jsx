import { useEffect, useState } from "react";
import {
  Phone,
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
import { validateEnquiryForm } from "../utils/validators";
import "../styles/adminPages.css";

const serviceLabels = {
  freight_forwarding: "Freight Forwarding",
  customs_clearing: "Customs Clearing",
  air_freight: "Air Freight",
  sea_freight: "Sea Freight",
  warehousing: "Warehousing",
};

const initialForm = {
  customerName: "",
  companyName: "",
  email: "",
  phone: "",
  serviceType: "freight_forwarding",
  origin: "",
  destination: "",
  cargoDetails: "",
  status: "pending",
  notes: "",
};

export default function AdminEnquiries() {
  const [user, setUser] = useState(null);
  const [enquiries, setEnquiries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const loadData = async () => {
    try {
      const [meRes, enqRes] = await Promise.all([
        api("/auth/me"),
        api("/enquiries"),
      ]);
      setUser(meRes.user);
      setEnquiries(enqRes.enquiries || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(initialForm);
    setErrors({});
  };

  const handleEdit = (enquiry) => {
    setEditingId(enquiry._id);
    setForm({
      customerName: enquiry.customerName || "",
      companyName: enquiry.companyName || "",
      email: enquiry.email || "",
      phone: enquiry.phone || "",
      serviceType: enquiry.serviceType || "freight_forwarding",
      origin: enquiry.origin || "",
      destination: enquiry.destination || "",
      cargoDetails: enquiry.cargoDetails || "",
      status: enquiry.status || "pending",
      notes: enquiry.notes || "",
    });
    setErrors({});
    setShowForm(true);
    setFeedback({ type: "", message: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });

    const validationErrors = validateEnquiryForm(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFeedback({
        type: "error",
        message: "Please fix the highlighted errors before saving.",
      });
      return;
    }

    try {
      setSubmitting(true);
      const endpoint = editingId ? `/enquiries/${editingId}` : "/enquiries";
      const method = editingId ? "PUT" : "POST";

      const res = await api(endpoint, {
        method,
        body: JSON.stringify(form),
      });

      resetForm();
      setFeedback({ type: "success", message: res.message });

      const enqRes = await api("/enquiries");
      setEnquiries(enqRes.enquiries || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      const res = await api(`/enquiries/${id}`, {
        method: "PUT",
        body: JSON.stringify({ status: newStatus }),
      });
      setEnquiries((prev) =>
        prev.map((item) => (item._id === id ? res.enquiry : item))
      );
      setFeedback({ type: "success", message: res.message });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await api(`/enquiries/${id}`, { method: "DELETE" });
      setEnquiries((prev) => prev.filter((item) => item._id !== id));
      if (editingId === id) resetForm();
      setFeedback({ type: "success", message: res.message });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  const filteredEnquiries = enquiries.filter((item) => {
    const matchesStatus = statusFilter === "all" || item.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item.customerName?.toLowerCase().includes(q) ||
      item.companyName?.toLowerCase().includes(q) ||
      item.phone?.toLowerCase().includes(q) ||
      item.origin?.toLowerCase().includes(q) ||
      item.destination?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading enquiries...</p>
      </div>
    );
  }

  return (
    <DashboardLayout user={user}>
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-heading">
            <div className="admin-page-icon">
              <Phone size={23} />
            </div>
            <div>
              <h1>Enquiries</h1>
              <p>Track freight quotes, customs clearing leads, and follow-ups.</p>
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
              <span>{showForm ? "Hide Form" : "New Enquiry"}</span>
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
                <h2>{editingId ? "Edit Enquiry" : "Add New Enquiry"}</h2>
                <p>Record client shipping requirement, route, and service details.</p>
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

            <form onSubmit={handleSubmit} noValidate>
              <div className="admin-form-grid">
                <div className="admin-form-field">
                  <label>Customer Name *</label>
                  <input
                    type="text"
                    className={errors.customerName ? "input-error" : ""}
                    placeholder="e.g. Suresh Patel"
                    value={form.customerName}
                    onChange={(e) => updateField("customerName", e.target.value)}
                  />
                  {errors.customerName && (
                    <span className="admin-field-error">{errors.customerName}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Company Name</label>
                  <input
                    type="text"
                    placeholder="e.g. Patel Traders"
                    value={form.companyName}
                    onChange={(e) => updateField("companyName", e.target.value)}
                  />
                </div>

                <div className="admin-form-field">
                  <label>Phone Number *</label>
                  <input
                    type="text"
                    className={errors.phone ? "input-error" : ""}
                    placeholder="e.g. 9876543210"
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                  />
                  {errors.phone && (
                    <span className="admin-field-error">{errors.phone}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Email Address</label>
                  <input
                    type="email"
                    className={errors.email ? "input-error" : ""}
                    placeholder="client@company.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                  />
                  {errors.email && (
                    <span className="admin-field-error">{errors.email}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Service Type</label>
                  <select
                    value={form.serviceType}
                    onChange={(e) => updateField("serviceType", e.target.value)}
                  >
                    <option value="freight_forwarding">Freight Forwarding</option>
                    <option value="customs_clearing">Customs Clearing</option>
                    <option value="air_freight">Air Freight</option>
                    <option value="sea_freight">Sea Freight</option>
                    <option value="warehousing">Warehousing</option>
                  </select>
                </div>

                <div className="admin-form-field">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => updateField("status", e.target.value)}
                  >
                    <option value="pending">Pending</option>
                    <option value="in_progress">In Progress</option>
                    <option value="quoted">Quoted</option>
                    <option value="converted">Converted</option>
                    <option value="closed">Closed</option>
                  </select>
                </div>

                <div className="admin-form-field">
                  <label>Origin *</label>
                  <input
                    type="text"
                    className={errors.origin ? "input-error" : ""}
                    placeholder="e.g. Nhava Sheva, Mumbai"
                    value={form.origin}
                    onChange={(e) => updateField("origin", e.target.value)}
                  />
                  {errors.origin && (
                    <span className="admin-field-error">{errors.origin}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Destination *</label>
                  <input
                    type="text"
                    className={errors.destination ? "input-error" : ""}
                    placeholder="e.g. Jebel Ali, Dubai"
                    value={form.destination}
                    onChange={(e) => updateField("destination", e.target.value)}
                  />
                  {errors.destination && (
                    <span className="admin-field-error">{errors.destination}</span>
                  )}
                </div>

                <div className="admin-form-field full">
                  <label>Cargo Details</label>
                  <input
                    type="text"
                    placeholder="e.g. 2x 20ft FCL containers, machinery parts"
                    value={form.cargoDetails}
                    onChange={(e) => updateField("cargoDetails", e.target.value)}
                  />
                </div>

                <div className="admin-form-field full">
                  <label>Notes</label>
                  <textarea
                    placeholder="Additional requirements or follow-up notes"
                    value={form.notes}
                    onChange={(e) => updateField("notes", e.target.value)}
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
                      ? "Update Enquiry"
                      : "Save Enquiry"}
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
                  placeholder="Search customer, phone, origin or destination..."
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
                <option value="pending">Pending</option>
                <option value="in_progress">In Progress</option>
                <option value="quoted">Quoted</option>
                <option value="converted">Converted</option>
                <option value="closed">Closed</option>
              </select>
            </div>

            <span className="admin-count-pill">
              {filteredEnquiries.length} Enquir
              {filteredEnquiries.length === 1 ? "y" : "ies"}
            </span>
          </div>

          {filteredEnquiries.length > 0 ? (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Client</th>
                    <th>Contact</th>
                    <th>Service</th>
                    <th>Route</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEnquiries.map((enquiry) => (
                    <tr key={enquiry._id}>
                      <td>
                        <span className="admin-cell-title">
                          {enquiry.customerName}
                        </span>
                        <span className="admin-cell-sub">
                          {enquiry.companyName || "Individual"}
                        </span>
                      </td>
                      <td>
                        <span className="admin-cell-title">{enquiry.phone}</span>
                        <span className="admin-cell-sub">
                          {enquiry.email || "No email"}
                        </span>
                      </td>
                      <td>
                        <span className="admin-badge badge-role">
                          {serviceLabels[enquiry.serviceType] || enquiry.serviceType}
                        </span>
                      </td>
                      <td>
                        <span className="admin-cell-title">
                          {enquiry.origin} → {enquiry.destination}
                        </span>
                        {enquiry.cargoDetails && (
                          <span className="admin-cell-sub">
                            {enquiry.cargoDetails}
                          </span>
                        )}
                      </td>
                      <td>
                        <select
                          className="admin-inline-select"
                          value={enquiry.status}
                          onChange={(e) =>
                            handleStatusChange(enquiry._id, e.target.value)
                          }
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="quoted">Quoted</option>
                          <option value="converted">Converted</option>
                          <option value="closed">Closed</option>
                        </select>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-icon-btn"
                            title="Edit enquiry"
                            onClick={() => handleEdit(enquiry)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn danger"
                            title="Delete enquiry"
                            onClick={() => handleDelete(enquiry._id)}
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
                <Phone size={30} />
              </div>
              <h3>No enquiries found</h3>
              <p>Create a new shipping enquiry using the form above.</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
