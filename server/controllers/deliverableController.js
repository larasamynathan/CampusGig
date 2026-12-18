// server/controllers/deliverableController.js
const { Contract, Deliverable, Gig, Notification } = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");
const {
  uploadDeliverableFile,
  getSignedVerificationDocUrl,
} = require("../services/cloudinaryService");

async function uploadFilesToCloudinary(files, contractId) {
  if (!files || files.length === 0) return [];
  const uploaded = [];
  for (const file of files) {
    const res = await uploadDeliverableFile(file.buffer, file.mimetype, contractId);
    uploaded.push({
      url: res.url,
      publicId: res.publicId,
      resourceType: res.resourceType,
      fileName: file.originalname,
      fileType: file.mimetype,
      size: file.size,
    });
  }
  return uploaded;
}

// @desc    Student: Submit a new deliverable for a contract
// @route   POST /api/deliverables/contract/:contractId
// @access  Private (Contract Student)
const submitDeliverable = asyncHandler(async (req, res) => {
  const contract = await Contract.findById(req.params.contractId).populate("gig", "title");
  if (!contract) {
    throw new AppError("Contract not found", 404);
  }
  if (contract.student.toString() !== req.user._id.toString()) {
    throw new AppError("Only the assigned student can submit deliverables.", 403);
  }
  if (!["active", "in_progress", "revision_requested"].includes(contract.status)) {
    throw new AppError(`Cannot submit deliverables when contract is ${contract.status}.`, 400);
  }

  const { title, description, submissionNotes, externalLink } = req.body;
  const uploadedFiles = await uploadFilesToCloudinary(req.files, contract._id);

  if (uploadedFiles.length === 0 && !externalLink?.trim()) {
    throw new AppError("Please upload at least one deliverable file or provide an external link.", 400);
  }

  const existingCount = await Deliverable.countDocuments({ contract: contract._id });
  const version = existingCount + 1;

  const deliverable = await Deliverable.create({
    contract: contract._id,
    submittedBy: req.user._id,
    title: title.trim(),
    description: description.trim(),
    submissionNotes: (submissionNotes || "").trim(),
    uploadedFiles,
    externalLink: (externalLink || "").trim(),
    submissionStatus: "submitted",
    submissionNumber: 1,
    version,
    revisionHistory: [
      {
        submissionNumber: 1,
        description: description.trim(),
        submissionNotes: (submissionNotes || "").trim(),
        uploadedFiles,
        externalLink: (externalLink || "").trim(),
        status: "submitted",
        submittedAt: new Date(),
      },
    ],
  });

  contract.status = "submitted";
  contract.progressPercentage = Math.max(contract.progressPercentage || 0, 90);
  contract.activityLog.push({
    action: "deliverable_submitted",
    actor: req.user._id,
    actorRole: "student",
    message: `Deliverable "${deliverable.title}" submitted for review.`,
  });
  await contract.save();

  await Notification.create({
    user: contract.client,
    title: "Deliverable Submitted",
    message: `${req.user.name} submitted "${deliverable.title}" for "${contract.gig?.title || "your project"}".`,
    type: "deliverable",
    actionUrl: `/client/contracts/${contract._id}`,
  });

  const safeDeliverable = deliverable.toObject();
  safeDeliverable.uploadedFiles = (safeDeliverable.uploadedFiles || []).map(
    ({ url, publicId, ...rest }) => rest
  );

  return sendCreated(res, safeDeliverable, "Deliverable submitted successfully!");
});

// @desc    Get deliverables & submission history for a contract
// @route   GET /api/deliverables/contract/:contractId
// @access  Private (Contract Student, Client, or Admin)
const getContractDeliverables = asyncHandler(async (req, res) => {
  const contract = await Contract.findById(req.params.contractId);
  if (!contract) {
    throw new AppError("Contract not found", 404);
  }

  const isAllowed =
    contract.student.toString() === req.user._id.toString() ||
    contract.client.toString() === req.user._id.toString() ||
    req.user.role === "admin";
  if (!isAllowed) {
    throw new AppError("Not authorized to view deliverables for this contract.", 403);
  }

  const deliverables = await Deliverable.find({ contract: contract._id })
    .populate("submittedBy", "name avatar")
    .sort({ createdAt: -1 });

  return sendSuccess(res, deliverables, "Deliverables fetched successfully");
});

