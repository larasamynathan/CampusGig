// server/models/Deliverable.js
const mongoose = require("mongoose");

const uploadedFileSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, select: false },
    publicId: { type: String, default: "", select: false },
    resourceType: { type: String, enum: ["image", "raw"], default: "raw" },
    fileName: { type: String, required: true },
    fileType: { type: String, default: "" },
    size: { type: Number, default: 0 },
  },
  { _id: false }
);

const revisionEntrySchema = new mongoose.Schema(
  {
    submissionNumber: { type: Number, required: true },
    description: { type: String, default: "" },
    submissionNotes: { type: String, default: "" },
    uploadedFiles: { type: [uploadedFileSchema], default: [] },
    externalLink: { type: String, default: "" },
    status: {
      type: String,
      enum: ["submitted", "approved", "revision_requested"],
      default: "submitted",
    },
    clientFeedback: { type: String, default: "" },
    submittedAt: { type: Date, default: Date.now },
    reviewedAt: { type: Date, default: null },
  },
  { _id: false }
);

const deliverableSchema = new mongoose.Schema(
  {
    contract: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contract",
      required: [true, "Contract ID is required"],
    },
    submittedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Submitter ID is required"],
    },
    title: {
      type: String,
      required: [true, "Deliverable title is required"],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: [true, "Deliverable description is required"],
      trim: true,
      maxlength: 3000,
    },
    submissionNotes: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "",
    },
    uploadedFiles: {
      type: [uploadedFileSchema],
      default: [],
    },
    externalLink: {
      type: String,
      trim: true,
      default: "",
    },
    submissionStatus: {
      type: String,
      enum: ["submitted", "under_review", "approved", "revision_requested"],
      default: "submitted",
    },
    clientFeedback: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "",
    },
    submissionNumber: {
      type: Number,
      min: 1,
      default: 1,
    },
    version: {
      type: Number,
      min: 1,
      default: 1,
    },
    revisionHistory: {
      type: [revisionEntrySchema],
      default: [],
    },
  },
  { timestamps: true }
);

deliverableSchema.index({ contract: 1, createdAt: -1 });
deliverableSchema.index({ submittedBy: 1, submissionStatus: 1 });

module.exports = mongoose.model("Deliverable", deliverableSchema);
