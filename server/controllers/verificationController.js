// server/controllers/verificationController.js
const {
  StudentProfile,
  VerificationRequest,
  Badge,
  Notification,
} = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess, sendCreated } = require("../utils/apiResponse");
const { OTP_EXPIRY_MS, generateOTP, hashToken } = require("../services/authService");
const { sendVerificationOTP } = require("../services/emailService");
const {
  uploadVerificationDocument,
  getSignedVerificationDocUrl,
} = require("../services/cloudinaryService");
const { isApprovedCollegeDomain } = require("../utils/approvedColleges");
const { logAdminAction } = require("../services/auditService");

// @desc    Send verification OTP to student's official college email
// @route   POST /api/verification/college-email/send-otp
// @access  Private (Student)
const sendCollegeEmailOTP = asyncHandler(async (req, res) => {
  const { collegeName, collegeEmail } = req.body;
  const normalizedEmail = collegeEmail.toLowerCase().trim();

  if (!isApprovedCollegeDomain(normalizedEmail)) {
    throw new AppError(
      "This email domain is not on our approved college domain list (e.g. .edu.in, .ac.in, .edu). Please use your official institutional email or upload your College ID for admin verification.",
      400
    );
  }

  let profile = await StudentProfile.findOne({ user: req.user._id }).select(
    "+collegeEmailLastSentAt"
  );
  if (!profile) {
    throw new AppError(
      "Please create your student profile before verifying your college email.",
      400
    );
  }

  if (profile.collegeEmailVerified && profile.collegeEmail === normalizedEmail) {
    throw new AppError("This college email is already verified.", 400);
  }

  if (profile.collegeEmailLastSentAt) {
    const elapsed = Date.now() - profile.collegeEmailLastSentAt.getTime();
    if (elapsed < 60 * 1000) {
      throw new AppError(
        "Please wait 60 seconds before requesting another college email OTP.",
        429
      );
    }
  }

  const otp = generateOTP();
  profile.collegeName = collegeName.trim();
  profile.collegeEmail = normalizedEmail;
  profile.collegeEmailVerified = false;
  profile.collegeEmailOTP = hashToken(otp);
  profile.collegeEmailOTPExpires = new Date(Date.now() + OTP_EXPIRY_MS);
  profile.collegeEmailLastSentAt = new Date();
  await profile.save();

  await sendVerificationOTP(normalizedEmail, req.user.name, otp);

  return sendSuccess(
    res,
    { collegeEmail: normalizedEmail },
    "Verification OTP sent to your college email."
  );
});

// @desc    Verify student's college email OTP
// @route   POST /api/verification/college-email/verify-otp
// @access  Private (Student)
const verifyCollegeEmailOTP = asyncHandler(async (req, res) => {
  const { otp } = req.body;

  const profile = await StudentProfile.findOne({ user: req.user._id }).select(
    "+collegeEmailOTP +collegeEmailOTPExpires"
  );

  if (!profile) {
    throw new AppError("Student profile not found.", 404);
  }

  if (!profile.collegeEmailOTP || !profile.collegeEmailOTPExpires) {
    throw new AppError("No active college email OTP found. Request a new one.", 400);
  }

  if (profile.collegeEmailOTPExpires.getTime() < Date.now()) {
    throw new AppError("College email OTP has expired. Please request a new one.", 400);
  }

  if (hashToken(otp.trim()) !== profile.collegeEmailOTP) {
    throw new AppError("Invalid college email OTP.", 400);
  }

  profile.collegeEmailVerified = true;
  profile.collegeEmailOTP = undefined;
  profile.collegeEmailOTPExpires = undefined;
  await profile.save();

  return sendSuccess(
    res,
    {
      collegeEmail: profile.collegeEmail,
      collegeEmailVerified: true,
      verificationStatus: profile.verificationStatus,
    },
    "College email verified successfully!"
  );
});

// @desc    Submit College ID document for admin verification
// @route   POST /api/verification/document
// @access  Private (Student)
const submitVerificationDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError("Please upload your college ID image or PDF.", 400);
  }

  const profile = await StudentProfile.findOne({ user: req.user._id });
  if (!profile) {
    throw new AppError(
      "Please complete your student profile before submitting verification documents.",
      400
    );
  }

  if (profile.verificationStatus === "verified") {
    throw new AppError("Your student account is already verified.", 400);
  }

  const existingPending = await VerificationRequest.findOne({
    student: req.user._id,
    approvalStatus: "pending",
  });
  if (existingPending) {
    throw new AppError(
      "You already have a pending verification request under review.",
      409
    );
  }

  const uploaded = await uploadVerificationDocument(
    req.file.buffer,
    req.file.mimetype,
    req.user._id
  );

  const documentType = req.body.documentType || "college_id";

  const requestDoc = await VerificationRequest.create({
    student: req.user._id,
    collegeDetails: {
      collegeName: profile.collegeName,
      department: profile.department,
      year: profile.year,
      collegeEmail: profile.collegeEmail || req.user.email,
      isCollegeEmailVerified: Boolean(profile.collegeEmailVerified),
    },
    documentReference: {
      url: uploaded.url,
      publicId: uploaded.publicId,
      resourceType: uploaded.resourceType,
      fileName: req.file.originalname,
      documentType,
    },
    approvalStatus: "pending",
  });

  profile.verificationStatus = "pending";
  await profile.save();

  const safeRequest = requestDoc.toObject();
  if (safeRequest.documentReference) {
    delete safeRequest.documentReference.url;
    delete safeRequest.documentReference.publicId;
  }

  return sendCreated(
    res,
    { request: safeRequest, verificationStatus: profile.verificationStatus },
    "College ID submitted for admin verification."
  );
});

