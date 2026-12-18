// server/controllers/gigController.js
const { Gig, ClientProfile, Contract } = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated, sendPaginated } = require("../utils/apiResponse");

function validateBudgetAndDeadline(budget, deadline) {
  if (budget && Number(budget.min) > Number(budget.max)) {
    throw new AppError("Minimum budget cannot exceed maximum budget.", 400);
  }
  if (deadline && new Date(deadline).getTime() <= Date.now()) {
    throw new AppError("Deadline must be a future date.", 400);
  }
}

// @desc    Browse & search marketplace gigs
// @route   GET /api/gigs
// @access  Public
const getGigs = asyncHandler(async (req, res) => {
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
  const skip = (page - 1) * limit;

  const filter = {
    status: req.query.status || "open",
    visibility: { $ne: "private" },
  };

  if (req.query.category && req.query.category !== "All") {
    filter.category = req.query.category;
  }
  if (req.query.experienceLevel) {
    filter.experienceLevel = req.query.experienceLevel;
  }
  if (req.query.skills) {
    const skillList = String(req.query.skills)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (skillList.length > 0) {
      filter.skillTags = { $in: skillList.map((s) => new RegExp(s, "i")) };
    }
  }
  if (req.query.minBudget) {
    filter["budget.max"] = { $gte: Number(req.query.minBudget) };
  }
  if (req.query.maxBudget) {
    filter["budget.min"] = { $lte: Number(req.query.maxBudget) };
  }
  if (req.query.search && req.query.search.trim()) {
    const regex = new RegExp(req.query.search.trim(), "i");
    filter.$or = [{ title: regex }, { description: regex }, { skillTags: regex }];
  }

  let sortOption = { createdAt: -1 };
  switch (req.query.sort) {
    case "budget_high":
      sortOption = { "budget.max": -1, createdAt: -1 };
      break;
    case "budget_low":
      sortOption = { "budget.min": 1, createdAt: -1 };
      break;
    case "deadline":
      sortOption = { deadline: 1, createdAt: -1 };
      break;
    default:
      sortOption = { createdAt: -1 };
  }

  const [gigs, total] = await Promise.all([
    Gig.find(filter)
      .populate("client", "name avatar")
      .populate("requiredSkills", "name category")
      .sort(sortOption)
      .skip(skip)
      .limit(limit),
    Gig.countDocuments(filter),
  ]);

  // Attach ClientProfile info (companyName, isStudentFriendly, rating)
  const clientIds = [...new Set(gigs.map((g) => g.client?._id?.toString()).filter(Boolean))];
  const clientProfiles = clientIds.length
    ? await ClientProfile.find({ user: { $in: clientIds } }).select(
        "user companyName isStudentFriendly rating"
      )
    : [];
  const profileMap = new Map(clientProfiles.map((cp) => [cp.user.toString(), cp]));

  const enrichedGigs = gigs.map((g) => {
    const obj = g.toObject();
    const cp = profileMap.get(g.client?._id?.toString());
    obj.clientProfile = cp || null;
    return obj;
  });

  return sendPaginated(
    res,
    enrichedGigs,
    {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
    "Gigs fetched successfully"
  );
});

// @desc    Get single gig by ID with client profile
// @route   GET /api/gigs/:id
// @access  Public
const getGigById = asyncHandler(async (req, res) => {
  const gig = await Gig.findById(req.params.id)
    .populate("client", "name avatar email")
    .populate("requiredSkills", "name category");

  if (!gig) {
    throw new AppError("Gig not found", 404);
  }

  const clientProfile = await ClientProfile.findOne({ user: gig.client._id }).select(
    "companyName clientType industry description isStudentFriendly rating totalGigsPosted contactDetails.city"
  );

  const obj = gig.toObject();
  obj.clientProfile = clientProfile || null;

  return sendSuccess(res, obj, "Gig fetched successfully");
});

// @desc    Get logged-in client's posted gigs
// @route   GET /api/gigs/client/my-gigs
// @access  Private (Client)
const getMyGigs = asyncHandler(async (req, res) => {
  const filter = { client: req.user._id };
  if (req.query.status && req.query.status !== "all") {
    filter.status = req.query.status;
  }

  const gigs = await Gig.find(filter).sort({ createdAt: -1 });
  return sendSuccess(res, gigs, "Client gigs fetched successfully");
});

// @desc    Create a new gig
// @route   POST /api/gigs
// @access  Private (Client)
const createGig = asyncHandler(async (req, res) => {
  validateBudgetAndDeadline(req.body.budget, req.body.deadline);

  const payload = {
    ...req.body,
    client: req.user._id,
    isBeginnerFriendly: Number(req.body.budget?.max) <= 500 || req.body.experienceLevel === "beginner",
  };

  const gig = await Gig.create(payload);

  await ClientProfile.findOneAndUpdate(
    { user: req.user._id },
    { $inc: { totalGigsPosted: 1 } }
  );

  return sendCreated(res, gig, "Gig created successfully");
});

// @desc    Update a gig
// @route   PUT /api/gigs/:id
// @access  Private (Client owner)
const updateGig = asyncHandler(async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) {
    throw new AppError("Gig not found", 404);
  }
  if (gig.client.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to edit this gig.", 403);
  }

  validateBudgetAndDeadline(req.body.budget, req.body.deadline);

  const allowedUpdates = [
    "title",
    "description",
    "category",
    "skillTags",
    "requiredSkills",
    "budget",
    "deadline",
    "estimatedWorkload",
    "experienceLevel",
    "studentsRequired",
    "visibility",
    "attachments",
    "status",
  ];

  for (const key of allowedUpdates) {
    if (req.body[key] !== undefined) {
      gig[key] = req.body[key];
    }
  }
  gig.isBeginnerFriendly =
    Number(gig.budget?.max) <= 500 || gig.experienceLevel === "beginner";

  await gig.save();
  return sendSuccess(res, gig, "Gig updated successfully");
});

// @desc    Close or publish a gig
// @route   PATCH /api/gigs/:id/status
// @access  Private (Client owner)
const updateGigStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;
  const gig = await Gig.findById(req.params.id);
  if (!gig) {
    throw new AppError("Gig not found", 404);
  }
  if (gig.client.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to modify this gig.", 403);
  }

  gig.status = status;
  await gig.save();
  return sendSuccess(res, gig, `Gig marked as ${status}`);
});

// @desc    Delete a gig
// @route   DELETE /api/gigs/:id
// @access  Private (Client owner)
const deleteGig = asyncHandler(async (req, res) => {
  const gig = await Gig.findById(req.params.id);
  if (!gig) {
    throw new AppError("Gig not found", 404);
  }
  if (gig.client.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to delete this gig.", 403);
  }

  const activeContracts = await Contract.countDocuments({
    gig: gig._id,
    status: { $in: ["active", "submitted", "revision_requested"] },
  });
  if (activeContracts > 0) {
    throw new AppError(
      "Cannot delete a gig with active contracts. Close it instead.",
      400
    );
  }

  await gig.deleteOne();
  return sendSuccess(res, null, "Gig deleted successfully");
});

module.exports = {
  getGigs,
  getGigById,
  getMyGigs,
  createGig,
  updateGig,
  updateGigStatus,
  deleteGig,
};
