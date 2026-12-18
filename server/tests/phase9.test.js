// server/tests/phase9.test.js
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_campusgig_phase9_32chars_min";
process.env.GEMINI_API_KEY = "test_gemini_key_for_mocked_sdk";

const assert = require("assert");
const { EventEmitter } = require("events");
const mongoose = require("mongoose");
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Stub GoogleGenerativeAI.prototype.getGenerativeModel before requiring server
let nextMockResponse = "";
let nextMockError = null;
GoogleGenerativeAI.prototype.getGenerativeModel = function () {
  return {
    async generateContent() {
      if (nextMockError) throw nextMockError;
      return {
        response: {
          text: () => nextMockResponse,
        },
      };
    },
  };
};

const {
  User,
  StudentProfile,
  PortfolioItem,
  Availability,
  Gig,
  Contract,
  Report,
  Notification,
  AdminAuditLog,
} = require("../models");
const { signAccessToken } = require("../services/authService");

const users = new Map();
const studentProfiles = new Map();
const gigs = new Map();
const contracts = new Map();
const reports = new Map();

const studentId = new mongoose.Types.ObjectId();
const clientId = new mongoose.Types.ObjectId();
const adminId = new mongoose.Types.ObjectId();

for (const [id, name, role] of [
  [studentId, "Kavya Student", "student"],
  [clientId, "Vikram Client", "client"],
  [adminId, "Admin Reviewer", "admin"],
]) {
  users.set(String(id), {
    _id: id,
    name,
    email: `${name.toLowerCase().replace(/\s+/g, "")}@demo.in`,
    role,
    accountStatus: "active",
    isActive: true,
    tokenVersion: 0,
  });
}

studentProfiles.set(String(studentId), {
  user: studentId,
  department: "Computer Science",
  year: "3rd Year",
  verificationStatus: "verified",
  skills: [{ name: "React", level: "intermediate" }],
  interests: ["Web Development"],
  preferredCategories: ["Coding"],
  weeklyAvailabilityHours: 12,
});

const openGigId = new mongoose.Types.ObjectId();
gigs.set(String(openGigId), {
  _id: openGigId,
  title: "Build Club Event Landing Page",
  description: "Need a responsive React landing page for our annual college fest.",
  category: "Coding",
  skillTags: ["React", "Tailwind CSS"],
  budget: { min: 1000, max: 2000 },
  deadline: new Date(Date.now() + 7 * 86400000),
  estimatedWorkload: "5-6 hours",
  experienceLevel: "beginner",
  isBeginnerFriendly: true,
  studentsRequired: 1,
  hiredCount: 0,
  status: "open",
  client: clientId,
});

const closedGigId = new mongoose.Types.ObjectId();
gigs.set(String(closedGigId), {
  _id: closedGigId,
  title: "Closed Old Gig",
  description: "Already closed gig should not be recommended.",
  category: "Coding",
  skillTags: ["React"],
  budget: { min: 500, max: 800 },
  deadline: new Date(Date.now() + 7 * 86400000),
  status: "closed",
  client: clientId,
});

const contractId = new mongoose.Types.ObjectId();
contracts.set(String(contractId), {
  _id: contractId,
  agreedPrice: 1200,
  status: "active",
});

function q(val) {
  return {
    select() { return q(val); },
    populate() { return q(val); },
    sort() { return q(val); },
    limit() { return q(val); },
    then(res, rej) { return Promise.resolve(val).then(res, rej); },
  };
}

User.findById = (id) => q(users.get(String(id)) || null);
User.find = () => q(Array.from(users.values()));
StudentProfile.findOne = (query) => q(studentProfiles.get(String(query.user)) || null);
Availability.findOne = () => q({ weeklyWorkloadLimit: 12, acceptingNewGigs: true });
PortfolioItem.find = () =>
  q([{ title: "Fest Microsite", category: "Coding", technologies: ["React"] }]);

Gig.find = (query = {}) => {
  const list = Array.from(gigs.values()).filter((g) => {
    if (query.status && g.status !== query.status) return false;
    if (query.deadline?.$gte && g.deadline < query.deadline.$gte) return false;
    if (query.category && g.category !== query.category) return false;
    return true;
  });
  return q(list);
};
Gig.findById = (id) => q(gigs.get(String(id)) || null);

