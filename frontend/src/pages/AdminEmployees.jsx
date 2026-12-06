import { useEffect, useState } from "react";
import {
  Users,
  UserPlus,
  Search,
  RefreshCw,
  X,
  Power,
  Pencil,
  Eye,
  EyeOff,
  ChevronUp,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { api } from "../services/api";
import { validateEmployeeForm } from "../utils/validators";
import "../styles/AdminEmployees.css";
import "../styles/adminPages.css";

const roleLabels = {
  admin: "Administrator",
  telecaller: "Telecaller",
  finance: "Finance",
  customer_service: "Customer Service",
};

const initialForm = {
  name: "",
  email: "",
  contact: "",
  password: "",
  role: "telecaller",
  status: "active",
};

export default function AdminEmployees() {
  const [user, setUser] = useState(null);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [showPassword, setShowPassword] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const loadData = async () => {
    try {
      const [meRes, usersRes] = await Promise.all([
        api("/auth/me"),
        api("/auth/users"),
      ]);
      setUser(meRes.user);
      setEmployees(usersRes.users || []);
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
    setShowPassword(false);
  };

  const handleEdit = (emp) => {
    if (emp.role === "admin") return;
    setEditingId(emp._id);
    setForm({
      name: emp.name || "",
      email: emp.email || "",
      contact: emp.contact || "",
      password: "",
      role: emp.role || "telecaller",
      status: emp.status || "active",
    });
    setErrors({});
    setShowPassword(false);
    setShowForm(true);
    setFeedback({ type: "", message: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmitEmployee = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });

    const validationErrors = validateEmployeeForm(form, Boolean(editingId));
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFeedback({
        type: "error",
        message: "Please fix the highlighted errors before submitting.",
      });
      return;
    }

    try {
      setSubmitting(true);
      const endpoint = editingId ? `/auth/users/${editingId}` : "/auth/users";
      const method = editingId ? "PUT" : "POST";
      const payload = { ...form };
      if (editingId && !payload.password) {
        delete payload.password;
      }

      const res = await api(endpoint, {
        method,
        body: JSON.stringify(payload),
      });

      resetForm();
      setFeedback({
        type: "success",
        message:
          res.message ||
          (editingId
            ? "Employee updated successfully"
            : "Employee created successfully"),
      });

      const usersRes = await api("/auth/users");
      setEmployees(usersRes.users || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleStatus = async (emp) => {
    if (emp.role === "admin") return;

    try {
      const res = await api(`/auth/users/${emp._id}/status`, {
        method: "PATCH",
      });
      setEmployees((prev) =>
        prev.map((item) => (item._id === emp._id ? res.user : item))
      );
      setFeedback({ type: "success", message: res.message });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  const filteredEmployees = employees.filter((emp) => {
    const matchesRole = roleFilter === "all" || emp.role === roleFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      emp.name?.toLowerCase().includes(q) ||
      emp.email?.toLowerCase().includes(q) ||
      emp.contact?.toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading employees...</p>
      </div>
    );
  }

  return (
    <DashboardLayout user={user}>
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-heading">
            <div className="admin-page-icon">
              <Users size={23} />
            </div>
            <div>
              <h1>Employees</h1>
              <p>
                Create and manage Telecaller, Finance, and Customer Service
                accounts.
              </p>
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
              <span>{showForm ? "Hide Form" : "Add New Employee"}</span>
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
                <h2>{editingId ? "Edit Employee" : "Add New Employee"}</h2>
                <p>
                  {editingId
                    ? "Update employee details, department role, or account status."
                    : "Fill employee details and assign a department role."}
                </p>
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

            <form onSubmit={handleSubmitEmployee} noValidate>
              <div className="admin-form-grid">
                <div className="admin-form-field">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    className={errors.name ? "input-error" : ""}
                    placeholder="e.g. Rahul Sharma"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                  />
                  {errors.name && (
                    <span className="admin-field-error">{errors.name}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    className={errors.email ? "input-error" : ""}
                    placeholder="employee@transtake.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                  />
                  {errors.email && (
                    <span className="admin-field-error">{errors.email}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Contact Number *</label>
                  <input
                    type="text"
                    className={errors.contact ? "input-error" : ""}
                    placeholder="e.g. 9876543210"
                    value={form.contact}
                    onChange={(e) => updateField("contact", e.target.value)}
                  />
                  {errors.contact && (
                    <span className="admin-field-error">{errors.contact}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Role *</label>
                  <select
                    className={errors.role ? "input-error" : ""}
                    value={form.role}
                    onChange={(e) => updateField("role", e.target.value)}
                  >
                    <option value="telecaller">Telecaller</option>
                    <option value="finance">Finance</option>
                    <option value="customer_service">Customer Service</option>
                  </select>
                  {errors.role && (
                    <span className="admin-field-error">{errors.role}</span>
                  )}
                </div>

                {editingId && (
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
                )}

                <div className={`admin-form-field ${editingId ? "" : "full"}`}>
                  <label>
                    {editingId
                      ? "New Password (leave blank to keep current)"
                      : "Password * (min 8 chars, include letter & number)"}
                  </label>
                  <div
                    className={`admin-password-input ${
                      errors.password ? "input-error" : ""
                    }`}
                  >
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder={
                        editingId
                          ? "Leave blank to keep current password"
                          : "Enter initial login password"
                      }
                      value={form.password}
                      onChange={(e) => updateField("password", e.target.value)}
                    />
                    <button
                      type="button"
                      className="admin-password-toggle"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                    </button>
                  </div>
                  {errors.password && (
                    <span className="admin-field-error">{errors.password}</span>
                  )}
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
                      ? "Update Employee"
                      : "Create Employee"}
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
                  placeholder="Search by name, email or contact..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="admin-filter-select"
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
              >
                <option value="all">All Roles</option>
                <option value="admin">Administrator</option>
                <option value="telecaller">Telecaller</option>
                <option value="finance">Finance</option>
                <option value="customer_service">Customer Service</option>
              </select>
            </div>

            <span className="admin-count-pill">
              {filteredEmployees.length} Employee
              {filteredEmployees.length === 1 ? "" : "s"}
            </span>
          </div>

          {filteredEmployees.length > 0 ? (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th>Email</th>
                    <th>Contact</th>
                    <th>Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEmployees.map((emp) => (
                    <tr key={emp._id}>
                      <td>
                        <span className="admin-cell-title">{emp.name}</span>
                        <span className="admin-cell-sub">
                          Added{" "}
                          {new Date(emp.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </span>
                      </td>
                      <td>{emp.email}</td>
                      <td>{emp.contact}</td>
                      <td>
                        <span className="admin-badge badge-role">
                          {roleLabels[emp.role] || emp.role}
                        </span>
                      </td>
                      <td>
                        <span className={`admin-badge badge-${emp.status || "active"}`}>
                          {emp.status || "active"}
                        </span>
                      </td>
                      <td>
                        {emp.role !== "admin" ? (
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className="admin-icon-btn"
                              title="Edit employee"
                              onClick={() => handleEdit(emp)}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              className="admin-icon-btn"
                              title={
                                emp.status === "active"
                                  ? "Deactivate employee"
                                  : "Activate employee"
                              }
                              onClick={() => handleToggleStatus(emp)}
                            >
                              <Power size={15} />
                            </button>
                          </div>
                        ) : (
                          <span className="admin-cell-sub">System Admin</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="admin-empty-box">
              <div className="admin-empty-icon">
                <Users size={30} />
              </div>
              <h3>No employees found</h3>
              <p>
                Add a new employee using the form above or adjust your search filters.
              </p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
