// server/models/AdminAuditLog.js
const mongoose = require("mongoose");

const adminAuditLogSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Admin ID is required"],
    },
    actionType: {
      type: String,
      required: [true, "Action type is required"],
      trim: true,
      maxlength: 100,
    },
    targetEntity: {
      type: String,
      enum: ["User", "StudentProfile", "VerificationRequest", "Gig", "Report", "PlatformSettings", "PlatformAnnouncement", "Review", "Payout"],
      required: [true, "Target entity is required"],
    },
    targetId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: 1000,
    },
    previousValues: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    updatedValues: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
  },
  { timestamps: true }
);

adminAuditLogSchema.index({ createdAt: -1 });
adminAuditLogSchema.index({ admin: 1, createdAt: -1 });
adminAuditLogSchema.index({ targetEntity: 1, actionType: 1 });

module.exports = mongoose.model("AdminAuditLog", adminAuditLogSchema);