// @desc    Get student's own verification status & latest request
// @route   GET /api/verification/my-status
// @access  Private (Student)
const getMyVerificationStatus = asyncHandler(async (req, res) => {
  const [profile, latestRequest] = await Promise.all([
    StudentProfile.findOne({ user: req.user._id }),
    VerificationRequest.findOne({ student: req.user._id })
      .sort({ createdAt: -1 })
      .select("-documentReference.url -documentReference.publicId"),
  ]);

  return sendSuccess(
    res,
    {
      collegeEmail: profile?.collegeEmail || "",
      collegeName: profile?.collegeName || "",
      collegeEmailVerified: Boolean(profile?.collegeEmailVerified),
      verificationStatus: profile?.verificationStatus || "unverified",
      latestRequest,
    },
    "Verification status fetched"
  );
});

// @desc    Admin: List verification requests
// @route   GET /api/verification/admin/requests
// @access  Private (Admin)
const adminListVerificationRequests = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && ["pending", "approved", "rejected"].includes(req.query.status)) {
    filter.approvalStatus = req.query.status;
  }

  const requests = await VerificationRequest.find(filter)
    .populate("student", "name email avatar")
    .populate("reviewedBy", "name email")
    .sort({ createdAt: -1 })
    .limit(100);

  return sendSuccess(res, requests, "Verification requests fetched");
});

// @desc    Admin: Get single verification request with signed private document URL
// @route   GET /api/verification/admin/requests/:id
// @access  Private (Admin)
const adminGetVerificationRequest = asyncHandler(async (req, res) => {
  const requestDoc = await VerificationRequest.findById(req.params.id)
    .select("+documentReference.publicId +documentReference.url")
    .populate("student", "name email avatar")
    .populate("reviewedBy", "name email");

  if (!requestDoc) {
    throw new AppError("Verification request not found", 404);
  }

  const profile = await StudentProfile.findOne({ user: requestDoc.student._id });

  let signedDocumentUrl = null;
  if (requestDoc.documentReference?.publicId) {
    signedDocumentUrl = getSignedVerificationDocUrl(
      requestDoc.documentReference.publicId,
      requestDoc.documentReference.resourceType || "image"
    );
  }

  const safeDoc = requestDoc.toObject();
  if (safeDoc.documentReference) {
    delete safeDoc.documentReference.url;
    delete safeDoc.documentReference.publicId;
  }

  return sendSuccess(
    res,
    {
      request: safeDoc,
      studentProfile: profile,
      signedDocumentUrl,
    },
    "Verification request details fetched"
  );
});

// @desc    Admin: Approve or reject verification request
// @route   PATCH /api/verification/admin/requests/:id
// @access  Private (Admin)
const adminReviewVerificationRequest = asyncHandler(async (req, res) => {
  const { action, reviewNotes } = req.body;

  const requestDoc = await VerificationRequest.findById(req.params.id);
  if (!requestDoc) {
    throw new AppError("Verification request not found", 404);
  }

  if (action === "rejected" && (!reviewNotes || reviewNotes.trim().length < 5)) {
    throw new AppError(
      "Please provide a clear rejection reason (at least 5 characters).",
      400
    );
  }

  requestDoc.approvalStatus = action;
  requestDoc.reviewNotes = (reviewNotes || "").trim();
  requestDoc.reviewedBy = req.user._id;
  requestDoc.reviewedAt = new Date();
  await requestDoc.save();

  const newStatus = action === "approved" ? "verified" : "rejected";
  await StudentProfile.findOneAndUpdate(
    { user: requestDoc.student },
    { $set: { verificationStatus: newStatus } }
  );

  if (action === "approved") {
    await Badge.findOneAndUpdate(
      { student: requestDoc.student, badgeCode: "VERIFIED_CAMPUS" },
      {
        $setOnInsert: {
          student: requestDoc.student,
          badgeName: "Verified Campus Talent",
          badgeCode: "VERIFIED_CAMPUS",
          description: "Verified Indian college student identity.",
        },
      },
      { upsert: true, new: true }
    );
  }

  await Notification.create({
    user: requestDoc.student,
    title:
      action === "approved"
        ? "Student Verification Approved"
        : "Student Verification Rejected",
    message:
      action === "approved"
        ? "Congratulations! Your college ID has been verified and your Verified Student badge is now active."
        : `Your verification request was rejected: ${requestDoc.reviewNotes}. You may resubmit a clearer document.`,
    type: "verification",
    actionUrl: "/student/verification",
  });

  await logAdminAction({
    adminId: req.user._id,
    actionType: `verification_${action}`,
    targetEntity: "VerificationRequest",
    targetId: requestDoc._id,
    description: `Admin ${action} student verification request for student ${requestDoc.student}.`,
    previousValues: { approvalStatus: "pending" },
    updatedValues: { approvalStatus: action, reviewNotes: requestDoc.reviewNotes },
  });

  return sendSuccess(
    res,
    { request: requestDoc, verificationStatus: newStatus },
    `Verification request ${action} successfully.`
  );
});

module.exports = {
  sendCollegeEmailOTP,
  verifyCollegeEmailOTP,
  submitVerificationDocument,
  getMyVerificationStatus,
  adminListVerificationRequests,
  adminGetVerificationRequest,
  adminReviewVerificationRequest,
};
