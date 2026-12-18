// server/routes/payments.js
const router = require("express").Router();
const { body, param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const {
  protect,
  requireClient,
  requireStudent,
  requireAdmin,
} = require("../middleware/auth");
const {
  createOrder,
  completeMockPayment,
  verifyPayment,
  markPaymentFailed,
  handleWebhook,
  getClientPayments,
  getClientAnalytics,
  getPaymentInvoice,
  getStudentEarnings,
  adminGetPaymentOverview,
  adminUpdatePayoutStatus,
} = require("../controllers/paymentController");

// Razorpay signed webhook (no JWT protect; verified via HMAC-SHA256 signature)
router.post("/webhook", handleWebhook);

// Client payment endpoints
router.post(
  "/create-order",
  protect,
  requireClient,
  [body("contractId").isMongoId().withMessage("Valid contractId is required")],
  validateRequest,
  createOrder
);

router.post(
  "/mock/complete",
  protect,
  requireClient,
  [
    body("paymentId").isMongoId().withMessage("Valid paymentId is required"),
    body("outcome")
      .isIn(["success", "failed"])
      .withMessage("Outcome must be 'success' or 'failed'"),
  ],
  validateRequest,
  completeMockPayment
);

router.post(
  "/verify",
  protect,
  requireClient,
  [
    body("razorpay_order_id").notEmpty().withMessage("razorpay_order_id is required"),
    body("razorpay_payment_id").notEmpty().withMessage("razorpay_payment_id is required"),
    body("razorpay_signature").notEmpty().withMessage("razorpay_signature is required"),
  ],
  validateRequest,
  verifyPayment
);

router.post(
  "/:id/mark-failed",
  protect,
  requireClient,
  [param("id").isMongoId().withMessage("Invalid payment ID")],
  validateRequest,
  markPaymentFailed
);

router.get("/client", protect, requireClient, getClientPayments);
router.get("/client/analytics", protect, requireClient, getClientAnalytics);

// Student earnings & payout history
router.get("/student/earnings", protect, requireStudent, getStudentEarnings);

// Shared authorized invoice endpoint
router.get(
  "/:id/invoice",
  protect,
  [param("id").isMongoId().withMessage("Invalid payment ID")],
  validateRequest,
  getPaymentInvoice
);

// Admin payment monitoring & simulated payout management
router.get("/admin/overview", protect, requireAdmin, adminGetPaymentOverview);
router.patch(
  "/admin/payouts/:payoutId",
  protect,
  requireAdmin,
  [
    param("payoutId").isMongoId().withMessage("Invalid payout ID"),
    body("status")
      .isIn(["pending", "processing", "paid", "failed"])
      .withMessage("Invalid payout status"),
  ],
  validateRequest,
  adminUpdatePayoutStatus
);

module.exports = router;
