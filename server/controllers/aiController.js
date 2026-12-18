// server/controllers/aiController.js
const {
  Gig,
  StudentProfile,
  PortfolioItem,
  Availability,
} = require("../models");
const { asyncHandler, AppError } = require("../middleware/errorHandler");
const { sendSuccess } = require("../utils/apiResponse");
const {
  isGeminiConfigured,
  getGeminiModelName,
  generateJSON,
  generateText,
} = require("../services/aiService");
const { syncExamModeExpiry } = require("./availabilityController");

const VALID_CATEGORIES = [
  "Design",
  "Coding",
  "Writing",
  "Editing",
  "Data Entry",
  "Tutoring",
  "Marketing",
];
const VALID_LEVELS = ["beginner", "intermediate", "advanced"];

// @desc    Check Gemini AI configuration status (safe public/auth metadata only)
// @route   GET /api/ai/status
// @access  Private
const getAIStatus = asyncHandler(async (_req, res) => {
  return sendSuccess(
    res,
    {
      configured: isGeminiConfigured(),
      model: getGeminiModelName(),
    },
    "AI status fetched"
  );
});

// @desc    Student: AI-powered personalized gig recommendations
// @route   GET /api/ai/recommendations
// @access  Private (Student)
const getGigRecommendations = asyncHandler(async (req, res) => {
  const now = new Date();
  const [profile, rawAvailability, portfolioItems, openGigs] = await Promise.all([
    StudentProfile.findOne({ user: req.user._id }).select(
      "department year bio experience skills interests preferredCategories weeklyAvailabilityHours availability"
    ),
    Availability.findOne({ student: req.user._id }),
    PortfolioItem.find({ student: req.user._id })
      .select("title category technologies skills")
      .limit(10),
    Gig.find({ status: "open", deadline: { $gte: now } })
      .populate("client", "name")
      .sort({ createdAt: -1 })
      .limit(20),
  ]);

  const availability = rawAvailability
    ? await syncExamModeExpiry(rawAvailability, req.user._id)
    : null;

  if (availability?.examMode?.enabled && availability.examMode.pauseRecommendations) {
    return sendSuccess(
      res,
      { recommendations: [], examModePaused: true, isAIGenerated: false },
      "Gig recommendations are paused while Exam Mode is active."
    );
  }

  const eligibleGigs = openGigs.filter(
    (g) => (g.hiredCount || 0) < (g.studentsRequired || 1)
  );

  if (eligibleGigs.length === 0) {
    return sendSuccess(
      res,
      { recommendations: [], isAIGenerated: false },
      "No open gigs available right now."
    );
  }

  const studentSummary = {
    department: profile?.department || "General",
    year: profile?.year || "Undergraduate",
    skills: (profile?.skills || []).map((s) => `${s.name} (${s.level})`),
    interests: profile?.interests || [],
    preferredCategories: profile?.preferredCategories || [],
    experience: profile?.experience || "",
    weeklyHours:
      availability?.weeklyWorkloadLimit ?? profile?.weeklyAvailabilityHours ?? 10,
    portfolioCategories: portfolioItems.map((p) => p.category),
    portfolioSkills: portfolioItems.flatMap((p) =>
      p.technologies?.length ? p.technologies : p.skills || []
    ),
  };

  const gigsPayload = eligibleGigs.map((g) => ({
    id: String(g._id),
    title: g.title,
    category: g.category,
    skillTags: g.skillTags || [],
    budgetMin: g.budget?.min,
    budgetMax: g.budget?.max,
    estimatedWorkload: g.estimatedWorkload,
    experienceLevel: g.experienceLevel,
    isBeginnerFriendly: g.isBeginnerFriendly,
  }));

  const prompt = `You are CampusGig's student gig matching assistant.
Given this student profile:
${JSON.stringify(studentSummary)}

And these currently open gigs:
${JSON.stringify(gigsPayload)}

Rank up to 6 best matching gigs for this student. Return strict JSON:
{
  "recommendations": [
    {
      "gigId": "<exact gig id>",
      "matchScore": <integer 0-100>,
      "explanation": "<1-2 sentence explanation of why it fits>",
      "missingSkills": ["<skill>"],
      "beginnerFriendlyNote": "<short note if suitable for beginners or empty string>"
    }
  ]
}`;

  const aiResult = await generateJSON(prompt, { temperature: 0.3 });
  const gigMap = new Map(eligibleGigs.map((g) => [String(g._id), g]));
  const rawList = Array.isArray(aiResult?.recommendations)
    ? aiResult.recommendations
    : [];

  const recommendations = rawList
    .filter((rec) => gigMap.has(String(rec.gigId)))
    .map((rec) => ({
      gig: gigMap.get(String(rec.gigId)),
      matchScore: Math.min(100, Math.max(0, Math.round(Number(rec.matchScore) || 0))),
      explanation: String(rec.explanation || "Matches your profile and skills."),
      missingSkills: Array.isArray(rec.missingSkills)
        ? rec.missingSkills.map(String)
        : [],
      beginnerFriendlyNote: String(rec.beginnerFriendlyNote || ""),
    }))
    .sort((a, b) => b.matchScore - a.matchScore);

  return sendSuccess(
    res,
    { recommendations, isAIGenerated: true },
    "AI gig recommendations generated"
  );
});

