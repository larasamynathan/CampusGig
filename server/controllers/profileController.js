// server/controllers/profileController.js
const {
  User,
  StudentProfile,
  ClientProfile,
  Availability,
  Badge,
  Gig,
  Review,
  PortfolioItem,
} = require("../models");
const { buildReviewSummary } = require("./reviewController");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess } = require("../utils/apiResponse");
const { uploadAvatar } = require("../services/cloudinaryService");
const {
  computeStudentProfileCompletion,
  computeClientProfileCompletion,
} = require("../services/profileService");

// @desc    Get logged-in user's own profile (student or client)
// @route   GET /api/profiles/me
// @access  Private
const getMyProfile = asyncHandler(async (req, res) => {
  const user = req.user;

  if (user.role === "student") {
    const [profile, availability, badges] = await Promise.all([
      StudentProfile.findOne({ user: user._id }).populate(
        "skills.skill",
        "name category"
      ),
      Availability.findOne({ student: user._id }),
      Badge.find({ student: user._id }).sort({ earnedDate: -1 }),
    ]);

    return sendSuccess(
      res,
      {
        user: user.toJSON(),
        profile,
        availability,
        badges,
        completionPercentage: computeStudentProfileCompletion(profile, user),
      },
      "Student profile fetched"
    );
  }

  if (user.role === "client") {
    const [profile, publishedGigs] = await Promise.all([
      ClientProfile.findOne({ user: user._id }),
      Gig.find({ client: user._id }).sort({ createdAt: -1 }).limit(20),
    ]);

    return sendSuccess(
      res,
      {
        user: user.toJSON(),
        profile,
        publishedGigs,
        completionPercentage: computeClientProfileCompletion(profile, user),
      },
      "Client profile fetched"
    );
  }

  return sendSuccess(
    res,
    { user: user.toJSON(), profile: null, completionPercentage: 100 },
    "Admin profile fetched"
  );
});

// @desc    Create or update StudentProfile
// @route   PUT /api/profiles/student
// @access  Private (Student)
const upsertStudentProfile = asyncHandler(async (req, res) => {
  const {
    name,
    collegeName,
    department,
    degree,
    year,
    collegeEmail,
    bio,
    experience,
    skills,
    interests,
    preferredCategories,
    weeklyAvailabilityHours,
    portfolioLinks,
  } = req.body;

  if (name && name.trim().length >= 2) {
    await User.findByIdAndUpdate(req.user._id, { name: name.trim() });
    req.user.name = name.trim();
  }

  const existing = await StudentProfile.findOne({ user: req.user._id });

  const updateFields = {
    collegeName: collegeName.trim(),
    department: department.trim(),
    degree: (degree || "").trim(),
    year,
    bio: (bio || "").trim(),
    experience: (experience || "").trim(),
    skills: Array.isArray(skills) ? skills : [],
    interests: Array.isArray(interests) ? interests : [],
    preferredCategories: Array.isArray(preferredCategories)
      ? preferredCategories
      : [],
    weeklyAvailabilityHours:
      weeklyAvailabilityHours !== undefined
        ? Number(weeklyAvailabilityHours)
        : existing?.weeklyAvailabilityHours ?? 10,
    portfolioLinks: {
      github: portfolioLinks?.github?.trim() || "",
      linkedin: portfolioLinks?.linkedin?.trim() || "",
      behance: portfolioLinks?.behance?.trim() || "",
      website: portfolioLinks?.website?.trim() || "",
    },
  };

  // If collegeEmail changed, reset collegeEmailVerified so student must re-verify
  if (collegeEmail !== undefined) {
    const normalizedCollegeEmail = collegeEmail.toLowerCase().trim();
    if (!existing || existing.collegeEmail !== normalizedCollegeEmail) {
      updateFields.collegeEmail = normalizedCollegeEmail || undefined;
      updateFields.collegeEmailVerified = false;
    }
  }

  const profile = await StudentProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: updateFields, $setOnInsert: { user: req.user._id } },
    { new: true, upsert: true, runValidators: true }
  );

  return sendSuccess(
    res,
    {
      user: req.user.toJSON(),
      profile,
      completionPercentage: computeStudentProfileCompletion(profile, req.user),
    },
    "Student profile saved successfully"
  );
});

