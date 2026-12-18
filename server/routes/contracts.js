// server/routes/contracts.js
const router = require("express").Router();
const { body, param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, requireStudent, requireClient } = require("../middleware/auth");
const {
  getStudentContracts,
  getClientContracts,
  getContractDetails,
  updateContractStatus,
  completeContract,
} = require("../controllers/contractController");

router.get("/student", protect, requireStudent, getStudentContracts);
router.get("/client", protect, requireClient, getClientContracts);

router.get(
  "/:id",
  protect,
  [param("id").isMongoId().withMessage("Invalid contract ID")],
  validateRequest,
  getContractDetails
);

router.patch(
  "/:id/status",
  protect,
  [
    param("id").isMongoId().withMessage("Invalid contract ID"),
    body("status")
      .isIn(["in_progress", "cancelled"])
      .withMessage("Status must be in_progress or cancelled"),
    body("progressPercentage")
      .optional()
      .isInt({ min: 0, max: 100 })
      .withMessage("Progress must be between 0 and 100"),
  ],
  validateRequest,
  updateContractStatus
);

router.post(
  "/:id/complete",
  protect,
  requireClient,
  [param("id").isMongoId().withMessage("Invalid contract ID")],
  validateRequest,
  completeContract
);

module.exports = router;
