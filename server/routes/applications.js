// server/routes/applications.js
const router = require("express").Router();
const { body, param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, requireStudent, requireClient } = require("../middleware/auth");
const {
  createApplication,
  getMyApplications,
  updateApplication,
  withdrawApplication,
  getGigApplicationsForClient,
  updateApplicationStatus,
} = require("../controllers/applicationController");

// Student routes
router.post(
  "/",
  protect,
  requireStudent,
  [
    body("gig").isMongoId().withMessage("Valid gig ID is required"),
    body("proposal").trim().isLength({ min: 15, max: 3000 }).withMessage("Proposal must be 15–3000 characters"),
    body("proposedPrice").isNumeric().withMessage("Proposed price must be numeric"),
    body("estimatedDays").optional().isInt({ min: 1, max: 365 }).withMessage("Estimated days must be >= 1"),
  ],
  validateRequest,
  createApplication
);

router.get("/student/my-applications", protect, requireStudent, getMyApplications);

router.put(
  "/:id",
  protect,
  requireStudent,
  [
    param("id").isMongoId().withMessage("Invalid application ID"),
    body("proposal").optional().trim().isLength({ min: 15, max: 3000 }),
    body("proposedPrice").optional().isNumeric(),
  ],
  validateRequest,
  updateApplication
);

router.patch(
  "/:id/withdraw",
  protect,
  requireStudent,
  [param("id").isMongoId().withMessage("Invalid application ID")],
  validateRequest,
  withdrawApplication
);

// Client routes
router.get(
  "/gig/:gigId",
  protect,
  requireClient,
  [param("gigId").isMongoId().withMessage("Invalid gig ID")],
  validateRequest,
  getGigApplicationsForClient
);

router.patch(
  "/:id/status",
  protect,
  requireClient,
  [
    param("id").isMongoId().withMessage("Invalid application ID"),
    body("status")
      .isIn(["shortlisted", "rejected", "accepted"])
      .withMessage("Status must be shortlisted, rejected, or accepted"),
  ],
  validateRequest,
  updateApplicationStatus
);

module.exports = router;
