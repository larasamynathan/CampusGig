// server/controllers/settingsController.js
const {
  User,
  StudentProfile,
  ClientProfile,
  Availability,
  Contract,
} = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess } = require("../utils/apiResponse");
const { uploadAvatar } = require("../services/cloudinaryService");
const { signAccessToken, setAuthCookie } = require("../services/authService");

const DEFAULT_NOTIFICATION_PREFS = {
  messages: true,
  applications: true,
  contracts: true,
  payments: true,
  announcements: true,
  emailNotifications: true,
  inAppNotifications: true,
};

const DEFAULT_PRIVACY_SETTINGS = {
  publicProfileVisible: true,
  portfolioVisible: true,
  showCollegeInfo: true,
  showSkills: true,
  showContactDetails: true,
};

// @desc    Get authenticated user's settings & role-specific summary
// @route   GET /api/settings
// @access  Private
const getMySettings = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) throw new AppError("User not found", 404);

  let roleDetails = null;
  if (user.role === "student") {
    const [profile, availability] = await Promise.all([
      StudentProfile.findOne({ user: user._id }).select(
        "collegeName department degree year verificationStatus collegeEmailVerified"
      ),
      Availability.findOne({ student: user._id }).select(
        "availabilityStatus hoursPerWeek acceptingNewGigs examMode"
      ),
    ]);
    roleDetails = { studentProfile: profile, availability };
  } else if (user.role === "client") {
    const clientProfile = await ClientProfile.findOne({ user: user._id }).select(
      "companyName industry clientType contactDetails"
    );
    roleDetails = { clientProfile };
  }

  return sendSuccess(
    res,
    {
      account: user.toJSON(),
      notificationPreferences: {
        ...DEFAULT_NOTIFICATION_PREFS,
        ...(user.notificationPreferences?.toObject?.() ||
          user.notificationPreferences ||
          {}),
      },
      privacySettings: {
        ...DEFAULT_PRIVACY_SETTINGS,
        ...(user.privacySettings?.toObject?.() || user.privacySettings || {}),
      },
      appearancePreference: user.appearancePreference || "light",
      deletionRequest: user.deletionRequest || {
        requested: false,
        requestedAt: null,
        reason: "",
      },
      roleDetails,
    },
    "Settings fetched successfully"
  );
});

// @desc    Update account & role-specific basic details (never modifies role/verification)
// @route   PUT /api/settings/account
// @access  Private
const updateAccountSettings = asyncHandler(async (req, res) => {
  const {
    name,
    phone,
    collegeName,
    department,
    companyName,
    industry,
    city,
    website,
  } = req.body;

  const user = await User.findById(req.user._id);
  if (!user) throw new AppError("User not found", 404);

  user.name = name.trim();
  if (phone !== undefined) user.phone = phone ? String(phone).trim() : null;
  await user.save();

  if (user.role === "student" && (collegeName !== undefined || department !== undefined)) {
    const existing = await StudentProfile.findOne({ user: user._id });
    if (existing) {
      if (collegeName && collegeName.trim().length >= 2) {
        existing.collegeName = collegeName.trim();
      }
      if (department && department.trim().length >= 2) {
        existing.department = department.trim();
      }
      await existing.save();
    } else if (collegeName?.trim() && department?.trim()) {
      await StudentProfile.create({
        user: user._id,
        collegeName: collegeName.trim(),
        department: department.trim(),
        year: "1st Year",
      });
    }
  }

  if (
    user.role === "client" &&
    (companyName !== undefined ||
      industry !== undefined ||
      city !== undefined ||
      website !== undefined)
  ) {
    const existingClient = await ClientProfile.findOne({ user: user._id });
    if (existingClient) {
      if (companyName && companyName.trim().length >= 2) {
        existingClient.companyName = companyName.trim();
      }
      if (industry !== undefined) existingClient.industry = industry.trim();
      existingClient.contactDetails = {
        ...(existingClient.contactDetails?.toObject?.() ||
          existingClient.contactDetails ||
          {}),
        ...(city !== undefined ? { city: city.trim() } : {}),
        ...(website !== undefined ? { website: website.trim() } : {}),
      };
      await existingClient.save();
    } else if (companyName?.trim()) {
      await ClientProfile.create({
        user: user._id,
        companyName: companyName.trim(),
        industry: (industry || "").trim(),
        contactDetails: {
          city: (city || "").trim(),
          website: (website || "").trim(),
        },
      });
    }
  }

  return sendSuccess(
    res,
    { account: user.toJSON() },
    "Account settings updated successfully"
  );
});

