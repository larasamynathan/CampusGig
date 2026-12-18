// server/routes/reports.js
const router = require("express").Router();
const { body, param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, requireAdmin } = require("../middleware/auth");
const {
  createReport,
  adminGetReports,
  adminUpdateReport,
} = require("../controllers/reportController");

router.post(
  "/",
  protect,
  [
    body("targetType").optional().isIn(["gig", "user"]),
    body("reportedGig").optional().isMongoId().withMessage("Invalid gig ID"),
    body("reportedUser").optional().isMongoId().withMessage("Invalid user ID"),
    body("reason")
      .trim()
      .isLength({ min: 5, max: 500 })
      .withMessage("Reason is required (5-500 chars)"),
    body("description").optional().isLength({ max: 2000 }),
    body("category")
      .optional()
      .isIn([
        "suspicious_gig",
        "fake_client",
        "inappropriate_content",
        "payment_dispute",
        "harassment",
        "misleading_requirements",
        "other",
      ]),
    body("priority").optional().isIn(["low", "medium", "high"]),
  ],
  validateRequest,
  createReport
);

router.get("/admin", protect, requireAdmin, adminGetReports);

router.patch(
  "/:id",
  protect,
  requireAdmin,
  [
    param("id").isMongoId().withMessage("Invalid report ID"),
    body("status")
      .optional()
      .isIn(["open", "under_review", "resolved", "dismissed"])
      .withMessage("Invalid report status"),
    body("priority").optional().isIn(["low", "medium", "high"]),
    body("assignedTo").optional({ values: "falsy" }).isMongoId(),
    body("resolutionNotes").optional().isLength({ max: 1000 }),
  ],
  validateRequest,
  adminUpdateReport
);

module.exports = router;
