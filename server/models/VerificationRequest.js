// server/models/VerificationRequest.js
const mongoose = require("mongoose");

const verificationRequestSchema = new mongoose.Schema(
  {
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Student ID is required"],
    },
    collegeDetails: {
      collegeName: { type: String, required: true, trim: true },
      department: { type: String, required: true, trim: true },
      year: { type: String, required: true, trim: true },
      collegeEmail: {
        type: String,
        required: true,
        lowercase: true,
        trim: true,
      },
      isCollegeEmailVerified: { type: Boolean, default: false },
    },
    documentReference: {
      url: { type: String, required: [true, "Document URL is required"], select: false },
      publicId: { type: String, default: "", select: false },
      resourceType: { type: String, enum: ["image", "raw"], default: "image" },
      fileName: { type: String, default: "" },
      documentType: {
        type: String,
        enum: ["college_id", "bonafide", "fee_receipt"],
        default: "college_id",
      },
    },
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    reviewNotes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: "",
    },
    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

verificationRequestSchema.index({ student: 1, createdAt: -1 });
verificationRequestSchema.index({ approvalStatus: 1, createdAt: -1 });

module.exports = mongoose.model("VerificationRequest", verificationRequestSchema);
