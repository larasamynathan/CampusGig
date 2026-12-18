// server/models/PlatformSettings.js
const mongoose = require("mongoose");

const settingsHistorySchema = new mongoose.Schema(
  {
    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    changedAt: { type: Date, default: Date.now },
    previousValues: { type: mongoose.Schema.Types.Mixed },
    updatedValues: { type: mongoose.Schema.Types.Mixed },
  },
  { _id: false }
);

const platformSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "global",
      unique: true,
    },
    commissionPercent: {
      type: Number,
      min: 0,
      max: 50,
      default: () => Number(process.env.PLATFORM_COMMISSION_PERCENT) || 10,
    },
    gigCategories: {
      type: [String],
      default: ["Design", "Coding", "Writing", "Editing", "Data Entry", "Tutoring", "Marketing"],
    },
    maxImageUploadMb: {
      type: Number,
      min: 1,
      max: 25,
      default: 5,
    },
    allowedFileTypes: {
      type: [String],
      default: ["image/jpeg", "image/png", "image/webp", "application/pdf", "application/zip"],
    },
    maintenanceMode: {
      type: Boolean,
      default: false,
    },
    maintenanceAnnouncement: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    registrationEnabled: {
      type: Boolean,
      default: true,
    },
    updatedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    history: {
      type: [settingsHistorySchema],
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("PlatformSettings", platformSettingsSchema);
