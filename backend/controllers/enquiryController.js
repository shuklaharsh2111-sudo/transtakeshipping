import Enquiry from "../models/Enquiry.js";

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

    if (!customerName?.trim() || !phone?.trim() || !origin?.trim() || !destination?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Customer name, phone, origin, and destination are required",
      });
    }

    const enquiry = await Enquiry.create({
      customerName: customerName.trim(),
      companyName: companyName?.trim() || "",
      email: email?.toLowerCase().trim() || "",
      phone: phone.trim(),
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

    if (customerName !== undefined) {
      if (!customerName.trim()) {
        return res.status(400).json({
          success: false,
          message: "Customer name cannot be empty",
        });
      }
      enquiry.customerName = customerName.trim();
    }
    if (companyName !== undefined) enquiry.companyName = companyName.trim();
    if (email !== undefined) enquiry.email = email.toLowerCase().trim();
    if (phone !== undefined) {
      if (!phone.trim()) {
        return res.status(400).json({
          success: false,
          message: "Phone cannot be empty",
        });
      }
      enquiry.phone = phone.trim();
    }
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
