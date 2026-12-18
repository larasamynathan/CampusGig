// server/models/Badge.js
const mongoose = require("mongoose");

const badgeSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
    },
    badgeName: {
      type: String,
      required: [true, "Badge name is required"],
      trim: true,
      maxlength: 100,
    },
    badgeCode: {
      type: String,
      required: [true, "Badge code is required"],
      trim: true,
      uppercase: true,
    },
    description: {
      type: String,
      required: [true, "Badge description is required"],
      trim: true,
      maxlength: 300,
    },
    earnedDate: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

badgeSchema.index({ student: 1, badgeCode: 1 }, { unique: true });

module.exports = mongoose.model("Badge", badgeSchema);
