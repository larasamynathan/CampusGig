// server/models/StudentProfile.js
const mongoose = require("mongoose");

const studentSkillSchema = new mongoose.Schema(
  {
    skill: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Skill",
    },
    name: {
      type: String,
      required: [true, "Skill name is required"],
      trim: true,
    },
    level: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
  },
  { _id: false }
);

const studentProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User reference is required"],
      unique: true,
    },
    collegeName: {
      type: String,
      required: [true, "College name is required"],
      trim: true,
      maxlength: 150,
    },
    department: {
      type: String,
      required: [true, "Department is required"],
      trim: true,
      maxlength: 100,
    },
    degree: {
      type: String,
      trim: true,
      maxlength: 80,
      default: "",
    },
    year: {
      type: String,
      required: [true, "Academic year is required"],
      enum: ["1st Year", "2nd Year", "3rd Year", "4th Year", "5th Year", "Postgraduate"],
    },
    collegeEmail: {
      type: String,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid college email"],
    },
    collegeEmailVerified: {
      type: Boolean,
      default: false,
    },
    collegeEmailOTP: {
      type: String,
      select: false,
    },
    collegeEmailOTPExpires: {
      type: Date,
      select: false,
    },
    collegeEmailLastSentAt: {
      type: Date,
      select: false,
    },
    bio: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: "",
    },
    experience: {
      type: String,
      trim: true,
      maxlength: 1500,
      default: "",
    },
    skills: {
      type: [studentSkillSchema],
      default: [],
    },
    interests: {
      type: [String],
      default: [],
    },
    preferredCategories: {
      type: [String],
      default: [],
    },
    weeklyAvailabilityHours: {
      type: Number,
      min: 0,
      max: 60,
      default: 10,
    },
    availability: {
      type: String,
      enum: ["available", "busy", "exam_mode", "unavailable"],
      default: "available",
    },
    verificationStatus: {
      type: String,
      enum: ["unverified", "pending", "verified", "rejected"],
      default: "unverified",
    },
    portfolioLinks: {
      github: { type: String, trim: true, default: "" },
      linkedin: { type: String, trim: true, default: "" },
      behance: { type: String, trim: true, default: "" },
      website: { type: String, trim: true, default: "" },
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
    completedGigsCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    totalEarnings: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { timestamps: true }
);

studentProfileSchema.index({ collegeName: 1, verificationStatus: 1 });
studentProfileSchema.index({ availability: 1, rating: -1 });
studentProfileSchema.index({ "skills.name": 1 });

module.exports = mongoose.model("StudentProfile", studentProfileSchema);
