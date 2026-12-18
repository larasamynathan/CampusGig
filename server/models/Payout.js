// server/models/Payout.js
const mongoose = require("mongoose");

const payoutAuditSchema = new mongoose.Schema(
  {
    status: { type: String, required: true },
    note: { type: String, default: "" },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const payoutSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
    },
    contract: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contract",
      required: [true, "Contract ID is required"],
      unique: true, // Prevent duplicate payouts for the same contract
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      required: [true, "Payment ID is required"],
      unique: true, // Prevent duplicate payouts for the same payment
    },
    grossAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    platformCommission: {
      type: Number,
      required: true,
      min: 0,
    },
    netAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    currency: {
      type: String,
      default: "INR",
    },
    status: {
      type: String,
      enum: ["pending", "processing", "paid", "failed"],
      default: "pending",
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
    payoutReference: {
      type: String,
      trim: true,
      default: "",
    },
    processedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "Simulated academic payout pending admin settlement.",
    },
    paidAt: {
      type: Date,
      default: null,
    },
    auditTrail: {
      type: [payoutAuditSchema],
      default: [],
    },
  },
  { timestamps: true }
);

payoutSchema.index({ student: 1, status: 1, createdAt: -1 });

module.exports = mongoose.model("Payout", payoutSchema);
