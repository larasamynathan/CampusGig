// server/routes/settings.js
const router = require("express").Router();
const { body } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect } = require("../middleware/auth");
const { uploadAvatarMiddleware } = require("../middleware/upload");
const {
  getMySettings,
  updateAccountSettings,
  updateSettingsAvatar,
  changePassword,
  updateNotificationPreferences,
  updatePrivacySettings,
  updateAppearanceSettings,
  requestAccountDeletion,
} = require("../controllers/settingsController");

router.use(protect);

router.get("/", getMySettings);

router.put(
  "/account",
  [
    body("name")
      .trim()
      .isLength({ min: 2, max: 100 })
      .withMessage("Full name must be 2–100 characters"),
    body("phone")
      .optional({ values: "falsy" })
      .trim()
      .isLength({ min: 7, max: 20 })
      .withMessage("Enter a valid phone number"),
    body("collegeName").optional({ values: "falsy" }).trim().isLength({ min: 2, max: 150 }),
    body("department").optional({ values: "falsy" }).trim().isLength({ min: 2, max: 100 }),
    body("companyName").optional({ values: "falsy" }).trim().isLength({ min: 2, max: 150 }),
    body("industry").optional().trim().isLength({ max: 100 }),
    body("city").optional().trim().isLength({ max: 100 }),
    body("website").optional().trim().isLength({ max: 300 }),
  ],
  validateRequest,
  updateAccountSettings
);

router.post("/avatar", uploadAvatarMiddleware("avatar"), updateSettingsAvatar);

router.put(
  "/password",
  [
    body("currentPassword")
      .notEmpty()
      .withMessage("Current password is required"),
    body("newPassword")
      .isLength({ min: 8 })
      .withMessage("New password must be at least 8 characters"),
    body("confirmPassword")
      .custom((val, { req }) => val === req.body.newPassword)
      .withMessage("New passwords do not match"),
  ],
  validateRequest,
  changePassword
);

router.put("/notifications", updateNotificationPreferences);
router.put("/privacy", updatePrivacySettings);

router.put(
  "/appearance",
  [
    body("appearancePreference")
      .isIn(["light", "dark", "system"])
      .withMessage("Appearance preference must be light, dark, or system"),
  ],
  validateRequest,
  updateAppearanceSettings
);

router.post(
  "/deletion-request",
  [
    body("confirmationText")
      .equals("DELETE")
      .withMessage('Type "DELETE" to confirm account deletion request'),
    body("reason").optional().isLength({ max: 500 }),
  ],
  validateRequest,
  requestAccountDeletion
);

module.exports = router;
