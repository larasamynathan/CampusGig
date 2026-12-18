// server/controllers/contractController.js
const { Contract, Deliverable, Gig, Notification } = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess } = require("../utils/apiResponse");

function assertContractAccess(contract, user) {
  const isStudent = contract.student?._id
    ? contract.student._id.toString() === user._id.toString()
    : contract.student.toString() === user._id.toString();
  const isClient = contract.client?._id
    ? contract.client._id.toString() === user._id.toString()
    : contract.client.toString() === user._id.toString();
  const isAdmin = user.role === "admin";

  if (!isStudent && !isClient && !isAdmin) {
    throw new AppError("Not authorized to access this contract.", 403);
  }
  return { isStudent, isClient, isAdmin };
}

// Helper: emit a deadline-approaching notification once if deadline is within 48 hours
async function notifyIfDeadlineApproaching(contract) {
  if (!["active", "in_progress", "revision_requested"].includes(contract.status)) {
    return;
  }
  const hoursLeft = (new Date(contract.deadline).getTime() - Date.now()) / (1000 * 60 * 60);
  if (hoursLeft > 0 && hoursLeft <= 48) {
    const alreadySent = await Notification.findOne({
      user: contract.student?._id || contract.student,
      type: "contract",
      title: "Deadline Approaching",
      actionUrl: `/student/contracts/${contract._id}`,
    });
    if (!alreadySent) {
      await Notification.create({
        user: contract.student?._id || contract.student,
        title: "Deadline Approaching",
        message: `Your contract ${contract.contractCode || ""} deadline is within 48 hours.`,
        type: "contract",
        actionUrl: `/student/contracts/${contract._id}`,
      });
    }
  }
}

// @desc    Get logged-in student's contracts
// @route   GET /api/contracts/student
// @access  Private (Student)
const getStudentContracts = asyncHandler(async (req, res) => {
  const filter = { student: req.user._id };
  if (req.query.group === "active") {
    filter.status = { $in: ["active", "in_progress", "submitted", "revision_requested"] };
  } else if (req.query.group === "completed") {
    filter.status = "completed";
  } else if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const contracts = await Contract.find(filter)
    .populate("gig", "title category budget deadline")
    .populate("client", "name avatar email")
    .sort({ createdAt: -1 });

  return sendSuccess(res, contracts, "Student contracts fetched successfully");
});

// @desc    Get logged-in client's contracts
// @route   GET /api/contracts/client
// @access  Private (Client)
const getClientContracts = asyncHandler(async (req, res) => {
  const filter = { client: req.user._id };
  if (req.query.group === "active") {
    filter.status = { $in: ["active", "in_progress", "submitted", "revision_requested"] };
  } else if (req.query.group === "completed") {
    filter.status = "completed";
  } else if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const contracts = await Contract.find(filter)
    .populate("gig", "title category budget deadline")
    .populate("student", "name avatar email")
    .sort({ createdAt: -1 });

  return sendSuccess(res, contracts, "Client contracts fetched successfully");
});

// @desc    Get single contract workspace details (with deliverables & timeline)
// @route   GET /api/contracts/:id
// @access  Private (Contract Student, Client, or Admin)
const getContractDetails = asyncHandler(async (req, res) => {
  const contract = await Contract.findById(req.params.id)
    .populate("gig", "title description category budget deadline estimatedWorkload")
    .populate("client", "name email avatar")
    .populate("student", "name email avatar");

  if (!contract) {
    throw new AppError("Contract not found", 404);
  }

  assertContractAccess(contract, req.user);
  await notifyIfDeadlineApproaching(contract);

  const deliverables = await Deliverable.find({ contract: contract._id })
    .populate("submittedBy", "name avatar")
    .sort({ createdAt: -1 });

  return sendSuccess(
    res,
    { contract, deliverables },
    "Contract workspace details fetched"
  );
});

