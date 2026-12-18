// server/routes/verification.js
const router = require("express").Router();
const { body, param } = require("express-validator");
const rateLimit = require("express-rate-limit");
const validateRequest = require("../middleware/validate");
const { protect, requireStudent, requireAdmin } = require("../middleware/auth");
const { uploadDocumentMiddleware } = require("../middleware/upload");
const {
  sendCollegeEmailOTP,
  verifyCollegeEmailOTP,
  submitVerificationDocument,
  getMyVerificationStatus,
  adminListVerificationRequests,
  adminGetVerificationRequest,
  adminReviewVerificationRequest,
} = require("../controllers/verificationController");

const verifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many verification attempts. Please try again later.",
  },
});

router.get("/my-status", protect, requireStudent, getMyVerificationStatus);

router.post(
  "/college-email/send-otp",
  protect,
  requireStudent,
  verifyLimiter,
  [
    body("collegeName").trim().isLength({ min: 2, max: 150 }).withMessage("College name is required"),
    body("collegeEmail").trim().isEmail().normalizeEmail().withMessage("Valid college email is required"),
  ],
  validateRequest,
  sendCollegeEmailOTP
);

router.post(
  "/college-email/verify-otp",
  protect,
  requireStudent,
  verifyLimiter,
  [
    body("otp")
      .trim()
      .isLength({ min: 6, max: 6 })
      .isNumeric()
      .withMessage("OTP must be a 6-digit number"),
  ],
  validateRequest,
  verifyCollegeEmailOTP
);

router.post(
  "/document",
  protect,
  requireStudent,
  verifyLimiter,
  uploadDocumentMiddleware("document"),
  submitVerificationDocument
);

// Admin routes
router.get("/admin/requests", protect, requireAdmin, adminListVerificationRequests);
router.get(
  "/admin/requests/:id",
  protect,
  requireAdmin,
  [param("id").isMongoId().withMessage("Invalid request ID")],
  validateRequest,
  adminGetVerificationRequest
);
router.patch(
  "/admin/requests/:id",
  protect,
  requireAdmin,
  [
    param("id").isMongoId().withMessage("Invalid request ID"),
    body("action").isIn(["approved", "rejected"]).withMessage("Action must be approved or rejected"),
    body("reviewNotes").optional().isLength({ max: 500 }).withMessage("Review notes max 500 chars"),
  ],
  validateRequest,
  adminReviewVerificationRequest
);

module.exports = router;