// @desc    AI Smart Pricing Assistant (returns estimate only, never mutates DB)
// @route   POST /api/ai/pricing
// @access  Private (Student or Client)
const suggestPricing = asyncHandler(async (req, res) => {
  const {
    category = "Coding",
    description,
    skills = [],
    complexity = "medium",
    estimatedHours = 4,
    experienceLevel = "beginner",
  } = req.body;

  const historicalGigs = await Gig.find({ category })
    .select("budget experienceLevel")
    .sort({ createdAt: -1 })
    .limit(15);

  const avgMin =
    historicalGigs.length > 0
      ? Math.round(
          historicalGigs.reduce((s, g) => s + (g.budget?.min || 0), 0) /
            historicalGigs.length
        )
      : null;
  const avgMax =
    historicalGigs.length > 0
      ? Math.round(
          historicalGigs.reduce((s, g) => s + (g.budget?.max || 0), 0) /
            historicalGigs.length
        )
      : null;

  const prompt = `You are a freelance pricing advisor for Indian college students on CampusGig.
Task details:
- Category: ${category}
- Description: ${description}
- Required skills: ${Array.isArray(skills) ? skills.join(", ") : skills}
- Complexity: ${complexity}
- Estimated time: ${estimatedHours} hours
- Student experience level: ${experienceLevel}
- CampusGig historical category average (INR): ${
    avgMin !== null ? `₹${avgMin} - ₹${avgMax} across ${historicalGigs.length} gigs` : "No historical gigs yet"
  }

Provide a realistic student-friendly pricing range in Indian Rupees (INR). Return strict JSON:
{
  "minPrice": <integer in INR>,
  "recommendedPrice": <integer in INR>,
  "maxPrice": <integer in INR>,
  "explanation": "<clear 2-3 sentence explanation>",
  "factors": ["<factor 1>", "<factor 2>", "<factor 3>"]
}`;

  const aiResult = await generateJSON(prompt, { temperature: 0.3 });

  const minPrice = Math.max(50, Math.round(Number(aiResult?.minPrice) || 300));
  const maxPrice = Math.max(minPrice, Math.round(Number(aiResult?.maxPrice) || minPrice * 2));
  const recommendedPrice = Math.min(
    maxPrice,
    Math.max(minPrice, Math.round(Number(aiResult?.recommendedPrice) || Math.round((minPrice + maxPrice) / 2)))
  );

  return sendSuccess(
    res,
    {
      minPrice,
      recommendedPrice,
      maxPrice,
      currency: "INR",
      explanation: String(aiResult?.explanation || ""),
      factors: Array.isArray(aiResult?.factors) ? aiResult.factors.map(String) : [],
      isEstimate: true,
      disclaimer:
        "AI pricing is an illustrative estimate only, not a guaranteed market rate, and does not alter any contract or gig budget.",
    },
    "AI pricing estimate generated"
  );
});

