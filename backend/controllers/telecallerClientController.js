import fs from "fs";
import path from "path";
import TelecallerClient from "../models/TelecallerClient.js";
import { PRODUCT_SHEETS_DIR } from "../middleware/uploadMiddleware.js";
import {
  hasMinLength,
  isValidEmail,
  isValidPhone,
  normalizePhone,
} from "../utils/validators.js";

export const SUPPORTED_CONTAINER_SIZES = ["20_feet", "40_feet"];
const VALID_OCCUPANCY_TYPES = ["full", "partial"];

const removeUploadedFile = (file) => {
  if (!file?.filename) return;
  const targetPath = path.resolve(PRODUCT_SHEETS_DIR, file.filename);
  if (targetPath.startsWith(PRODUCT_SHEETS_DIR) && fs.existsSync(targetPath)) {
    fs.unlink(targetPath, () => {});
  }
};

const removeStoredSheetByName = (filename) => {
  if (!filename) return;
  const targetPath = path.resolve(PRODUCT_SHEETS_DIR, path.basename(filename));
  if (targetPath.startsWith(PRODUCT_SHEETS_DIR) && fs.existsSync(targetPath)) {
    fs.unlink(targetPath, () => {});
  }
};

const validateClientPayload = (body) => {
  const {
    clientName,
    clientEmail,
    clientContact,
    clientCountry,
    containerSize,
    productName,
    productQuantity,
    occupancyType,
    occupiedSpace,
  } = body;

  if (!hasMinLength(clientName, 2)) {
    return "Client name must be at least 2 characters";
  }
  if (clientEmail?.trim() && !isValidEmail(clientEmail)) {
    return "Please enter a valid client email address";
  }
  if (clientContact?.trim() && !isValidPhone(clientContact)) {
    return "Please enter a valid 10 to 15 digit client contact number";
  }
  if (!hasMinLength(clientCountry, 2)) {
    return "Client country is required";
  }
  if (!SUPPORTED_CONTAINER_SIZES.includes(containerSize)) {
    return "Please select a valid container size (20 Feet or 40 Feet)";
  }
  if (!hasMinLength(productName, 2)) {
    return "Product name must be at least 2 characters";
  }
  if (!String(productQuantity || "").trim()) {
    return "Product quantity is required";
  }
  if (!VALID_OCCUPANCY_TYPES.includes(occupancyType)) {
    return "Please select Full Container or Partial Container Space";
  }
  if (occupancyType === "partial" && !String(occupiedSpace || "").trim()) {
    return "Please specify required occupied space/quantity for partial container";
  }

  return null;
};

const PENDING_STATUSES = ["pending", "draft"];
const SENT_STATUSES = ["sent_to_accounts", "finalized"];
const isSentStatus = (status) => SENT_STATUSES.includes(status);

const normalizeStatusInput = (status) => {
  if (status === "pending" || status === "draft") return "pending";
  if (status === "sent_to_accounts" || status === "finalized") {
    return "sent_to_accounts";
  }
  return "pending";
};

const canAccessRecord = (user, record) => {
  if (user.role === "admin") return true;
  if (user.role === "finance") return isSentStatus(record.status);
  if (user.role === "telecaller") {
    const ownerId = record.telecaller?._id || record.telecaller;
    return String(ownerId) === String(user._id);
  }
  return false;
};

export const getTelecallerClients = async (req, res) => {
  try {
    const {
      search = "",
      status = "all",
      containerSize = "all",
      occupancyType = "all",
      page = "1",
      limit = "10",
    } = req.query;

    const filter = {};

    if (req.user.role === "telecaller") {
      filter.telecaller = req.user._id;
    } else if (req.user.role === "finance") {
      filter.status = { $in: SENT_STATUSES };
    }

    if (req.user.role !== "finance" && status !== "all") {
      if (PENDING_STATUSES.includes(status)) {
        filter.status = { $in: PENDING_STATUSES };
      } else if (SENT_STATUSES.includes(status)) {
        filter.status = { $in: SENT_STATUSES };
      }
    }

    if (
      containerSize !== "all" &&
      SUPPORTED_CONTAINER_SIZES.includes(containerSize)
    ) {
      filter.containerSize = containerSize;
    }

    if (
      occupancyType !== "all" &&
      VALID_OCCUPANCY_TYPES.includes(occupancyType)
    ) {
      filter.occupancyType = occupancyType;
    }

    const q = String(search).trim();
    if (q) {
      const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [
        { clientName: regex },
        { clientCountry: regex },
        { productName: regex },
        { clientEmail: regex },
        { clientContact: regex },
      ];
    }

    const pageNum = Math.max(parseInt(page, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit, 10) || 10, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const [records, total] = await Promise.all([
      TelecallerClient.find(filter)
        .populate("telecaller", "name email contact role")
        .sort(
          req.user.role === "finance"
            ? { forwardedToAccountsAt: -1, submittedAt: -1, createdAt: -1 }
            : { createdAt: -1 }
        )
        .skip(skip)
        .limit(limitNum),
      TelecallerClient.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      records,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.max(Math.ceil(total / limitNum), 1),
      },
    });
  } catch (error) {
    console.error("Get Telecaller Clients Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch client records",
    });
  }
};