// @desc    Generate 5-minute signed download URL for an authorized deliverable file
// @route   GET /api/deliverables/:id/files/:fileIndex/download
// @access  Private (Contract Student, Client, or Admin)
const getDeliverableFileDownloadUrl = asyncHandler(async (req, res) => {
  const deliverable = await Deliverable.findById(req.params.id).select(
    "+uploadedFiles.publicId +uploadedFiles.url"
  );
  if (!deliverable) {
    throw new AppError("Deliverable not found", 404);
  }

  const contract = await Contract.findById(deliverable.contract);
  if (!contract) {
    throw new AppError("Contract not found", 404);
  }

  const isAllowed =
    contract.student.toString() === req.user._id.toString() ||
    contract.client.toString() === req.user._id.toString() ||
    req.user.role === "admin";
  if (!isAllowed) {
    throw new AppError("Not authorized to download this file.", 403);
  }

  const idx = parseInt(req.params.fileIndex, 10);
  const file = deliverable.uploadedFiles?.[idx];
  if (!file) {
    throw new AppError("File not found", 404);
  }

  const signedUrl = file.publicId
    ? getSignedVerificationDocUrl(file.publicId, file.resourceType || "raw")
    : file.url;

  return sendSuccess(
    res,
    { downloadUrl: signedUrl, fileName: file.fileName },
    "Authorized download link generated"
  );
});

// @desc    Student: Resubmit revised deliverable
// @route   PUT /api/deliverables/:id/resubmit
// @access  Private (Contract Student)
const resubmitDeliverable = asyncHandler(async (req, res) => {
  const deliverable = await Deliverable.findById(req.params.id);
  if (!deliverable) {
    throw new AppError("Deliverable not found", 404);
  }

  const contract = await Contract.findById(deliverable.contract).populate("gig", "title");
  if (!contract) {
    throw new AppError("Contract not found", 404);
  }
  if (contract.student.toString() !== req.user._id.toString()) {
    throw new AppError("Only the assigned student can resubmit this deliverable.", 403);
  }
  if (deliverable.submissionStatus !== "revision_requested") {
    throw new AppError("Deliverable can only be resubmitted when a revision was requested.", 400);
  }

  const { description, submissionNotes, externalLink } = req.body;
  const uploadedFiles = await uploadFilesToCloudinary(req.files, contract._id);

  const nextSubmissionNumber = (deliverable.submissionNumber || 1) + 1;

  if (description?.trim()) deliverable.description = description.trim();
  if (submissionNotes !== undefined) deliverable.submissionNotes = submissionNotes.trim();
  if (externalLink !== undefined) deliverable.externalLink = externalLink.trim();
  if (uploadedFiles.length > 0) {
    deliverable.uploadedFiles = uploadedFiles;
  }

  deliverable.submissionNumber = nextSubmissionNumber;
  deliverable.version = nextSubmissionNumber;
  deliverable.submissionStatus = "submitted";
  deliverable.revisionHistory.push({
    submissionNumber: nextSubmissionNumber,
    description: deliverable.description,
    submissionNotes: deliverable.submissionNotes,
    uploadedFiles: deliverable.uploadedFiles,
    externalLink: deliverable.externalLink,
    status: "submitted",
    submittedAt: new Date(),
  });
  await deliverable.save();

  contract.status = "submitted";
  contract.activityLog.push({
    action: "revised_work_submitted",
    actor: req.user._id,
    actorRole: "student",
    message: `Revised work (Submission #${nextSubmissionNumber}) submitted for "${deliverable.title}".`,
  });
  await contract.save();

  await Notification.create({
    user: contract.client,
    title: "Revised Work Submitted",
    message: `${req.user.name} submitted revision #${nextSubmissionNumber} for "${deliverable.title}".`,
    type: "deliverable",
    actionUrl: `/client/contracts/${contract._id}`,
  });

  return sendSuccess(res, deliverable, "Revised deliverable submitted!");
});

