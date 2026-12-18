// server/controllers/applicationController.js
const {
  GigApplication,
  Gig,
  Contract,
  StudentProfile,
  Notification,
} = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");

// @desc    Student: Submit gig application
// @route   POST /api/applications
// @access  Private (Student)
const createApplication = asyncHandler(async (req, res) => {
  const { gig, proposal, proposedPrice, estimatedDays, relevantSkills, portfolioLinks } =
    req.body;

  const gigDoc = await Gig.findById(gig);
  if (!gigDoc) {
    throw new AppError("Gig not found", 404);
  }
  if (gigDoc.status !== "open") {
    throw new AppError("This gig is no longer accepting applications.", 400);
  }

  const existing = await GigApplication.findOne({
    gig,
    student: req.user._id,
  });
  if (existing) {
    throw new AppError("You have already applied for this gig.", 409);
  }

  const application = await GigApplication.create({
    gig,
    student: req.user._id,
    proposal: proposal.trim(),
    proposedPrice: Number(proposedPrice),
    estimatedDays: Number(estimatedDays) || 3,
    relevantSkills: Array.isArray(relevantSkills) ? relevantSkills : [],
    portfolioLinks: Array.isArray(portfolioLinks) ? portfolioLinks : [],
    status: "pending",
  });

  await Gig.findByIdAndUpdate(gig, { $inc: { applicantsCount: 1 } });

  await Notification.create({
    user: gigDoc.client,
    title: "New Gig Application Received",
    message: `${req.user.name} applied for "${gigDoc.title}" with a proposal of ₹${proposedPrice}.`,
    type: "application",
    actionUrl: `/client/gigs/${gigDoc._id}/applications`,
  });

  return sendCreated(res, application, "Application submitted successfully");
});

// @desc    Student: View own applications
// @route   GET /api/applications/student/my-applications
// @access  Private (Student)
const getMyApplications = asyncHandler(async (req, res) => {
  const filter = { student: req.user._id };
  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const applications = await GigApplication.find(filter)
    .populate({
      path: "gig",
      select: "title category budget deadline status client",
      populate: { path: "client", select: "name avatar" },
    })
    .sort({ createdAt: -1 });

  return sendSuccess(res, applications, "Student applications fetched");
});

// @desc    Student: Edit own pending application
// @route   PUT /api/applications/:id
// @access  Private (Student owner)
const updateApplication = asyncHandler(async (req, res) => {
  const application = await GigApplication.findById(req.params.id);
  if (!application) {
    throw new AppError("Application not found", 404);
  }
  if (application.student.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to edit this application.", 403);
  }
  if (application.status !== "pending") {
    throw new AppError("Only pending applications can be edited.", 400);
  }

  const { proposal, proposedPrice, estimatedDays, relevantSkills, portfolioLinks } =
    req.body;
  if (proposal !== undefined) application.proposal = proposal.trim();
  if (proposedPrice !== undefined) application.proposedPrice = Number(proposedPrice);
  if (estimatedDays !== undefined) application.estimatedDays = Number(estimatedDays);
  if (Array.isArray(relevantSkills)) application.relevantSkills = relevantSkills;
  if (Array.isArray(portfolioLinks)) application.portfolioLinks = portfolioLinks;

  await application.save();
  return sendSuccess(res, application, "Application updated successfully");
});

// @desc    Student: Withdraw application
// @route   PATCH /api/applications/:id/withdraw
// @access  Private (Student owner)
const withdrawApplication = asyncHandler(async (req, res) => {
  const application = await GigApplication.findById(req.params.id);
  if (!application) {
    throw new AppError("Application not found", 404);
  }
  if (application.student.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to withdraw this application.", 403);
  }
  if (!["pending", "shortlisted"].includes(application.status)) {
    throw new AppError(
      "Cannot withdraw an application that is already accepted, rejected, or withdrawn.",
      400
    );
  }

  application.status = "withdrawn";
  await application.save();
  await Gig.findByIdAndUpdate(application.gig, { $inc: { applicantsCount: -1 } });

  return sendSuccess(res, application, "Application withdrawn successfully");
});