// @desc    Upload or update Student avatar
// @route   POST /api/profiles/student/avatar
// @access  Private (Student)
const uploadStudentAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("Please select an image file to upload.", 400);
  }

  const uploaded = await uploadAvatar(req.file.buffer, req.user._id);
  const updatedUser = await User.findByIdAndUpdate(
    req.user._id,
    { avatar: uploaded.url },
    { new: true }
  );

  return sendSuccess(
    res,
    { avatar: uploaded.url, user: updatedUser.toJSON() },
    "Profile photo updated successfully"
  );
});

// @desc    List public Student profiles (includes all active registered students, verified or unverified)
// @route   GET /api/profiles/students
// @access  Public
const getStudentProfiles = asyncHandler(async (req, res) => {
  const {
    search = "",
    verificationStatus = "",
    availability = "",
    page = 1,
    limit = 12,
  } = req.query;

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 12));

  // Query all active, non-suspended student accounts (exclude pending/suspended/inactive)
  const allStudentUsers = await User.find({
    role: "student",
    accountStatus: "active",
    isActive: { $ne: false },
  })
    .select("name avatar role createdAt privacySettings")
    .sort({ createdAt: -1 });

  // Respect backend privacy setting: exclude students who turned off public profile visibility
  const studentUsers = allStudentUsers.filter(
    (u) => u.privacySettings?.publicProfileVisible !== false
  );

  const userIds = studentUsers.map((u) => u._id);
  const profiles = await StudentProfile.find({ user: { $in: userIds } })
    .select("-collegeEmail -collegeEmailOTP -collegeEmailOTPExpires -collegeEmailLastSentAt")
    .populate("skills.skill", "name category");

  const profileByUserId = new Map(
    profiles.map((p) => [String(p.user), p.toObject()])
  );

  let merged = studentUsers.map((u) => {
    const sp = profileByUserId.get(String(u._id));
    const privacy = u.privacySettings || {};
    const showCollege = privacy.showCollegeInfo !== false;
    const showSkills = privacy.showSkills !== false;

    if (sp) {
      const safe = { ...sp };
      delete safe.collegeEmail;
      delete safe.collegeEmailOTP;
      delete safe.collegeEmailOTPExpires;
      delete safe.collegeEmailLastSentAt;
      if (!showCollege) {
        safe.collegeName = "";
        safe.department = "";
        safe.degree = "";
        safe.year = "";
      }
      if (!showSkills) {
        safe.skills = [];
      }
      return {
        ...safe,
        user: { _id: u._id, name: u.name, avatar: u.avatar, role: u.role },
      };
    }
    return {
      _id: String(u._id),
      user: { _id: u._id, name: u.name, avatar: u.avatar, role: u.role },
      collegeName: "",
      department: "",
      degree: "",
      year: "",
      bio: "",
      skills: [],
      interests: [],
      preferredCategories: [],
      verificationStatus: "unverified",
      collegeEmailVerified: false,
      availability: "available",
      rating: 0,
      totalReviews: 0,
      completedGigsCount: 0,
    };
  });

  if (verificationStatus === "verified") {
    merged = merged.filter((s) => s.verificationStatus === "verified");
  } else if (verificationStatus === "unverified") {
    merged = merged.filter((s) => s.verificationStatus !== "verified");
  }

  if (availability && ["available", "busy", "exam_mode", "unavailable"].includes(availability)) {
    merged = merged.filter((s) => s.availability === availability);
  }

  const q = String(search || "").trim().toLowerCase();
  if (q) {
    const tokens = q.split(/\s+/).filter(Boolean);
    merged = merged.filter((s) => {
      const searchable = [
        s.user?.name || "",
        s.collegeName || "",
        s.department || "",
        s.degree || "",
        s.bio || "",
        ...(s.skills || []).map((sk) => sk.name || ""),
        ...(s.interests || []),
        ...(s.preferredCategories || []),
      ]
        .join(" ")
        .toLowerCase();

      return tokens.every((tok) => searchable.includes(tok));
    });
  }

  // Sort: verified first, then rating, then completedGigsCount, then name
  merged.sort((a, b) => {
    const av = a.verificationStatus === "verified" ? 1 : 0;
    const bv = b.verificationStatus === "verified" ? 1 : 0;
    if (bv !== av) return bv - av;
    if ((b.rating || 0) !== (a.rating || 0)) return (b.rating || 0) - (a.rating || 0);
    if ((b.completedGigsCount || 0) !== (a.completedGigsCount || 0)) {
      return (b.completedGigsCount || 0) - (a.completedGigsCount || 0);
    }
    return String(a.user?.name || "").localeCompare(String(b.user?.name || ""));
  });

  const total = merged.length;
  const pages = Math.max(1, Math.ceil(total / limitNum));
  const safePage = Math.min(pageNum, pages);
  const start = (safePage - 1) * limitNum;
  const students = merged.slice(start, start + limitNum);

  return sendSuccess(
    res,
    {
      students,
      pagination: {
        total,
        page: safePage,
        limit: limitNum,
        pages,
      },
    },
    "Student profiles fetched successfully"
  );
});