Report.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = { _id: id, ...data, createdAt: new Date() };
  reports.set(String(id), doc);
  return doc;
};
Notification.create = async (d) => d;
AdminAuditLog.create = async (d) => d;
Report.find = (query = {}) => {
  const list = Array.from(reports.values()).filter(
    (r) => !query.status || r.status === query.status
  );
  return q(list);
};
Report.findById = (id) => {
  const r = reports.get(String(id));
  if (!r) return q(null);
  return q({
    ...r,
    async save() {
      reports.set(String(this._id), { ...this });
      return this;
    },
  });
};

const app = require("../server");

function request(method, url, body = null, headers = {}) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    const lowerHeaders = {};
    for (const [k, v] of Object.entries(headers)) {
      lowerHeaders[k.toLowerCase()] = v;
    }
    req.headers = { "content-type": "application/json", ...lowerHeaders };
    req.ip = "127.0.0.1";
    req.connection = { remoteAddress: "127.0.0.1" };
    req.socket = req.connection;
    req.body = body || {};
    req.rawBody = body ? JSON.stringify(body) : "";
    req.query = {};

    const res = new EventEmitter();
    res.statusCode = 200;
    res._headers = {};
    res.setHeader = (k, v) => { res._headers[k.toLowerCase()] = v; };
    res.getHeader = (k) => res._headers[k.toLowerCase()];
    res.removeHeader = (k) => { delete res._headers[k.toLowerCase()]; };
    res.status = (code) => { res.statusCode = code; return res; };
    res.json = (data) => { resolve({ status: res.statusCode, data }); return res; };
    res.send = (data) => { resolve({ status: res.statusCode, data }); return res; };
    res.end = (data) => { resolve({ status: res.statusCode, data }); return res; };

    app(req, res, () => resolve({ status: 404, data: { message: "Unhandled" } }));
  });
}