// @desc    Client: View all applications for a specific gig
// @route   GET /api/applications/gig/:gigId
// @access  Private (Client owner)
const getGigApplicationsForClient = asyncHandler(async (req, res) => {
  const gig = await Gig.findById(req.params.gigId);
  if (!gig) {
    throw new AppError("Gig not found", 404);
  }
  if (gig.client.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to view applications for this gig.", 403);
  }

  const applications = await GigApplication.find({ gig: gig._id })
    .populate("student", "name email avatar")
    .sort({ createdAt: -1 });

  const studentIds = applications.map((a) => a.student?._id).filter(Boolean);
  const profiles = await StudentProfile.find({ user: { $in: studentIds } }).select(
    "user collegeName department year skills verificationStatus rating completedGigsCount portfolioLinks"
  );
  const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));

  const enriched = applications.map((a) => {
    const obj = a.toObject();
    obj.studentProfile = profileMap.get(a.student?._id?.toString()) || null;
    return obj;
  });

  return sendSuccess(
    res,
    { gig, applications: enriched },
    "Gig applications fetched"
  );
});

// @desc    Client: Shortlist, reject, or accept an application (creates Contract on accept)
// @route   PATCH /api/applications/:id/status
// @access  Private (Client owner)
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status } = req.body; // "shortlisted" | "rejected" | "accepted"

  const application = await GigApplication.findById(req.params.id);
  if (!application) {
    throw new AppError("Application not found", 404);
  }

  const gig = await Gig.findById(application.gig);
  if (!gig) {
    throw new AppError("Associated gig not found", 404);
  }
  if (gig.client.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to manage applications for this gig.", 403);
  }

  if (application.status === "withdrawn") {
    throw new AppError("Cannot update a withdrawn application.", 400);
  }
  if (application.status === "accepted") {
    throw new AppError("This application has already been accepted.", 400);
  }

  let contract = null;

  if (status === "accepted") {
    const activeContractsCount = await Contract.countDocuments({
      gig: gig._id,
      status: { $in: ["active", "submitted", "revision_requested"] },
    });

    const maxStudents = gig.studentsRequired || 1;
    if (activeContractsCount >= maxStudents) {
      throw new AppError(
        `This gig already has the maximum (${maxStudents}) active contract(s).`,
        409
      );
    }

    contract = await Contract.create({
      gig: gig._id,
      application: application._id,
      client: gig.client,
      student: application.student,
      agreedPrice: application.proposedPrice,
      description: gig.description,
      startDate: new Date(),
      deadline: gig.deadline,
      status: "active",
      paymentStatus: "unpaid",
      activityLog: [
        {
          action: "contract_created",
          actor: req.user._id,
          actorRole: "client",
          message: `Contract created at agreed price ₹${application.proposedPrice}.`,
        },
      ],
    });

    gig.hiredCount = (gig.hiredCount || 0) + 1;
    if (gig.hiredCount >= maxStudents) {
      gig.status = "in_progress";
    }
    await gig.save();
  }

  application.status = status;
  await application.save();

  await Notification.create({
    user: application.student,
    title: `Application ${status.charAt(0).toUpperCase() + status.slice(1)}`,
    message:
      status === "accepted"
        ? `Congratulations! Your proposal for "${gig.title}" was accepted and a contract has been created.`
        : `Your application for "${gig.title}" was marked as ${status}.`,
    type: status === "accepted" ? "contract" : "application",
    actionUrl: status === "accepted" ? "/student/projects" : "/student/applications",
  });

  return sendSuccess(
    res,
    { application, contract, gigStatus: gig.status },
    `Application ${status} successfully`
  );
});

module.exports = {
  createApplication,
  getMyApplications,
  updateApplication,
  withdrawApplication,
  getGigApplicationsForClient,
  updateApplicationStatus,
};
