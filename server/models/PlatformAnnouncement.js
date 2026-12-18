// server/models/PlatformAnnouncement.js
const mongoose = require("mongoose");

const platformAnnouncementSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Announcement title is required"],
      trim: true,
      maxlength: 180,
    },
    message: {
      type: String,
      required: [true, "Announcement message is required"],
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      enum: ["feature", "maintenance", "security", "opportunity", "policy"],
      default: "feature",
    },
    targetAudience: {
      type: String,
      enum: ["all", "students", "clients"],
      default: "all",
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    scheduledFor: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
  },
  { timestamps: true }
);

platformAnnouncementSchema.index({ isActive: 1, targetAudience: 1, scheduledFor: -1 });

module.exports = mongoose.model("PlatformAnnouncement", platformAnnouncementSchema);
