// server/models/SavedGig.js
const mongoose = require("mongoose");

const savedGigSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
    },
    gig: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Gig",
      required: [true, "Gig ID is required"],
    },
  },
  { timestamps: true }
);

// Prevent duplicate saved gigs for the same student
savedGigSchema.index({ student: 1, gig: 1 }, { unique: true });

module.exports = mongoose.model("SavedGig", savedGigSchema);
