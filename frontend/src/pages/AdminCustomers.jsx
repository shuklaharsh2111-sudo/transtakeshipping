import { useEffect, useState } from "react";
import {
  UserPlus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  X,
  Building2,
  ChevronUp,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { api } from "../services/api";
import { validateCustomerForm } from "../utils/validators";
import "../styles/adminPages.css";

const initialForm = {
  companyName: "",
  contactPerson: "",
  email: "",
  phone: "",
  gstNumber: "",
  city: "",
  country: "India",
  address: "",
  status: "active",
};

export default function AdminCustomers() {
  const [user, setUser] = useState(null);
  const [customers, setCustomers] = useState([]);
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
      const [meRes, custRes] = await Promise.all([
        api("/auth/me"),
        api("/customers"),
      ]);
      setUser(meRes.user);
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

  const handleEdit = (customer) => {
    setEditingId(customer._id);
    setForm({
      companyName: customer.companyName || "",
      contactPerson: customer.contactPerson || "",
      email: customer.email || "",
      phone: customer.phone || "",
      gstNumber: customer.gstNumber || "",
      city: customer.city || "",
      country: customer.country || "India",
      address: customer.address || "",
      status: customer.status || "active",
    });
    setErrors({});
    setShowForm(true);
    setFeedback({ type: "", message: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });

    const validationErrors = validateCustomerForm(form);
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
      const endpoint = editingId ? `/customers/${editingId}` : "/customers";
      const method = editingId ? "PUT" : "POST";

      const res = await api(endpoint, {
        method,
        body: JSON.stringify(form),
      });

      resetForm();
      setFeedback({ type: "success", message: res.message });

      const custRes = await api("/customers");
      setCustomers(custRes.customers || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await api(`/customers/${id}`, { method: "DELETE" });
      setCustomers((prev) => prev.filter((item) => item._id !== id));
      if (editingId === id) resetForm();
      setFeedback({ type: "success", message: res.message });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  const filteredCustomers = customers.filter((c) => {
    const matchesStatus = statusFilter === "all" || c.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      c.companyName?.toLowerCase().includes(q) ||
      c.contactPerson?.toLowerCase().includes(q) ||
      c.email?.toLowerCase().includes(q) ||
      c.phone?.toLowerCase().includes(q) ||
      c.city?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading customers...</p>
      </div>
    );
  }

  return (
    <DashboardLayout user={user}>
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-heading">
            <div className="admin-page-icon">
              <UserPlus size={23} />
            </div>
            <div>
              <h1>Customers</h1>
              <p>Manage shipping clients, company profiles, and contact details.</p>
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
              {showForm ? <ChevronUp size={18} /> : <UserPlus size={18} />}
              <span>{showForm ? "Hide Form" : "Add New Customer"}</span>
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
                <h2>{editingId ? "Edit Customer" : "Add New Customer"}</h2>
                <p>Enter client company and contact information.</p>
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
                  <label>Company Name *</label>
                  <input
                    type="text"
                    className={errors.companyName ? "input-error" : ""}
                    placeholder="e.g. Global Exports Pvt Ltd"
                    value={form.companyName}
                    onChange={(e) => updateField("companyName", e.target.value)}
                  />
                  {errors.companyName && (
                    <span className="admin-field-error">{errors.companyName}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Contact Person *</label>
                  <input
                    type="text"
                    className={errors.contactPerson ? "input-error" : ""}
                    placeholder="e.g. Amit Verma"
                    value={form.contactPerson}
                    onChange={(e) => updateField("contactPerson", e.target.value)}
                  />
                  {errors.contactPerson && (
                    <span className="admin-field-error">{errors.contactPerson}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    className={errors.email ? "input-error" : ""}
                    placeholder="contact@company.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                  />
                  {errors.email && (
                    <span className="admin-field-error">{errors.email}</span>
                  )}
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
                  <label>GST Number</label>
                  <input
                    type="text"
                    className={errors.gstNumber ? "input-error" : ""}
                    placeholder="e.g. 27ABCDE1234F1Z5"
                    value={form.gstNumber}
                    onChange={(e) =>
                      updateField("gstNumber", e.target.value.toUpperCase())
                    }
                  />
                  {errors.gstNumber && (
                    <span className="admin-field-error">{errors.gstNumber}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>City</label>
                  <input
                    type="text"
                    className={errors.city ? "input-error" : ""}
                    placeholder="e.g. Mumbai"
                    value={form.city}
                    onChange={(e) => updateField("city", e.target.value)}
                  />
                  {errors.city && (
                    <span className="admin-field-error">{errors.city}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Country</label>
                  <input
                    type="text"
                    className={errors.country ? "input-error" : ""}
                    placeholder="India"
                    value={form.country}
                    onChange={(e) => updateField("country", e.target.value)}
                  />
                  {errors.country && (
                    <span className="admin-field-error">{errors.country}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => updateField("status", e.target.value)}
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                <div className="admin-form-field full">
                  <label>Address</label>
                  <textarea
                    placeholder="Office or warehouse address"
                    value={form.address}
                    onChange={(e) => updateField("address", e.target.value)}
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
                  <UserPlus size={17} />
                  <span>
                    {submitting
                      ? "Saving..."
                      : editingId
                      ? "Update Customer"
                      : "Save Customer"}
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
                  placeholder="Search company, contact, email or city..."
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
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>

            <span className="admin-count-pill">
              {filteredCustomers.length} Customer
              {filteredCustomers.length === 1 ? "" : "s"}
            </span>
          </div>

          {filteredCustomers.length > 0 ? (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Company</th>
                    <th>Contact Person</th>
                    <th>Email &amp; Phone</th>
                    <th>Location</th>
                    <th>GST Number</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredCustomers.map((customer) => (
                    <tr key={customer._id}>
                      <td>
                        <span className="admin-cell-title">
                          {customer.companyName}
                        </span>
                        <span className="admin-cell-sub">
                          Added{" "}
                          {new Date(customer.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </td>
                      <td>{customer.contactPerson}</td>
                      <td>
                        <span className="admin-cell-title">{customer.email}</span>
                        <span className="admin-cell-sub">{customer.phone}</span>
                      </td>
                      <td>
                        {[customer.city, customer.country]
                          .filter(Boolean)
                          .join(", ") || "—"}
                      </td>
                      <td>{customer.gstNumber || "—"}</td>
                      <td>
                        <span className={`admin-badge badge-${customer.status}`}>
                          {customer.status}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-icon-btn"
                            title="Edit customer"
                            onClick={() => handleEdit(customer)}
                          >
                            <Pencil size={14} />
                          </button>
                          <button
                            type="button"
                            className="admin-icon-btn danger"
                            title="Delete customer"
                            onClick={() => handleDelete(customer._id)}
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
                <Building2 size={30} />
              </div>
              <h3>No customers found</h3>
              <p>Add your first shipping customer using the form above.</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
