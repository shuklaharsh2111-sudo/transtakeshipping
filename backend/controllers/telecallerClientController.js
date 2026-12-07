import fs from "fs";
import path from "path";
import crypto from "crypto";
import TelecallerClient from "../models/TelecallerClient.js";
import { PRODUCT_SHEETS_DIR } from "../middleware/uploadMiddleware.js";
import { findMatchingCountry } from "../routes/countryRoutes.js";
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
    fs.unlink(targetPath, () => { });
  }
};

const removeStoredSheetByName = (filename) => {
  if (!filename) return;
  const targetPath = path.resolve(PRODUCT_SHEETS_DIR, path.basename(filename));
  if (targetPath.startsWith(PRODUCT_SHEETS_DIR) && fs.existsSync(targetPath)) {
    fs.unlink(targetPath, () => { });
  }
};

const validateBasicClientPayload = (body) => {
  const { clientName, clientEmail, clientContact, clientCountry } = body;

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
  return null;
};

const validateClientPayload = (body) => {
  const basicError = validateBasicClientPayload(body);
  if (basicError) return basicError;

  const {
    shipFromCountry,
    shipToCountry,
    containerSize,
    productName,
    productQuantity,
    occupancyType,
    occupiedSpace,
  } = body;

  if (!findMatchingCountry(shipFromCountry)) {
    return "Please select a valid Ship From Country";
  }
  if (!findMatchingCountry(shipToCountry)) {
    return "Please select a valid Ship To Country";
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
  if (status === "awaiting_client") return "awaiting_client";
  if (status === "pending" || status === "draft") return "pending";
  if (status === "sent_to_accounts" || status === "finalized") {
    return "sent_to_accounts";
  }
  return "awaiting_client";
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
      if (status === "awaiting_client") {
        filter.status = "awaiting_client";
      } else if (PENDING_STATUSES.includes(status)) {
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
        { shipFromCountry: regex },
        { shipToCountry: regex },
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
    const resolvedStatus = req.body.status
      ? normalizeStatusInput(req.body.status)
      : "awaiting_client";

    const validationError =
      resolvedStatus === "awaiting_client"
        ? validateBasicClientPayload(req.body)
        : validateClientPayload(req.body);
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
      shipFromCountry,
      shipToCountry,
      containerSize,
      productName,
      productDescription,
      productQuantity,
      productDetails,
      occupancyType,
      occupiedSpace,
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

    const now = new Date();
    const requirementToken = crypto.randomBytes(24).toString("hex");

    const record = await TelecallerClient.create({
      clientName: clientName.trim(),
      clientEmail: clientEmail?.toLowerCase().trim() || "",
      clientContact: clientContact?.trim() ? normalizePhone(clientContact) : "",
      clientCountry: clientCountry.trim(),
      clientAddress: clientAddress?.trim() || "",
      shipFromCountry:
        resolvedStatus === "awaiting_client"
          ? findMatchingCountry(shipFromCountry) || ""
          : findMatchingCountry(shipFromCountry),
      shipToCountry:
        resolvedStatus === "awaiting_client"
          ? findMatchingCountry(shipToCountry) || ""
          : findMatchingCountry(shipToCountry),
      containerSize:
        resolvedStatus === "awaiting_client"
          ? containerSize || ""
          : containerSize,
      productName: productName?.trim() || "",
      productDescription: productDescription?.trim() || "",
      productQuantity: productQuantity ? String(productQuantity).trim() : "",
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
      occupancyType:
        resolvedStatus === "awaiting_client"
          ? occupancyType || ""
          : occupancyType,
      occupiedSpace:
        occupancyType === "partial" ? String(occupiedSpace || "").trim() : "",
      status: resolvedStatus,
      requirementToken,
      submissionToken: cleanToken,
      submittedAt: resolvedStatus === "sent_to_accounts" ? now : null,
      forwardedToAccountsAt: resolvedStatus === "sent_to_accounts" ? now : null,
      telecaller: req.user._id,
    });

    await record.populate("telecaller", "name email contact role");

    return res.status(201).json({
      success: true,
      message:
        resolvedStatus === "awaiting_client"
          ? "Client requirement link generated successfully"
          : resolvedStatus === "sent_to_accounts"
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
      shipFromCountry,
      shipToCountry,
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
    record.shipFromCountry = findMatchingCountry(shipFromCountry);
    record.shipToCountry = findMatchingCountry(shipToCountry);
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

export const markSentToClient = async (req, res) => {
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
        message: "You are not authorized to share this record",
      });
    }

    const channel = String(req.body?.channel || "").toLowerCase().trim();
    if (!["email", "whatsapp", "copy", "print"].includes(channel)) {
      return res.status(400).json({
        success: false,
        message: "Invalid share channel",
      });
    }

    if (channel === "email" && !record.clientEmail?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Client email address is missing on this record",
      });
    }

    if (channel === "whatsapp" && !record.clientContact?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Client contact number is missing on this record",
      });
    }

    record.sentToClientAt = new Date();
    record.sentToClientVia = channel;
    await record.save();
    await record.populate("telecaller", "name email contact role");

    return res.status(200).json({
      success: true,
      message: `Client requirements marked as shared via ${channel}`,
      record,
    });
  } catch (error) {
    console.error("Mark Sent To Client Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to update client share status",
    });
  }
};

