// server/models/Contract.js
const mongoose = require("mongoose");

const activityLogSchema = new mongoose.Schema(
  {
    action: { type: String, required: true },
    actor: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    actorRole: { type: String, enum: ["student", "client", "admin", "system"], default: "system" },
    message: { type: String, required: true },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const contractSchema = new mongoose.Schema(
  {
    contractCode: {
      type: String,
      unique: true,
      sparse: true,
    },
    gig: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Gig",
      required: [true, "Gig ID is required"],
    },
    application: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "GigApplication",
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
    agreedPrice: {
      type: Number,
      required: [true, "Agreed price is required"],
      min: [50, "Agreed price must be at least ₹50"],
    },
    description: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: "",
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    deadline: {
      type: Date,
      required: [true, "Deadline is required"],
    },
    terms: {
      type: String,
      trim: true,
      maxlength: 3000,
      default: "Standard CampusGig student freelance terms apply.",
    },
    status: {
      type: String,
      enum: [
        "active",
        "in_progress",
        "submitted",
        "revision_requested",
        "completed",
        "cancelled",
        "disputed",
      ],
      default: "active",
    },
    progressPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0,
    },
    revisionLimit: {
      type: Number,
      min: 0,
      max: 10,
      default: () => Number(process.env.MAX_CONTRACT_REVISIONS) || 3,
    },
    revisionsUsed: {
      type: Number,
      min: 0,
      default: 0,
    },
    paymentStatus: {
      type: String,
      enum: ["unpaid", "pending", "paid"],
      default: "unpaid",
    },
    isPortfolioEligible: {
      type: Boolean,
      default: false,
    },
    activityLog: {
      type: [activityLogSchema],
      default: [],
    },
    completedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

contractSchema.pre("save", function () {
  if (!this.contractCode) {
    const rand = Math.random().toString(36).substring(2, 6).toUpperCase();
    this.contractCode = `CG-${new Date().getFullYear()}-${rand}`;
  }
});

contractSchema.index({ client: 1, status: 1, createdAt: -1 });
contractSchema.index({ student: 1, status: 1, createdAt: -1 });
contractSchema.index({ gig: 1 });

module.exports = mongoose.model("Contract", contractSchema);
