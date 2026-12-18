// server/routes/notifications.js
const router = require("express").Router();
const { param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const {
  getMyNotifications,
  markAsRead,
  markAllAsRead,
} = require("../controllers/notificationController");

router.get("/", protect, getMyNotifications);
router.patch("/read-all", protect, markAllAsRead);
router.patch(
  "/:id/read",
  protect,
  [param("id").isMongoId().withMessage("Invalid notification ID")],
  validateRequest,
  markAsRead
);

module.exports = router;
