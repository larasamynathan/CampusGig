// server/routes/admin.js
const router = require("express").Router();
const { body, param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, requireAdmin } = require("../middleware/auth");
const {
  getAdminDashboard,
  listUsers,
  getUserDetail,
  updateUserStatus,
  listAdminGigs,
  moderateGig,
  getAdminFinancialAnalytics,
  getPlatformSettings,
  updatePlatformSettings,
  listAnnouncements,
  getActiveAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  getAuditLogs,
} = require("../controllers/adminController");

// Active announcements for logged-in students/clients/admins
router.get("/announcements/active", protect, getActiveAnnouncements);

// Strictly admin-only endpoints below
router.use(protect, requireAdmin);

router.get("/dashboard", getAdminDashboard);

router.get("/users", listUsers);
router.get(
  "/users/:id",
  [param("id").isMongoId().withMessage("Invalid user ID")],
  validateRequest,
  getUserDetail
);
router.patch(
  "/users/:id/status",
  [
    param("id").isMongoId().withMessage("Invalid user ID"),
    body("accountStatus")
      .isIn(["active", "suspended"])
      .withMessage("accountStatus must be active or suspended"),
    body("reason").optional().isLength({ max: 500 }),
  ],
  validateRequest,
  updateUserStatus
);

router.get("/gigs", listAdminGigs);
router.patch(
  "/gigs/:id/moderate",
  [
    param("id").isMongoId().withMessage("Invalid gig ID"),
    body("action")
      .isIn(["suspend", "remove", "restore"])
      .withMessage("Action must be suspend, remove, or restore"),
    body("reason").optional().isLength({ max: 1000 }),
  ],
  validateRequest,
  moderateGig
);

router.get("/analytics", getAdminFinancialAnalytics);

router.get("/settings", getPlatformSettings);
router.put(
  "/settings",
  [
    body("commissionPercent").optional().isFloat({ min: 0, max: 50 }),
    body("maxImageUploadMb").optional().isInt({ min: 1, max: 25 }),
    body("maintenanceMode").optional().isBoolean(),
    body("registrationEnabled").optional().isBoolean(),
  ],
  validateRequest,
  updatePlatformSettings
);

router.get("/announcements", listAnnouncements);
router.post(
  "/announcements",
  [
    body("title").trim().isLength({ min: 3, max: 180 }).withMessage("Title required (3-180 chars)"),
    body("message").trim().isLength({ min: 5, max: 2000 }).withMessage("Message required"),
    body("category").optional().isIn(["feature", "maintenance", "security", "opportunity", "policy"]),
    body("targetAudience").optional().isIn(["all", "students", "clients"]),
  ],
  validateRequest,
  createAnnouncement
);
router.patch(
  "/announcements/:id",
  [param("id").isMongoId().withMessage("Invalid announcement ID")],
  validateRequest,
  updateAnnouncement
);

router.get("/audit-logs", getAuditLogs);

module.exports = router;