export const getPublicClientForm = async (req, res) => {
  try {
    const token = String(req.params.token || "").trim();
    if (!token) {
      return res.status(400).json({
        success: false,
        message: "Invalid requirement link",
      });
    }

    const record = await TelecallerClient.findOne({ requirementToken: token });
    if (!record) {
      return res.status(404).json({
        success: false,
        message: "This requirement link is invalid or expired",
      });
    }

    const alreadySubmitted = record.status !== "awaiting_client";

    return res.status(200).json({
      success: true,
      alreadySubmitted,
      client: {
        clientName: record.clientName,
        clientEmail: record.clientEmail,
        clientContact: record.clientContact,
        clientCountry: record.clientCountry,
        clientAddress: record.clientAddress,
        shipFromCountry: record.shipFromCountry,
        shipToCountry: record.shipToCountry,
        containerSize: record.containerSize,
        occupancyType: record.occupancyType,
        occupiedSpace: record.occupiedSpace,
        productName: record.productName,
        productDescription: record.productDescription,
        productQuantity: record.productQuantity,
        productDetails: record.productDetails,
        productSheetName: record.productSheet?.originalName || "",
        clientSubmittedAt: record.clientSubmittedAt,
      },
    });
  } catch (error) {
    console.error("Get Public Client Form Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load requirement form",
    });
  }
};

export const submitPublicClientForm = async (req, res) => {
  try {
    const token = String(req.params.token || "").trim();
    if (!token) {
      removeUploadedFile(req.file);
      return res.status(400).json({
        success: false,
        message: "Invalid requirement link",
      });
    }

    const record = await TelecallerClient.findOne({ requirementToken: token });
    if (!record) {
      removeUploadedFile(req.file);
      return res.status(404).json({
        success: false,
        message: "This requirement link is invalid or expired",
      });
    }

    if (record.status !== "awaiting_client") {
      removeUploadedFile(req.file);
      return res.status(409).json({
        success: false,
        message: "Requirements have already been submitted for this link",
      });
    }

    const merged = {
      clientName: req.body.clientName ?? record.clientName,
      clientEmail: req.body.clientEmail ?? record.clientEmail,
      clientContact: req.body.clientContact ?? record.clientContact,
      clientCountry: req.body.clientCountry ?? record.clientCountry,
      clientAddress: req.body.clientAddress ?? record.clientAddress,
      shipFromCountry: req.body.shipFromCountry ?? record.shipFromCountry,
      shipToCountry: req.body.shipToCountry ?? record.shipToCountry,
      containerSize: req.body.containerSize,
      productName: req.body.productName,
      productDescription: req.body.productDescription ?? "",
      productQuantity: req.body.productQuantity,
      productDetails: req.body.productDetails ?? "",
      occupancyType: req.body.occupancyType,
      occupiedSpace: req.body.occupiedSpace ?? "",
    };

    const validationError = validateClientPayload(merged);
    if (validationError) {
      removeUploadedFile(req.file);
      return res.status(400).json({ success: false, message: validationError });
    }

    record.clientName = merged.clientName.trim();
    record.clientEmail = merged.clientEmail?.toLowerCase().trim() || "";
    record.clientContact = merged.clientContact?.trim()
      ? normalizePhone(merged.clientContact)
      : "";
    record.clientCountry = merged.clientCountry.trim();
    record.clientAddress = merged.clientAddress?.trim() || "";
    record.shipFromCountry = findMatchingCountry(merged.shipFromCountry);
    record.shipToCountry = findMatchingCountry(merged.shipToCountry);
    record.containerSize = merged.containerSize;
    record.productName = merged.productName.trim();
    record.productDescription = merged.productDescription?.trim() || "";
    record.productQuantity = String(merged.productQuantity).trim();
    record.productDetails = merged.productDetails?.trim() || "";
    record.occupancyType = merged.occupancyType;
    record.occupiedSpace =
      merged.occupancyType === "partial"
        ? String(merged.occupiedSpace).trim()
        : "";

    if (req.file) {
      removeStoredSheetByName(record.productSheet?.filename);
      record.productSheet = {
        originalName: req.file.originalname,
        filename: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size,
      };
    }

    record.clientResponseStatus = "responded";
    record.nextFollowUpAt = null;
    record.clientSubmittedAt = new Date();
    await record.save();

    return res.status(200).json({
      success: true,
      message:
        "Thank you! Your shipping requirements have been submitted to TranStake Shipping Solutions.",
    });
  } catch (error) {
    removeUploadedFile(req.file);
    console.error("Submit Public Client Form Error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to submit requirements. Please try again.",
    });
  }
};


