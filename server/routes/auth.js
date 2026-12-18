// server/routes/auth.js
const router = require("express").Router();
const { body } = require("express-validator");
const rateLimit = require("express-rate-limit");
const validateRequest = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const {
  register,
  verifyEmailOTP,
  resendOTP,
  login,
  logout,
  getMe,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");

const otpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 8,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many OTP requests. Please try again in 15 minutes.",
  },
});

router.post(
  "/register",
  [
    body("name")
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage("Full name must be 2–100 characters"),
    body("email")
      .trim()
      .isEmail()
      .normalizeEmail()
      .withMessage("Enter a valid email address"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),
    body("confirmPassword")
      .custom((val, { req }) => val === req.body.password)
      .withMessage("Passwords do not match"),
    body("role")
      .isIn(["student", "client"])
      .withMessage("Role must be either student or client"),
  ],
  validateRequest,
  register
);

router.post(
  "/verify-otp",
  otpLimiter,
  [
    body("email").trim().isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("otp")
      .trim()
      .isLength({ min: 6, max: 6 })
      .isNumeric()
      .withMessage("OTP must be a 6-digit number"),
  ],
  validateRequest,
  verifyEmailOTP
);

router.post(
  "/resend-otp",
  otpLimiter,
  [body("email").trim().isEmail().normalizeEmail().withMessage("Valid email is required")],
  validateRequest,
  resendOTP
);

router.post(
  "/login",
  [
    body("email").trim().isEmail().normalizeEmail().withMessage("Valid email is required"),
    body("password").notEmpty().withMessage("Password is required"),
  ],
  validateRequest,
  login
);

router.post("/logout", protect, logout);
router.get("/me", protect, getMe);

router.post(
  "/forgot-password",
  otpLimiter,
  [body("email").trim().isEmail().normalizeEmail().withMessage("Valid email is required")],
  validateRequest,
  forgotPassword
);

router.post(
  "/reset-password",
  [
    body("token").trim().notEmpty().withMessage("Reset token is required"),
    body("password")
      .isLength({ min: 8 })
      .withMessage("Password must be at least 8 characters"),
    body("confirmPassword")
      .custom((val, { req }) => val === req.body.password)
      .withMessage("Passwords do not match"),
  ],
  validateRequest,
  resetPassword
);

module.exports = router;
