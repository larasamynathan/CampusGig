// server/models/ClientProfile.js
const mongoose = require("mongoose");

const clientProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      unique: true,
    },
    companyName: {
      type: String,
      required: [true, "Company or display name is required"],
      trim: true,
      maxlength: 150,
    },
    logo: {
      type: String,
      trim: true,
      default: "",
    },
    industry: {
      type: String,
      trim: true,
      maxlength: 100,
      default: "",
    },
    clientType: {
      type: String,
      enum: ["individual", "startup", "agency", "student_club", "business"],
      default: "startup",
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1200,
      default: "",
    },
    contactDetails: {
      email: {
        type: String,
        lowercase: true,
        trim: true,
        match: [/^\S+@\S+\.\S+$/, "Please enter a valid contact email"],
      },
      phone: { type: String, trim: true, default: "" },
      website: { type: String, trim: true, default: "" },
      city: { type: String, trim: true, default: "" },
    },
    isStudentFriendly: {
      type: Boolean,
      default: true,
    },
    totalGigsPosted: {
      type: Number,
      min: 0,
      default: 0,
    },
    rating: {
      type: Number,
      min: 0,
      max: 5,
      default: 0,
    },
    reviewsCount: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { timestamps: true }
);

clientProfileSchema.index({ companyName: 1, isStudentFriendly: 1 });

module.exports = mongoose.model("ClientProfile", clientProfileSchema);
