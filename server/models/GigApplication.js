// server/models/GigApplication.js
const mongoose = require("mongoose");

const gigApplicationSchema = new mongoose.Schema(
  {
    gig: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Gig",
      required: [true, "Gig ID is required"],
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
    },
    proposal: {
      type: String,
      required: [true, "Proposal is required"],
      trim: true,
      minlength: [15, "Proposal must be at least 15 characters"],
      maxlength: [3000, "Proposal cannot exceed 3000 characters"],
    },
    proposedPrice: {
      type: Number,
      required: [true, "Proposed price is required"],
      min: [50, "Proposed price must be at least ₹50"],
    },
    estimatedDays: {
      type: Number,
      min: 1,
      default: 3,
    },
    relevantSkills: {
      type: [String],
      default: [],
    },
    portfolioLinks: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ["pending", "shortlisted", "accepted", "rejected", "withdrawn"],
      default: "pending",
    },
  },
  { timestamps: true }
);

// Prevent duplicate applications by the same student for the same gig
gigApplicationSchema.index({ gig: 1, student: 1 }, { unique: true });
gigApplicationSchema.index({ student: 1, status: 1, createdAt: -1 });
gigApplicationSchema.index({ gig: 1, status: 1 });

module.exports = mongoose.model("GigApplication", gigApplicationSchema);