// @desc    Update permitted contract status / progress (start project or cancel)
// @route   PATCH /api/contracts/:id/status
// @access  Private (Contract Student or Client)
const updateContractStatus = asyncHandler(async (req, res) => {
  const { status, progressPercentage } = req.body;
  const contract = await Contract.findById(req.params.id).populate("gig", "title");
  if (!contract) {
    throw new AppError("Contract not found", 404);
  }

  const { isStudent, isClient } = assertContractAccess(contract, req.user);

  if (["completed", "cancelled", "disputed"].includes(contract.status)) {
    throw new AppError(`Cannot modify a ${contract.status} contract.`, 400);
  }

  if (status === "in_progress") {
    if (!isStudent) {
      throw new AppError("Only the assigned student can start work on the contract.", 403);
    }
    if (!["active", "in_progress", "revision_requested"].includes(contract.status)) {
      throw new AppError("Contract cannot be moved to in_progress from current state.", 400);
    }

    const wasActive = contract.status === "active";
    contract.status = "in_progress";
    if (progressPercentage !== undefined) {
      contract.progressPercentage = Math.min(95, Math.max(0, Number(progressPercentage)));
    } else if (wasActive && contract.progressPercentage === 0) {
      contract.progressPercentage = 20;
    }

    contract.activityLog.push({
      action: wasActive ? "project_started" : "progress_updated",
      actor: req.user._id,
      actorRole: "student",
      message: wasActive
        ? "Student started working on the project."
        : `Student updated project progress to ${contract.progressPercentage}%.`,
    });

    await contract.save();

    if (wasActive) {
      await Notification.create({
        user: contract.client,
        title: "Project Started",
        message: `Work has started on "${contract.gig?.title || "your contract"}".`,
        type: "contract",
        actionUrl: `/client/contracts/${contract._id}`,
      });
    }

    return sendSuccess(res, contract, "Contract updated successfully");
  }

  if (status === "cancelled") {
    if (!["active", "in_progress"].includes(contract.status)) {
      throw new AppError("Cannot cancel a contract after deliverables have been submitted.", 400);
    }

    contract.status = "cancelled";
    contract.activityLog.push({
      action: "contract_cancelled",
      actor: req.user._id,
      actorRole: isClient ? "client" : "student",
      message: `Contract cancelled by ${isClient ? "client" : "student"}.`,
    });
    await contract.save();

    // Restore gig hiring capacity
    const gigDoc = await Gig.findById(contract.gig?._id || contract.gig);
    if (gigDoc) {
      gigDoc.hiredCount = Math.max(0, (gigDoc.hiredCount || 1) - 1);
      if (gigDoc.status === "in_progress" && gigDoc.hiredCount < (gigDoc.studentsRequired || 1)) {
        gigDoc.status = "open";
      }
      await gigDoc.save();
    }

    const notifyUser = isClient ? contract.student : contract.client;
    await Notification.create({
      user: notifyUser,
      title: "Contract Cancelled",
      message: `Contract for "${contract.gig?.title || "project"}" was cancelled.`,
      type: "contract",
      actionUrl: isClient ? `/student/contracts/${contract._id}` : `/client/contracts/${contract._id}`,
    });

    return sendSuccess(res, contract, "Contract cancelled successfully");
  }

  throw new AppError("Unsupported or unauthorized status transition.", 400);
});

// @desc    Client: Finalize & complete contract after deliverables are approved
// @route   POST /api/contracts/:id/complete
// @access  Private (Client owner)
const completeContract = asyncHandler(async (req, res) => {
  const contract = await Contract.findById(req.params.id).populate("gig", "title");
  if (!contract) {
    throw new AppError("Contract not found", 404);
  }
  if (contract.client.toString() !== req.user._id.toString()) {
    throw new AppError("Only the contract client can complete this project.", 403);
  }
  if (contract.status === "completed") {
    throw new AppError("Contract is already completed.", 400);
  }

  const approvedCount = await Deliverable.countDocuments({
    contract: contract._id,
    submissionStatus: "approved",
  });
  if (approvedCount === 0) {
    throw new AppError("At least one deliverable must be approved before completing the contract.", 400);
  }

  contract.status = "completed";
  contract.completedAt = new Date();
  contract.progressPercentage = 100;
  contract.isPortfolioEligible = true;
  // Explicitly do NOT mark paymentStatus as paid (handled in Phase 7)
  contract.activityLog.push({
    action: "project_completed",
    actor: req.user._id,
    actorRole: "client",
    message: "Client approved final deliverables and marked the project Completed.",
  });
  await contract.save();

  // Check if all contracts for the gig are completed
  const gigId = contract.gig?._id || contract.gig;
  const pendingContracts = await Contract.countDocuments({
    gig: gigId,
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
    message: `Congratulations! "${contract.gig?.title || "Your project"}" has been marked Completed.`,
    type: "contract",
    actionUrl: `/student/contracts/${contract._id}`,
  });

  return sendSuccess(res, contract, "Project marked as completed!");
});

module.exports = {
  getStudentContracts,
  getClientContracts,
  getContractDetails,
  updateContractStatus,
  completeContract,
};
