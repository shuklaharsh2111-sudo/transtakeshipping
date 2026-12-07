const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GST_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const TRACKING_REGEX = /^[A-Z0-9-]{4,30}$/;

const normalizePhone = (value = "") =>
  String(value).replace(/[\s()-]/g, "").trim();

const isValidEmail = (email = "") =>
  EMAIL_REGEX.test(String(email).trim().toLowerCase());

const isValidPhone = (phone = "") =>
  /^\+?[0-9]{10,15}$/.test(normalizePhone(phone));

export const validateLoginForm = ({ identifier, password }) => {
  const errors = {};
  const id = String(identifier || "").trim();

  if (!id) {
    errors.identifier = "Email or contact number is required.";
  } else if (id.includes("@") && !isValidEmail(id)) {
    errors.identifier = "Please enter a valid email address.";
  } else if (!id.includes("@") && !/^\+?[0-9]{6,15}$/.test(normalizePhone(id))) {
    errors.identifier = "Enter a valid email or contact number.";
  }

  if (!password) {
    errors.password = "Password is required.";
  } else if (password.length < 8) {
    errors.password = "Password must be at least 8 characters.";
  }

  return errors;
};

export const validateEmployeeForm = (form, isEditing = false) => {
  const errors = {};

  if (!form.name?.trim() || form.name.trim().length < 2) {
    errors.name = "Full name must be at least 2 characters.";
  }

  if (!form.email?.trim()) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(form.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!form.contact?.trim()) {
    errors.contact = "Contact number is required.";
  } else if (!isValidPhone(form.contact)) {
    errors.contact = "Enter a valid 10 to 15 digit contact number.";
  }

  if (!["telecaller", "finance", "customer_service"].includes(form.role)) {
    errors.role = "Please select a valid employee role.";
  }

  if (!isEditing && !form.password) {
    errors.password = "Password is required.";
  } else if (
    form.password &&
    (form.password.length < 8 ||
      !/[A-Za-z]/.test(form.password) ||
      !/[0-9]/.test(form.password))
  ) {
    errors.password =
      "Password must be at least 8 characters with at least 1 letter and 1 number.";
  }

  return errors;
};

export const validateAgentForm = (form) => {
  const errors = {};

  if (!form.name?.trim() || form.name.trim().length < 2) {
    errors.name = "Agent name must be at least 2 characters.";
  }

  if (!form.email?.trim()) {
    errors.email = "Agent email is required.";
  } else if (!isValidEmail(form.email)) {
    errors.email = "Please enter a valid agent email address.";
  }

  if (!form.whatsappNumber?.trim()) {
    errors.whatsappNumber = "Agent WhatsApp number is required.";
  } else if (!isValidPhone(form.whatsappNumber)) {
    errors.whatsappNumber = "Enter a valid 10 to 15 digit WhatsApp number.";
  }

  if (!form.companyName?.trim() || form.companyName.trim().length < 2) {
    errors.companyName = "Agent company name must be at least 2 characters.";
  }

  return errors;
};

