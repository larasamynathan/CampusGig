// server/routes/skills.js
const router = require("express").Router();
const { body } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, authorize } = require("../middleware/auth");
const { getSkills, createSkill } = require("../controllers/skillController");

const CATEGORIES = [
  "Design",
  "Coding",
  "Writing",
  "Editing",
  "Data Entry",
  "Tutoring",
  "Marketing",
];

router.get("/", getSkills);

router.post(
  "/",
  protect,
  authorize("admin"),
  [
    body("name").trim().isLength({ min: 2, max: 80 }).withMessage("Skill name must be 2–80 characters"),
    body("category").isIn(CATEGORIES).withMessage("Invalid skill category"),
  ],
  validateRequest,
  createSkill
);

module.exports = router;
