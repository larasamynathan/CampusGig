// server/controllers/adminController.js
const {
  User,
  StudentProfile,
  ClientProfile,
  VerificationRequest,
  Gig,
  GigApplication,
  Contract,
  Payment,
  Report,
  AdminAuditLog,
  PlatformAnnouncement,
  PlatformSettings,
  Notification,
} = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");
const { logAdminAction } = require("../services/auditService");

// @desc    Admin: Platform Dashboard KPIs, Charts & Moderation Queue
// @route   GET /api/admin/dashboard
// @access  Private (Admin)
const getAdminDashboard = asyncHandler(async (_req, res) => {
  const [
    users,
    verifiedStudents,
    pendingVerifications,
    gigs,
    contracts,
    pendingApplications,
    payments,
    openReports,
  ] = await Promise.all([
    User.find().select("role accountStatus createdAt"),
    StudentProfile.countDocuments({ verificationStatus: "verified" }),
    VerificationRequest.find({ approvalStatus: "pending" })
      .populate("student", "name email")
      .sort({ createdAt: -1 })
      .limit(5),
    Gig.find().select("category status aiFlagged createdAt title"),
    Contract.find().select("status agreedPrice createdAt"),
    GigApplication.countDocuments({ status: "pending" }),
    Payment.find().select("amount platformCommission paymentStatus paymentProvider isSimulated paidAt createdAt"),
    Report.find({ status: { $in: ["open", "under_review"] } })
      .populate("reporter", "name")
      .populate("reportedGig", "title")
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  const totalStudents = users.filter((u) => u.role === "student").length;
  const totalClients = users.filter((u) => u.role === "client").length;
  const activeGigs = gigs.filter((g) => g.status === "open").length;
  const aiFlaggedGigsList = gigs.filter((g) => g.aiFlagged);
  const completedProjects = contracts.filter((c) => c.status === "completed").length;
  const paidPayments = payments.filter((p) => p.paymentStatus === "paid");
  const platformCommission = paidPayments.reduce(
    (sum, p) => sum + Number(p.platformCommission || 0),
    0
  );

  // User growth by month
  const userMonthMap = new Map();
  for (const u of users) {
    const dt = new Date(u.createdAt || Date.now());
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = dt.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    const prev = userMonthMap.get(key) || { month: label, students: 0, clients: 0 };
    if (u.role === "student") prev.students += 1;
    if (u.role === "client") prev.clients += 1;
    userMonthMap.set(key, prev);
  }
  const userGrowth = Array.from(userMonthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);

  // Category distribution
  const catMap = new Map();
  for (const g of gigs) {
    catMap.set(g.category, (catMap.get(g.category) || 0) + 1);
  }
  const categoryDistribution = Array.from(catMap.entries()).map(([category, count]) => ({
    category,
    count,
  }));

  // Monthly gig & transaction activity
  const activityMap = new Map();
  for (const g of gigs) {
    const dt = new Date(g.createdAt || Date.now());
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = dt.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    const prev = activityMap.get(key) || { month: label, gigs: 0, transactions: 0 };
    prev.gigs += 1;
    activityMap.set(key, prev);
  }
  for (const p of paidPayments) {
    const dt = new Date(p.paidAt || p.createdAt || Date.now());
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = dt.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    const prev = activityMap.get(key) || { month: label, gigs: 0, transactions: 0 };
    prev.transactions += 1;
    activityMap.set(key, prev);
  }
  const monthlyActivity = Array.from(activityMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);

  const completionRate =
    contracts.length > 0
      ? Math.round((completedProjects / contracts.length) * 100)
      : 0;

  return sendSuccess(
    res,
    {
      metrics: {
        totalStudents,
        totalClients,
        verifiedStudents,
        pendingVerifications: pendingVerifications.length,
        totalGigs: gigs.length,
        activeGigs,
        completedProjects,
        pendingApplications,
        totalTransactions: paidPayments.length,
        platformCommission,
        reportedItems: openReports.length,
        aiFlaggedGigs: aiFlaggedGigsList.length,
        completionRate,
      },
      charts: {
        userGrowth,
        categoryDistribution,
        monthlyActivity,
      },
      pendingQueue: {
        verifications: pendingVerifications,
        reports: openReports,
        aiFlaggedGigs: aiFlaggedGigsList.slice(0, 5),
      },
    },
    "Admin dashboard fetched"
  );
});

// @desc    Admin: List users with search, role & status filters + pagination
// @route   GET /api/admin/users
// @access  Private (Admin)
const listUsers = asyncHandler(async (req, res) => {
  const { search = "", role = "", accountStatus = "", page = 1, limit = 20 } = req.query;
  const filter = {};
  if (role && ["student", "client", "admin"].includes(role)) filter.role = role;
  if (accountStatus && ["active", "suspended", "pending"].includes(accountStatus)) {
    filter.accountStatus = accountStatus;
  }
  if (search.trim()) {
    const rx = new RegExp(search.trim(), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limitNum),
    User.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    {
      users,
      pagination: {
        total,
        page: pageNum,
        pages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
    "Users fetched"
  );
});

// @desc    Admin: Detailed user view (profile, verification, project & report history)
// @route   GET /api/admin/users/:id
// @access  Private (Admin)
const getUserDetail = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);

  const [studentProfile, clientProfile, contracts, gigs, reportsAgainst] =
    await Promise.all([
      user.role === "student" ? StudentProfile.findOne({ user: user._id }) : null,
      user.role === "client" ? ClientProfile.findOne({ user: user._id }) : null,
      Contract.find({
        $or: [{ student: user._id }, { client: user._id }],
      })
        .populate("gig", "title")
        .sort({ createdAt: -1 })
        .limit(10),
      user.role === "client"
        ? Gig.find({ client: user._id }).select("title status category createdAt").limit(10)
        : [],
      Report.find({ reportedUser: user._id }).sort({ createdAt: -1 }).limit(10),
    ]);

  return sendSuccess(
    res,
    {
      user,
      studentProfile,
      clientProfile,
      contracts,
      gigs,
      reportsAgainst,
    },
    "User details fetched"
  );
});

// @desc    Admin: Suspend or reactivate user account
// @route   PATCH /api/admin/users/:id/status
// @access  Private (Admin)
const updateUserStatus = asyncHandler(async (req, res) => {
  const { accountStatus, reason = "" } = req.body;
  if (req.params.id === String(req.user._id)) {
    throw new AppError("You cannot suspend your own admin account.", 400);
  }

  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);

  if (accountStatus === "suspended" && reason.trim().length < 5) {
    throw new AppError("Please provide a suspension reason (min 5 characters).", 400);
  }

  const previousStatus = user.accountStatus;
  user.accountStatus = accountStatus;
  user.isActive = accountStatus === "active";
  user.suspensionReason = accountStatus === "suspended" ? reason.trim() : "";
  user.suspendedAt = accountStatus === "suspended" ? new Date() : null;
  user.suspendedBy = accountStatus === "suspended" ? req.user._id : null;
  await user.save();

  await Notification.create({
    user: user._id,
    title:
      accountStatus === "suspended"
        ? "Account Suspended"
        : "Account Reactivated",
    message:
      accountStatus === "suspended"
        ? `Your account was suspended by an administrator: ${user.suspensionReason}`
        : "Your CampusGig account has been reactivated.",
    type: "system",
  });

  await logAdminAction({
    adminId: req.user._id,
    actionType: accountStatus === "suspended" ? "user_suspended" : "user_reactivated",
    targetEntity: "User",
    targetId: user._id,
    description: `${accountStatus === "suspended" ? "Suspended" : "Reactivated"} user ${user.email}.`,
    previousValues: { accountStatus: previousStatus },
    updatedValues: { accountStatus, reason: user.suspensionReason },
  });

  return sendSuccess(res, user, `User account marked as ${accountStatus}.`);
});

