// server/models/Availability.js
const mongoose = require("mongoose");

const availabilitySchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
      unique: true,
    },
    availabilityStatus: {
      type: String,
      enum: ["available", "busy", "exam_mode", "unavailable"],
      default: "available",
    },
    hoursPerWeek: {
      type: Number,
      min: 0,
      max: 60,
      default: 10,
    },
    preferredDays: {
      type: [String],
      default: ["Saturday", "Sunday"],
    },
    preferredWorkingHours: {
      start: { type: String, trim: true, default: "18:00" },
      end: { type: String, trim: true, default: "22:00" },
    },
    acceptingNewGigs: {
      type: Boolean,
      default: true,
    },
    examMode: {
      enabled: { type: Boolean, default: false },
      examTitle: { type: String, trim: true, default: "" },
      startDate: { type: Date, default: null },
      endDate: { type: Date, default: null },
      pauseRecommendations: { type: Boolean, default: true },
    },
  },
  { timestamps: true }
);

availabilitySchema.index({ availabilityStatus: 1, "examMode.enabled": 1 });

module.exports = mongoose.model("Availability", availabilitySchema);
