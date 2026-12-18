// server/controllers/reportController.js
const { Report, Gig, User, Notification } = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");
const { logAdminAction } = require("../services/auditService");

// @desc    Submit a report for a suspicious gig or user
// @route   POST /api/reports
// @access  Private
const createReport = asyncHandler(async (req, res) => {
  const {
    targetType = "gig",
    reportedGig,
    reportedUser,
    reason,
    description,
    category = "suspicious_gig",
    priority = "medium",
  } = req.body;

  if (targetType === "gig") {
    if (!reportedGig) {
      throw new AppError("reportedGig ID is required when targetType is gig.", 400);
    }
    const gig = await Gig.findById(reportedGig).select("_id client");
    if (!gig) throw new AppError("Gig not found", 404);
  } else if (targetType === "user") {
    if (!reportedUser) {
      throw new AppError("reportedUser ID is required when targetType is user.", 400);
    }
    const user = await User.findById(reportedUser).select("_id");
    if (!user) throw new AppError("User not found", 404);
  }

  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    reportedGig: targetType === "gig" ? reportedGig : null,
    reportedUser: targetType === "user" ? reportedUser : null,
    reason: reason.trim(),
    description: (description || "").trim(),
    category,
    priority,
    status: "open",
  });

  return sendCreated(res, report, "Report submitted for administrator review.");
});

// @desc    Admin: List all safety/scam reports with filtering
// @route   GET /api/reports/admin
// @access  Private (Admin)
const adminGetReports = asyncHandler(async (req, res) => {
  const filter = {};
  if (
    req.query.status &&
    ["open", "under_review", "resolved", "dismissed"].includes(req.query.status)
  ) {
    filter.status = req.query.status;
  }
  if (req.query.category && req.query.category !== "all") {
    filter.category = req.query.category;
  }
  if (req.query.priority && ["low", "medium", "high"].includes(req.query.priority)) {
    filter.priority = req.query.priority;
  }

  const reports = await Report.find(filter)
    .populate("reporter", "name email role")
    .populate("reportedGig", "title category status")
    .populate("reportedUser", "name email role accountStatus")
    .populate("assignedTo", "name email")
    .sort({ createdAt: -1 })
    .limit(100);

  return sendSuccess(res, reports, "Reports fetched");
});

// @desc    Admin: Update report status, priority, assignment, or resolution notes
// @route   PATCH /api/reports/:id
// @access  Private (Admin)
const adminUpdateReport = asyncHandler(async (req, res) => {
  const { status, priority, assignedTo, resolutionNotes } = req.body;
  const report = await Report.findById(req.params.id);
  if (!report) {
    throw new AppError("Report not found", 404);
  }

  const previousStatus = report.status;
  if (status) report.status = status;
  if (priority) report.priority = priority;
  if (assignedTo !== undefined) report.assignedTo = assignedTo || null;
  if (resolutionNotes !== undefined) {
    report.resolutionNotes = resolutionNotes.trim();
  }
  report.resolvedBy = req.user._id;
  await report.save();

  if (status && ["resolved", "dismissed"].includes(status) && previousStatus !== status) {
    await Notification.create({
      user: report.reporter,
      title: `Report ${status === "resolved" ? "Resolved" : "Reviewed"}`,
      message: `Your report ("${report.reason}") has been marked as ${status}.${
        report.resolutionNotes ? ` Note: ${report.resolutionNotes}` : ""
      }`,
      type: "system",
      actionUrl: "/notifications",
    });
  }

  await logAdminAction({
    adminId: req.user._id,
    actionType: "report_updated",
    targetEntity: "Report",
    targetId: report._id,
    description: `Updated report status from ${previousStatus} to ${report.status}.`,
    previousValues: { status: previousStatus },
    updatedValues: {
      status: report.status,
      priority: report.priority,
      resolutionNotes: report.resolutionNotes,
    },
  });

  return sendSuccess(res, report, `Report updated to ${report.status}`);
});

module.exports = {
  createReport,
  adminGetReports,
  adminUpdateReport,
};
