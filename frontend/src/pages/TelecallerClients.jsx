import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Users,
  Plus,
  Search,
  RefreshCw,
  Eye,
  Pencil,
  Send,
  Download,
  ExternalLink,
  Mail,
  MessageCircle,
  Copy,
  Link2,
  X,
} from "lucide-react";

import DashboardLayout from "../layouts/DashboardLayout";
import { api } from "../services/api";
import { CONTAINER_SIZE_OPTIONS } from "../utils/validators";
import {
  buildClientEmailUrl,
  buildClientWhatsAppUrl,
  formatClientRequirementsText,
  getRequirementLinkUrl,
} from "../utils/clientShare";
import "../styles/adminPages.css";

const containerLabelMap = CONTAINER_SIZE_OPTIONS.reduce((acc, opt) => {
  acc[opt.value] = opt.label;
  return acc;
}, {});

const isSentToAccounts = (status) =>
  status === "sent_to_accounts" || status === "finalized";

const isAwaitingClient = (status) => status === "awaiting_client";

const getStatusLabel = (status) => {
  if (isAwaitingClient(status)) return "Awaiting Client";
  if (isSentToAccounts(status)) return "Deal Closed";
  return "Pending";
};

const getStatusBadgeClass = (status) => {
  if (isAwaitingClient(status)) return "badge-in_progress";
  if (isSentToAccounts(status)) return "badge-delivered";
  return "badge-pending";
};

