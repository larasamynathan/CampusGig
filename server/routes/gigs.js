// server/routes/gigs.js
const router = require("express").Router();
const { body, param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, requireClient } = require("../middleware/auth");
const {
  getGigs,
  getGigById,
  getMyGigs,
  createGig,
  updateGig,
  updateGigStatus,
  deleteGig,
} = require("../controllers/gigController");

const CATEGORIES = [
  "Design",
  "Coding",
  "Writing",
  "Editing",
  "Data Entry",
  "Tutoring",
  "Marketing",
];

// Public marketplace
router.get("/", getGigs);

// Client's own gigs (must be before /:id)
router.get("/client/my-gigs", protect, requireClient, getMyGigs);

router.get(
  "/:id",
  [param("id").isMongoId().withMessage("Invalid gig ID")],
  validateRequest,
  getGigById
);

router.post(
  "/",
  protect,
  requireClient,
  [
    body("title").trim().isLength({ min: 5, max: 160 }).withMessage("Title must be 5–160 characters"),
    body("description").trim().isLength({ min: 20, max: 5000 }).withMessage("Description must be 20–5000 characters"),
    body("category").isIn(CATEGORIES).withMessage("Invalid gig category"),
    body("budget.min").isNumeric().withMessage("Minimum budget must be numeric"),
    body("budget.max").isNumeric().withMessage("Maximum budget must be numeric"),
    body("deadline").isISO8601().withMessage("Deadline must be a valid ISO date"),
    body("experienceLevel")
      .optional()
      .isIn(["beginner", "intermediate", "advanced"])
      .withMessage("Invalid experience level"),
    body("studentsRequired")
      .optional()
      .isInt({ min: 1, max: 20 })
      .withMessage("Students required must be between 1 and 20"),
  ],
  validateRequest,
  createGig
);

router.put(
  "/:id",
  protect,
  requireClient,
  [
    param("id").isMongoId().withMessage("Invalid gig ID"),
    body("title").optional().trim().isLength({ min: 5, max: 160 }),
    body("description").optional().trim().isLength({ min: 20, max: 5000 }),
    body("category").optional().isIn(CATEGORIES),
  ],
  validateRequest,
  updateGig
);

router.patch(
  "/:id/status",
  protect,
  requireClient,
  [
    param("id").isMongoId().withMessage("Invalid gig ID"),
    body("status").isIn(["draft", "open", "closed"]).withMessage("Status must be draft, open, or closed"),
  ],
  validateRequest,
  updateGigStatus
);

router.delete(
  "/:id",
  protect,
  requireClient,
  [param("id").isMongoId().withMessage("Invalid gig ID")],
  validateRequest,
  deleteGig
);

module.exports = router;
