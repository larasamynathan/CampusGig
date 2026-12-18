// server/models/Gig.js
const mongoose = require("mongoose");

const gigSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Gig title is required"],
      trim: true,
      minlength: [5, "Title must be at least 5 characters"],
      maxlength: [160, "Title cannot exceed 160 characters"],
    },
    description: {
      type: String,
      required: [true, "Gig description is required"],
      trim: true,
      minlength: [20, "Description must be at least 20 characters"],
      maxlength: [5000, "Description cannot exceed 5000 characters"],
    },
    category: {
      type: String,
      required: [true, "Category is required"],
      enum: [
        "Design",
        "Coding",
        "Writing",
        "Editing",
        "Data Entry",
        "Tutoring",
        "Marketing",
      ],
    },
    requiredSkills: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Skill",
      },
    ],
    skillTags: {
      type: [String],
      default: [],
    },
    budget: {
      min: {
        type: Number,
        required: [true, "Minimum budget is required"],
        min: [50, "Budget must be at least ₹50"],
      },
      max: {
        type: Number,
        required: [true, "Maximum budget is required"],
        min: [50, "Budget must be at least ₹50"],
      },
      currency: {
        type: String,
        default: "INR",
      },
    },
    deadline: {
      type: Date,
      required: [true, "Deadline is required"],
    },
    estimatedWorkload: {
      type: String,
      trim: true,
      default: "3-5 hours",
    },
    experienceLevel: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    isBeginnerFriendly: {
      type: Boolean,
      default: true,
    },
    studentsRequired: {
      type: Number,
      min: [1, "At least 1 student is required"],
      max: [20, "Maximum 20 students per gig"],
      default: 1,
    },
    hiredCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    visibility: {
      type: String,
      enum: ["public", "campus_only", "private"],
      default: "public",
    },
    attachments: [
      {
        url: { type: String, trim: true },
        fileName: { type: String, trim: true },
      },
    ],
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Client ID is required"],
    },
    status: {
      type: String,
      enum: ["draft", "open", "in_progress", "completed", "closed", "cancelled", "flagged"],
      default: "open",
    },
    applicantsCount: {
      type: Number,
      min: 0,
      default: 0,
    },
    moderationReason: { type: String, trim: true, maxlength: 1000, default: "" },
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    moderatedAt: { type: Date, default: null },
    aiFlagged: { type: Boolean, default: false },
    aiRiskScore: { type: Number, min: 0, max: 100, default: null },
    aiRiskLevel: { type: String, enum: ["Low", "Medium", "High", null], default: null },
  },
  { timestamps: true }
);

gigSchema.index({ title: "text", description: "text", skillTags: "text" });
gigSchema.index({ category: 1, status: 1, createdAt: -1 });
gigSchema.index({ client: 1, status: 1 });
gigSchema.index({ "budget.min": 1, "budget.max": 1 });
gigSchema.index({ aiFlagged: 1, status: 1 });

module.exports = mongoose.model("Gig", gigSchema);
