// server/controllers/portfolioController.js
const { PortfolioItem, User } = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");
const {
  uploadPortfolioImage,
  deleteCloudinaryAsset,
} = require("../services/cloudinaryService");

function parseStringArray(val) {
  if (!val) return [];
  if (Array.isArray(val)) {
    return val.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof val === "string") {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith("[")) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed.map((s) => String(s).trim()).filter(Boolean);
        }
      } catch {
        // fall through to comma split
      }
    }
    return trimmed
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function parseBool(val, fallback = true) {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "boolean") return val;
  return String(val).toLowerCase() !== "false";
}

// @desc    Get logged-in student's portfolio projects
// @route   GET /api/portfolio/me
// @access  Private (Student)
const getMyPortfolio = asyncHandler(async (req, res) => {
  const items = await PortfolioItem.find({ student: req.user._id })
    .populate("gig", "title category")
    .sort({ completionDate: -1, createdAt: -1 });

  return sendSuccess(res, items, "Portfolio projects fetched");
});

// @desc    Get public portfolio projects for a student
// @route   GET /api/portfolio/student/:studentId
// @access  Public
const getStudentPortfolio = asyncHandler(async (req, res) => {
  const studentUser = await User.findById(req.params.studentId).select(
    "privacySettings"
  );
  if (
    studentUser?.privacySettings?.publicProfileVisible === false ||
    studentUser?.privacySettings?.portfolioVisible === false
  ) {
    return sendSuccess(res, [], "Student portfolio is private");
  }

  const items = await PortfolioItem.find({
    student: req.params.studentId,
    isPublic: true,
  })
    .populate("gig", "title category")
    .sort({ completionDate: -1, createdAt: -1 });

  return sendSuccess(res, items, "Student portfolio fetched");
});

// @desc    Create a portfolio project
// @route   POST /api/portfolio
// @access  Private (Student)
const createPortfolioItem = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    category,
    technologies,
    skills,
    completionDate,
    sourceType,
    gig,
    githubUrl,
    liveUrl,
    projectUrl,
    isPublic,
  } = req.body;

  if (!title || title.trim().length < 2) {
    throw new AppError("Project title is required (min 2 characters).", 400);
  }
  if (!description || description.trim().length < 10) {
    throw new AppError("Project description is required (min 10 characters).", 400);
  }

  const techList = parseStringArray(technologies || skills);

  let thumbnail = { url: "", publicId: "" };
  const screenshots = [];

  const thumbFile = req.files?.thumbnail?.[0];
  if (thumbFile) {
    thumbnail = await uploadPortfolioImage(thumbFile.buffer, req.user._id, "thumb");
  }

  const screenshotFiles = req.files?.screenshots || [];
  for (const file of screenshotFiles) {
    const uploaded = await uploadPortfolioImage(file.buffer, req.user._id, "shot");
    screenshots.push(uploaded);
  }

  const item = await PortfolioItem.create({
    student: req.user._id,
    title: title.trim(),
    description: description.trim(),
    category: category || "Coding",
    technologies: techList,
    skills: techList,
    completionDate: completionDate ? new Date(completionDate) : null,
    thumbnail,
    screenshots,
    sourceType: sourceType || "personal_project",
    gig: gig || null,
    githubUrl: (githubUrl || "").trim(),
    liveUrl: (liveUrl || projectUrl || "").trim(),
    projectUrl: (liveUrl || projectUrl || githubUrl || "").trim(),
    isPublic: parseBool(isPublic, true),
  });

  return sendCreated(res, item, "Portfolio project created successfully");
});

// @desc    Update a portfolio project
// @route   PUT /api/portfolio/:id
// @access  Private (Student owner)
const updatePortfolioItem = asyncHandler(async (req, res) => {
  const item = await PortfolioItem.findById(req.params.id);
  if (!item) {
    throw new AppError("Portfolio project not found", 404);
  }
  if (item.student.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to edit this portfolio project.", 403);
  }

  const {
    title,
    description,
    category,
    technologies,
    skills,
    completionDate,
    sourceType,
    githubUrl,
    liveUrl,
    projectUrl,
    isPublic,
    removedScreenshotPublicIds,
  } = req.body;

  if (title !== undefined) {
    if (title.trim().length < 2) {
      throw new AppError("Project title must be at least 2 characters.", 400);
    }
    item.title = title.trim();
  }
  if (description !== undefined) {
    if (description.trim().length < 10) {
      throw new AppError("Project description must be at least 10 characters.", 400);
    }
    item.description = description.trim();
  }
  if (category !== undefined) item.category = category;
  if (technologies !== undefined || skills !== undefined) {
    const techList = parseStringArray(technologies ?? skills);
    item.technologies = techList;
    item.skills = techList;
  }
  if (completionDate !== undefined) {
    item.completionDate = completionDate ? new Date(completionDate) : null;
  }
  if (sourceType !== undefined) item.sourceType = sourceType;
  if (githubUrl !== undefined) item.githubUrl = githubUrl.trim();
  if (liveUrl !== undefined || projectUrl !== undefined) {
    const resolvedLive = (liveUrl ?? projectUrl ?? "").trim();
    item.liveUrl = resolvedLive;
    item.projectUrl = resolvedLive || item.githubUrl || "";
  }
  if (isPublic !== undefined) {
    item.isPublic = parseBool(isPublic, item.isPublic);
  }

  // Handle removed screenshots
  const removedIds = parseStringArray(removedScreenshotPublicIds);
  if (removedIds.length > 0) {
    item.screenshots = item.screenshots.filter((s) => !removedIds.includes(s.publicId));
    for (const pubId of removedIds) {
      await deleteCloudinaryAsset(pubId);
    }
  }

  // Handle new thumbnail upload
  const thumbFile = req.files?.thumbnail?.[0];
  if (thumbFile) {
    if (item.thumbnail?.publicId) {
      await deleteCloudinaryAsset(item.thumbnail.publicId);
    }
    item.thumbnail = await uploadPortfolioImage(thumbFile.buffer, req.user._id, "thumb");
  }

  // Handle additional screenshots
  const screenshotFiles = req.files?.screenshots || [];
  if (screenshotFiles.length > 0) {
    if (item.screenshots.length + screenshotFiles.length > 6) {
      throw new AppError("Maximum 6 screenshots allowed per project.", 400);
    }
    for (const file of screenshotFiles) {
      const uploaded = await uploadPortfolioImage(file.buffer, req.user._id, "shot");
      item.screenshots.push(uploaded);
    }
  }

  await item.save();
  return sendSuccess(res, item, "Portfolio project updated successfully");
});

// @desc    Delete a portfolio project
// @route   DELETE /api/portfolio/:id
// @access  Private (Student owner)
const deletePortfolioItem = asyncHandler(async (req, res) => {
  const item = await PortfolioItem.findById(req.params.id);
  if (!item) {
    throw new AppError("Portfolio project not found", 404);
  }
  if (item.student.toString() !== req.user._id.toString()) {
    throw new AppError("Not authorized to delete this portfolio project.", 403);
  }

  if (item.thumbnail?.publicId) {
    await deleteCloudinaryAsset(item.thumbnail.publicId);
  }
  for (const shot of item.screenshots || []) {
    if (shot.publicId) {
      await deleteCloudinaryAsset(shot.publicId);
    }
  }

  await item.deleteOne();
  return sendSuccess(res, { id: req.params.id }, "Portfolio project deleted");
});

module.exports = {
  getMyPortfolio,
  getStudentPortfolio,
  createPortfolioItem,
  updatePortfolioItem,
  deletePortfolioItem,
};