export const getTelecallerFollowups = async (req, res) => {
  try {
    const {
      responseStatus = "all",
      search = "",
    } = req.query;

    const filter = {
      sentToClientAt: { $ne: null },
    };

    if (req.user.role === "telecaller") {
      filter.telecaller = req.user._id;
    }

    if (responseStatus === "pending" || responseStatus === "responded") {
      filter.clientResponseStatus = responseStatus;
    }

    const q = String(search).trim();

    if (q) {
      const regex = new RegExp(
        q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
        "i"
      );

      filter.$or = [
        { clientName: regex },
        { clientEmail: regex },
        { clientContact: regex },
        { clientCountry: regex },
        { productName: regex },
      ];
    }

    const records = await TelecallerClient.find(filter)
      .populate("telecaller", "name email contact role")
      .populate("followUps.createdBy", "name")
      .sort({ nextFollowUpAt: 1, sentToClientAt: -1 });

    return res.status(200).json({
      success: true,
      records,
    });
  } catch (error) {
    console.error("Get Telecaller Followups Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch client follow-ups",
    });
  }
};

export const updateTelecallerFollowup = async (req, res) => {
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
        message: "You are not authorized to update this follow-up",
      });
    }

    const {
      note,
      nextFollowUpAt,
      responseStatus,
    } = req.body;

    if (
      responseStatus !== undefined &&
      !["pending", "responded"].includes(responseStatus)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid client response status",
      });
    }

    if (note !== undefined && !String(note).trim()) {
      return res.status(400).json({
        success: false,
        message: "Follow-up note cannot be empty",
      });
    }

    if (nextFollowUpAt) {
      const parsedDate = new Date(nextFollowUpAt);

      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: "Invalid next follow-up date",
        });
      }

      record.nextFollowUpAt = parsedDate;
    } else if (nextFollowUpAt === "") {
      record.nextFollowUpAt = null;
    }

    if (note !== undefined) {
      record.followUps.push({
        note: String(note).trim(),
        nextFollowUpAt: record.nextFollowUpAt,
        createdBy: req.user._id,
        createdAt: new Date(),
      });
    }

    if (responseStatus !== undefined) {
      record.clientResponseStatus = responseStatus;

      if (responseStatus === "responded") {
        record.nextFollowUpAt = null;
      }
    }

    await record.save();

    await record.populate("telecaller", "name email contact role");
    await record.populate("followUps.createdBy", "name");

    return res.status(200).json({
      success: true,
      message: "Client follow-up updated successfully",
      record,
    });
  } catch (error) {
    console.error("Update Telecaller Followup Error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update client follow-up",
    });
  }
};
