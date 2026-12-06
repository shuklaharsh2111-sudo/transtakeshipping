import Shipment from "../models/Shipment.js";
import Customer from "../models/Customer.js";
import { hasMinLength, isValidTrackingNumber } from "../utils/validators.js";

const VALID_MODES = ["sea", "air", "road"];
const VALID_STATUSES = [
  "booked",
  "in_transit",
  "customs_clearance",
  "delivered",
  "cancelled",
];

const generateTrackingNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randPart = Math.floor(1000 + Math.random() * 9000);
  return `TS-${datePart}-${randPart}`;
};

const validateShipmentFields = ({
  trackingNumber,
  customerName,
  origin,
  destination,
  estimatedDelivery,
}) => {
  if (trackingNumber?.trim() && !isValidTrackingNumber(trackingNumber)) {
    return "Tracking number must be 4-30 alphanumeric characters or hyphens";
  }
  if (!hasMinLength(customerName, 2)) {
    return "Customer / Company name must be at least 2 characters";
  }
  if (!hasMinLength(origin, 2) || !hasMinLength(destination, 2)) {
    return "Origin and destination must be at least 2 characters";
  }
  if (origin.trim().toLowerCase() === destination.trim().toLowerCase()) {
    return "Origin and destination cannot be the same";
  }
  if (estimatedDelivery && Number.isNaN(new Date(estimatedDelivery).getTime())) {
    return "Please enter a valid estimated delivery date";
  }
  return null;
};

export const getShipments = async (req, res) => {
  try {
    const shipments = await Shipment.find()
      .populate("customer", "companyName contactPerson")
      .sort({ createdAt: -1 });
    return res.status(200).json({ success: true, shipments });
  } catch (error) {
    console.error("Get Shipments Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch shipments",
    });
  }
};

export const createShipment = async (req, res) => {
  try {
    const {
      trackingNumber,
      customerId,
      customerName,
      mode,
      origin,
      destination,
      cargoDescription,
      weight,
      status,
      estimatedDelivery,
    } = req.body;

    let resolvedCustomerName = customerName?.trim() || "";
    let resolvedCustomerId = null;

    if (customerId) {
      const customerDoc = await Customer.findById(customerId);
      if (customerDoc) {
        resolvedCustomerId = customerDoc._id;
        if (!resolvedCustomerName) {
          resolvedCustomerName = customerDoc.companyName;
        }
      }
    }

    const validationError = validateShipmentFields({
      trackingNumber,
      customerName: resolvedCustomerName,
      origin,
      destination,
      estimatedDelivery,
    });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const code = trackingNumber?.trim()
      ? trackingNumber.trim().toUpperCase()
      : generateTrackingNumber();

    const existing = await Shipment.findOne({ trackingNumber: code });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: "Tracking number already exists",
      });
    }

    const shipment = await Shipment.create({
      trackingNumber: code,
      customer: resolvedCustomerId,
      customerName: resolvedCustomerName,
      mode: VALID_MODES.includes(mode) ? mode : "sea",
      origin: origin.trim(),
      destination: destination.trim(),
      cargoDescription: cargoDescription?.trim() || "",
      weight: weight?.trim() || "",
      status: VALID_STATUSES.includes(status) ? status : "booked",
      estimatedDelivery: estimatedDelivery ? new Date(estimatedDelivery) : null,
      createdBy: req.user._id,
    });

    return res.status(201).json({
      success: true,
      message: "Shipment created successfully",
      shipment,
    });
  } catch (error) {
    console.error("Create Shipment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to create shipment",
    });
  }
};

export const updateShipment = async (req, res) => {
  try {
    const shipment = await Shipment.findById(req.params.id);
    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found",
      });
    }

    const {
      customerId,
      customerName,
      mode,
      origin,
      destination,
      cargoDescription,
      weight,
      status,
      estimatedDelivery,
    } = req.body;

    let resolvedCustomerName =
      customerName !== undefined ? customerName : shipment.customerName;

    if (customerId !== undefined) {
      if (customerId) {
        const customerDoc = await Customer.findById(customerId);
        if (customerDoc) {
          shipment.customer = customerDoc._id;
          resolvedCustomerName = customerName?.trim() || customerDoc.companyName;
        }
      } else {
        shipment.customer = null;
      }
    }

    const validationError = validateShipmentFields({
      trackingNumber: "",
      customerName: resolvedCustomerName,
      origin: origin !== undefined ? origin : shipment.origin,
      destination:
        destination !== undefined ? destination : shipment.destination,
      estimatedDelivery:
        estimatedDelivery !== undefined
          ? estimatedDelivery
          : shipment.estimatedDelivery,
    });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    shipment.customerName = resolvedCustomerName.trim();
    if (mode && VALID_MODES.includes(mode)) shipment.mode = mode;
    if (origin !== undefined) shipment.origin = origin.trim();
    if (destination !== undefined) shipment.destination = destination.trim();
    if (cargoDescription !== undefined) {
      shipment.cargoDescription = cargoDescription.trim();
    }
    if (weight !== undefined) shipment.weight = weight.trim();
    if (status && VALID_STATUSES.includes(status)) shipment.status = status;
    if (estimatedDelivery !== undefined) {
      shipment.estimatedDelivery = estimatedDelivery
        ? new Date(estimatedDelivery)
        : null;
    }

    await shipment.save();

    return res.status(200).json({
      success: true,
      message: "Shipment updated successfully",
      shipment,
    });
  } catch (error) {
    console.error("Update Shipment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update shipment",
    });
  }
};

export const deleteShipment = async (req, res) => {
  try {
    const shipment = await Shipment.findByIdAndDelete(req.params.id);
    if (!shipment) {
      return res.status(404).json({
        success: false,
        message: "Shipment not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Shipment deleted successfully",
    });
  } catch (error) {
    console.error("Delete Shipment Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete shipment",
    });
  }
};
