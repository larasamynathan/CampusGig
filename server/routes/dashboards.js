// server/routes/dashboards.js
const router = require("express").Router();
const { protect, requireStudent, requireClient, requireAdmin } = require("../middleware/auth");
const { sendSuccess } = require("../utils/apiResponse");

router.get("/student", protect, requireStudent, (req, res) => {
  return sendSuccess(res, { role: "student", userId: req.user._id }, "Student dashboard access granted");
});

router.get("/client", protect, requireClient, (req, res) => {
  return sendSuccess(res, { role: "client", userId: req.user._id }, "Client dashboard access granted");
});

router.get("/admin", protect, requireAdmin, (req, res) => {
  return sendSuccess(res, { role: "admin", userId: req.user._id }, "Admin dashboard access granted");
});

module.exports = router;
