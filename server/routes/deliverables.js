// server/routes/deliverables.js
const router = require("express").Router();
const { body, param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, requireStudent, requireClient } = require("../middleware/auth");
const { uploadDeliverablesMiddleware } = require("../middleware/upload");
const {
  submitDeliverable,
  getContractDeliverables,
  getDeliverableFileDownloadUrl,
  resubmitDeliverable,
  reviewDeliverable,
} = require("../controllers/deliverableController");

router.get(
  "/contract/:contractId",
  protect,
  [param("contractId").isMongoId().withMessage("Invalid contract ID")],
  validateRequest,
  getContractDeliverables
);

router.post(
  "/contract/:contractId",
  protect,
  requireStudent,
  [param("contractId").isMongoId().withMessage("Invalid contract ID")],
  validateRequest,
  uploadDeliverablesMiddleware("files", 5),
  [
    body("title").trim().isLength({ min: 3, max: 150 }).withMessage("Title must be 3–150 characters"),
    body("description").trim().isLength({ min: 10, max: 3000 }).withMessage("Description must be 10–3000 characters"),
  ],
  validateRequest,
  submitDeliverable
);

router.get(
  "/:id/files/:fileIndex/download",
  protect,
  [param("id").isMongoId().withMessage("Invalid deliverable ID")],
  validateRequest,
  getDeliverableFileDownloadUrl
);

router.put(
  "/:id/resubmit",
  protect,
  requireStudent,
  [param("id").isMongoId().withMessage("Invalid deliverable ID")],
  validateRequest,
  uploadDeliverablesMiddleware("files", 5),
  resubmitDeliverable
);

router.patch(
  "/:id/review",
  protect,
  requireClient,
  [
    param("id").isMongoId().withMessage("Invalid deliverable ID"),
    body("action")
      .isIn(["approved", "revision_requested"])
      .withMessage("Action must be approved or revision_requested"),
  ],
  validateRequest,
  reviewDeliverable
);

module.exports = router;
