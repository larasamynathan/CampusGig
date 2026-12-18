// server/controllers/authController.js
const User = require("../models/User");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");
const {
  OTP_EXPIRY_MS,
  RESET_EXPIRY_MS,
  generateOTP,
  hashToken,
  generateResetToken,
  signAccessToken,
  setAuthCookie,
  clearAuthCookie,
} = require("../services/authService");
const {
  sendVerificationOTP,
  sendPasswordResetEmail,
} = require("../services/emailService");

// @desc    Register a new Student or Client user
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;

  if (role === "admin") {
    throw new AppError("Admin accounts cannot be created via public registration.", 403);
  }

  const normalizedEmail = email.toLowerCase().trim();
  const existing = await User.findOne({ email: normalizedEmail });
  if (existing) {
    throw new AppError("An account with this email already exists.", 409);
  }

  const otp = generateOTP();
  const hashedOTP = hashToken(otp);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password,
    role: role || "student",
    accountStatus: "pending",
    isEmailVerified: false,
    emailOTP: hashedOTP,
    emailOTPExpires: new Date(Date.now() + OTP_EXPIRY_MS),
  });

  await sendVerificationOTP(user.email, user.name, otp);

  return sendCreated(
    res,
    {
      user: user.toJSON(),
      requiresVerification: true,
    },
    "Registration successful! Please verify the OTP sent to your email."
  );
});

// @desc    Verify email OTP and activate account
// @route   POST /api/auth/verify-otp
// @access  Public
const verifyEmailOTP = asyncHandler(async (req, res) => {
  const { email, otp } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select(
    "+emailOTP +emailOTPExpires"
  );

  if (!user) {
    throw new AppError("Account not found.", 404);
  }

  if (user.isEmailVerified && user.accountStatus === "active") {
    throw new AppError("Email is already verified. Please sign in.", 400);
  }

  if (!user.emailOTP || !user.emailOTPExpires) {
    throw new AppError("No active OTP found. Please request a new OTP.", 400);
  }

  if (user.emailOTPExpires.getTime() < Date.now()) {
    throw new AppError("OTP has expired. Please request a new one.", 400);
  }

  const hashedInput = hashToken(otp.trim());
  if (hashedInput !== user.emailOTP) {
    throw new AppError("Invalid OTP. Please check and try again.", 400);
  }

  user.isEmailVerified = true;
  user.accountStatus = "active";
  user.emailOTP = undefined;
  user.emailOTPExpires = undefined;
  user.lastLogin = new Date();
  await user.save();

  const token = signAccessToken(user);
  setAuthCookie(res, token);

  return sendSuccess(
    res,
    {
      token,
      user: user.toJSON(),
    },
    "Email verified and account activated successfully!"
  );
});

// @desc    Resend email verification OTP
// @route   POST /api/auth/resend-otp
// @access  Public
const resendOTP = asyncHandler(async (req, res) => {
  const normalizedEmail = req.body.email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail }).select(
    "+emailOTPExpires"
  );

  if (!user) {
    throw new AppError("Account not found.", 404);
  }

  if (user.isEmailVerified && user.accountStatus === "active") {
    throw new AppError("Account is already verified.", 400);
  }

  // Cooldown: prevent resending within 60 seconds
  if (user.emailOTPExpires) {
    const issuedAt = user.emailOTPExpires.getTime() - OTP_EXPIRY_MS;
    if (Date.now() - issuedAt < 60 * 1000) {
      throw new AppError(
        "Please wait 60 seconds before requesting another OTP.",
        429
      );
    }
  }

  const otp = generateOTP();
  user.emailOTP = hashToken(otp);
  user.emailOTPExpires = new Date(Date.now() + OTP_EXPIRY_MS);
  await user.save();

  await sendVerificationOTP(user.email, user.name, otp);

  return sendSuccess(res, null, "A new verification OTP has been sent to your email.");
});

// @desc    Login with email & password
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const user = await User.findOne({ email: normalizedEmail }).select("+password");
  if (!user) {
    throw new AppError("Invalid email or password.", 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError("Invalid email or password.", 401);
  }

  if (!user.isEmailVerified || user.accountStatus === "pending") {
    return res.status(403).json({
      success: false,
      message: "Please verify your email OTP before signing in.",
      requiresVerification: true,
      email: user.email,
    });
  }

  if (!user.isActive || user.accountStatus === "suspended") {
    throw new AppError("Your account has been suspended. Contact support.", 403);
  }

  user.lastLogin = new Date();
  await user.save();

  const token = signAccessToken(user);
  setAuthCookie(res, token);

  return sendSuccess(
    res,
    {
      token,
      user: user.toJSON(),
    },
    "Signed in successfully"
  );
});

// @desc    Logout user & invalidate active JWTs via tokenVersion
// @route   POST /api/auth/logout
// @access  Private
const logout = asyncHandler(async (req, res) => {
  await User.findByIdAndUpdate(req.user._id, { $inc: { tokenVersion: 1 } });
  clearAuthCookie(res);
  return sendSuccess(res, null, "Logged out successfully");
});

// @desc    Get current authenticated user
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, { user: req.user.toJSON() }, "Authenticated user fetched");
});

// @desc    Request password reset link
// @route   POST /api/auth/forgot-password
// @access  Public
const forgotPassword = asyncHandler(async (req, res) => {
  const normalizedEmail = req.body.email.toLowerCase().trim();
  const user = await User.findOne({ email: normalizedEmail });

  if (user) {
    const { rawToken, hashedToken } = generateResetToken();
    user.passwordResetToken = hashedToken;
    user.passwordResetExpires = new Date(Date.now() + RESET_EXPIRY_MS);
    await user.save();

    const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
    const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;
    await sendPasswordResetEmail(user.email, user.name, resetUrl);
  }

  return sendSuccess(
    res,
    null,
    "If an account with that email exists, a password reset link has been sent."
  );
});

// @desc    Reset password using token
// @route   POST /api/auth/reset-password
// @access  Public
const resetPassword = asyncHandler(async (req, res) => {
  const { token, password } = req.body;
  const hashedToken = hashToken(token.trim());

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() },
  }).select("+passwordResetToken +passwordResetExpires");

  if (!user) {
    throw new AppError("Invalid or expired password reset token.", 400);
  }

  user.password = password;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  clearAuthCookie(res);

  return sendSuccess(
    res,
    null,
    "Password reset successful. Please sign in with your new password."
  );
});

module.exports = {
  register,
  verifyEmailOTP,
  resendOTP,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
};
