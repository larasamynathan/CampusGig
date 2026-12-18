// server/routes/availability.js
const router = require("express").Router();
const { body } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, requireStudent } = require("../middleware/auth");
const {
  getMyAvailability,
  updateMyAvailability,
  updateExamMode,
} = require("../controllers/availabilityController");

const VALID_DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

router.get("/me", protect, requireStudent, getMyAvailability);

router.put(
  "/me",
  protect,
  requireStudent,
  [
    body("availabilityStatus")
      .isIn(["available", "busy", "unavailable"])
      .withMessage("Invalid availability status"),
    body("hoursPerWeek")
      .isInt({ min: 0, max: 60 })
      .withMessage("Hours per week must be between 0 and 60"),
    body("preferredDays")
      .isArray()
      .withMessage("Preferred days must be an array")
      .custom((days) => days.every((d) => VALID_DAYS.includes(d)))
      .withMessage("Preferred days contain an invalid day name"),
    body("acceptingNewGigs")
      .isBoolean()
      .withMessage("acceptingNewGigs must be a boolean"),
  ],
  validateRequest,
  updateMyAvailability
);

router.put(
  "/exam-mode",
  protect,
  requireStudent,
  [
    body("enabled").isBoolean().withMessage("enabled must be a boolean"),
    body("examTitle").optional().isLength({ max: 120 }),
    body("availabilityStatus")
      .optional()
      .isIn(["exam_mode", "unavailable", "busy", "available"])
      .withMessage("Invalid availability status"),
    body("pauseRecommendations").optional().isBoolean(),
  ],
  validateRequest,
  updateExamMode
);

module.exports = router;