const formatForwardedDate = (record) => {
  const dateValue = record.forwardedToAccountsAt || record.submittedAt;
  if (!isSentToAccounts(record.status) || !dateValue) {
    return "—";
  }
  return new Date(dateValue).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

export default function TelecallerClients() {
  const [user, setUser] = useState(null);
  const [records, setRecords] = useState([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 10,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState(null);
  const [viewingRecord, setViewingRecord] = useState(null);
  const [search, setSearch] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const initialStatus = searchParams.get("status") || "all";
  const [statusFilter, setStatusFilter] = useState(
    ["awaiting_client", "pending", "sent_to_accounts"].includes(initialStatus)
      ? initialStatus
      : "all"
  );
  const [containerFilter, setContainerFilter] = useState("all");
  const [occupancyFilter, setOccupancyFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [feedback, setFeedback] = useState({ type: "", message: "" });

  const navigate = useNavigate();

  useEffect(() => {
    const paramStatus = searchParams.get("status") || "all";
    const normalized = [
      "awaiting_client",
      "pending",
      "sent_to_accounts",
    ].includes(paramStatus)
      ? paramStatus
      : "all";
    setStatusFilter(normalized);
    setPage(1);
  }, [searchParams]);

  const loadRecords = async (targetPage = page) => {
    try {
      const params = new URLSearchParams({
        page: String(targetPage),
        limit: "10",
        status: statusFilter,
        containerSize: containerFilter,
        occupancyType: occupancyFilter,
      });
      if (search.trim()) {
        params.set("search", search.trim());
      }

      const [meRes, listRes] = await Promise.all([
        user ? Promise.resolve({ user }) : api("/auth/me"),
        api(`/telecaller-clients?${params.toString()}`),
      ]);

      setUser(meRes.user);
      setRecords(listRes.records || []);
      if (listRes.pagination) {
        setPagination(listRes.pagination);
      }
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecords(page);
  }, [page, statusFilter, containerFilter, occupancyFilter]);

  const handleStatusFilterChange = (nextStatus) => {
    setStatusFilter(nextStatus);
    setPage(1);
    if (nextStatus === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ status: nextStatus });
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    if (page !== 1) {
      setPage(1);
    } else {
      loadRecords(1);
    }
  };

  const handleSendToAccounts = async (record) => {
    if (sendingId || isSentToAccounts(record.status) || isAwaitingClient(record.status)) {
      return;
    }

    try {
      setSendingId(record._id);
      const res = await api(`/telecaller-clients/${record._id}/send-to-accounts`, {
        method: "PATCH",
      });
      setRecords((prev) =>
        prev.map((item) => (item._id === record._id ? res.record : item))
      );
      if (viewingRecord?._id === record._id) {
        setViewingRecord(res.record);
      }
      setFeedback({ type: "success", message: res.message });
      if (statusFilter === "pending") {
        loadRecords(page);
      }
    } catch (error) {
      setFeedback({ type: "error", message: error.message });
    } finally {
      setSendingId(null);
    }
  };

  const handleShareWithClient = async (record, channel) => {
    if (channel === "whatsapp") {
      const url = buildClientWhatsAppUrl(record);
      if (!url) return;
      window.open(url, "_blank", "noopener,noreferrer");
    } else if (channel === "email") {
      const url = buildClientEmailUrl(record);
      if (!url) return;
      window.location.href = url;
    } else if (channel === "copy") {
      const textToCopy = isAwaitingClient(record.status)
        ? getRequirementLinkUrl(record)
        : formatClientRequirementsText(record);
      await navigator.clipboard.writeText(textToCopy);
    }

    try {
      const res = await api(
        `/telecaller-clients/${record._id}/send-to-client`,
        {
          method: "PATCH",
          body: JSON.stringify({ channel }),
        }
      );
      setRecords((prev) =>
        prev.map((item) => (item._id === record._id ? res.record : item))
      );
      if (viewingRecord?._id === record._id) {
        setViewingRecord(res.record);
      }
      setFeedback({
        type: "success",
        message:
          channel === "copy"
            ? isAwaitingClient(record.status)
              ? "Client requirement link copied to clipboard."
              : "Client requirements summary copied to clipboard."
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
        <p>Loading client records...</p>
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
              <h1>
                {statusFilter === "awaiting_client"
                  ? "Awaiting Client Submissions"
                  : statusFilter === "pending"
                  ? "Pending Client Records"
                  : statusFilter === "sent_to_accounts"
                  ? "Deal Closed Clients"
                  : "Client Records"}
              </h1>
              <p>
                Generate client requirement links, review submitted requirements,
                and mark Deal Closed for Accounts.
              </p>
            </div>
          </div>

          <div className="admin-header-actions">
            <button
              className="admin-secondary-btn"
              type="button"
              onClick={() => loadRecords(page)}
            >
              <RefreshCw size={16} />
              <span>Refresh</span>
            </button>
            <button
              className="admin-primary-btn"
              type="button"
              onClick={() => navigate("/telecaller/client-form")}
            >
              <Plus size={18} />
              <span>New Client Entry</span>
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

        <div className="admin-card">
          <form className="admin-toolbar" onSubmit={handleSearchSubmit}>
            <div className="admin-toolbar-left">
              <div className="admin-search-box">
                <Search size={16} />
                <input
                  type="text"
                  placeholder="Search client name, country or product..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="admin-filter-select"
                value={statusFilter}
                onChange={(e) => handleStatusFilterChange(e.target.value)}
              >
                <option value="all">All Status</option>
                <option value="awaiting_client">Awaiting Client</option>
                <option value="pending">Pending</option>
                <option value="sent_to_accounts">Deal Closed</option>
              </select>

              <select
                className="admin-filter-select"
                value={containerFilter}
                onChange={(e) => {
                  setContainerFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All Containers</option>
                {CONTAINER_SIZE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>

              <select
                className="admin-filter-select"
                value={occupancyFilter}
                onChange={(e) => {
                  setOccupancyFilter(e.target.value);
                  setPage(1);
                }}
              >
                <option value="all">All Occupancy</option>
                <option value="full">Full Container</option>
                <option value="partial">Partial Space</option>
              </select>

              <button type="submit" className="admin-secondary-btn">
                Search
              </button>
            </div>

            <span className="admin-count-pill">
              {pagination.total} Record{pagination.total === 1 ? "" : "s"}
            </span>
          </form>

          {records.length > 0 ? (
            <>
              <div className="admin-table-wrapper">
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Client Name</th>
                      <th>Client Country</th>
                      <th>Container Size</th>
                      <th>Product Details</th>
                      <th>Container Occupancy</th>
                      <th>Current Status</th>
                      <th>Date Forwarded to Accounts</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {records.map((record) => {
                      const awaiting = isAwaitingClient(record.status);
                      const sent = isSentToAccounts(record.status);
                      return (
                        <tr key={record._id}>
                          <td>
                            <span className="admin-cell-title">
                              {record.clientName}
                            </span>
                            <span className="admin-cell-sub">
                              {record.clientContact ||
                                record.clientEmail ||
                                "No contact info"}
                            </span>
                          </td>
                          <td>
                            <span className="admin-cell-title">
                              {record.clientCountry}
                            </span>
                            {(record.shipFromCountry || record.shipToCountry) && (
                              <span className="admin-cell-sub">
                                {record.shipFromCountry || "—"} →{" "}
                                {record.shipToCountry || "—"}
                              </span>
                            )}
                          </td>
                          <td>
                            {record.containerSize ? (
                              <span className="admin-badge badge-role">
                                {containerLabelMap[record.containerSize] ||
                                  record.containerSize}
                              </span>
                            ) : (
                              <span className="admin-cell-sub">Not filled yet</span>
                            )}
                          </td>
                          <td>
                            {record.productName ? (
                              <>
                                <span className="admin-cell-title">
                                  {record.productName}
                                </span>
                                <span className="admin-cell-sub">
                                  Qty: {record.productQuantity}
                                  {record.productSheet?.filename
                                    ? ` · Sheet: ${record.productSheet.originalName}`
                                    : ""}
                                </span>
                              </>
                            ) : (
                              <span className="admin-cell-sub">
                                Waiting for client
                              </span>
                            )}
                          </td>
                          <td>
                            {record.occupancyType ? (
                              <>
                                <span className="admin-cell-title">
                                  {record.occupancyType === "full"
                                    ? "Full Container"
                                    : "Partial Space"}
                                </span>
                                {record.occupancyType === "partial" &&
                                  record.occupiedSpace && (
                                    <span className="admin-cell-sub">
                                      Space: {record.occupiedSpace}
                                    </span>
                                  )}
                              </>
                            ) : (
                              <span className="admin-cell-sub">—</span>
                            )}
                          </td>
                          <td>
                            <span
                              className={`admin-badge ${getStatusBadgeClass(
                                record.status
                              )}`}
                            >
                              {getStatusLabel(record.status)}
                            </span>
                            {record.clientSubmittedAt && !sent && (
                              <span className="admin-cell-sub">
                                Client submitted{" "}
                                {new Date(
                                  record.clientSubmittedAt
                                ).toLocaleDateString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                })}
                              </span>
                            )}
                            {record.sentToClientAt && (
                              <span className="admin-cell-sub">
                                Shared ({record.sentToClientVia})
                              </span>
                            )}
                          </td>
                          <td>
                            {sent ? (
                              <span className="admin-cell-title">
                                {formatForwardedDate(record)}
                              </span>
                            ) : (
                              <span className="admin-cell-sub">
                                Not forwarded
                              </span>
                            )}
                          </td>
                          <td>
                            <div className="admin-row-actions">
                              <button
                                type="button"
                                className="admin-icon-btn"
                                title="View complete details"
                                onClick={() => setViewingRecord(record)}
                              >
                                <Eye size={14} />
                              </button>
                              {awaiting && record.requirementToken && (
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  title="Copy client requirement link"
                                  onClick={() =>
                                    handleShareWithClient(record, "copy")
                                  }
                                >
                                  <Link2 size={14} />
                                </button>
                              )}
                              {record.clientContact && (
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  title={
                                    awaiting
                                      ? "Send requirement link via WhatsApp"
                                      : "Send summary via WhatsApp"
                                  }
                                  onClick={() =>
                                    handleShareWithClient(record, "whatsapp")
                                  }
                                >
                                  <MessageCircle size={14} />
                                </button>
                              )}
                              {record.clientEmail && (
                                <button
                                  type="button"
                                  className="admin-icon-btn"
                                  title={
                                    awaiting
                                      ? "Send requirement link via Email"
                                      : "Send summary via Email"
                                  }
                                  onClick={() =>
                                    handleShareWithClient(record, "email")
                                  }
                                >
                                  <Mail size={14} />
                                </button>
                              )}
                              {!sent && !awaiting && (
                                <>
                                  <button
                                    type="button"
                                    className="admin-icon-btn"
                                    title="Edit pending record"
                                    onClick={() =>
                                      navigate(
                                        `/telecaller/client-form?edit=${record._id}`
                                      )
                                    }
                                  >
                                    <Pencil size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="admin-primary-btn"
                                    style={{
                                      padding: "6px 10px",
                                      fontSize: "11px",
                                      borderRadius: "7px",
                                    }}
                                    title="Mark Deal Closed"
                                    disabled={sendingId === record._id}
                                    onClick={() => handleSendToAccounts(record)}
                                  >
                                    <Send size={12} />
                                    <span>
                                      {sendingId === record._id
                                        ? "Closing..."
                                        : "Deal Closed"}
                                    </span>
                                  </button>
                                </>
                              )}
                              {record.productSheet?.filename && (
                                <a
                                  className="admin-icon-btn"
                                  title="Download product sheet"
                                  href={`/api/telecaller-clients/${record._id}/product-sheet`}
                                >
                                  <Download size={14} />
                                </a>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="admin-pagination">
                <span className="admin-pagination-info">
                  Page {pagination.page} of {pagination.totalPages} (
                  {pagination.total} total)
                </span>
                <div className="admin-pagination-controls">
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() =>
                      setPage((p) => Math.min(pagination.totalPages, p + 1))
                    }
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className="admin-empty-box">
              <div className="admin-empty-icon">
                <Users size={30} />
              </div>
              <h3>No client records found</h3>
              <p>
                Generate a client requirement link from the Client Form to track
                it here.
              </p>
            </div>
          )}
        </div>

        {viewingRecord && (
          <div
            className="admin-modal-overlay"
            onClick={() => setViewingRecord(null)}
          >
            <div className="admin-modal" onClick={(e) => e.stopPropagation()}>
              <div className="admin-modal-header">
                <h2>Complete Client Details</h2>
                <button
                  type="button"
                  className="admin-modal-close"
                  onClick={() => setViewingRecord(null)}
                >
                  <X size={20} />
                </button>
              </div>

              <div className="admin-modal-body">
                <div className="admin-form-grid">
                  <div className="admin-form-field">
                    <label>Client Name</label>
                    <span className="admin-cell-title">
                      {viewingRecord.clientName}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Client Country</label>
                    <span className="admin-cell-title">
                      {viewingRecord.clientCountry}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Client Email</label>
                    <span className="admin-cell-title">
                      {viewingRecord.clientEmail || "—"}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Client Contact Number</label>
                    <span className="admin-cell-title">
                      {viewingRecord.clientContact || "—"}
                    </span>
                  </div>

                  <div className="admin-form-field full">
                    <label>Client Location / Address</label>
                    <span className="admin-cell-title">
                      {viewingRecord.clientAddress || "—"}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Ship From Country</label>
                    <span className="admin-cell-title">
                      {viewingRecord.shipFromCountry || "Waiting for client"}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Ship To Country</label>
                    <span className="admin-cell-title">
                      {viewingRecord.shipToCountry || "Waiting for client"}
                    </span>
                  </div>

                  {viewingRecord.requirementToken && (
                    <div className="admin-form-field full">
                      <label>Client Requirement Form Link</label>
                      <div
                        className="admin-row-actions"
                        style={{ flexWrap: "wrap" }}
                      >
                        <input
                          type="text"
                          readOnly
                          value={getRequirementLinkUrl(viewingRecord)}
                          onClick={(e) => e.target.select()}
                          style={{ flex: "1 1 260px" }}
                        />
                        <button
                          type="button"
                          className="admin-secondary-btn"
                          onClick={() =>
                            handleShareWithClient(viewingRecord, "copy")
                          }
                        >
                          <Copy size={14} />
                          <span>Copy Link</span>
                        </button>
                        <a
                          className="admin-secondary-btn"
                          href={getRequirementLinkUrl(viewingRecord)}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ExternalLink size={14} />
                          <span>Open</span>
                        </a>
                      </div>
                    </div>
                  )}

                  <div className="admin-form-field">
                    <label>Container Size</label>
                    <span className="admin-cell-title">
                      {viewingRecord.containerSize
                        ? containerLabelMap[viewingRecord.containerSize] ||
                          viewingRecord.containerSize
                        : "Waiting for client"}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Container Occupancy</label>
                    <span className="admin-cell-title">
                      {viewingRecord.occupancyType
                        ? viewingRecord.occupancyType === "full"
                          ? "Full Container"
                          : `Partial Space (${viewingRecord.occupiedSpace})`
                        : "Waiting for client"}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Product Name</label>
                    <span className="admin-cell-title">
                      {viewingRecord.productName || "Waiting for client"}
                    </span>
                  </div>

                  <div className="admin-form-field">
                    <label>Product Quantity</label>
                    <span className="admin-cell-title">
                      {viewingRecord.productQuantity || "Waiting for client"}
                    </span>
                  </div>

                  <div className="admin-form-field full">
                    <label>Product Description</label>
                    <span className="admin-cell-title">
                      {viewingRecord.productDescription || "—"}
                    </span>
                  </div>

                  <div className="admin-form-field full">
                    <label>Additional Product Details</label>
                    <span className="admin-cell-title">
                      {viewingRecord.productDetails || "—"}
                    </span>
                  </div>

                  <div className="admin-form-field full">
                    <label>Product Sheet</label>
                    {viewingRecord.productSheet?.filename ? (
                      <div className="admin-row-actions">
                        <span className="admin-cell-title">
                          {viewingRecord.productSheet.originalName}
                        </span>
                        <a
                          className="admin-secondary-btn"
                          href={`/api/telecaller-clients/${viewingRecord._id}/product-sheet?view=1`}
                          target="_blank"
                          rel="noreferrer"
                        >
                          <ExternalLink size={14} />
                          <span>View</span>
                        </a>
                        <a
                          className="admin-secondary-btn"
                          href={`/api/telecaller-clients/${viewingRecord._id}/product-sheet`}
                        >
                          <Download size={14} />
                          <span>Download</span>
                        </a>
                      </div>
                    ) : (
                      <span className="admin-cell-sub">No sheet uploaded</span>
                    )}
                  </div>

                  <div className="admin-form-field">
                    <label>Current Status</label>
                    <div>
                      <span
                        className={`admin-badge ${getStatusBadgeClass(
                          viewingRecord.status
                        )}`}
                      >
                        {getStatusLabel(viewingRecord.status)}
                      </span>
                    </div>
                  </div>

                  <div className="admin-form-field">
                    <label>Date Forwarded to Accounts</label>
                    <span className="admin-cell-title">
                      {formatForwardedDate(viewingRecord)}
                    </span>
                  </div>

                  <div className="admin-form-field full">
                    <label>Telecaller</label>
                    <span className="admin-cell-title">
                      {viewingRecord.telecaller?.name || user?.name || "—"}
                    </span>
                  </div>

                  <div className="admin-form-field full">
                    <label>
                      Share with Client
                      {viewingRecord.sentToClientAt
                        ? ` (Last shared via ${viewingRecord.sentToClientVia} on ${new Date(
                            viewingRecord.sentToClientAt
                          ).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })})`
                        : ""}
                    </label>
                    <div
                      className="admin-row-actions"
                      style={{ flexWrap: "wrap" }}
                    >
                      {viewingRecord.clientContact && (
                        <button
                          type="button"
                          className="admin-secondary-btn"
                          onClick={() =>
                            handleShareWithClient(viewingRecord, "whatsapp")
                          }
                        >
                          <MessageCircle size={14} />
                          <span>Send via WhatsApp</span>
                        </button>
                      )}
                      {viewingRecord.clientEmail && (
                        <button
                          type="button"
                          className="admin-secondary-btn"
                          onClick={() =>
                            handleShareWithClient(viewingRecord, "email")
                          }
                        >
                          <Mail size={14} />
                          <span>Send via Email</span>
                        </button>
                      )}
                      <button
                        type="button"
                        className="admin-secondary-btn"
                        onClick={() =>
                          handleShareWithClient(viewingRecord, "copy")
                        }
                      >
                        <Copy size={14} />
                        <span>
                          {isAwaitingClient(viewingRecord.status)
                            ? "Copy Link"
                            : "Copy Summary"}
                        </span>
                      </button>
                    </div>
                  </div>
                </div>

                <div className="admin-modal-actions">
                  <button
                    type="button"
                    className="admin-secondary-btn"
                    onClick={() => setViewingRecord(null)}
                  >
                    Close
                  </button>
                  {!isSentToAccounts(viewingRecord.status) &&
                    !isAwaitingClient(viewingRecord.status) && (
                      <>
                        <button
                          type="button"
                          className="admin-secondary-btn"
                          onClick={() => {
                            const id = viewingRecord._id;
                            setViewingRecord(null);
                            navigate(`/telecaller/client-form?edit=${id}`);
                          }}
                        >
                          <Pencil size={14} />
                          <span>Edit Pending</span>
                        </button>
                        <button
                          type="button"
                          className="admin-primary-btn"
                          disabled={sendingId === viewingRecord._id}
                          onClick={() => handleSendToAccounts(viewingRecord)}
                        >
                          <Send size={15} />
                          <span>
                            {sendingId === viewingRecord._id
                              ? "Closing Deal..."
                              : "Mark Deal Closed"}
                          </span>
                        </button>
                      </>
                    )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
