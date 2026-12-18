// server/routes/savedGigs.js
const router = require("express").Router();
const { param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, requireStudent } = require("../middleware/auth");
const { getSavedGigs, saveGig, unsaveGig } = require("../controllers/savedGigController");

router.get("/", protect, requireStudent, getSavedGigs);

router.post(
  "/:gigId",
  protect,
  requireStudent,
  [param("gigId").isMongoId().withMessage("Invalid gig ID")],
  validateRequest,
  saveGig
);

router.delete(
  "/:gigId",
  protect,
  requireStudent,
  [param("gigId").isMongoId().withMessage("Invalid gig ID")],
  validateRequest,
  unsaveGig
);

module.exports = router;