// @desc    Upload or update profile picture via Cloudinary
// @route   POST /api/settings/avatar
// @access  Private
const updateSettingsAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("Please select an image file to upload.", 400);
  }
  const uploaded = await uploadAvatar(req.file.buffer, req.user._id);
  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: uploaded.url },
    { new: true }
  );

  if (req.user.role === "client") {
    await ClientProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: { logo: uploaded.url } }
    );
  }

  return sendSuccess(
    res,
    { avatar: uploaded.url, account: updatedUser.toJSON() },
    "Profile picture updated successfully"
  );
});

// @desc    Change password (verifies current password, hashes new, rotates tokenVersion)
// @route   PUT /api/settings/password
// @access  Private
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select("+password");
  if (!user) throw new AppError("User not found", 404);

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError("Current password is incorrect.", 401);
  }

  if (currentPassword === newPassword) {
    throw new AppError(
      "New password must be different from your current password.",
      400
    );
  }

  user.password = newPassword;
  user.tokenVersion = (user.tokenVersion || 0) + 1;
  await user.save();

  const newToken = signAccessToken(user);
  setAuthCookie(res, newToken);

  return sendSuccess(
    res,
    { token: newToken },
    "Password updated successfully. Previous sessions have been invalidated."
  );
});

// @desc    Update notification preferences
// @route   PUT /api/settings/notifications
// @access  Private
const updateNotificationPreferences = asyncHandler(async (req, res) => {
  const allowedKeys = Object.keys(DEFAULT_NOTIFICATION_PREFS);
  const updates = {};
  for (const key of allowedKeys) {
    if (req.body[key] !== undefined) {
      updates[`notificationPreferences.${key}`] = Boolean(req.body[key]);
    }
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true }
  );

  return sendSuccess(
    res,
    {
      notificationPreferences: {
        ...DEFAULT_NOTIFICATION_PREFS,
        ...(user.notificationPreferences?.toObject?.() ||
          user.notificationPreferences ||
          {}),
      },
    },
    "Notification preferences saved"
  );
});

// @desc    Update privacy settings
// @route   PUT /api/settings/privacy
// @access  Private
const updatePrivacySettings = asyncHandler(async (req, res) => {
  const allowedKeys = Object.keys(DEFAULT_PRIVACY_SETTINGS);
  const updates = {};
  for (const key of allowedKeys) {
    if (req.body[key] !== undefined) {
      updates[`privacySettings.${key}`] = Boolean(req.body[key]);
    }
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: updates },
    { new: true }
  );

  return sendSuccess(
    res,
    {
      privacySettings: {
        ...DEFAULT_PRIVACY_SETTINGS,
        ...(user.privacySettings?.toObject?.() || user.privacySettings || {}),
      },
    },
    "Privacy settings saved"
  );
});

// @desc    Update appearance theme preference
// @route   PUT /api/settings/appearance
// @access  Private
const updateAppearanceSettings = asyncHandler(async (req, res) => {
  const { appearancePreference } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { $set: { appearancePreference } },
    { new: true }
  );

  return sendSuccess(
    res,
    { appearancePreference: user.appearancePreference },
    "Appearance preference saved"
  );
});

// @desc    Submit account deletion request (preserves contracts/payments/legal records)
// @route   POST /api/settings/deletion-request
// @access  Private
const requestAccountDeletion = asyncHandler(async (req, res) => {
  const { confirmationText, reason = "" } = req.body;
  if (confirmationText !== "DELETE") {
    throw new AppError('Please type "DELETE" to confirm your request.', 400);
  }

  const activeContracts = await Contract.countDocuments({
    $or: [{ student: req.user._id }, { client: req.user._id }],
    status: { $in: ["active", "in_progress", "submitted", "revision_requested"] },
  });

  if (activeContracts > 0) {
    throw new AppError(
      `You have ${activeContracts} active contract(s). Complete or resolve active contracts before requesting account deletion.`,
      400
    );
  }

  const user = await User.findByIdAndUpdate(
    req.user._id,
    {
      $set: {
        deletionRequest: {
          requested: true,
          requestedAt: new Date(),
          reason: String(reason || "").trim(),
        },
      },
    },
    { new: true }
  );

  return sendSuccess(
    res,
    { deletionRequest: user.deletionRequest },
    "Account deletion request recorded for review. Financial and contract records are retained per legal requirements."
  );
});

module.exports = {
  getMySettings,
  updateAccountSettings,
  updateSettingsAvatar,
  changePassword,
  updateNotificationPreferences,
  updatePrivacySettings,
  updateAppearanceSettings,
  requestAccountDeletion,
};
