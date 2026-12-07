import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  FileText,
  Send,
  Save,
  ClipboardList,
  Upload,
  Mail,
  MessageCircle,
  Copy,
  Link2,
  ExternalLink,
  X,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { api } from "../services/api";
import useCountries from "../hooks/useCountries";
import CountrySelect from "../components/CountrySelect";
import {
  CONTAINER_SIZE_OPTIONS,
  validateBasicClientForm,
  validateTelecallerClientForm,
} from "../utils/validators";
import {
  buildClientEmailUrl,
  buildClientWhatsAppUrl,
  formatClientRequirementsText,
  getRequirementLinkUrl,
} from "../utils/clientShare";
import "../styles/adminPages.css";

const generateToken = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `sub-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

const initialForm = {
  clientName: "",
  clientEmail: "",
  clientContact: "",
  clientCountry: "",
  clientAddress: "",
  shipFromCountry: "",
  shipToCountry: "",
  containerSize: "20_feet",
  productName: "",
  productDescription: "",
  productQuantity: "",
  productDetails: "",
  occupancyType: "full",
  occupiedSpace: "",
};

export default function TelecallerClientForm() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [manualRequirements, setManualRequirements] = useState(false);
  const [existingSheet, setExistingSheet] = useState(null);
  const [productSheetFile, setProductSheetFile] = useState(null);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [submissionToken, setSubmissionToken] = useState(generateToken);
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [lastSavedRecord, setLastSavedRecord] = useState(null);
  const [feedback, setFeedback] = useState({ type: "", message: "" });
  const { countries, countriesLoading, countriesError } = useCountries();

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;
    const editId = searchParams.get("edit");

    const loadInitial = async () => {
      try {
        const requests = [api("/auth/me")];
        if (editId) {
          requests.push(api(`/telecaller-clients/${editId}`));
        }

        const [meRes, recordRes] = await Promise.all(requests);
        if (!active) return;

        setUser(meRes.user);

        if (recordRes?.record) {
          const r = recordRes.record;
          if (r.status === "sent_to_accounts" || r.status === "finalized") {
            setFeedback({
              type: "error",
              message: "Deal Closed records cannot be edited.",
            });
          } else {
            setEditingId(r._id);
            setManualRequirements(true);
            setForm({
              clientName: r.clientName || "",
              clientEmail: r.clientEmail || "",
              clientContact: r.clientContact || "",
              clientCountry: r.clientCountry || "",
              clientAddress: r.clientAddress || "",
              shipFromCountry: r.shipFromCountry || "",
              shipToCountry: r.shipToCountry || "",
              containerSize: r.containerSize || "20_feet",
              productName: r.productName || "",
              productDescription: r.productDescription || "",
              productQuantity: r.productQuantity || "",
              productDetails: r.productDetails || "",
              occupancyType: r.occupancyType || "full",
              occupiedSpace: r.occupiedSpace || "",
            });
            setExistingSheet(
              r.productSheet?.filename ? r.productSheet : null
            );
          }
        }
      } catch (error) {
        if (active) {
          setFeedback({ type: "error", message: error.message });
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    loadInitial();
    return () => {
      active = false;
    };
  }, [searchParams]);

  const updateField = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      if (field === "occupancyType" && value === "full") {
        next.occupiedSpace = "";
      }
      return next;
    });
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: "" }));
    }
    if (field === "occupancyType" && value === "full" && errors.occupiedSpace) {
      setErrors((prev) => ({ ...prev, occupiedSpace: "" }));
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setManualRequirements(false);
    setForm(initialForm);
    setErrors({});
    setExistingSheet(null);
    setProductSheetFile(null);
    setFileInputKey((k) => k + 1);
    setSubmissionToken(generateToken());
    if (searchParams.get("edit")) {
      navigate("/telecaller/client-form", { replace: true });
    }
  };

  const handleSave = async (targetStatus) => {
    if (submitting) return;
    setFeedback({ type: "", message: "" });

    const validationErrors =
      targetStatus === "awaiting_client"
        ? validateBasicClientForm(form)
        : validateTelecallerClientForm(form, countries);

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFeedback({
        type: "error",
        message: "Please fix the highlighted errors before continuing.",
      });
      return;
    }

    try {
      setSubmitting(true);
      const body = new FormData();
      body.append("clientName", form.clientName);
      body.append("clientEmail", form.clientEmail);
      body.append("clientContact", form.clientContact);
      body.append("clientCountry", form.clientCountry);
      body.append("clientAddress", form.clientAddress);
      body.append("status", targetStatus);

      if (targetStatus !== "awaiting_client") {
        body.append("shipFromCountry", form.shipFromCountry);
        body.append("shipToCountry", form.shipToCountry);
        body.append("containerSize", form.containerSize);
        body.append("productName", form.productName);
        body.append("productDescription", form.productDescription);
        body.append("productQuantity", form.productQuantity);
        body.append("productDetails", form.productDetails);
        body.append("occupancyType", form.occupancyType);
        body.append("occupiedSpace", form.occupiedSpace);
        if (productSheetFile) {
          body.append("productSheet", productSheetFile);
        }
      }

      if (!editingId) {
        body.append("submissionToken", submissionToken);
      }

      const endpoint = editingId
        ? `/telecaller-clients/${editingId}`
        : "/telecaller-clients";
      const method = editingId ? "PUT" : "POST";

      const res = await api(endpoint, {
        method,
        body,
      });

      resetForm();
      setLastSavedRecord(res.record || null);
      setFeedback({
        type: "success",
        message: res.message,
      });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareWithClient = async (channel) => {
    if (!lastSavedRecord) return;

    if (channel === "whatsapp") {
      const url = buildClientWhatsAppUrl(lastSavedRecord);
      if (!url) return;
      window.open(url, "_blank", "noopener,noreferrer");
    } else if (channel === "email") {
      const url = buildClientEmailUrl(lastSavedRecord);
      if (!url) return;
      window.location.href = url;
    } else if (channel === "copy") {
      const textToCopy =
        lastSavedRecord.status === "awaiting_client"
          ? getRequirementLinkUrl(lastSavedRecord)
          : formatClientRequirementsText(lastSavedRecord);
      await navigator.clipboard.writeText(textToCopy);
    }

    try {
      const res = await api(
        `/telecaller-clients/${lastSavedRecord._id}/send-to-client`,
        {
          method: "PATCH",
          body: JSON.stringify({ channel }),
        }
      );
      setLastSavedRecord(res.record);
      setFeedback({
        type: "success",
        message:
          channel === "copy"
            ? "Client requirement link copied to clipboard."
            : res.message,
      });
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading client form...</p>
      </div>
    );
  }

  const generatedLink = getRequirementLinkUrl(lastSavedRecord);

  return (
    <DashboardLayout user={user}>
      <div className="admin-page">
        <div className="admin-page-header">
          <div className="admin-page-heading">
            <div className="admin-page-icon">
              <FileText size={23} />
            </div>
            <div>
              <h1>
                {editingId
                  ? "Edit Client Record"
                  : "Generate Client Requirement Link"}
              </h1>
              <p>
                Enter basic client details to generate a requirement form link
                for the client to fill and submit.
              </p>
            </div>
          </div>

          <div className="admin-header-actions">
            <button
              className="admin-secondary-btn"
              type="button"
              onClick={() => navigate("/telecaller/clients")}
            >
              <ClipboardList size={16} />
              <span>View Client Records</span>
            </button>
          </div>
        </div>

        {feedback.message && (
          <div className={`admin-alert admin-alert-${feedback.type || "success"}`}>
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", flex: 1 }}>
              <span>{feedback.message}</span>
              {feedback.type === "success" && lastSavedRecord && generatedLink && (
                <>
                  <div className="admin-row-actions" style={{ flexWrap: "wrap" }}>
                    <input
                      type="text"
                      readOnly
                      value={generatedLink}
                      onClick={(e) => e.target.select()}
                      style={{
                        flex: "1 1 280px",
                        height: "36px",
                        padding: "0 10px",
                        borderRadius: "7px",
                        border: "1px solid #bdebd3",
                        background: "#ffffff",
                        color: "#101d3a",
                        fontSize: "12px",
                      }}
                    />
                    <button
                      type="button"
                      className="admin-secondary-btn"
                      onClick={() => handleShareWithClient("copy")}
                    >
                      <Copy size={14} />
                      <span>Copy Link</span>
                    </button>
                    <a
                      className="admin-secondary-btn"
                      href={generatedLink}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <ExternalLink size={14} />
                      <span>Open Link</span>
                    </a>
                    {lastSavedRecord.clientContact && (
                      <button
                        type="button"
                        className="admin-secondary-btn"
                        onClick={() => handleShareWithClient("whatsapp")}
                      >
                        <MessageCircle size={14} />
                        <span>Send on WhatsApp</span>
                      </button>
                    )}
                    {lastSavedRecord.clientEmail && (
                      <button
                        type="button"
                        className="admin-secondary-btn"
                        onClick={() => handleShareWithClient("email")}
                      >
                        <Mail size={14} />
                        <span>Send via Email</span>
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>
            <button
              type="button"
              className="admin-alert-close"
              onClick={() => setFeedback({ type: "", message: "" })}
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="admin-form-card">
          <div className="admin-form-card-header">
            <div>
              <h2>
                {editingId
                  ? "Update & Review Client Details"
                  : "Client Basic Information"}
              </h2>
              <p>
                {editingId
                  ? "Update client details or click Mark Deal Closed when ready for Accounts."
                  : "Fill the client's details and click Generate Requirement Link so the client can submit container & product requirements themselves."}
              </p>
            </div>
            <div className="admin-row-actions">
              {!editingId && (
                <button
                  type="button"
                  className="admin-secondary-btn"
                  onClick={() => setManualRequirements((prev) => !prev)}
                >
                  {manualRequirements
                    ? "Link Only Mode"
                    : "Fill Requirements Manually"}
                </button>
              )}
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
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (editingId || manualRequirements) {
                handleSave("sent_to_accounts");
              } else {
                handleSave("awaiting_client");
              }
            }}
            noValidate
          >
            <div className="admin-form-grid">
              <div className="admin-form-section-title">
                A. Client Information
              </div>

              <div className="admin-form-field">
                <label>Client Name *</label>
                <input
                  type="text"
                  className={errors.clientName ? "input-error" : ""}
                  placeholder="e.g. Rajesh Patel / Apex Imports"
                  value={form.clientName}
                  onChange={(e) => updateField("clientName", e.target.value)}
                />
                {errors.clientName && (
                  <span className="admin-field-error">{errors.clientName}</span>
                )}
              </div>

              <div className="admin-form-field">
                <label>Client Country *</label>
                <input
                  type="text"
                  className={errors.clientCountry ? "input-error" : ""}
                  placeholder="e.g. UAE, Germany, USA"
                  value={form.clientCountry}
                  onChange={(e) => updateField("clientCountry", e.target.value)}
                />
                {errors.clientCountry && (
                  <span className="admin-field-error">
                    {errors.clientCountry}
                  </span>
                )}
              </div>

              <div className="admin-form-field">
                <label>Client Email</label>
                <input
                  type="email"
                  className={errors.clientEmail ? "input-error" : ""}
                  placeholder="client@company.com"
                  value={form.clientEmail}
                  onChange={(e) => updateField("clientEmail", e.target.value)}
                />
                {errors.clientEmail && (
                  <span className="admin-field-error">{errors.clientEmail}</span>
                )}
              </div>

              <div className="admin-form-field">
                <label>Client Contact / WhatsApp Number</label>
                <input
                  type="text"
                  className={errors.clientContact ? "input-error" : ""}
                  placeholder="e.g. +971501234567"
                  value={form.clientContact}
                  onChange={(e) => updateField("clientContact", e.target.value)}
                />
                {errors.clientContact && (
                  <span className="admin-field-error">
                    {errors.clientContact}
                  </span>
                )}
              </div>

              <div className="admin-form-field full">
                <label>Client Location / Address</label>
                <input
                  type="text"
                  placeholder="City, port, or office address"
                  value={form.clientAddress}
                  onChange={(e) => updateField("clientAddress", e.target.value)}
                />
              </div>

              {(editingId || manualRequirements) && (
                <>
                  <div className="admin-form-section-title">
                    B. Shipping Route, Container &amp; Occupancy Details
                  </div>

                  <CountrySelect
                    label="Ship From Country *"
                    value={form.shipFromCountry}
                    onChange={(val) => updateField("shipFromCountry", val)}
                    countries={countries}
                    loading={countriesLoading}
                    error={errors.shipFromCountry}
                    loadError={countriesError}
                    placeholder="Search or select origin country..."
                  />

                  <CountrySelect
                    label="Ship To Country *"
                    value={form.shipToCountry}
                    onChange={(val) => updateField("shipToCountry", val)}
                    countries={countries}
                    loading={countriesLoading}
                    error={errors.shipToCountry}
                    loadError={countriesError}
                    placeholder="Search or select destination country..."
                  />

                  <div className="admin-form-field">
                    <label>Container Size *</label>
                    <select
                      className={errors.containerSize ? "input-error" : ""}
                      value={form.containerSize}
                      onChange={(e) =>
                        updateField("containerSize", e.target.value)
                      }
                    >
                      {CONTAINER_SIZE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                    {errors.containerSize && (
                      <span className="admin-field-error">
                        {errors.containerSize}
                      </span>
                    )}
                  </div>

                  <div className="admin-form-field">
                    <label>Container Occupancy *</label>
                    <select
                      className={errors.occupancyType ? "input-error" : ""}
                      value={form.occupancyType}
                      onChange={(e) =>
                        updateField("occupancyType", e.target.value)
                      }
                    >
                      <option value="full">Full Container</option>
                      <option value="partial">Partial Container Space</option>
                    </select>
                    {errors.occupancyType && (
                      <span className="admin-field-error">
                        {errors.occupancyType}
                      </span>
                    )}
                  </div>

                  {form.occupancyType === "partial" && (
                    <div className="admin-form-field full">
                      <label>Required Occupied Space / Quantity *</label>
                      <input
                        type="text"
                        className={errors.occupiedSpace ? "input-error" : ""}
                        placeholder="e.g. 12 CBM / 8 Pallets / Half Container"
                        value={form.occupiedSpace}
                        onChange={(e) =>
                          updateField("occupiedSpace", e.target.value)
                        }
                      />
                      {errors.occupiedSpace && (
                        <span className="admin-field-error">
                          {errors.occupiedSpace}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="admin-form-section-title">
                    C. Product Details &amp; Product Sheet
                  </div>

                  <div className="admin-form-field">
                    <label>Product Name *</label>
                    <input
                      type="text"
                      className={errors.productName ? "input-error" : ""}
                      placeholder="e.g. Industrial Valves"
                      value={form.productName}
                      onChange={(e) =>
                        updateField("productName", e.target.value)
                      }
                    />
                    {errors.productName && (
                      <span className="admin-field-error">
                        {errors.productName}
                      </span>
                    )}
                  </div>

                  <div className="admin-form-field">
                    <label>Product Quantity *</label>
                    <input
                      type="text"
                      className={errors.productQuantity ? "input-error" : ""}
                      placeholder="e.g. 500 Cartons / 15 Tons"
                      value={form.productQuantity}
                      onChange={(e) =>
                        updateField("productQuantity", e.target.value)
                      }
                    />
                    {errors.productQuantity && (
                      <span className="admin-field-error">
                        {errors.productQuantity}
                      </span>
                    )}
                  </div>

                  <div className="admin-form-field full">
                    <label>Product Description</label>
                    <textarea
                      placeholder="Brief description of the product"
                      value={form.productDescription}
                      onChange={(e) =>
                        updateField("productDescription", e.target.value)
                      }
                    />
                  </div>

                  <div className="admin-form-field full">
                    <label>Additional Product Details / Specifications</label>
                    <textarea
                      placeholder="Packaging specs, HS code, handling notes, or product sheet notes"
                      value={form.productDetails}
                      onChange={(e) =>
                        updateField("productDetails", e.target.value)
                      }
                    />
                  </div>

                  <div className="admin-form-field full">
                    <label>
                      Attach Product Sheet (PDF, Image, Word, Excel, CSV — max
                      10MB)
                    </label>
                    <input
                      key={fileInputKey}
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.xls,.xlsx,.csv"
                      onChange={(e) =>
                        setProductSheetFile(e.target.files?.[0] || null)
                      }
                    />
                    {productSheetFile && (
                      <div className="admin-file-meta">
                        <Upload size={14} />
                        <span>
                          Selected: {productSheetFile.name} (
                          {Math.max(
                            1,
                            Math.round(productSheetFile.size / 1024)
                          )}{" "}
                          KB)
                        </span>
                      </div>
                    )}
                    {!productSheetFile && existingSheet && (
                      <div className="admin-file-meta">
                        <Upload size={14} />
                        <span>
                          Current attached sheet: {existingSheet.originalName} (
                          {Math.max(
                            1,
                            Math.round((existingSheet.size || 0) / 1024)
                          )}{" "}
                          KB)
                        </span>
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            <div className="admin-form-actions">
              <button
                type="button"
                className="admin-secondary-btn"
                onClick={resetForm}
                disabled={submitting}
              >
                Clear
              </button>
              {editingId || manualRequirements ? (
                <>
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    disabled={submitting}
                    onClick={() => handleSave("pending")}
                  >
                    <Save size={16} />
                    <span>{submitting ? "Saving..." : "Save Pending"}</span>
                  </button>
                  <button
                    type="submit"
                    className="admin-primary-btn"
                    disabled={submitting}
                  >
                    <Send size={16} />
                    <span>
                      {submitting ? "Closing Deal..." : "Mark Deal Closed"}
                    </span>
                  </button>
                </>
              ) : (
                <button
                  type="submit"
                  className="admin-primary-btn"
                  disabled={submitting}
                >
                  <Link2 size={16} />
                  <span>
                    {submitting
                      ? "Generating..."
                      : "Generate Requirement Link"}
                  </span>
                </button>
              )}
            </div>
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
}
