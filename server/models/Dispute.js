// server/models/Dispute.js
const mongoose = require("mongoose");

const disputeSchema = new mongoose.Schema(
  {
    contract: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contract",
      required: [true, "Contract ID is required"],
    },
    raisedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Raised by user ID is required"],
    },
    againstUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    reason: {
      type: String,
      required: [true, "Dispute reason is required"],
      trim: true,
      maxlength: 1000,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: "",
    },
    evidenceUrls: {
      type: [String],
      default: [],
    },
    resolutionStatus: {
      type: String,
      enum: ["open", "investigating", "resolved_student", "resolved_client", "closed"],
      default: "open",
    },
    resolutionNotes: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "",
    },
    resolvedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  { timestamps: true }
);

disputeSchema.index({ contract: 1 });
disputeSchema.index({ resolutionStatus: 1, createdAt: -1 });

module.exports = mongoose.model("Dispute", disputeSchema);
