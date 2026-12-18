// server/models/User.js
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required"],
      trim: true,
      minlength: [2, "Name must be at least 2 characters"],
      maxlength: [100, "Name cannot exceed 100 characters"],
    },
    email: {
      type: String,
      required: [true, "Email is required"],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, "Please enter a valid email"],
    },
    password: {
      type: String,
      required: [true, "Password is required"],
      minlength: [8, "Password must be at least 8 characters"],
      select: false,
    },
    role: {
      type: String,
      enum: ["student", "client", "admin"],
      default: "student",
    },
    accountStatus: {
      type: String,
      enum: ["active", "suspended", "pending"],
      default: "active",
    },
    suspensionReason: { type: String, trim: true, maxlength: 500, default: "" },
    suspendedAt: { type: Date, default: null },
    suspendedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    avatar: { type: String, default: null },
    phone: { type: String, trim: true, default: null },
    isActive: { type: Boolean, default: true },
    isEmailVerified: { type: Boolean, default: false },

    // OTP & reset fields (used in Phase 3)
    emailOTP: { type: String, select: false },
    emailOTPExpires: { type: Date, select: false },
    passwordResetToken: { type: String, select: false },
    passwordResetExpires: { type: Date, select: false },
    tokenVersion: { type: Number, default: 0 },

    lastLogin: { type: Date, default: null },

    notificationPreferences: {
      messages: { type: Boolean, default: true },
      applications: { type: Boolean, default: true },
      contracts: { type: Boolean, default: true },
      payments: { type: Boolean, default: true },
      announcements: { type: Boolean, default: true },
      emailNotifications: { type: Boolean, default: true },
      inAppNotifications: { type: Boolean, default: true },
    },

    privacySettings: {
      publicProfileVisible: { type: Boolean, default: true },
      portfolioVisible: { type: Boolean, default: true },
      showCollegeInfo: { type: Boolean, default: true },
      showSkills: { type: Boolean, default: true },
      showContactDetails: { type: Boolean, default: true },
    },

    appearancePreference: {
      type: String,
      enum: ["light", "dark", "system"],
      default: "light",
    },

    deletionRequest: {
      requested: { type: Boolean, default: false },
      requestedAt: { type: Date, default: null },
      reason: { type: String, trim: true, maxlength: 500, default: "" },
    },
  },
  { timestamps: true }
);

userSchema.index({ role: 1, accountStatus: 1 });

userSchema.pre("save", async function () {
  if (!this.isModified("password")) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = async function (candidate) {
  return bcrypt.compare(candidate, this.password);
};

userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.emailOTP;
  delete obj.emailOTPExpires;
  delete obj.passwordResetToken;
  delete obj.passwordResetExpires;
  delete obj.tokenVersion;
  delete obj.__v;
  return obj;
};

module.exports = mongoose.model("User", userSchema);
