import { CONTAINER_SIZE_OPTIONS } from "./validators";

const containerLabelMap = CONTAINER_SIZE_OPTIONS.reduce((acc, opt) => {
  acc[opt.value] = opt.label;
  return acc;
}, {});

export const getRequirementLinkUrl = (record) => {
  if (!record?.requirementToken) return "";
  const origin =
    typeof window !== "undefined" ? window.location.origin : "";
  return `${origin}/client-requirements/${record.requirementToken}`;
};

export const formatClientRequirementsText = (record) => {
  if (record.status === "awaiting_client" && record.requirementToken) {
    const link = getRequirementLinkUrl(record);
    return [
      `Hello ${record.clientName},`,
      "",
      "Please fill out and submit your shipping & container requirements using the secure TranStake Shipping Solutions link below:",
      link,
      "",
      "Thank you,",
      "TranStake Shipping Solutions",
    ].join("\n");
  }

  const containerLabel =
    containerLabelMap[record.containerSize] || record.containerSize;
  const occupancyLabel =
    record.occupancyType === "full"
      ? "Full Container"
      : `Partial Container Space (${record.occupiedSpace || "Specified"})`;
  const statusLabel =
    record.status === "sent_to_accounts" || record.status === "finalized"
      ? "Deal Closed"
      : "Pending";

  const lines = [
    "TranStake Shipping Solutions - Client Requirements Summary",
    "--------------------------------------------------------",
    `Client Name: ${record.clientName}`,
    `Country: ${record.clientCountry}`,
    record.clientEmail ? `Email: ${record.clientEmail}` : null,
    record.clientContact ? `Contact: ${record.clientContact}` : null,
    record.clientAddress ? `Location/Address: ${record.clientAddress}` : null,
    "",
    record.shipFromCountry ? `Ship From Country: ${record.shipFromCountry}` : null,
    record.shipToCountry ? `Ship To Country: ${record.shipToCountry}` : null,
    `Container Size: ${containerLabel}`,
    `Container Occupancy: ${occupancyLabel}`,
    "",
    `Product Name: ${record.productName}`,
    `Product Quantity: ${record.productQuantity}`,
    record.productDescription
      ? `Product Description: ${record.productDescription}`
      : null,
    record.productDetails
      ? `Additional Details: ${record.productDetails}`
      : null,
    record.productSheet?.originalName
      ? `Product Sheet Attached: ${record.productSheet.originalName}`
      : null,
    "",
    `Status: ${statusLabel}`,
  ].filter((line) => line !== null);

  return lines.join("\n");
};

export const buildClientWhatsAppUrl = (record) => {
  const digits = String(record.clientContact || "").replace(/\D/g, "");
  if (!digits) return "";
  const text = encodeURIComponent(formatClientRequirementsText(record));
  return `https://wa.me/${digits}?text=${text}`;
};

export const buildClientEmailUrl = (record) => {
  const email = String(record.clientEmail || "").trim();
  if (!email) return "";
  const isLinkInvite = record.status === "awaiting_client";
  const subject = encodeURIComponent(
    isLinkInvite
      ? `TranStake Shipping - Please Submit Your Shipping Requirements (${record.clientName})`
      : `TranStake Shipping - Requirement Summary (${record.clientName})`
  );
  const body = encodeURIComponent(formatClientRequirementsText(record));
  return `mailto:${email}?subject=${subject}&body=${body}`;
};
