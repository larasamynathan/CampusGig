// server/routes/profiles.js
const router = require("express").Router();
const { body, param } = require("express-validator");
const validateRequest = require("../middleware/validate");
const { protect, requireStudent, requireClient } = require("../middleware/auth");
const { uploadAvatarMiddleware } = require("../middleware/upload");
const {
  getMyProfile,
  upsertStudentProfile,
  uploadStudentAvatar,
  getStudentProfiles,
  getStudentProfileByUserId,
  upsertClientProfile,
  uploadClientLogo,
  getClientProfiles,
  getClientProfileByUserId,
} = require("../controllers/profileController");

const ACADEMIC_YEARS = [
  "1st Year",
  "2nd Year",
  "3rd Year",
  "4th Year",
  "5th Year",
  "Postgraduate",
];

router.get("/me", protect, getMyProfile);

router.put(
  "/student",
  protect,
  requireStudent,
  [
    body("collegeName").trim().isLength({ min: 2, max: 150 }).withMessage("College name is required (2–150 chars)"),
    body("department").trim().isLength({ min: 2, max: 100 }).withMessage("Department is required (2–100 chars)"),
    body("year").isIn(ACADEMIC_YEARS).withMessage("Invalid academic year"),
    body("collegeEmail").optional({ values: "falsy" }).isEmail().withMessage("Enter a valid college email"),
    body("bio").optional().isLength({ max: 1000 }).withMessage("Bio cannot exceed 1000 characters"),
    body("weeklyAvailabilityHours")
      .optional()
      .isInt({ min: 0, max: 60 })
      .withMessage("Weekly availability must be between 0 and 60 hours"),
  ],
  validateRequest,
  upsertStudentProfile
);

router.post(
  "/student/avatar",
  protect,
  requireStudent,
  uploadAvatarMiddleware("avatar"),
  uploadStudentAvatar
);

router.get("/students", getStudentProfiles);
router.get(
  "/students/:userId",
  [param("userId").isMongoId().withMessage("Invalid user ID")],
  validateRequest,
  getStudentProfileByUserId
);

router.put(
  "/client",
  protect,
  requireClient,
  [
    body("companyName").trim().isLength({ min: 2, max: 150 }).withMessage("Company/Client name is required (2–150 chars)"),
    body("clientType")
      .optional()
      .isIn(["individual", "startup", "agency", "student_club", "business"])
      .withMessage("Invalid client type"),
    body("description").optional().isLength({ max: 1200 }).withMessage("Description cannot exceed 1200 characters"),
    body("contactDetails.email")
      .optional({ values: "falsy" })
      .isEmail()
      .withMessage("Enter a valid contact email"),
  ],
  validateRequest,
  upsertClientProfile
);

router.post(
  "/client/logo",
  protect,
  requireClient,
  uploadAvatarMiddleware("logo"),
  uploadClientLogo
);

router.get("/clients", getClientProfiles);
router.get(
  "/clients/:userId",
  [param("userId").isMongoId().withMessage("Invalid user ID")],
  validateRequest,
  getClientProfileByUserId
);

module.exports = router;