// @desc    AI Scam & Fraud Detection for a gig or listing text
// @route   POST /api/ai/scam-check
// @access  Private
const checkGigScam = asyncHandler(async (req, res) => {
  const { gigId, title, description, requirements, budget } = req.body;

  let targetTitle = title || "";
  let targetDescription = description || "";
  let targetBudget = budget || "";

  if (gigId) {
    const gig = await Gig.findById(gigId).select("title description budget category");
    if (!gig) {
      throw new AppError("Gig not found", 404);
    }
    targetTitle = gig.title;
    targetDescription = gig.description;
    targetBudget = `₹${gig.budget?.min} - ₹${gig.budget?.max}`;
  }

  if (!targetDescription || targetDescription.trim().length < 10) {
    throw new AppError("Provide a gigId or at least 10 characters of description to analyze.", 400);
  }

  const prompt = `You are a trust & safety analyst for CampusGig, a student freelance platform in India.
Analyze this gig listing for scam or fraud indicators (such as registration/security fees, advance deposits, off-platform Telegram/WhatsApp payment requests, unrealistic pay promises, requests for Aadhaar/PAN/bank OTPs, suspicious links, or misleading descriptions):

Title: ${targetTitle}
Budget: ${targetBudget}
Description: ${targetDescription}
Additional Requirements: ${requirements || "None"}

Return strict JSON:
{
  "riskScore": <integer 0-100>,
  "riskLevel": "<Low | Medium | High>",
  "indicators": ["<specific indicator found or 'No major red flags detected'>"],
  "recommendations": ["<actionable safety tip for student>"]
}`;

  const aiResult = await generateJSON(prompt, { temperature: 0.2 });
  const riskScore = Math.min(100, Math.max(0, Math.round(Number(aiResult?.riskScore) || 0)));
  const rawLevel = String(aiResult?.riskLevel || "Low");
  const riskLevel = ["Low", "Medium", "High"].includes(rawLevel)
    ? rawLevel
    : riskScore >= 70
    ? "High"
    : riskScore >= 35
    ? "Medium"
    : "Low";

  // Flag High-risk listings for human admin moderation (never auto-suspend users)
  if (gigId && riskLevel === "High") {
    await Gig.findByIdAndUpdate(gigId, {
      $set: {
        aiFlagged: true,
        aiRiskScore: riskScore,
        aiRiskLevel: riskLevel,
      },
    });
  }

  return sendSuccess(
    res,
    {
      gigId: gigId || null,
      riskScore,
      riskLevel,
      indicators: Array.isArray(aiResult?.indicators)
        ? aiResult.indicators.map(String)
        : [],
      recommendations: Array.isArray(aiResult?.recommendations)
        ? aiResult.recommendations.map(String)
        : [],
      isAIGenerated: true,
      disclaimer:
        "AI scam detection assists platform safety and moderation. It does not automatically declare any user a scammer or suspend accounts.",
    },
    "AI safety analysis completed"
  );
});

// @desc    Client: AI Gig Description & Requirements Generator
// @route   POST /api/ai/gig-description
// @access  Private (Client)
const generateGigDescription = asyncHandler(async (req, res) => {
  const { idea, category, experienceLevel } = req.body;

  const prompt = `You are helping a client post a clear, student-friendly freelance gig on CampusGig (India).
Client's rough task idea: "${idea}"
Preferred category (optional): ${category || "Any"}
Preferred level (optional): ${experienceLevel || "Any"}

Generate a structured, professional gig draft (the client will review and edit before publishing).
Allowed categories: ${VALID_CATEGORIES.join(", ")}
Allowed experienceLevel: ${VALID_LEVELS.join(", ")}

Return strict JSON:
{
  "title": "<concise clear gig title, 10-100 chars>",
  "description": "<detailed, friendly project description with scope and expectations, 80-600 words>",
  "category": "<one of the allowed categories>",
  "experienceLevel": "<beginner | intermediate | advanced>",
  "skillTags": ["<skill 1>", "<skill 2>", "<skill 3>"],
  "deliverables": ["<deliverable 1>", "<deliverable 2>"],
  "estimatedWorkload": "<e.g. 5-8 hours>",
  "suggestedBudgetMin": <integer in INR>,
  "suggestedBudgetMax": <integer in INR>
}`;

  const aiResult = await generateJSON(prompt, { temperature: 0.5 });

  const resolvedCategory = VALID_CATEGORIES.includes(aiResult?.category)
    ? aiResult.category
    : VALID_CATEGORIES.includes(category)
    ? category
    : "Coding";

  const resolvedLevel = VALID_LEVELS.includes(aiResult?.experienceLevel)
    ? aiResult.experienceLevel
    : VALID_LEVELS.includes(experienceLevel)
    ? experienceLevel
    : "beginner";

  return sendSuccess(
    res,
    {
      title: String(aiResult?.title || "").slice(0, 160),
      description: String(aiResult?.description || ""),
      category: resolvedCategory,
      experienceLevel: resolvedLevel,
      skillTags: Array.isArray(aiResult?.skillTags)
        ? aiResult.skillTags.map(String).slice(0, 8)
        : [],
      deliverables: Array.isArray(aiResult?.deliverables)
        ? aiResult.deliverables.map(String)
        : [],
      estimatedWorkload: String(aiResult?.estimatedWorkload || "4-6 hours"),
      suggestedBudgetMin: Math.max(100, Math.round(Number(aiResult?.suggestedBudgetMin) || 500)),
      suggestedBudgetMax: Math.max(200, Math.round(Number(aiResult?.suggestedBudgetMax) || 1500)),
      isAIGenerated: true,
      autoPublished: false,
    },
    "AI gig draft generated for review"
  );
});

