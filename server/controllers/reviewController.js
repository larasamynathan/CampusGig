// server/controllers/reviewController.js
const {
  Review,
  Contract,
  StudentProfile,
  Notification,
} = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");

async function recalculateStudentRating(studentUserId) {
  const published = await Review.find({
    reviewee: studentUserId,
    status: { $ne: "hidden" },
  });

  const totalReviews = published.length;
  const avg =
    totalReviews > 0
      ? Number(
          (
            published.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
            totalReviews
          ).toFixed(2)
        )
      : 0;

  await StudentProfile.findOneAndUpdate(
    { user: studentUserId },
    { $set: { rating: avg, totalReviews } }
  );

  return { averageRating: avg, totalReviews };
}

function buildReviewSummary(reviews) {
  const totalReviews = reviews.length;
  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

  let ratingSum = 0;
  let commSum = 0;
  let qualSum = 0;
  let profSum = 0;
  let timeSum = 0;

  for (const r of reviews) {
    const star = Math.min(5, Math.max(1, Math.round(r.rating)));
    breakdown[star] = (breakdown[star] || 0) + 1;
    ratingSum += r.rating;
    commSum += r.communicationRating || r.rating;
    qualSum += r.qualityRating || r.rating;
    profSum += r.professionalismRating || r.rating;
    timeSum += r.timelinessRating || r.rating;
  }

  return {
    averageRating:
      totalReviews > 0 ? Number((ratingSum / totalReviews).toFixed(2)) : 0,
    totalReviews,
    breakdown,
    aspectAverages:
      totalReviews > 0
        ? {
            communication: Number((commSum / totalReviews).toFixed(1)),
            quality: Number((qualSum / totalReviews).toFixed(1)),
            professionalism: Number((profSum / totalReviews).toFixed(1)),
            timeliness: Number((timeSum / totalReviews).toFixed(1)),
          }
        : { communication: 0, quality: 0, professionalism: 0, timeliness: 0 },
  };
}

// @desc    Client: Submit a review for a completed contract
// @route   POST /api/reviews
// @access  Private (Client)
const createReview = asyncHandler(async (req, res) => {
  const {
    contractId,
    rating,
    feedback,
    communicationRating,
    qualityRating,
    professionalismRating,
    timelinessRating,
  } = req.body;

  const contract = await Contract.findById(contractId).populate(
    "gig",
    "title category"
  );
  if (!contract) {
    throw new AppError("Contract not found", 404);
  }
  if (contract.client.toString() !== req.user._id.toString()) {
    throw new AppError("Only the contract client can submit a review.", 403);
  }
  if (contract.student.toString() === req.user._id.toString()) {
    throw new AppError("You cannot review yourself.", 400);
  }
  if (contract.status !== "completed") {
    throw new AppError(
      "Reviews can only be submitted after the contract is completed.",
      400
    );
  }

  const existing = await Review.findOne({
    contract: contract._id,
    reviewer: req.user._id,
  });
  if (existing) {
    throw new AppError(
      "You have already submitted a review for this contract.",
      409
    );
  }

  const overall = Number(rating);
  const review = await Review.create({
    gig: contract.gig?._id || contract.gig,
    contract: contract._id,
    reviewer: req.user._id,
    reviewee: contract.student,
    rating: overall,
    communicationRating: communicationRating
      ? Number(communicationRating)
      : overall,
    qualityRating: qualityRating ? Number(qualityRating) : overall,
    professionalismRating: professionalismRating
      ? Number(professionalismRating)
      : overall,
    timelinessRating: timelinessRating ? Number(timelinessRating) : overall,
    feedback: feedback.trim(),
    status: "published",
  });

  await recalculateStudentRating(contract.student);

  await Notification.create({
    user: contract.student,
    title: "New Client Review Received",
    message: `${req.user.name} left a ${overall}-star review for "${contract.gig?.title || contract.contractCode}".`,
    type: "review",
    actionUrl: "/student/profile",
  });

  const populated = await Review.findById(review._id)
    .populate("reviewer", "name avatar")
    .populate("gig", "title category")
    .populate("contract", "contractCode agreedPrice");

  return sendCreated(res, populated, "Review submitted successfully");
});

