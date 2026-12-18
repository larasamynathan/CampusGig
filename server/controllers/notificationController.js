// server/controllers/notificationController.js
const { Notification } = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess } = require("../utils/apiResponse");

const getMyNotifications = asyncHandler(async (req, res) => {
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(50),
    Notification.countDocuments({ user: req.user._id, isRead: false }),
  ]);

  return sendSuccess(
    res,
    { notifications, unreadCount },
    "Notifications fetched successfully"
  );
});

const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: { isRead: true } },
    { new: true }
  );
  if (!notification) {
    throw new AppError("Notification not found", 404);
  }
  return sendSuccess(res, notification, "Notification marked as read");
});

const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { user: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );
  return sendSuccess(res, null, "All notifications marked as read");
});

module.exports = { getMyNotifications, markAsRead, markAllAsRead };
