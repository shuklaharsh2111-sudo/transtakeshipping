import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, Send, Ship, Upload } from "lucide-react";

import { api } from "../services/api";
import useCountries from "../hooks/useCountries";
import CountrySelect from "../components/CountrySelect";
import {
  CONTAINER_SIZE_OPTIONS,
  validateTelecallerClientForm,
} from "../utils/validators";
import "../styles/adminPages.css";

const containerLabelMap = CONTAINER_SIZE_OPTIONS.reduce((acc, opt) => {
  acc[opt.value] = opt.label;
  return acc;
}, {});

export default function PublicClientRequirementForm() {
  const { token } = useParams();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [submittedSuccess, setSubmittedSuccess] = useState(false);
  const [submittedMessage, setSubmittedMessage] = useState("");
  const [productSheetFile, setProductSheetFile] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const { countries, countriesLoading, countriesError } = useCountries();

  const [form, setForm] = useState({
    clientName: "",
    clientEmail: "",
    clientContact: "",
    clientCountry: "",
    clientAddress: "",
    shipFromCountry: "",
    shipToCountry: "",
    containerSize: "20_feet",
    occupancyType: "full",
    occupiedSpace: "",
    productName: "",
    productQuantity: "",
    productDescription: "",
    productDetails: "",
  });

  useEffect(() => {
    let active = true;

    api(`/telecaller-clients/public/${token}`)
      .then((res) => {
        if (!active) return;
        const c = res.client || {};
        setForm({
          clientName: c.clientName || "",
          clientEmail: c.clientEmail || "",
          clientContact: c.clientContact || "",
          clientCountry: c.clientCountry || "",
          clientAddress: c.clientAddress || "",
          shipFromCountry: c.shipFromCountry || "",
          shipToCountry: c.shipToCountry || "",
          containerSize: c.containerSize || "20_feet",
          occupancyType: c.occupancyType || "full",
          occupiedSpace: c.occupiedSpace || "",
          productName: c.productName || "",
          productQuantity: c.productQuantity || "",
          productDescription: c.productDescription || "",
          productDetails: c.productDetails || "",
        });
        setAlreadySubmitted(Boolean(res.alreadySubmitted));
      })
      .catch((err) => {
        if (active) {
          setLoadError(err.message || "Unable to load requirement form.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token]);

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

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || alreadySubmitted || submittedSuccess) return;
    setSubmitError("");

    const validationErrors = validateTelecallerClientForm(form, countries);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError("Please fill all required fields accurately.");
      return;
    }

    try {
      setSubmitting(true);
      const body = new FormData();
      Object.entries(form).forEach(([key, val]) => {
        body.append(key, val ?? "");
      });
      if (productSheetFile) {
        body.append("productSheet", productSheetFile);
      }

      const res = await api(`/telecaller-clients/public/${token}`, {
        method: "POST",
        body,
      });

      setSubmittedMessage(res.message);
      setSubmittedSuccess(true);
    } catch (error) {
      setSubmitError(error.message || "Unable to submit requirements.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="loader"></div>
        <p>Loading requirement form...</p>
      </div>
    );
  }

  return (
    <div style={{ minHeight: "100vh", background: "#f4f6fa" }}>
      <header
        style={{
          background: "#101d3a",
          color: "#ffffff",
          padding: "18px 28px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: "16px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <div
            style={{
              width: "40px",
              height: "40px",
              borderRadius: "10px",
              background: "#ed783c",
              color: "#ffffff",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 800,
              fontSize: "20px",
            }}
          >
            T
          </div>
          <div>
            <strong style={{ display: "block", fontSize: "15px", letterSpacing: "1px" }}>
              TRANSTAKE
            </strong>
            <span style={{ fontSize: "10px", color: "#aab7ca", letterSpacing: "1.3px" }}>
              SHIPPING SOLUTIONS
            </span>
          </div>
        </div>
        <span style={{ fontSize: "12px", color: "#cbd5e1" }}>
          Client Shipping Requirement Form
        </span>
      </header>

      <div style={{ maxWidth: "860px", margin: "0 auto", padding: "30px 18px" }}>
        {loadError ? (
          <div className="admin-card">
            <div className="admin-empty-box">
              <div className="admin-empty-icon">
                <Ship size={30} />
              </div>
              <h3>Link Unavailable</h3>
              <p>{loadError}</p>
            </div>
          </div>
        ) : alreadySubmitted || submittedSuccess ? (
          <div className="admin-form-card">
            <div className="admin-empty-box" style={{ minHeight: "220px" }}>
              <div
                className="admin-empty-icon"
                style={{ background: "#e7f7ef", color: "#138657" }}
              >
                <CheckCircle2 size={32} />
              </div>
              <h3>Requirements Submitted</h3>
              <p>
                {submittedMessage ||
                  "Your shipping and product requirements have already been submitted to TranStake Shipping Solutions. Our team will contact you shortly."}
              </p>
            </div>

            <div className="admin-form-grid" style={{ marginTop: "12px" }}>
              <div className="admin-form-field">
                <label>Client Name</label>
                <span className="admin-cell-title">{form.clientName}</span>
              </div>
              <div className="admin-form-field">
                <label>Country</label>
                <span className="admin-cell-title">{form.clientCountry}</span>
              </div>
              <div className="admin-form-field">
                <label>Ship From Country</label>
                <span className="admin-cell-title">
                  {form.shipFromCountry || "—"}
                </span>
              </div>
              <div className="admin-form-field">
                <label>Ship To Country</label>
                <span className="admin-cell-title">
                  {form.shipToCountry || "—"}
                </span>
              </div>
              <div className="admin-form-field">
                <label>Container Size</label>
                <span className="admin-cell-title">
                  {containerLabelMap[form.containerSize] || form.containerSize}
                </span>
              </div>
              <div className="admin-form-field">
                <label>Container Occupancy</label>
                <span className="admin-cell-title">
                  {form.occupancyType === "full"
                    ? "Full Container"
                    : `Partial Space (${form.occupiedSpace})`}
                </span>
              </div>
              <div className="admin-form-field">
                <label>Product Name</label>
                <span className="admin-cell-title">{form.productName}</span>
              </div>
              <div className="admin-form-field">
                <label>Product Quantity</label>
                <span className="admin-cell-title">{form.productQuantity}</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="admin-form-card">
            <div className="admin-form-card-header">
              <div>
                <h2>Submit Your Shipping Requirements</h2>
                <p>
                  Please verify your contact information and fill in your
                  container and product details below.
                </p>
              </div>
            </div>

            {submitError && (
              <div className="admin-alert admin-alert-error">
                <span>{submitError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate>
              <div className="admin-form-grid">
                <div className="admin-form-section-title">
                  1. Client Information
                </div>

                <div className="admin-form-field">
                  <label>Client Name *</label>
                  <input
                    type="text"
                    className={errors.clientName ? "input-error" : ""}
                    value={form.clientName}
                    onChange={(e) => updateField("clientName", e.target.value)}
                  />
                  {errors.clientName && (
                    <span className="admin-field-error">{errors.clientName}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Country *</label>
                  <input
                    type="text"
                    className={errors.clientCountry ? "input-error" : ""}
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
                  <label>Email Address</label>
                  <input
                    type="email"
                    className={errors.clientEmail ? "input-error" : ""}
                    placeholder="you@company.com"
                    value={form.clientEmail}
                    onChange={(e) => updateField("clientEmail", e.target.value)}
                  />
                  {errors.clientEmail && (
                    <span className="admin-field-error">{errors.clientEmail}</span>
                  )}
                </div>

                <div className="admin-form-field">
                  <label>Contact / WhatsApp Number</label>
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
                  <label>Location / Address</label>
                  <input
                    type="text"
                    placeholder="City, port, or delivery address"
                    value={form.clientAddress}
                    onChange={(e) => updateField("clientAddress", e.target.value)}
                  />
                </div>

                <div className="admin-form-section-title">
                  2. Shipping Route, Container &amp; Occupancy Details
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
                    onChange={(e) => updateField("containerSize", e.target.value)}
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
                    onChange={(e) => updateField("occupancyType", e.target.value)}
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
                  3. Product Details &amp; Product Sheet
                </div>

                <div className="admin-form-field">
                  <label>Product Name *</label>
                  <input
                    type="text"
                    className={errors.productName ? "input-error" : ""}
                    placeholder="e.g. Industrial Valves"
                    value={form.productName}
                    onChange={(e) => updateField("productName", e.target.value)}
                  />
                  {errors.productName && (
                    <span className="admin-field-error">{errors.productName}</span>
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
                    placeholder="Describe your product or cargo"
                    value={form.productDescription}
                    onChange={(e) =>
                      updateField("productDescription", e.target.value)
                    }
                  />
                </div>

                <div className="admin-form-field full">
                  <label>Additional Product Details / Specifications</label>
                  <textarea
                    placeholder="Packaging specs, HS code, dimensions, or special handling notes"
                    value={form.productDetails}
                    onChange={(e) =>
                      updateField("productDetails", e.target.value)
                    }
                  />
                </div>

                <div className="admin-form-field full">
                  <label>
                    Upload Product Sheet (PDF, Image, Word, Excel, CSV — max 10MB)
                  </label>
                  <input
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
                        {Math.max(1, Math.round(productSheetFile.size / 1024))} KB)
                      </span>
                    </div>
                  )}
                </div>
              </div>

              <div className="admin-form-actions">
                <button
                  type="submit"
                  className="admin-primary-btn"
                  disabled={submitting}
                >
                  <Send size={16} />
                  <span>
                    {submitting ? "Submitting..." : "Submit Requirements"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