// @desc    Student: AI Proposal & Cover Message Assistant
// @route   POST /api/ai/proposal
// @access  Private (Student)
const generateProposal = asyncHandler(async (req, res) => {
  const { gigId, gigTitle, gigDescription, requiredSkills } = req.body;

  let targetGig = {
    title: gigTitle || "",
    description: gigDescription || "",
    skillTags: Array.isArray(requiredSkills) ? requiredSkills : [],
    budget: null,
  };

  if (gigId) {
    const gig = await Gig.findById(gigId).select(
      "title description skillTags budget estimatedWorkload"
    );
    if (!gig) {
      throw new AppError("Gig not found", 404);
    }
    targetGig = {
      title: gig.title,
      description: gig.description,
      skillTags: gig.skillTags || [],
      budget: gig.budget,
    };
  }

  if (!targetGig.title || !targetGig.description) {
    throw new AppError("Provide a valid gigId or gig title and description.", 400);
  }

  const [profile, portfolioItems] = await Promise.all([
    StudentProfile.findOne({ user: req.user._id }).select(
      "collegeName department year bio experience skills"
    ),
    PortfolioItem.find({ student: req.user._id })
      .select("title category technologies skills liveUrl githubUrl")
      .limit(8),
  ]);

  const studentFacts = {
    name: req.user.name,
    college: profile?.collegeName || "",
    department: profile?.department || "",
    year: profile?.year || "",
    bio: profile?.bio || "",
    experience: profile?.experience || "",
    skills: (profile?.skills || []).map((s) => `${s.name} (${s.level})`),
    portfolioProjects: portfolioItems.map((p) => ({
      title: p.title,
      category: p.category,
      technologies: p.technologies?.length ? p.technologies : p.skills || [],
      url: p.liveUrl || p.githubUrl || "",
    })),
  };

  const prompt = `You are writing a freelance gig proposal on behalf of a student on CampusGig.
CRITICAL RULE: Use ONLY the skills, experience, and portfolio projects present in the Student Profile below. NEVER fabricate certifications, past jobs, or projects not listed.

Student Profile:
${JSON.stringify(studentFacts)}

Target Gig:
${JSON.stringify(targetGig)}

Return strict JSON:
{
  "proposal": "<personalized, concise, professional cover message ready for the student to edit>",
  "highlightedProjects": ["<title of matching portfolio project from profile if any>"],
  "suitabilityTips": ["<tip 1>", "<tip 2>"]
}`;

  const aiResult = await generateJSON(prompt, { temperature: 0.5 });

  return sendSuccess(
    res,
    {
      proposal: String(aiResult?.proposal || ""),
      highlightedProjects: Array.isArray(aiResult?.highlightedProjects)
        ? aiResult.highlightedProjects.map(String)
        : [],
      suitabilityTips: Array.isArray(aiResult?.suitabilityTips)
        ? aiResult.suitabilityTips.map(String)
        : [],
      isAIGenerated: true,
    },
    "AI proposal draft generated"
  );
});