// @desc    View individual Student profile (public safe fields)
// @route   GET /api/profiles/students/:userId
// @access  Public
const getStudentProfileByUserId = asyncHandler(async (req, res) => {
  const userDoc = await User.findOne({
    _id: req.params.userId,
    role: "student",
    accountStatus: "active",
    isActive: { $ne: false },
  }).select("name avatar role privacySettings");

  if (userDoc?.privacySettings?.publicProfileVisible === false) {
    throw new AppError("This student profile is set to private.", 403);
  }

  const [profile, badges, reviews, rawPortfolioProjects] = await Promise.all([
    StudentProfile.findOne({ user: req.params.userId })
      .populate("user", "name avatar role")
      .populate("skills.skill", "name category"),
    Badge.find({ student: req.params.userId }).sort({ earnedDate: -1 }),
    Review.find({ reviewee: req.params.userId, status: { $ne: "hidden" } })
      .populate("reviewer", "name avatar")
      .populate("gig", "title category")
      .populate("contract", "contractCode agreedPrice")
      .sort({ createdAt: -1 })
      .limit(20),
    PortfolioItem.find({ student: req.params.userId, isPublic: true })
      .populate("gig", "title category")
      .sort({ completionDate: -1, createdAt: -1 }),
  ]);

  if (!profile && !userDoc) {
    throw new AppError("Student profile not found", 404);
  }

  const privacy = userDoc?.privacySettings || {};
  const portfolioProjects =
    privacy.portfolioVisible === false ? [] : rawPortfolioProjects;

  let safeProfile;
  if (profile) {
    safeProfile = profile.toObject();
    if (!safeProfile.collegeEmailVerified) {
      delete safeProfile.collegeEmail;
    }
    if (privacy.showCollegeInfo === false) {
      safeProfile.collegeName = "Private";
      safeProfile.department = "Hidden by student";
      safeProfile.degree = "";
      safeProfile.year = "";
    }
    if (privacy.showSkills === false) {
      safeProfile.skills = [];
    }
  } else {
    safeProfile = {
      _id: String(userDoc._id),
      user: { _id: userDoc._id, name: userDoc.name, avatar: userDoc.avatar, role: userDoc.role },
      collegeName: "College not added yet",
      department: "Department not added yet",
      degree: "",
      year: "",
      collegeEmailVerified: false,
      verificationStatus: "unverified",
      bio: "",
      experience: "",
      skills: [],
      portfolioLinks: {},
      completedGigsCount: 0,
      rating: 0,
      totalReviews: 0,
    };
  }

  const ratingStats = buildReviewSummary(reviews);

  return sendSuccess(
    res,
    {
      profile: safeProfile,
      badges,
      reviews,
      portfolioProjects,
      ratingStats,
      completionPercentage: profile
        ? computeStudentProfileCompletion(profile, profile.user)
        : 20,
    },
    "Student profile fetched successfully"
  );
});