// @desc    Admin: List gigs for moderation (including reported & AI-flagged)
// @route   GET /api/admin/gigs
// @access  Private (Admin)
const listAdminGigs = asyncHandler(async (req, res) => {
  const { search = "", status = "", aiFlaggedOnly = "", reportedOnly = "" } = req.query;
  const filter = {};
  if (status && status !== "all") filter.status = status;
  if (aiFlaggedOnly === "true") filter.aiFlagged = true;
  if (search.trim()) {
    const rx = new RegExp(search.trim(), "i");
    filter.$or = [{ title: rx }, { description: rx }];
  }

  if (reportedOnly === "true") {
    const reportedGigIds = await Report.distinct("reportedGig", {
      targetType: "gig",
      reportedGig: { $ne: null },
    });
    filter._id = { $in: reportedGigIds };
  }

  const gigs = await Gig.find(filter)
    .populate("client", "name email accountStatus")
    .sort({ aiFlagged: -1, createdAt: -1 })
    .limit(100);

  return sendSuccess(res, gigs, "Admin gigs fetched");
});

// @desc    Admin: Moderate (suspend/remove/restore) a gig
// @route   PATCH /api/admin/gigs/:id/moderate
// @access  Private (Admin)
const moderateGig = asyncHandler(async (req, res) => {
  const { action, reason = "" } = req.body;
  const gig = await Gig.findById(req.params.id);
  if (!gig) throw new AppError("Gig not found", 404);

  const previousStatus = gig.status;
  if (action === "suspend") {
    gig.status = "flagged";
  } else if (action === "remove") {
    gig.status = "closed";
  } else if (action === "restore") {
    gig.status = "open";
    gig.aiFlagged = false;
  }

  gig.moderationReason = reason.trim();
  gig.moderatedBy = req.user._id;
  gig.moderatedAt = new Date();
  await gig.save();

  await Notification.create({
    user: gig.client,
    title: `Gig ${action === "restore" ? "Restored" : "Moderated"}`,
    message:
      action === "restore"
        ? `Your gig "${gig.title}" has been restored and is open again.`
        : `Your gig "${gig.title}" was ${action}ed by moderation.${
            reason ? ` Reason: ${reason}` : ""
          }`,
    type: "system",
    actionUrl: "/client/gigs",
  });

  await logAdminAction({
    adminId: req.user._id,
    actionType: `gig_${action}`,
    targetEntity: "Gig",
    targetId: gig._id,
    description: `Admin ${action}ed gig "${gig.title}".`,
    previousValues: { status: previousStatus },
    updatedValues: { status: gig.status, reason: gig.moderationReason },
  });

  return sendSuccess(res, gig, `Gig ${action}ed successfully.`);
});