// @desc    Student: AI Career & Skill Improvement Roadmap
// @route   GET /api/ai/skill-roadmap
// @access  Private (Student)
const getSkillRoadmap = asyncHandler(async (req, res) => {
  const [profile, openGigs] = await Promise.all([
    StudentProfile.findOne({ user: req.user._id }).select(
      "department year skills interests preferredCategories experience"
    ),
    Gig.find({ status: "open" }).select("category skillTags").limit(30),
  ]);

  const demandCounts = new Map();
  for (const g of openGigs) {
    for (const tag of g.skillTags || []) {
      demandCounts.set(tag, (demandCounts.get(tag) || 0) + 1);
    }
  }
  const trendingSkills = Array.from(demandCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([skill, count]) => ({ skill, count }));

  const prompt = `You are a career & skill mentor for Indian college students freelancing on CampusGig.
Student profile:
- Department: ${profile?.department || "General"}
- Year: ${profile?.year || "Undergraduate"}
- Current skills: ${(profile?.skills || []).map((s) => `${s.name} (${s.level})`).join(", ") || "None listed yet"}
- Interests: ${(profile?.interests || []).join(", ") || "Not specified"}
- Preferred categories: ${(profile?.preferredCategories || []).join(", ") || "General"}

Trending skills requested in open CampusGig gigs:
${JSON.stringify(trendingSkills)}

Return strict JSON:
{
  "currentStrengths": ["<strength>"],
  "skillsToImprove": ["<in-demand skill to learn or level up>"],
  "learningTopics": ["<beginner-friendly topic>"],
  "roadmapSteps": [
    { "step": 1, "title": "<step title>", "action": "<practical 1-sentence action>" }
  ],
  "suggestedPortfolioProjects": ["<project idea demonstrating new skills>"]
}`;

  const aiResult = await generateJSON(prompt, { temperature: 0.5 });

  return sendSuccess(
    res,
    {
      trendingSkills,
      currentStrengths: Array.isArray(aiResult?.currentStrengths)
        ? aiResult.currentStrengths.map(String)
        : [],
      skillsToImprove: Array.isArray(aiResult?.skillsToImprove)
        ? aiResult.skillsToImprove.map(String)
        : [],
      learningTopics: Array.isArray(aiResult?.learningTopics)
        ? aiResult.learningTopics.map(String)
        : [],
      roadmapSteps: Array.isArray(aiResult?.roadmapSteps)
        ? aiResult.roadmapSteps
        : [],
      suggestedPortfolioProjects: Array.isArray(aiResult?.suggestedPortfolioProjects)
        ? aiResult.suggestedPortfolioProjects.map(String)
        : [],
      isAIGenerated: true,
    },
    "AI skill roadmap generated"
  );
});

// @desc    Interactive CampusGig AI Assistant (Role-based: Student or Client)
// @route   POST /api/ai/assistant
// @access  Private (Student or Client)
const chatAssistant = asyncHandler(async (req, res) => {
  const { message, history = [] } = req.body;
  const role = req.user.role;

  let roleContext = "";
  if (role === "student") {
    const profile = await StudentProfile.findOne({ user: req.user._id }).select(
      "department year skills preferredCategories verificationStatus"
    );
    roleContext = `You are speaking with a CampusGig STUDENT (${req.user.name}, ${profile?.department || "Student"}, ${profile?.year || ""}, verification: ${profile?.verificationStatus || "unverified"}, skills: ${(profile?.skills || []).map((s) => s.name).join(", ") || "none listed"}). Help them with finding gigs, improving their profile, writing proposals, pricing in INR, building portfolios, and spotting scams.`;
  } else {
    roleContext = `You are speaking with a CampusGig CLIENT (${req.user.name}). Help them write clear gig descriptions, choose realistic student skill requirements, estimate fair INR budgets, and manage student projects smoothly.`;
  }

  const recentTurns = Array.isArray(history)
    ? history
        .slice(-6)
        .map((h) => `${h.role === "assistant" ? "Assistant" : "User"}: ${String(h.text || "").slice(0, 500)}`)
        .join("\n")
    : "";

  const prompt = `${roleContext}
Keep responses concise, practical, honest, and focused on CampusGig. Never access or invent private data about other users.

${recentTurns ? `Recent conversation:\n${recentTurns}\n` : ""}User question: ${message}`;

  const reply = await generateText(prompt, {
    systemInstruction:
      "You are CampusGig AI, a helpful assistant for an Indian college student freelance marketplace.",
    temperature: 0.6,
  });

  return sendSuccess(
    res,
    {
      reply,
      role,
      isAIGenerated: true,
    },
    "AI assistant response generated"
  );
});

module.exports = {
  getAIStatus,
  getGigRecommendations,
  suggestPricing,
  checkGigScam,
  generateGigDescription,
  generateProposal,
  getSkillRoadmap,
  chatAssistant,
};
