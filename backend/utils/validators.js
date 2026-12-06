const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const TRACKING_REGEX = /^[A-Z0-9-]{4,30}$/;

export const normalizePhone = (value = "") =>
  String(value).replace(/[\s()-]/g, "").trim();

export const isValidEmail = (email = "") =>
  EMAIL_REGEX.test(String(email).trim().toLowerCase());

export const isValidPhone = (phone = "") => {
  const cleaned = normalizePhone(phone);
  return /^\+?[0-9]{10,15}$/.test(cleaned);
};

export const isValidGST = (gst = "") =>
  GST_REGEX.test(String(gst).trim().toUpperCase());

export const isValidTrackingNumber = (code = "") =>
  TRACKING_REGEX.test(String(code).trim().toUpperCase());

export const isStrongPassword = (password = "") =>
  typeof password === "string" &&
  password.length >= 8 &&
  /[A-Za-z]/.test(password) &&
  /[0-9]/.test(password);

export const hasMinLength = (value = "", min = 2) =>
  String(value).trim().length >= min;
