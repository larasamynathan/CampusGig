// server/controllers/availabilityController.js
const { Availability, StudentProfile, Contract } = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess } = require("../utils/apiResponse");

const ACTIVE_CONTRACT_STATUSES = [
  "active",
  "in_progress",
  "submitted",
  "revision_requested",
];

async function syncExamModeExpiry(availability, studentUserId) {
  if (
    availability?.examMode?.enabled &&
    availability.examMode.endDate &&
    new Date(availability.examMode.endDate) < new Date()
  ) {
    availability.examMode.enabled = false;
    if (availability.availabilityStatus === "exam_mode") {
      availability.availabilityStatus = "available";
    }
    availability.acceptingNewGigs = true;
    await availability.save();

    await StudentProfile.findOneAndUpdate(
      { user: studentUserId },
      { $set: { availability: availability.availabilityStatus } }
    );
  }
  return availability;
}

// @desc    Get current student's availability & exam mode settings
// @route   GET /api/availability/me
// @access  Private (Student)
const getMyAvailability = asyncHandler(async (req, res) => {
  let availability = await Availability.findOne({ student: req.user._id });
  if (!availability) {
    availability = await Availability.create({
      student: req.user._id,
      availabilityStatus: "available",
      hoursPerWeek: 10,
      preferredDays: ["Saturday", "Sunday"],
      preferredWorkingHours: { start: "18:00", end: "22:00" },
      acceptingNewGigs: true,
    });
  } else {
    availability = await syncExamModeExpiry(availability, req.user._id);
  }

  const activeContractsCount = await Contract.countDocuments({
    student: req.user._id,
    status: { $in: ACTIVE_CONTRACT_STATUSES },
  });

  const payload =
    typeof availability.toObject === "function"
      ? availability.toObject()
      : { ...availability };
  payload.activeContractsCount = activeContractsCount;

  return sendSuccess(res, payload, "Availability fetched successfully");
});

// @desc    Update current student's availability settings
// @route   PUT /api/availability/me
// @access  Private (Student)
const updateMyAvailability = asyncHandler(async (req, res) => {
  const {
    availabilityStatus,
    hoursPerWeek,
    preferredDays,
    preferredWorkingHours,
    acceptingNewGigs,
  } = req.body;

  const updateFields = {
    availabilityStatus,
    hoursPerWeek: Number(hoursPerWeek),
    preferredDays,
    preferredWorkingHours: {
      start: preferredWorkingHours?.start || "18:00",
      end: preferredWorkingHours?.end || "22:00",
    },
    acceptingNewGigs: Boolean(acceptingNewGigs),
  };

  const availability = await Availability.findOneAndUpdate(
    { student: req.user._id },
    { $set: updateFields, $setOnInsert: { student: req.user._id } },
    { new: true, upsert: true, runValidators: true }
  );

  await StudentProfile.findOneAndUpdate(
    { user: req.user._id },
    {
      $set: {
        availability: availabilityStatus,
        weeklyAvailabilityHours: Number(hoursPerWeek),
      },
    }
  );

  return sendSuccess(res, availability, "Availability updated successfully");
});

// @desc    Enable, update, or disable Exam Mode (does NOT cancel active contracts)
// @route   PUT /api/availability/exam-mode
// @access  Private (Student)
const updateExamMode = asyncHandler(async (req, res) => {
  const {
    enabled,
    examTitle = "",
    startDate,
    endDate,
    availabilityStatus,
    pauseRecommendations = true,
  } = req.body;

  const isEnabled = Boolean(enabled);
  if (isEnabled) {
    if (!startDate || !endDate) {
      throw new AppError(
        "Exam startDate and endDate are required when enabling Exam Mode.",
        400
      );
    }
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
      throw new AppError("Exam endDate must be after startDate.", 400);
    }
  }

  const nextAvailabilityStatus = isEnabled
    ? availabilityStatus && ["exam_mode", "unavailable", "busy", "available"].includes(availabilityStatus)
      ? availabilityStatus
      : "exam_mode"
    : "available";

  const updateFields = {
    availabilityStatus: nextAvailabilityStatus,
    acceptingNewGigs: isEnabled ? nextAvailabilityStatus === "available" || nextAvailabilityStatus === "busy" : true,
    examMode: {
      enabled: isEnabled,
      examTitle: String(examTitle || "").trim(),
      startDate: isEnabled ? new Date(startDate) : null,
      endDate: isEnabled ? new Date(endDate) : null,
      pauseRecommendations: Boolean(pauseRecommendations),
    },
  };

  const [availability, activeContractsCount] = await Promise.all([
    Availability.findOneAndUpdate(
      { student: req.user._id },
      { $set: updateFields, $setOnInsert: { student: req.user._id } },
      { new: true, upsert: true, runValidators: true }
    ),
    Contract.countDocuments({
      student: req.user._id,
      status: { $in: ACTIVE_CONTRACT_STATUSES },
    }),
  ]);

  await StudentProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: { availability: nextAvailabilityStatus } }
  );

  const payload =
    typeof availability.toObject === "function"
      ? availability.toObject()
      : { ...availability };
  payload.activeContractsCount = activeContractsCount;

  return sendSuccess(
    res,
    payload,
    isEnabled
      ? "Exam Mode enabled. Existing contracts remain active."
      : "Exam Mode disabled."
  );
});

module.exports = {
  getMyAvailability,
  updateMyAvailability,
  updateExamMode,
  syncExamModeExpiry,
};