// @desc    Admin: Financial Analytics (real Payment records, mock vs razorpay)
// @route   GET /api/admin/analytics
// @access  Private (Admin)
const getAdminFinancialAnalytics = asyncHandler(async (_req, res) => {
  const payments = await Payment.find()
    .populate("contract", "contractCode")
    .populate("client", "name email")
    .populate("student", "name email")
    .sort({ createdAt: -1 })
    .limit(200);

  const paid = payments.filter((p) => p.paymentStatus === "paid");
  const failed = payments.filter((p) => p.paymentStatus === "failed");
  const pending = payments.filter((p) => ["pending", "initiated"].includes(p.paymentStatus));
  const refunded = payments.filter((p) => p.paymentStatus === "refunded");

  const realPaid = paid.filter((p) => !p.isSimulated && p.paymentProvider === "razorpay");
  const mockPaid = paid.filter((p) => p.isSimulated || p.paymentProvider === "mock");

  const monthMap = new Map();
  for (const p of paid) {
    const dt = new Date(p.paidAt || p.createdAt);
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}`;
    const label = dt.toLocaleDateString("en-IN", { month: "short", year: "2-digit" });
    const prev = monthMap.get(key) || { month: label, volume: 0, commission: 0 };
    prev.volume += p.amount;
    prev.commission += p.platformCommission;
    monthMap.set(key, prev);
  }
  const monthlySummary = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, val]) => val);

  return sendSuccess(
    res,
    {
      summary: {
        successfulCount: paid.length,
        failedCount: failed.length,
        pendingCount: pending.length,
        refundedCount: refunded.length,
        totalVolume: paid.reduce((s, p) => s + p.amount, 0),
        totalCommissionCollected: paid.reduce((s, p) => s + p.platformCommission, 0),
        realRazorpayVolume: realPaid.reduce((s, p) => s + p.amount, 0),
        mockTestVolume: mockPaid.reduce((s, p) => s + p.amount, 0),
      },
      providerBreakdown: [
        { provider: "Mock (Test/Simulated)", count: mockPaid.length, volume: mockPaid.reduce((s, p) => s + p.amount, 0) },
        { provider: "Razorpay (Live/Test)", count: realPaid.length, volume: realPaid.reduce((s, p) => s + p.amount, 0) },
      ],
      monthlySummary,
      payments,
    },
    "Admin financial analytics fetched"
  );
});

// @desc    Admin: Get Platform Settings
// @route   GET /api/admin/settings
// @access  Private (Admin)
const getPlatformSettings = asyncHandler(async (_req, res) => {
  let settings = await PlatformSettings.findOne({ key: "global" }).populate(
    "history.changedBy",
    "name email"
  );
  if (!settings) {
    settings = await PlatformSettings.create({ key: "global" });
  }
  return sendSuccess(res, settings, "Platform settings fetched");
});

// @desc    Admin: Update Platform Settings (with history & audit trail)
// @route   PUT /api/admin/settings
// @access  Private (Admin)
const updatePlatformSettings = asyncHandler(async (req, res) => {
  let settings = await PlatformSettings.findOne({ key: "global" });
  if (!settings) {
    settings = await PlatformSettings.create({ key: "global" });
  }

  const previousValues = {
    commissionPercent: settings.commissionPercent,
    gigCategories: settings.gigCategories,
    maxImageUploadMb: settings.maxImageUploadMb,
    allowedFileTypes: settings.allowedFileTypes,
    maintenanceMode: settings.maintenanceMode,
    maintenanceAnnouncement: settings.maintenanceAnnouncement,
    registrationEnabled: settings.registrationEnabled,
  };

  const {
    commissionPercent,
    gigCategories,
    maxImageUploadMb,
    allowedFileTypes,
    maintenanceMode,
    maintenanceAnnouncement,
    registrationEnabled,
  } = req.body;

  if (commissionPercent !== undefined) settings.commissionPercent = Number(commissionPercent);
  if (Array.isArray(gigCategories)) settings.gigCategories = gigCategories.map(String).filter(Boolean);
  if (maxImageUploadMb !== undefined) settings.maxImageUploadMb = Number(maxImageUploadMb);
  if (Array.isArray(allowedFileTypes)) settings.allowedFileTypes = allowedFileTypes.map(String).filter(Boolean);
  if (maintenanceMode !== undefined) settings.maintenanceMode = Boolean(maintenanceMode);
  if (maintenanceAnnouncement !== undefined) {
    settings.maintenanceAnnouncement = String(maintenanceAnnouncement).trim();
  }
  if (registrationEnabled !== undefined) {
    settings.registrationEnabled = Boolean(registrationEnabled);
  }
  settings.updatedBy = req.user._id;

  const updatedValues = {
    commissionPercent: settings.commissionPercent,
    gigCategories: settings.gigCategories,
    maxImageUploadMb: settings.maxImageUploadMb,
    allowedFileTypes: settings.allowedFileTypes,
    maintenanceMode: settings.maintenanceMode,
    maintenanceAnnouncement: settings.maintenanceAnnouncement,
    registrationEnabled: settings.registrationEnabled,
  };

  settings.history.push({
    changedBy: req.user._id,
    changedAt: new Date(),
    previousValues,
    updatedValues,
  });
  await settings.save();

  await logAdminAction({
    adminId: req.user._id,
    actionType: "settings_updated",
    targetEntity: "PlatformSettings",
    targetId: settings._id,
    description: "Updated platform configuration settings.",
    previousValues,
    updatedValues,
  });

  return sendSuccess(res, settings, "Platform settings updated");
});

// @desc    Admin: List all announcements
// @route   GET /api/admin/announcements
// @access  Private (Admin)
const listAnnouncements = asyncHandler(async (_req, res) => {
  const list = await PlatformAnnouncement.find()
    .populate("createdBy", "name email")
    .sort({ createdAt: -1 })
    .limit(50);
  return sendSuccess(res, list, "Announcements fetched");
});

// @desc    Authenticated Users: Get active announcements for their role
// @route   GET /api/admin/announcements/active
// @access  Private
const getActiveAnnouncements = asyncHandler(async (req, res) => {
  const now = new Date();
  const audienceFilter =
    req.user.role === "student"
      ? ["all", "students"]
      : req.user.role === "client"
      ? ["all", "clients"]
      : ["all", "students", "clients"];

  const announcements = await PlatformAnnouncement.find({
    isActive: true,
    targetAudience: { $in: audienceFilter },
    scheduledFor: { $lte: now },
    $or: [{ expiresAt: null }, { expiresAt: { $gte: now } }],
  })
    .sort({ scheduledFor: -1, createdAt: -1 })
    .limit(5);

  return sendSuccess(res, announcements, "Active announcements fetched");
});

// @desc    Admin: Create & optionally broadcast platform announcement
// @route   POST /api/admin/announcements
// @access  Private (Admin)
const createAnnouncement = asyncHandler(async (req, res) => {
  const {
    title,
    message,
    category = "feature",
    targetAudience = "all",
    isActive = true,
    scheduledFor,
    expiresAt,
    notifyUsers = true,
  } = req.body;

  const doc = await PlatformAnnouncement.create({
    title: title.trim(),
    message: message.trim(),
    category,
    targetAudience,
    isActive: Boolean(isActive),
    scheduledFor: scheduledFor ? new Date(scheduledFor) : new Date(),
    expiresAt: expiresAt ? new Date(expiresAt) : null,
    createdBy: req.user._id,
  });

  if (doc.isActive && notifyUsers) {
    const roleFilter =
      targetAudience === "students"
        ? { role: "student", accountStatus: "active" }
        : targetAudience === "clients"
        ? { role: "client", accountStatus: "active" }
        : { role: { $in: ["student", "client"] }, accountStatus: "active" };

    const recipients = await User.find(roleFilter).select("_id").limit(500);
    if (recipients.length > 0) {
      await Notification.insertMany(
        recipients.map((u) => ({
          user: u._id,
          title: doc.title,
          message: doc.message,
          type: "system",
          actionUrl: "/notifications",
        }))
      );
    }
  }

  await logAdminAction({
    adminId: req.user._id,
    actionType: "announcement_created",
    targetEntity: "PlatformAnnouncement",
    targetId: doc._id,
    description: `Published announcement "${doc.title}" for ${targetAudience}.`,
    updatedValues: { title: doc.title, targetAudience, isActive: doc.isActive },
  });

  return sendCreated(res, doc, "Platform announcement created");
});

// @desc    Admin: Edit or deactivate announcement
// @route   PATCH /api/admin/announcements/:id
// @access  Private (Admin)
const updateAnnouncement = asyncHandler(async (req, res) => {
  const doc = await PlatformAnnouncement.findById(req.params.id);
  if (!doc) throw new AppError("Announcement not found", 404);

  const { title, message, category, targetAudience, isActive } = req.body;
  if (title !== undefined) doc.title = title.trim();
  if (message !== undefined) doc.message = message.trim();
  if (category !== undefined) doc.category = category;
  if (targetAudience !== undefined) doc.targetAudience = targetAudience;
  if (isActive !== undefined) doc.isActive = Boolean(isActive);
  await doc.save();

  await logAdminAction({
    adminId: req.user._id,
    actionType: "announcement_updated",
    targetEntity: "PlatformAnnouncement",
    targetId: doc._id,
    description: `Updated announcement "${doc.title}" (active=${doc.isActive}).`,
    updatedValues: { isActive: doc.isActive },
  });

  return sendSuccess(res, doc, "Announcement updated");
});

// @desc    Admin: Read-only Audit Logs
// @route   GET /api/admin/audit-logs
// @access  Private (Admin)
const getAuditLogs = asyncHandler(async (req, res) => {
  const { targetEntity = "", page = 1, limit = 30 } = req.query;
  const filter = {};
  if (targetEntity && targetEntity !== "all") filter.targetEntity = targetEntity;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));
  const skip = (pageNum - 1) * limitNum;

  const [logs, total] = await Promise.all([
    AdminAuditLog.find(filter)
      .populate("admin", "name email")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum),
    AdminAuditLog.countDocuments(filter),
  ]);

  return sendSuccess(
    res,
    {
      logs,
      pagination: { total, page: pageNum, pages: Math.max(1, Math.ceil(total / limitNum)) },
    },
    "Audit logs fetched"
  );
});

module.exports = {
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
};
