import mongoose from "mongoose";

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
    containerSize: {
      type: String,
      required: true,
      trim: true,
      default: "20_feet",
    },
    productName: {
      type: String,
      required: true,
      trim: true,
    },
    productDescription: {
      type: String,
      trim: true,
      default: "",
    },
    productQuantity: {
      type: String,
      required: true,
      trim: true,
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
      enum: ["full", "partial"],
      required: true,
      default: "full",
    },
    occupiedSpace: {
      type: String,
      trim: true,
      default: "",
    },
    status: {
      type: String,
      enum: ["pending", "sent_to_accounts", "draft", "finalized"],
      default: "pending",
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

const TelecallerClient = mongoose.model(
  "TelecallerClient",
  telecallerClientSchema
);

export default TelecallerClient;