// @desc    Client: Approve deliverable or request revision
// @route   PATCH /api/deliverables/:id/review
// @access  Private (Contract Client)
const reviewDeliverable = asyncHandler(async (req, res) => {
  const { action, feedback, completeProject } = req.body;

  const deliverable = await Deliverable.findById(req.params.id);
  if (!deliverable) {
    throw new AppError("Deliverable not found", 404);
  }

  const contract = await Contract.findById(deliverable.contract).populate("gig", "title");
  if (!contract) {
    throw new AppError("Contract not found", 404);
  }
  if (contract.client.toString() !== req.user._id.toString()) {
    throw new AppError("Only the contract client can review deliverables.", 403);
  }
  if (deliverable.submissionStatus === "approved") {
    throw new AppError("This deliverable has already been approved.", 400);
  }

  if (action === "revision_requested") {
    if (!feedback || feedback.trim().length < 5) {
      throw new AppError("Please provide specific revision feedback (at least 5 characters).", 400);
    }

    const limit = contract.revisionLimit ?? 3;
    const used = contract.revisionsUsed ?? 0;
    if (used >= limit) {
      throw new AppError(
        `Revision limit (${limit}) has been reached for this contract.`,
        400
      );
    }

    deliverable.submissionStatus = "revision_requested";
    deliverable.clientFeedback = feedback.trim();
    const lastEntry = deliverable.revisionHistory[deliverable.revisionHistory.length - 1];
    if (lastEntry) {
      lastEntry.status = "revision_requested";
      lastEntry.clientFeedback = feedback.trim();
      lastEntry.reviewedAt = new Date();
    }
    await deliverable.save();

    contract.revisionsUsed = used + 1;
    contract.status = "revision_requested";
    contract.activityLog.push({
      action: "revision_requested",
      actor: req.user._id,
      actorRole: "client",
      message: `Client requested revision (${contract.revisionsUsed}/${limit}): ${feedback.trim()}`,
    });
    await contract.save();

    await Notification.create({
      user: contract.student,
      title: "Revision Requested",
      message: `Client requested a revision on "${deliverable.title}" (${contract.revisionsUsed}/${limit} used).`,
      type: "deliverable",
      actionUrl: `/student/contracts/${contract._id}`,
    });

    return sendSuccess(
      res,
      { deliverable, contract },
      "Revision requested and feedback sent to student."
    );
  }

  if (action === "approved") {
    deliverable.submissionStatus = "approved";
    if (feedback?.trim()) deliverable.clientFeedback = feedback.trim();
    const lastEntry = deliverable.revisionHistory[deliverable.revisionHistory.length - 1];
    if (lastEntry) {
      lastEntry.status = "approved";
      lastEntry.clientFeedback = (feedback || "").trim();
      lastEntry.reviewedAt = new Date();
    }
    await deliverable.save();

    contract.activityLog.push({
      action: "deliverable_approved",
      actor: req.user._id,
      actorRole: "client",
      message: `Deliverable "${deliverable.title}" approved by client.`,
    });

    await Notification.create({
      user: contract.student,
      title: "Deliverable Approved",
      message: `Your deliverable "${deliverable.title}" was approved!`,
      type: "deliverable",
      actionUrl: `/student/contracts/${contract._id}`,
    });

    if (completeProject) {
      contract.status = "completed";
      contract.completedAt = new Date();
      contract.progressPercentage = 100;
      contract.isPortfolioEligible = true;
      contract.activityLog.push({
        action: "project_completed",
        actor: req.user._id,
        actorRole: "client",
        message: "Project marked Completed upon final deliverable approval.",
      });

      const gigId = contract.gig?._id || contract.gig;
      const pendingContracts = await Contract.countDocuments({
        gig: gigId,
        _id: { $ne: contract._id },
        status: { $in: ["active", "in_progress", "submitted", "revision_requested"] },
      });
      const gigDoc = await Gig.findById(gigId);
      if (gigDoc && pendingContracts === 0 && (gigDoc.hiredCount || 0) >= (gigDoc.studentsRequired || 1)) {
        gigDoc.status = "completed";
        await gigDoc.save();
      }

      await Notification.create({
        user: contract.student,
        title: "Project Completed",
        message: `Project "${contract.gig?.title || ""}" is now Completed and eligible for your portfolio!`,
        type: "contract",
        actionUrl: `/student/contracts/${contract._id}`,
      });
    }

    await contract.save();
    return sendSuccess(res, { deliverable, contract }, "Deliverable approved!");
  }

  throw new AppError("Invalid review action.", 400);
});

module.exports = {
  submitDeliverable,
  getContractDeliverables,
  getDeliverableFileDownloadUrl,
  resubmitDeliverable,
  reviewDeliverable,
};
