
import { useEffect, useState } from "react";
import {
  Briefcase,
  UserPlus,
  Search,
  RefreshCw,
  Pencil,
  Trash2,
  Eye,
  X,
  ChevronUp,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { api } from "../services/api";
import { validateAgentForm } from "../utils/validators";
import "../styles/adminPages.css";

const COUNTRIES_API = "/countries";

const initialForm = {
  name: "",
  email: "",
  whatsappNumber: "",
  companyName: "",
  country: "",
  status: "active",
};

export default function AdminAgents() {
  const [user, setUser] = useState(null);
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [viewingAgent, setViewingAgent] = useState(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const [countries, setCountries] = useState([]);
  const [countriesLoading, setCountriesLoading] = useState(true);
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);

  const loadData = async () => {
    try {
      const [meRes, agentRes] = await Promise.all([
        api("/auth/me"),
        api("/agents"),
      ]);
      setUser(meRes.user);
      setAgents(agentRes.agents || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadCountries = async () => {
      try {
        setCountriesLoading(true);

        // api() automatically /api prefix add karega
        const result = await api(COUNTRIES_API);

        const countryList = (result.countries || [])
          .filter(Boolean)
          .sort((a, b) => a.localeCompare(b));

        if (countryList.length === 0) {
          throw new Error("No countries received from backend.");
        }

        if (isMounted) {
          setCountries(countryList);
        }
      } catch (error) {
        console.error("Country API Error:", error);

        if (isMounted) {
          setFeedback({
            type: "error",
            message: error.message || "Unable to load countries.",
          });
        }
      } finally {
        if (isMounted) {
          setCountriesLoading(false);
        }
      }
    };

    loadCountries();

    return () => {
      isMounted = false;
    };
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

  const handleEdit = (agent) => {
    setEditingId(agent._id);
    setForm({
      name: agent.name || "",
      email: agent.email || "",
      whatsappNumber: agent.whatsappNumber || "",
      companyName: agent.companyName || "",
      country: agent.country || "",
      status: agent.status || "active",
    });
    setErrors({});
    setShowForm(true);
    setFeedback({ type: "", message: "" });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", message: "" });

    const validationErrors = validateAgentForm(form);

    if (!countries.includes(form.country)) {
      validationErrors.country = "Please select a valid country from the list.";
    }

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
      const endpoint = editingId ? `/agents/${editingId}` : "/agents";
      const method = editingId ? "PUT" : "POST";

      const res = await api(endpoint, {
        method,
        body: JSON.stringify(form),
      });

      resetForm();
      setFeedback({ type: "success", message: res.message });

      const agentRes = await api("/agents");
      setAgents(agentRes.agents || []);
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      const res = await api(`/agents/${id}`, { method: "DELETE" });
      setAgents((prev) => prev.filter((item) => item._id !== id));

      if (editingId === id) resetForm();
      if (viewingAgent?._id === id) setViewingAgent(null);

      setFeedback({ type: "success", message: res.message });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  const filteredAgents = agents.filter((agent) => {
    const matchesStatus =
      statusFilter === "all" || agent.status === statusFilter;

    const q = search.trim().toLowerCase();

    const matchesSearch =
      !q ||
      agent.name?.toLowerCase().includes(q) ||
      agent.email?.toLowerCase().includes(q) ||
      agent.whatsappNumber?.toLowerCase().includes(q) ||
      agent.companyName?.toLowerCase().includes(q) ||
      agent.country?.toLowerCase().includes(q);

    return matchesStatus && matchesSearch;
  });
  const filteredCountries = countries.filter((country) =>
    country.toLowerCase().includes(form.country.toLowerCase())
  );
  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading agents...</p>
      </div>
    );
  }

  return (
    <DashboardLayout user={user}>
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-heading">
            <div className="admin-page-icon">
              <Briefcase size={23} />
            </div>
            <div>
              <h1>Agents</h1>
              <p>
                Manage shipping agents, contact details, and partner companies.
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
              <span>{showForm ? "Hide Form" : "Add New Agent"}</span>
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
                <h2>{editingId ? "Edit Agent" : "Add New Agent"}</h2>
                <p>
                  Enter agent name, contact details, company name, and country.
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

            <form onSubmit={handleSubmit} noValidate>
              <div className="admin-form-grid">
                <div className="admin-form-field">
                  <label>Agent Name *</label>
                  <input
                    type="text"
                    className={errors.name ? "input-error" : ""}
                    placeholder="e.g. Vikram Mehta"
                    value={form.name}
                    onChange={(e) => updateField("name", e.target.value)}
                  />
                  {errors.name && (
                    <span className="admin-field-error">{errors.name}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Agent Email *</label>
                  <input
                    type="email"
                    className={errors.email ? "input-error" : ""}
                    placeholder="agent@company.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                  />
                  {errors.email && (
                    <span className="admin-field-error">{errors.email}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Agent WhatsApp Number *</label>
                  <input
                    type="text"
                    className={errors.whatsappNumber ? "input-error" : ""}
                    placeholder="e.g. 9876543210"
                    value={form.whatsappNumber}
                    onChange={(e) =>
                      updateField("whatsappNumber", e.target.value)
                    }
                  />
                  {errors.whatsappNumber && (
                    <span className="admin-field-error">
                      {errors.whatsappNumber}
                    </span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Agent Company Name *</label>
                  <input
                    type="text"
                    className={errors.companyName ? "input-error" : ""}
                    placeholder="e.g. Horizon Logistics"
                    value={form.companyName}
                    onChange={(e) =>
                      updateField("companyName", e.target.value)
                    }
                  />
                  {errors.companyName && (
                    <span className="admin-field-error">
                      {errors.companyName}
                    </span>
                  )}
                </div>


                <div className="admin-form-field">
                  <label>Country *</label>

                  <div className="country-select-wrapper">
                    <input
                      type="text"
                      className={errors.country ? "input-error" : ""}
                      placeholder={
                        countriesLoading
                          ? "Loading countries..."
                          : "Search or select country..."
                      }
                      value={form.country}
                      disabled={countriesLoading}
                      autoComplete="off"
                      onFocus={() => setCountryDropdownOpen(true)}
                      onChange={(e) => {
                        updateField("country", e.target.value);
                        setCountryDropdownOpen(true);
                      }}
                    />

                    {countryDropdownOpen && !countriesLoading && (
                      <div className="country-dropdown">
                        {filteredCountries.length > 0 ? (
                          filteredCountries.map((country) => (
                            <button
                              type="button"
                              key={country}
                              className={`country-dropdown-option ${form.country === country ? "selected" : ""
                                }`}
                              onMouseDown={(e) => e.preventDefault()}
                              onClick={() => {
                                updateField("country", country);
                                setCountryDropdownOpen(false);
                              }}
                            >
                              {country}
                            </button>
                          ))
                        ) : (
                          <div className="country-no-results">
                            No countries found
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {errors.country && (
                    <span className="admin-field-error">{errors.country}</span>
                  )}

                  {!countriesLoading && countries.length === 0 && (
                    <span className="admin-field-error">
                      Countries could not be loaded. Please refresh the page.
                    </span>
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
                        ? "Update Agent"
                        : "Save Agent"}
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
                  placeholder="Search name, email, WhatsApp, company or country..."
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
              {filteredAgents.length} Agent
              {filteredAgents.length === 1 ? "" : "s"}
            </span>
          </div>

          {filteredAgents.length > 0 ? (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Agent Name</th>
                    <th>Agent Email</th>
                    <th>WhatsApp Number</th>
                    <th>Company Name</th>
                    <th>Country</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {filteredAgents.map((agent) => (
                    <tr key={agent._id}>
                      <td>
                        <span className="admin-cell-title">{agent.name}</span>
                        <span className="admin-cell-sub">
                          Added{" "}
                          {new Date(agent.createdAt).toLocaleDateString(
                            "en-IN",
                            {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            }
                          )}
                        </span>
                      </td>
                      <td>{agent.email}</td>
                      <td>{agent.whatsappNumber}</td>
                      <td>{agent.companyName}</td>
                      <td>{agent.country || "Not specified"}</td>
                      <td>
                        <span
                          className={`admin-badge badge-${agent.status || "active"}`}
                        >
                          {agent.status || "active"}
                        </span>
                      </td>
                      <td>
                        <div className="admin-row-actions">
                          <button
                            type="button"
                            className="admin-icon-btn"
                            title="View agent details"
                            onClick={() => setViewingAgent(agent)}
                          >
                            <Eye size={14} />
                          </button>

                          <button
                            type="button"
                            className="admin-icon-btn"
                            title="Edit agent"
                            onClick={() => handleEdit(agent)}
                          >
                            <Pencil size={14} />
                          </button>

                          <button
                            type="button"
                            className="admin-icon-btn danger"
                            title="Delete agent"
                            onClick={() => handleDelete(agent._id)}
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
                <Briefcase size={30} />
              </div>
              <h3>No agents found</h3>
              <p>Add a new shipping agent using the form above.</p>
            </div>
          )}
        </div>

        {viewingAgent && (
          <div
            className="admin-modal-overlay"
            onClick={() => setViewingAgent(null)}
          >
            <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h2>Agent Details</h2>
                <button
                  type="button"
                  className="admin-modal-close"
                  onClick={() => setViewingAgent(null)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="admin-modal-body">
                <div className="admin-form-grid">
                  <div className="admin-form-field">
                    <label>Agent Name</label>
                    <span className="admin-cell-title">{viewingAgent.name}</span>
                  </div>

                  <div className="admin-form-field">
                    <label>Agent Email</label>
                    <span className="admin-cell-title">{viewingAgent.email}</span>
                  </div>

                  <div className="admin-form-field">
                    <label>Agent WhatsApp Number</label>
                    <span className="admin-cell-title">
                      {viewingAgent.whatsappNumber}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Agent Company Name</label>
                    <span className="admin-cell-title">
                      {viewingAgent.companyName}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Country</label>
                    <span className="admin-cell-title">
                      {viewingAgent.country || "Not specified"}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Status</label>
                    <div>
                      <span
                        className={`admin-badge badge-${viewingAgent.status || "active"}`}
                      >
                        {viewingAgent.status || "active"}
                      </span>
                    </div>
                  </div>

                  <div className="admin-form-field">
                    <label>Created On</label>
                    <span className="admin-cell-title">
                      {new Date(viewingAgent.createdAt).toLocaleDateString(
                        "en-IN",
                        {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        }
                      )}
                    </span>
                  </div>
                </div>

                <div className="admin-modal-actions">
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    onClick={() => setViewingAgent(null)}
                  >
                    Close
                  </button>

                  <button
                    type="button"
                    className="admin-primary-btn"
                    onClick={() => {
                      const target = viewingAgent;
                      setViewingAgent(null);
                      handleEdit(target);
                    }}
                  >
                    <Pencil size={15} />
                    <span>Edit Agent</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