export const getTelecallerClientById = async (req, res) => {
  try {
    const record = await TelecallerClient.findById(req.params.id).populate(
      "telecaller",
      "name email contact role"
    );

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Client record not found",
      });
    }

    if (!canAccessRecord(req.user, record)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this record",
      });
    }

    return res.status(200).json({ success: true, record });
  } catch (error) {
    console.error("Get Telecaller Client By Id Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to fetch client record",
    });
  }
};

export const createTelecallerClient = async (req, res) => {
  try {
    const validationError = validateClientPayload(req.body);
    if (validationError) {
      removeUploadedFile(req.file);
      return res.status(400).json({ success: false, message: validationError });
    }

    const {
      clientName,
      clientEmail,
      clientContact,
      clientCountry,
      clientAddress,
      containerSize,
      productName,
      productDescription,
      productQuantity,
      productDetails,
      occupancyType,
      occupiedSpace,
      status,
      submissionToken,
    } = req.body;

    const cleanToken = submissionToken?.trim() || null;
    if (cleanToken) {
      const duplicate = await TelecallerClient.findOne({
        telecaller: req.user._id,
        submissionToken: cleanToken,
      });
      if (duplicate) {
        removeUploadedFile(req.file);
        return res.status(409).json({
          success: false,
          message: "Duplicate submission detected. Record already saved.",
        });
      }
    }

    const resolvedStatus = status
      ? normalizeStatusInput(status)
      : "pending";
    const now = new Date();

    const record = await TelecallerClient.create({
      clientName: clientName.trim(),
      clientEmail: clientEmail?.toLowerCase().trim() || "",
      clientContact: clientContact?.trim() ? normalizePhone(clientContact) : "",
      clientCountry: clientCountry.trim(),
      clientAddress: clientAddress?.trim() || "",
      containerSize,
      productName: productName.trim(),
      productDescription: productDescription?.trim() || "",
      productQuantity: String(productQuantity).trim(),
      productDetails: productDetails?.trim() || "",
      productSheet: req.file
        ? {
            originalName: req.file.originalname,
            filename: req.file.filename,
            mimeType: req.file.mimetype,
            size: req.file.size,
          }
        : {
            originalName: "",
            filename: "",
            mimeType: "",
            size: 0,
          },
      occupancyType,
      occupiedSpace:
        occupancyType === "partial" ? String(occupiedSpace).trim() : "",
      status: resolvedStatus,
      submissionToken: cleanToken,
      submittedAt: resolvedStatus === "sent_to_accounts" ? now : null,
      forwardedToAccountsAt: resolvedStatus === "sent_to_accounts" ? now : null,
      telecaller: req.user._id,
    });

    await record.populate("telecaller", "name email contact role");

    return res.status(201).json({
      success: true,
      message:
        resolvedStatus === "sent_to_accounts"
          ? "Deal Closed — client record forwarded to Accounts"
          : "Client requirements saved as Pending",
      record,
    });
  } catch (error) {
    removeUploadedFile(req.file);
    if (error?.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Duplicate submission detected. Record already saved.",
      });
    }
    console.error("Create Telecaller Client Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to save client details",
    });
  }
};

