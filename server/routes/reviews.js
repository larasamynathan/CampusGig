// server/routes/reviews.js
const router = require("express").Router();
const { body, param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const {
  protect,
  requireClient,
  requireAdmin,
} = require("../middleware/auth");
const {
  createReview,
  getStudentReviews,
  getClientReviews,
  getContractReview,
  adminGetReviews,
  adminModerateReview,
} = require("../controllers/reviewController");

router.post(
  "/",
  protect,
  requireClient,
  [
    body("contractId").isMongoId().withMessage("Valid contractId is required"),
    body("rating")
      .isInt({ min: 1, max: 5 })
      .withMessage("Rating must be between 1 and 5"),
    body("feedback")
      .trim()
      .isLength({ min: 5, max: 1500 })
      .withMessage("Feedback is required (5-1500 chars)"),
    body("communicationRating").optional().isInt({ min: 1, max: 5 }),
    body("qualityRating").optional().isInt({ min: 1, max: 5 }),
    body("professionalismRating").optional().isInt({ min: 1, max: 5 }),
    body("timelinessRating").optional().isInt({ min: 1, max: 5 }),
  ],
  validateRequest,
  createReview
);

router.get("/client/me", protect, requireClient, getClientReviews);

router.get("/admin", protect, requireAdmin, adminGetReviews);

router.patch(
  "/:id/moderate",
  protect,
  requireAdmin,
  [
    param("id").isMongoId().withMessage("Invalid review ID"),
    body("status")
      .isIn(["published", "hidden"])
      .withMessage("Status must be published or hidden"),
    body("moderationNote").optional().isLength({ max: 500 }),
  ],
  validateRequest,
  adminModerateReview
);

router.get(
  "/student/:studentId",
  [param("studentId").isMongoId().withMessage("Invalid student ID")],
  validateRequest,
  getStudentReviews
);

router.get(
  "/contract/:contractId",
  protect,
  [param("contractId").isMongoId().withMessage("Invalid contract ID")],
  validateRequest,
  getContractReview
);

module.exports = router;