export const validateCustomerForm = (form) => {
  const errors = {};

  if (!form.companyName?.trim() || form.companyName.trim().length < 2) {
    errors.companyName = "Company name must be at least 2 characters.";
  }

  if (!form.contactPerson?.trim() || form.contactPerson.trim().length < 2) {
    errors.contactPerson = "Contact person must be at least 2 characters.";
  }

  if (!form.email?.trim()) {
    errors.email = "Email address is required.";
  } else if (!isValidEmail(form.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!form.phone?.trim()) {
    errors.phone = "Phone number is required.";
  } else if (!isValidPhone(form.phone)) {
    errors.phone = "Enter a valid 10 to 15 digit phone number.";
  }

  if (
    form.gstNumber?.trim() &&
    !GST_REGEX.test(form.gstNumber.trim().toUpperCase())
  ) {
    errors.gstNumber =
      "Enter a valid 15-character GST number (e.g. 27ABCDE1234F1Z5).";
  }

  if (form.city?.trim() && form.city.trim().length < 2) {
    errors.city = "City must be at least 2 characters.";
  }

  if (form.country?.trim() && form.country.trim().length < 2) {
    errors.country = "Country must be at least 2 characters.";
  }

  return errors;
};

export const validateEnquiryForm = (form) => {
  const errors = {};

  if (!form.customerName?.trim() || form.customerName.trim().length < 2) {
    errors.customerName = "Customer name must be at least 2 characters.";
  }

  if (!form.phone?.trim()) {
    errors.phone = "Phone number is required.";
  } else if (!isValidPhone(form.phone)) {
    errors.phone = "Enter a valid 10 to 15 digit phone number.";
  }

  if (form.email?.trim() && !isValidEmail(form.email)) {
    errors.email = "Please enter a valid email address.";
  }

  if (!form.origin?.trim() || form.origin.trim().length < 2) {
    errors.origin = "Origin must be at least 2 characters.";
  }

  if (!form.destination?.trim() || form.destination.trim().length < 2) {
    errors.destination = "Destination must be at least 2 characters.";
  } else if (
    form.origin?.trim() &&
    form.origin.trim().toLowerCase() === form.destination.trim().toLowerCase()
  ) {
    errors.destination = "Destination cannot be the same as origin.";
  }

  return errors;
};

export const validateShipmentForm = (form, isEditing = false) => {
  const errors = {};

  if (
    !isEditing &&
    form.trackingNumber?.trim() &&
    !TRACKING_REGEX.test(form.trackingNumber.trim().toUpperCase())
  ) {
    errors.trackingNumber =
      "Use 4-30 alphanumeric characters or hyphens (e.g. TS-2026-1001).";
  }

  if (!form.customerName?.trim() || form.customerName.trim().length < 2) {
    errors.customerName = "Customer / Company name must be at least 2 characters.";
  }

  if (!form.origin?.trim() || form.origin.trim().length < 2) {
    errors.origin = "Origin port/city must be at least 2 characters.";
  }

  if (!form.destination?.trim() || form.destination.trim().length < 2) {
    errors.destination = "Destination port/city must be at least 2 characters.";
  } else if (
    form.origin?.trim() &&
    form.origin.trim().toLowerCase() === form.destination.trim().toLowerCase()
  ) {
    errors.destination = "Destination cannot be the same as origin.";
  }

  if (!isEditing && form.estimatedDelivery) {
    const selected = new Date(form.estimatedDelivery);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (Number.isNaN(selected.getTime())) {
      errors.estimatedDelivery = "Please enter a valid delivery date.";
    } else if (selected < today) {
      errors.estimatedDelivery = "Estimated delivery date cannot be in the past.";
    }
  }

  return errors;
};

export const CONTAINER_SIZE_OPTIONS = [
  { value: "20_feet", label: "20 Feet" },
  { value: "40_feet", label: "40 Feet" },
];

export const validateBasicClientForm = (form) => {
  const errors = {};

  if (!form.clientName?.trim() || form.clientName.trim().length < 2) {
    errors.clientName = "Client name must be at least 2 characters.";
  }

  if (form.clientEmail?.trim() && !isValidEmail(form.clientEmail)) {
    errors.clientEmail = "Please enter a valid client email address.";
  }

  if (form.clientContact?.trim() && !isValidPhone(form.clientContact)) {
    errors.clientContact = "Enter a valid 10 to 15 digit contact number.";
  }

  if (!form.clientCountry?.trim() || form.clientCountry.trim().length < 2) {
    errors.clientCountry = "Client country is required.";
  }

  return errors;
};

export const validateTelecallerClientForm = (form, validCountries = []) => {
  const errors = validateBasicClientForm(form);

  const hasCountryList = Array.isArray(validCountries) && validCountries.length > 0;
  const matchesCountryList = (val) =>
    validCountries.some(
      (c) => c.toLowerCase() === String(val || "").trim().toLowerCase()
    );

  if (!form.shipFromCountry?.trim()) {
    errors.shipFromCountry = "Ship From Country is required.";
  } else if (hasCountryList && !matchesCountryList(form.shipFromCountry)) {
    errors.shipFromCountry =
      "Please select a valid Ship From Country from the list.";
  }

  if (!form.shipToCountry?.trim()) {
    errors.shipToCountry = "Ship To Country is required.";
  } else if (hasCountryList && !matchesCountryList(form.shipToCountry)) {
    errors.shipToCountry =
      "Please select a valid Ship To Country from the list.";
  }

  if (!CONTAINER_SIZE_OPTIONS.some((opt) => opt.value === form.containerSize)) {
    errors.containerSize = "Please select a valid container size.";
  }

  if (!form.productName?.trim() || form.productName.trim().length < 2) {
    errors.productName = "Product name must be at least 2 characters.";
  }

  if (!String(form.productQuantity || "").trim()) {
    errors.productQuantity = "Product quantity is required.";
  }

  if (!["full", "partial"].includes(form.occupancyType)) {
    errors.occupancyType = "Please select container occupancy option.";
  }

  if (
    form.occupancyType === "partial" &&
    !String(form.occupiedSpace || "").trim()
  ) {
    errors.occupiedSpace =
      "Please enter required occupied space/quantity for partial container.";
  }

  return errors;
};
