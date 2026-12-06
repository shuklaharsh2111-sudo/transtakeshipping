import Enquiry from "../models/Enquiry.js";
import {
  hasMinLength,
  isValidEmail,
  isValidPhone,
  normalizePhone,
} from "../utils/validators.js";

const VALID_SERVICES = [
  "freight_forwarding",
  "customs_clearing",
  "air_freight",
  "sea_freight",
  "warehousing",
];

const VALID_STATUSES = [
  "pending",
  "in_progress",
  "quoted",
  "converted",
  "closed",
];

const validateEnquiryFields = ({
  customerName,
  phone,
  email,
  origin,
  destination,
}) => {
  if (!hasMinLength(customerName, 2)) {
    return "Customer name must be at least 2 characters";
  }
  if (!isValidPhone(phone)) {
    return "Please enter a valid 10 to 15 digit phone number";
  }
  if (email?.trim() && !isValidEmail(email)) {
    return "Please enter a valid email address";
  }
  if (!hasMinLength(origin, 2) || !hasMinLength(destination, 2)) {
    return "Origin and destination must be at least 2 characters";
  }
  if (origin.trim().toLowerCase() === destination.trim().toLowerCase()) {
    return "Origin and destination cannot be the same";
  }
  return null;
};

export const getEnquiries = async (req, res) => {
  try {
    const enquiries = await Enquiry.find().sort({ createdAt: -1 });
    return res.status(200).json({ success: true, enquiries });
  } catch (error) {
    console.error("Get Enquiries Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch enquiries",
    });
  }
};

export const createEnquiry = async (req, res) => {
  try {
    const validationError = validateEnquiryFields(req.body);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const {
      customerName,
      companyName,
      email,
      phone,
      serviceType,
      origin,
      destination,
      cargoDetails,
      status,
      notes,
    } = req.body;

    const enquiry = await Enquiry.create({
      customerName: customerName.trim(),
      companyName: companyName?.trim() || "",
      email: email?.toLowerCase().trim() || "",
      phone: normalizePhone(phone),
      serviceType: VALID_SERVICES.includes(serviceType)
        ? serviceType
        : "freight_forwarding",
      origin: origin.trim(),
      destination: destination.trim(),
      cargoDetails: cargoDetails?.trim() || "",
      status: VALID_STATUSES.includes(status) ? status : "pending",
      notes: notes?.trim() || "",
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Enquiry created successfully",
      enquiry,
    });
  } catch (error) {
    console.error("Create Enquiry Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create enquiry",
    });
  }
};

export const updateEnquiry = async (req, res) => {
  try {
    const enquiry = await Enquiry.findById(req.params.id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Enquiry not found",
      });
    }

    const merged = {
      customerName:
        req.body.customerName !== undefined
          ? req.body.customerName
          : enquiry.customerName,
      phone: req.body.phone !== undefined ? req.body.phone : enquiry.phone,
      email: req.body.email !== undefined ? req.body.email : enquiry.email,
      origin: req.body.origin !== undefined ? req.body.origin : enquiry.origin,
      destination:
        req.body.destination !== undefined
          ? req.body.destination
          : enquiry.destination,
    };

    const validationError = validateEnquiryFields(merged);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const {
      customerName,
      companyName,
      email,
      phone,
      serviceType,
      origin,
      destination,
      cargoDetails,
      status,
      notes,
    } = req.body;

    if (customerName !== undefined) enquiry.customerName = customerName.trim();
    if (companyName !== undefined) enquiry.companyName = companyName.trim();
    if (email !== undefined) enquiry.email = email.toLowerCase().trim();
    if (phone !== undefined) enquiry.phone = normalizePhone(phone);
    if (serviceType && VALID_SERVICES.includes(serviceType)) {
      enquiry.serviceType = serviceType;
    }
    if (origin !== undefined) enquiry.origin = origin.trim();
    if (destination !== undefined) enquiry.destination = destination.trim();
    if (cargoDetails !== undefined) enquiry.cargoDetails = cargoDetails.trim();
    if (status && VALID_STATUSES.includes(status)) {
      enquiry.status = status;
    }
    if (notes !== undefined) enquiry.notes = notes.trim();

    await enquiry.save();

    return res.status(200).json({
      success: true,
      message: "Enquiry updated successfully",
      enquiry,
    });
  } catch (error) {
    console.error("Update Enquiry Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update enquiry",
    });
  }
};

export const deleteEnquiry = async (req, res) => {
  try {
    const enquiry = await Enquiry.findByIdAndDelete(req.params.id);
    if (!enquiry) {
      return res.status(404).json({
        success: false,
        message: "Enquiry not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Enquiry deleted successfully",
    });
  } catch (error) {
    console.error("Delete Enquiry Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete enquiry",
    });
  }
};