// @desc    Public: Get published reviews for a student
// @route   GET /api/reviews/student/:studentId
// @access  Public
const getStudentReviews = asyncHandler(async (req, res) => {
  const reviews = await Review.find({
    reviewee: req.params.studentId,
    status: { $ne: "hidden" },
  })
    .populate("reviewer", "name avatar")
    .populate("gig", "title category")
    .populate("contract", "contractCode agreedPrice completedAt")
    .sort({ createdAt: -1 });

  return sendSuccess(
    res,
    {
      summary: buildReviewSummary(reviews),
      reviews,
    },
    "Student reviews fetched"
  );
});

// @desc    Client: Get submitted reviews & completed contracts awaiting review
// @route   GET /api/reviews/client/me
// @access  Private (Client)
const getClientReviews = asyncHandler(async (req, res) => {
  const [reviews, completedContracts] = await Promise.all([
    Review.find({ reviewer: req.user._id })
      .populate("reviewee", "name avatar")
      .populate("gig", "title category")
      .populate("contract", "contractCode agreedPrice completedAt")
      .sort({ createdAt: -1 }),
    Contract.find({ client: req.user._id, status: "completed" })
      .populate("student", "name avatar")
      .populate("gig", "title category")
      .sort({ completedAt: -1, updatedAt: -1 }),
  ]);

  const reviewedContractIds = new Set(
    reviews.map((r) => String(r.contract?._id || r.contract))
  );

  const pendingContracts = completedContracts.filter(
    (c) => !reviewedContractIds.has(String(c._id))
  );

  return sendSuccess(
    res,
    {
      reviews,
      pendingContracts,
    },
    "Client reviews fetched"
  );
});

// @desc    Get review for a specific contract (if any)
// @route   GET /api/reviews/contract/:contractId
// @access  Private (Client, Student, or Admin)
const getContractReview = asyncHandler(async (req, res) => {
  const contract = await Contract.findById(req.params.contractId);
  if (!contract) {
    throw new AppError("Contract not found", 404);
  }

  const isAllowed =
    contract.client.toString() === req.user._id.toString() ||
    contract.student.toString() === req.user._id.toString() ||
    req.user.role === "admin";
  if (!isAllowed) {
    throw new AppError("Not authorized to view this contract review.", 403);
  }

  const review = await Review.findOne({ contract: contract._id })
    .populate("reviewer", "name avatar")
    .populate("reviewee", "name avatar")
    .populate("gig", "title category");

  return sendSuccess(res, review, "Contract review fetched");
});

// @desc    Admin: List all reviews for moderation
// @route   GET /api/reviews/admin
// @access  Private (Admin)
const adminGetReviews = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && ["published", "hidden"].includes(req.query.status)) {
    filter.status = req.query.status;
  }

  const reviews = await Review.find(filter)
    .populate("reviewer", "name email avatar")
    .populate("reviewee", "name email avatar")
    .populate("gig", "title category")
    .populate("contract", "contractCode")
    .sort({ createdAt: -1 })
    .limit(100);

  return sendSuccess(res, reviews, "Admin reviews fetched");
});

// @desc    Admin: Hide or restore a review
// @route   PATCH /api/reviews/:id/moderate
// @access  Private (Admin)
const adminModerateReview = asyncHandler(async (req, res) => {
  const { status, moderationNote } = req.body;
  const review = await Review.findById(req.params.id);
  if (!review) {
    throw new AppError("Review not found", 404);
  }

  review.status = status;
  review.moderationNote = (moderationNote || "").trim();
  review.moderatedBy = req.user._id;
  review.moderatedAt = new Date();
  await review.save();

  await recalculateStudentRating(review.reviewee);

  return sendSuccess(res, review, `Review marked as ${status}`);
});

module.exports = {
  createReview,
  getStudentReviews,
  getClientReviews,
  getContractReview,
  adminGetReviews,
  adminModerateReview,
  recalculateStudentRating,
  buildReviewSummary,
};
