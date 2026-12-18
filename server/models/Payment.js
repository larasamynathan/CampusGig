// server/models/Payment.js
const mongoose = require("mongoose");

const auditLogSchema = new mongoose.Schema(
  {
    event: { type: String, required: true },
    status: { type: String, required: true },
    details: { type: String, default: "" },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const paymentSchema = new mongoose.Schema(
  {
    contract: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Contract",
      required: [true, "Contract ID is required"],
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Client ID is required"],
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
    },
    amount: {
      type: Number,
      required: [true, "Amount is required"],
      min: [1, "Amount must be positive"],
    },
    commissionRate: {
      type: Number,
      min: 0,
      max: 50,
      default: 10,
    },
    platformCommission: {
      type: Number,
      min: 0,
      default: 0,
    },
    studentPayout: {
      type: Number,
      min: 0,
      default: 0,
    },
    currency: {
      type: String,
      default: "INR",
    },
    paymentProvider: {
      type: String,
      enum: ["mock", "razorpay"],
      default: "mock",
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
    paymentStatus: {
      type: String,
      enum: ["pending", "initiated", "paid", "failed", "refunded"],
      default: "pending",
    },
    payoutStatus: {
      type: String,
      enum: ["pending", "processing", "settled", "held", "failed"],
      default: "pending",
    },
    invoiceNumber: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    transactionId: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    razorpayOrderId: {
      type: String,
      trim: true,
      default: null,
    },
    razorpayPaymentId: {
      type: String,
      trim: true,
      default: null,
    },
    razorpaySignature: {
      type: String,
      select: false,
      default: null,
    },
    failureReason: {
      type: String,
      trim: true,
      default: "",
    },
    processedWebhookEvents: {
      type: [String],
      default: [],
    },
    auditLogs: {
      type: [auditLogSchema],
      default: [],
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

paymentSchema.index({ contract: 1 });
paymentSchema.index({ razorpayOrderId: 1 });
paymentSchema.index({ client: 1, paymentStatus: 1, createdAt: -1 });
paymentSchema.index({ student: 1, payoutStatus: 1, createdAt: -1 });

module.exports = mongoose.model("Payment", paymentSchema);
