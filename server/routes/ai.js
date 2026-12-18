// server/routes/ai.js
const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const { body } = require("express-validator");
const validateRequest = require("../middleware/validate");
const {
  protect,
  requireStudent,
  requireClient,
} = require("../middleware/auth");
const {
  getAIStatus,
  getGigRecommendations,
  suggestPricing,
  checkGigScam,
  generateGigDescription,
  generateProposal,
  getSkillRoadmap,
  chatAssistant,
} = require("../controllers/aiController");

const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many AI requests. Please wait a few minutes and try again.",
  },
});

router.use(protect, aiLimiter);

router.get("/status", getAIStatus);

router.get("/recommendations", requireStudent, getGigRecommendations);

router.post(
  "/pricing",
  [
    body("description")
      .trim()
      .isLength({ min: 10, max: 3000 })
      .withMessage("Project description is required (10-3000 chars)"),
    body("estimatedHours")
      .optional()
      .isFloat({ min: 0.5, max: 500 })
      .withMessage("Estimated hours must be between 0.5 and 500"),
  ],
  validateRequest,
  suggestPricing
);

router.post(
  "/scam-check",
  [
    body("gigId").optional().isMongoId().withMessage("Invalid gigId"),
    body("description").optional().isLength({ max: 5000 }),
  ],
  validateRequest,
  checkGigScam
);

router.post(
  "/gig-description",
  requireClient,
  [
    body("idea")
      .trim()
      .isLength({ min: 10, max: 2000 })
      .withMessage("Please enter a task idea (10-2000 chars)"),
  ],
  validateRequest,
  generateGigDescription
);

router.post(
  "/proposal",
  requireStudent,
  [
    body("gigId").optional().isMongoId().withMessage("Invalid gigId"),
    body("gigTitle").optional().isLength({ max: 200 }),
    body("gigDescription").optional().isLength({ max: 5000 }),
  ],
  validateRequest,
  generateProposal
);

router.get("/skill-roadmap", requireStudent, getSkillRoadmap);

router.post(
  "/assistant",
  [
    body("message")
      .trim()
      .isLength({ min: 2, max: 1500 })
      .withMessage("Message must be between 2 and 1500 characters"),
  ],
  validateRequest,
  chatAssistant
);

module.exports = router;
