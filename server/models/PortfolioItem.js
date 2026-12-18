// server/models/PortfolioItem.js
const mongoose = require("mongoose");

const portfolioItemSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
    },
    title: {
      type: String,
      required: [true, "Portfolio title is required"],
      trim: true,
      maxlength: 150,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: 2500,
    },
    category: {
      type: String,
      enum: [
        "Design",
        "Coding",
        "Writing",
        "Editing",
        "Data Entry",
        "Tutoring",
        "Marketing",
        "Academic",
      ],
      default: "Coding",
    },
    skills: {
      type: [String],
      default: [],
    },
    technologies: {
      type: [String],
      default: [],
    },
    completionDate: {
      type: Date,
      default: null,
    },
    thumbnail: {
      url: { type: String, trim: true, default: "" },
      publicId: { type: String, trim: true, default: "" },
    },
    screenshots: {
      type: [
        {
          url: { type: String, trim: true, required: true },
          publicId: { type: String, trim: true, default: "" },
        },
      ],
      default: [],
    },
    sourceType: {
      type: String,
      enum: ["platform_gig", "college_project", "personal_project"],
      required: [true, "Source type is required"],
      default: "college_project",
    },
    gig: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Gig",
      default: null,
    },
    githubUrl: {
      type: String,
      trim: true,
      default: "",
    },
    liveUrl: {
      type: String,
      trim: true,
      default: "",
    },
    projectUrl: {
      type: String,
      trim: true,
      default: "",
    },
    clientRating: {
      type: Number,
      min: 0,
      max: 5,
      default: null,
    },
    clientReview: {
      type: String,
      trim: true,
      default: "",
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

portfolioItemSchema.index({ student: 1, isPublic: 1, createdAt: -1 });
portfolioItemSchema.index({ student: 1, category: 1, createdAt: -1 });

module.exports = mongoose.model("PortfolioItem", portfolioItemSchema);