// @desc    Create or update ClientProfile
// @route   PUT /api/profiles/client
// @access  Private (Client)
const upsertClientProfile = asyncHandler(async (req, res) => {
  const {
    name,
    companyName,
    clientType,
    industry,
    description,
    contactDetails,
  } = req.body;

  if (name && name.trim().length >= 2) {
    await User.findByIdAndUpdate(req.user._id, { name: name.trim() });
    req.user.name = name.trim();
  }

  const updateFields = {
    companyName: companyName.trim(),
    clientType: clientType || "startup",
    industry: (industry || "").trim(),
    description: (description || "").trim(),
    contactDetails: {
      email: contactDetails?.email?.toLowerCase().trim() || undefined,
      phone: contactDetails?.phone?.trim() || "",
      website: contactDetails?.website?.trim() || "",
      city: contactDetails?.city?.trim() || "",
    },
  };

  const profile = await ClientProfile.findOneAndUpdate(
    { user: req.user._id },
    { $set: updateFields, $setOnInsert: { user: req.user._id } },
    { new: true, upsert: true, runValidators: true }
  );

  return sendSuccess(
    res,
    {
      user: req.user.toJSON(),
      profile,
      completionPercentage: computeClientProfileCompletion(profile, req.user),
    },
    "Client profile saved successfully"
  );
});

// @desc    Upload or update Client logo
// @route   POST /api/profiles/client/logo
// @access  Private (Client)
const uploadClientLogo = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("Please select a logo image to upload.", 400);
  }

  const uploaded = await uploadAvatar(req.file.buffer, req.user._id);
  const [updatedUser, updatedProfile] = await Promise.all([
    User.findByIdAndUpdate(
      req.user._id,
      { avatar: uploaded.url },
      { new: true }
    ),
    ClientProfile.findOneAndUpdate(
      { user: req.user._id },
      { $set: { logo: uploaded.url } },
      { new: true }
    ),
  ]);

  return sendSuccess(
    res,
    {
      logo: uploaded.url,
      user: updatedUser.toJSON(),
      profile: updatedProfile,
    },
    "Company logo updated successfully"
  );
});

// @desc    List public Client profiles
// @route   GET /api/profiles/clients
// @access  Public
const getClientProfiles = asyncHandler(async (_req, res) => {
  const profiles = await ClientProfile.find()
    .populate("user", "name avatar role")
    .sort({ rating: -1, totalGigsPosted: -1 })
    .limit(50);

  return sendSuccess(res, profiles, "Client profiles fetched successfully");
});

// @desc    View individual Client profile + published gigs + reviews
// @route   GET /api/profiles/clients/:userId
// @access  Public
const getClientProfileByUserId = asyncHandler(async (req, res) => {
  const [clientUser, profile, publishedGigs, reviews] = await Promise.all([
    User.findById(req.params.userId).select("privacySettings"),
    ClientProfile.findOne({ user: req.params.userId }).populate(
      "user",
      "name avatar role"
    ),
    Gig.find({ client: req.params.userId, status: { $in: ["open", "in_progress", "completed"] } })
      .sort({ createdAt: -1 })
      .limit(20),
    Review.find({ reviewee: req.params.userId })
      .populate("reviewer", "name avatar")
      .populate("gig", "title category")
      .sort({ createdAt: -1 })
      .limit(10),
  ]);

  if (clientUser?.privacySettings?.publicProfileVisible === false) {
    throw new AppError("This client profile is set to private.", 403);
  }

  if (!profile) {
    throw new AppError("Client profile not found", 404);
  }

  const safeProfile = profile.toObject();
  if (clientUser?.privacySettings?.showContactDetails === false && safeProfile.contactDetails) {
    delete safeProfile.contactDetails.email;
    delete safeProfile.contactDetails.phone;
  }

  return sendSuccess(
    res,
    {
      profile: safeProfile,
      publishedGigs,
      reviews,
      completionPercentage: computeClientProfileCompletion(
        profile,
        profile.user
      ),
    },
    "Client profile fetched successfully"
  );
});

module.exports = {
  getMyProfile,
  upsertStudentProfile,
  uploadStudentAvatar,
  getStudentProfiles,
  getStudentProfileByUserId,
  upsertClientProfile,
  uploadClientLogo,
  getClientProfiles,
  getClientProfileByUserId,
};
