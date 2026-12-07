
import mongoose from "mongoose";

const followUpSchema = new mongoose.Schema(
  {
    note: {
      type: String,
      trim: true,
      required: true,
    },
    nextFollowUpAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: true }
);

const telecallerClientSchema = new mongoose.Schema(
  {
    clientName: {
      type: String,
      required: true,
      trim: true,
    },
    clientEmail: {
      type: String,
      lowercase: true,
      trim: true,
      default: "",
    },
    clientContact: {
      type: String,
      trim: true,
      default: "",
    },
    clientCountry: {
      type: String,
      required: true,
      trim: true,
    },
    clientAddress: {
      type: String,
      trim: true,
      default: "",
    },
    shipFromCountry: {
      type: String,
      trim: true,
      default: "",
    },
    shipToCountry: {
      type: String,
      trim: true,
      default: "",
    },
    containerSize: {
      type: String,
      trim: true,
      default: "",
    },
    productName: {
      type: String,
      trim: true,
      default: "",
    },
    productDescription: {
      type: String,
      trim: true,
      default: "",
    },
    productQuantity: {
      type: String,
      trim: true,
      default: "",
    },
    productDetails: {
      type: String,
      trim: true,
      default: "",
    },
    productSheet: {
      originalName: { type: String, default: "" },
      filename: { type: String, default: "" },
      mimeType: { type: String, default: "" },
      size: { type: Number, default: 0 },
    },
    occupancyType: {
      type: String,
      enum: ["", "full", "partial"],
      default: "",
    },
    occupiedSpace: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: [
        "awaiting_client",
        "pending",
        "sent_to_accounts",
        "draft",
        "finalized",
      ],
      default: "awaiting_client",
    },

    // Client response tracking
    clientResponseStatus: {
      type: String,
      enum: ["pending", "responded"],
      default: "pending",
    },

    // Follow-up history
    followUps: {
      type: [followUpSchema],
      default: [],
    },

    // Latest scheduled follow-up date
    nextFollowUpAt: {
      type: Date,
      default: null,
    },

    requirementToken: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    clientSubmittedAt: {
      type: Date,
      default: null,
    },
    submissionToken: {
      type: String,
      trim: true,
      default: null,
    },
    submittedAt: {
      type: Date,
      default: null,
    },
    forwardedToAccountsAt: {
      type: Date,
      default: null,
    },
    sentToClientAt: {
      type: Date,
      default: null,
    },
    sentToClientVia: {
      type: String,
      enum: ["", "email", "whatsapp", "copy", "print"],
      default: "",
    },
    telecaller: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

telecallerClientSchema.index(
  { telecaller: 1, submissionToken: 1 },
  {
    unique: true,
    partialFilterExpression: { submissionToken: { $type: "string" } },
  }
);

telecallerClientSchema.index({
  telecaller: 1,
  sentToClientAt: -1,
  nextFollowUpAt: 1,
});

const TelecallerClient = mongoose.model(
  "TelecallerClient",
  telecallerClientSchema
);

export default TelecallerClient;
