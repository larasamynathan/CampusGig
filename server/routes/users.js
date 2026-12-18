// server/routes/users.js
const router = require("express").Router();
const User = require("../models/User");
const { protect, authorize } = require("../middleware/auth");
const { asyncHandler } = require("../middleware/errorHandler");
const { sendSuccess } = require("../utils/apiResponse");

// @desc    Admin: List all users
// @route   GET /api/users
// @access  Private (Admin only)
router.get(
  "/",
  protect,
  authorize("admin"),
  asyncHandler(async (_req, res) => {
    const users = await User.find().sort({ createdAt: -1 }).limit(100);
    return sendSuccess(res, users, "Users fetched successfully");
  })
);

module.exports = router;