async function runTests() {
  const studentToken = signAccessToken(users.get(String(studentId)));
  const clientToken = signAccessToken(users.get(String(clientId)));
  const adminToken = signAccessToken(users.get(String(adminId)));

  // 13a. Unauthenticated user rejected (401)
  let res = await request("GET", "/api/ai/recommendations");
  assert.strictEqual(res.status, 401);

  // 13b. Wrong role rejected (403)
  res = await request("GET", "/api/ai/recommendations", null, {
    Authorization: `Bearer ${clientToken}`,
  });
  assert.strictEqual(res.status, 403);

  // 1 & 2. Student receives personalized gig recommendations (closed gig ignored)
  nextMockResponse = JSON.stringify({
    recommendations: [
      {
        gigId: String(openGigId),
        matchScore: 92,
        explanation: "Matches your React skills and beginner-friendly preference.",
        missingSkills: ["Tailwind CSS"],
        beginnerFriendlyNote: "Great starter web project.",
      },
      {
        gigId: String(closedGigId),
        matchScore: 80,
        explanation: "Closed gig should be filtered out.",
        missingSkills: [],
      },
    ],
  });
  res = await request("GET", "/api/ai/recommendations", null, {
    Authorization: `Bearer ${studentToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.recommendations.length, 1);
  assert.strictEqual(res.data.data.recommendations[0].matchScore, 92);

  // 3 & 4. Smart pricing estimate does not mutate contracts
  nextMockResponse = JSON.stringify({
    minPrice: 400,
    recommendedPrice: 700,
    maxPrice: 1100,
    explanation: "Based on 3 hours of beginner design effort.",
    factors: ["Experience level", "Estimated hours"],
  });
  res = await request(
    "POST",
    "/api/ai/pricing",
    {
      category: "Design",
      description: "Design 3 social media posters for a college fest.",
      skills: ["Canva"],
      complexity: "low",
      estimatedHours: 3,
      experienceLevel: "beginner",
    },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.recommendedPrice, 700);
  assert.strictEqual(res.data.data.isEstimate, true);
  assert.strictEqual(contracts.get(String(contractId)).agreedPrice, 1200);

  // 5 & 6. Scam check flags suspicious gig & report reaches admin workflow
  nextMockResponse = JSON.stringify({
    riskScore: 88,
    riskLevel: "High",
    indicators: ["Requests ₹500 registration deposit via Telegram"],
    recommendations: ["Do not pay upfront fees or share OTPs."],
  });
  res = await request(
    "POST",
    "/api/ai/scam-check",
    {
      title: "Easy Data Entry ₹50,000/week",
      description: "Pay ₹500 registration fee on Telegram to start immediately.",
    },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.riskLevel, "High");
  assert.strictEqual(res.data.data.riskScore, 88);

  res = await request(
    "POST",
    "/api/reports",
    {
      targetType: "gig",
      reportedGig: String(openGigId),
      reason: "High risk registration fee requested",
      description: "AI flagged upfront fee indicator.",
    },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 201);
  const reportId = res.data.data._id;

  res = await request("GET", "/api/reports/admin", null, {
    Authorization: `Bearer ${adminToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.length, 1);

  res = await request(
    "PATCH",
    `/api/reports/${reportId}`,
    { status: "resolved", resolutionNotes: "Reviewed by admin." },
    { Authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.status, "resolved");

  // 7. Client generates gig description (never auto-published)
  nextMockResponse = JSON.stringify({
    title: "Build Responsive Event Registration Website",
    description: "Create a modern 3-page React website for our college robotics club.",
    category: "Coding",
    experienceLevel: "beginner",
    skillTags: ["React", "Tailwind CSS"],
    deliverables: ["Deployed site", "Source code"],
    estimatedWorkload: "6-8 hours",
    suggestedBudgetMin: 1200,
    suggestedBudgetMax: 2200,
  });
  res = await request(
    "POST",
    "/api/ai/gig-description",
    { idea: "Need a React site for robotics club event registration." },
    { Authorization: `Bearer ${clientToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.autoPublished, false);
  assert.strictEqual(res.data.data.category, "Coding");

  // 8. Student generates personalized proposal
  nextMockResponse = JSON.stringify({
    proposal: "Hi Vikram, I built Fest Microsite using React and would love to help!",
    highlightedProjects: ["Fest Microsite"],
    suitabilityTips: ["Share your live Fest Microsite link"],
  });
  res = await request(
    "POST",
    "/api/ai/proposal",
    { gigId: String(openGigId) },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert(res.data.data.proposal.includes("Fest Microsite"));

  // 9. Skill improvement roadmap
  nextMockResponse = JSON.stringify({
    currentStrengths: ["React"],
    skillsToImprove: ["Tailwind CSS", "TypeScript"],
    learningTopics: ["Responsive Grid Layouts"],
    roadmapSteps: [{ step: 1, title: "Learn Tailwind", action: "Build 1 UI clone" }],
    suggestedPortfolioProjects: ["Campus Club Portal"],
  });
  res = await request("GET", "/api/ai/skill-roadmap", null, {
    Authorization: `Bearer ${studentToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.skillsToImprove.length, 2);

  // 10. Role-based AI assistant
  nextMockResponse = "Focus on highlighting your React projects and keeping bids realistic.";
  res = await request(
    "POST",
    "/api/ai/assistant",
    { message: "How do I win my first coding gig?" },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.role, "student");

  res = await request(
    "POST",
    "/api/ai/assistant",
    { message: "How should I write clear deliverables?" },
    { Authorization: `Bearer ${clientToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.role, "client");

  // 12. Quota error handled gracefully (429)
  nextMockError = Object.assign(new Error("Quota exceeded"), { status: 429 });
  res = await request(
    "POST",
    "/api/ai/assistant",
    { message: "Hello" },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 429);
  nextMockError = null;

  // 11. Missing GEMINI_API_KEY produces clear 503 error
  const savedKey = process.env.GEMINI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  res = await request(
    "POST",
    "/api/ai/assistant",
    { message: "Hello" },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 503);
  assert(res.data.message.includes("GEMINI_API_KEY"));
  process.env.GEMINI_API_KEY = savedKey;

  console.log("All Phase 9 Gemini AI tests passed successfully!");
}

runTests().catch((err) => {
  console.error("Phase 9 test failed:", err);
  process.exit(1);
});