export const updateTelecallerClient = async (req, res) => {
  try {
    const record = await TelecallerClient.findById(req.params.id);
    if (!record) {
      removeUploadedFile(req.file);
      return res.status(404).json({
        success: false,
        message: "Client record not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      String(record.telecaller) !== String(req.user._id)
    ) {
      removeUploadedFile(req.file);
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this record",
      });
    }

    if (isSentStatus(record.status) && req.user.role !== "admin") {
      removeUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: "Deal Closed records cannot be modified",
      });
    }

    const validationError = validateClientPayload(req.body);
    if (validationError) {
      removeUploadedFile(req.file);
      return res.status(400).json({ success: false, message: validationError });
    }

    const {
      clientName,
      clientEmail,
      clientContact,
      clientCountry,
      clientAddress,
      containerSize,
      productName,
      productDescription,
      productQuantity,
      productDetails,
      occupancyType,
      occupiedSpace,
      status,
    } = req.body;

    record.clientName = clientName.trim();
    record.clientEmail = clientEmail?.toLowerCase().trim() || "";
    record.clientContact = clientContact?.trim()
      ? normalizePhone(clientContact)
      : "";
    record.clientCountry = clientCountry.trim();
    record.clientAddress = clientAddress?.trim() || "";
    record.containerSize = containerSize;
    record.productName = productName.trim();
    record.productDescription = productDescription?.trim() || "";
    record.productQuantity = String(productQuantity).trim();
    record.productDetails = productDetails?.trim() || "";
    record.occupancyType = occupancyType;
    record.occupiedSpace =
      occupancyType === "partial" ? String(occupiedSpace).trim() : "";

    if (req.file) {
      removeStoredSheetByName(record.productSheet?.filename);
      record.productSheet = {
        originalName: req.file.originalname,
        filename: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size,
      };
    }

    const targetStatus = status ? normalizeStatusInput(status) : record.status;
    if (targetStatus === "sent_to_accounts" && !isSentStatus(record.status)) {
      const now = new Date();
      record.status = "sent_to_accounts";
      record.submittedAt = now;
      record.forwardedToAccountsAt = now;
    } else if (!isSentStatus(record.status)) {
      record.status = "pending";
    }

    await record.save();
    await record.populate("telecaller", "name email contact role");

    return res.status(200).json({
      success: true,
      message:
        record.status === "sent_to_accounts"
          ? "Deal Closed — client record forwarded to Accounts"
          : "Pending client requirements updated successfully",
      record,
    });
  } catch (error) {
    removeUploadedFile(req.file);
    console.error("Update Telecaller Client Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update client record",
    });
  }
};

export const finalizeTelecallerClient = async (req, res) => {
  try {
    const record = await TelecallerClient.findById(req.params.id);
    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Client record not found",
      });
    }

    if (
      req.user.role !== "admin" &&
      String(record.telecaller) !== String(req.user._id)
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to finalize this record",
      });
    }

    if (isSentStatus(record.status)) {
      return res.status(400).json({
        success: false,
        message: "Deal is already marked closed and forwarded to Accounts",
      });
    }

    const validationError = validateClientPayload(record);
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const now = new Date();
    record.status = "sent_to_accounts";
    record.submittedAt = now;
    record.forwardedToAccountsAt = now;
    await record.save();
    await record.populate("telecaller", "name email contact role");

    return res.status(200).json({
      success: true,
      message: "Deal Closed — client record forwarded to Accounts",
      record,
    });
  } catch (error) {
    console.error("Finalize Telecaller Client Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to finalize client record",
    });
  }
};

export const downloadProductSheet = async (req, res) => {
  try {
    const record = await TelecallerClient.findById(req.params.id);
    if (!record) {
      return res.status(404).json({
        success: false,
        message: "Client record not found",
      });
    }

    if (!canAccessRecord(req.user, record)) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this document",
      });
    }

    const storedFilename = record.productSheet?.filename;
    if (!storedFilename) {
      return res.status(404).json({
        success: false,
        message: "No product sheet attached to this record",
      });
    }

    const filePath = path.resolve(
      PRODUCT_SHEETS_DIR,
      path.basename(storedFilename)
    );
    if (!filePath.startsWith(PRODUCT_SHEETS_DIR) || !fs.existsSync(filePath)) {
      return res.status(404).json({
        success: false,
        message: "Product sheet file not found on server",
      });
    }

    const downloadName = record.productSheet.originalName || storedFilename;
    if (req.query.view === "1") {
      if (record.productSheet.mimeType) {
        res.setHeader("Content-Type", record.productSheet.mimeType);
      }
      res.setHeader(
        "Content-Disposition",
        `inline; filename="${downloadName.replace(/"/g, "")}"`
      );
      return res.sendFile(filePath);
    }

    return res.download(filePath, downloadName);
  } catch (error) {
    console.error("Download Product Sheet Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to download product sheet",
    });
  }
};
