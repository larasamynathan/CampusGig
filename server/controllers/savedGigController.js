// server/controllers/savedGigController.js
const { SavedGig, Gig } = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");

// @desc    Get student's saved gigs
// @route   GET /api/saved-gigs
// @access  Private (Student)
const getSavedGigs = asyncHandler(async (req, res) => {
  const saved = await SavedGig.find({ student: req.user._id })
    .populate({
      path: "gig",
      populate: { path: "client", select: "name avatar" },
    })
    .sort({ createdAt: -1 });

  const valid = saved.filter((item) => item.gig !== null);
  return sendSuccess(res, valid, "Saved gigs fetched successfully");
});

// @desc    Save/bookmark a gig
// @route   POST /api/saved-gigs/:gigId
// @access  Private (Student)
const saveGig = asyncHandler(async (req, res) => {
  const { gigId } = req.params;
  const gig = await Gig.findById(gigId);
  if (!gig) {
    throw new AppError("Gig not found", 404);
  }

  const saved = await SavedGig.findOneAndUpdate(
    { student: req.user._id, gig: gigId },
    { $setOnInsert: { student: req.user._id, gig: gigId } },
    { upsert: true, new: true }
  );

  return sendCreated(res, saved, "Gig saved to bookmarks");
});

// @desc    Remove a saved gig
// @route   DELETE /api/saved-gigs/:gigId
// @access  Private (Student)
const unsaveGig = asyncHandler(async (req, res) => {
  await SavedGig.findOneAndDelete({
    student: req.user._id,
    gig: req.params.gigId,
  });
  return sendSuccess(res, null, "Gig removed from saved list");
});

module.exports = { getSavedGigs, saveGig, unsaveGig };
