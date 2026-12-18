// server/tests/phase10.test.js
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_campusgig_phase10_32chars_min";

const assert = require("assert");
const { EventEmitter } = require("events");
const mongoose = require("mongoose");

const {
  User,
  StudentProfile,
  VerificationRequest,
  Gig,
  GigApplication,
  Contract,
  Payment,
  Report,
  Availability,
  AdminAuditLog,
  PlatformAnnouncement,
  PlatformSettings,
  Notification,
} = require("../models");
const { signAccessToken } = require("../services/authService");

const users = new Map();
const studentProfiles = new Map();
const gigs = new Map();
const contracts = new Map();
const payments = new Map();
const reports = new Map();
const availabilities = new Map();
const auditLogs = [];
const announcements = new Map();
const notifications = [];
let globalSettings = {
  _id: new mongoose.Types.ObjectId(),
  key: "global",
  commissionPercent: 10,
  gigCategories: ["Design", "Coding"],
  maxImageUploadMb: 5,
  allowedFileTypes: ["image/png", "application/pdf"],
  maintenanceMode: false,
  maintenanceAnnouncement: "",
  registrationEnabled: true,
  history: [],
  async save() {
    return this;
  },
};

const studentId = new mongoose.Types.ObjectId();
const clientId = new mongoose.Types.ObjectId();
const adminId = new mongoose.Types.ObjectId();

for (const [id, name, role] of [
  [studentId, "Riya Student", "student"],
  [clientId, "Arjun Client", "client"],
  [adminId, "Super Admin", "admin"],
]) {
  users.set(String(id), {
    _id: id,
    name,
    email: `${name.toLowerCase().replace(/\s+/g, "")}@demo.in`,
    role,
    accountStatus: "active",
    isActive: true,
    tokenVersion: 0,
    suspensionReason: "",
    createdAt: new Date("2026-03-01T10:00:00Z"),
    async save() {
      users.set(String(this._id), this);
      return this;
    },
  });
}

studentProfiles.set(String(studentId), {
  user: studentId,
  verificationStatus: "verified",
  availability: "available",
});

const gig1Id = new mongoose.Types.ObjectId();
gigs.set(String(gig1Id), {
  _id: gig1Id,
  title: "Suspicious High-Pay Gig",
  description: "Pay fee first on Telegram",
  category: "Coding",
  budget: { min: 500, max: 1000 },
  status: "open",
  aiFlagged: true,
  aiRiskScore: 90,
  aiRiskLevel: "High",
  client: clientId,
  createdAt: new Date("2026-04-01T10:00:00Z"),
  async save() {
    gigs.set(String(this._id), this);
    return this;
  },
});

const contract1Id = new mongoose.Types.ObjectId();
contracts.set(String(contract1Id), {
  _id: contract1Id,
  gig: gig1Id,
  student: studentId,
  client: clientId,
  agreedPrice: 1000,
  status: "in_progress",
  createdAt: new Date("2026-04-05T10:00:00Z"),
});

const payment1Id = new mongoose.Types.ObjectId();
payments.set(String(payment1Id), {
  _id: payment1Id,
  contract: contract1Id,
  client: clientId,
  student: studentId,
  amount: 1000,
  platformCommission: 100,
  paymentStatus: "paid",
  paymentProvider: "mock",
  isSimulated: true,
  paidAt: new Date("2026-04-06T10:00:00Z"),
  createdAt: new Date("2026-04-06T10:00:00Z"),
});

function q(val) {
  return {
    select() { return q(val); },
    populate() { return q(val); },
    sort() { return q(val); },
    skip() { return q(val); },
    limit() { return q(val); },
    then(res, rej) { return Promise.resolve(val).then(res, rej); },
  };
}

User.findById = (id) => q(users.get(String(id)) || null);
User.find = (query = {}) => {
  const list = Array.from(users.values()).filter((u) => {
    if (query.role && typeof query.role === "string" && u.role !== query.role) return false;
    if (query.role?.$in && !query.role.$in.includes(u.role)) return false;
    if (query.accountStatus && u.accountStatus !== query.accountStatus) return false;
    if (query.$or) {
      const rx = query.$or[0]?.name;
      if (rx && !rx.test(u.name) && !rx.test(u.email)) return false;
    }
    return true;
  });
  return q(list);
};
User.countDocuments = async () => users.size;

StudentProfile.countDocuments = async () => 1;
StudentProfile.findOneAndUpdate = async (query, upd) => {
  const sp = studentProfiles.get(String(query.user));
  if (sp && upd.$set) Object.assign(sp, upd.$set);
  return sp;
};

VerificationRequest.find = () => q([]);
GigApplication.countDocuments = async () => 0;
Contract.find = () => q(Array.from(contracts.values()));
Contract.countDocuments = async () => 1;
Payment.find = () => q(Array.from(payments.values()));

Gig.find = (query = {}) => {
  const list = Array.from(gigs.values()).filter((g) => {
    if (query.aiFlagged && !g.aiFlagged) return false;
    if (query.status && g.status !== query.status) return false;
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
Report.find = () => q(Array.from(reports.values()));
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
Report.distinct = async () => [gig1Id];

Availability.findOne = (query) => q(availabilities.get(String(query.student)) || null);
Availability.create = async (data) => {
  const doc = {
    _id: new mongoose.Types.ObjectId(),
    ...data,
    async save() {
      availabilities.set(String(this.student), this);
      return this;
    },
    toObject() {
      return { ...this };
    },
  };
  availabilities.set(String(data.student), doc);
  return doc;
};
Availability.findOneAndUpdate = async (query, upd) => {
  const existing = availabilities.get(String(query.student)) || {
    _id: new mongoose.Types.ObjectId(),
    student: query.student,
    async save() {
      availabilities.set(String(this.student), this);
      return this;
    },
    toObject() {
      return { ...this };
    },
  };
  if (upd.$set) Object.assign(existing, upd.$set);
  availabilities.set(String(query.student), existing);
  return existing;
};

AdminAuditLog.create = async (data) => {
  const doc = { _id: new mongoose.Types.ObjectId(), ...data, createdAt: new Date() };
  auditLogs.push(doc);
  return doc;
};
AdminAuditLog.find = () => q([...auditLogs].reverse());
AdminAuditLog.countDocuments = async () => auditLogs.length;

PlatformSettings.findOne = () => q(globalSettings);
PlatformSettings.create = async () => globalSettings;

PlatformAnnouncement.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = {
    _id: id,
    ...data,
    createdAt: new Date(),
    async save() {
      announcements.set(String(this._id), this);
      return this;
    },
  };
  announcements.set(String(id), doc);
  return doc;
};
PlatformAnnouncement.find = (query = {}) => {
  const list = Array.from(announcements.values()).filter((a) => {
    if (query.isActive !== undefined && a.isActive !== query.isActive) return false;
    if (query.targetAudience?.$in && !query.targetAudience.$in.includes(a.targetAudience)) {
      return false;
    }
    return true;
  });
  return q(list);
};
PlatformAnnouncement.findById = (id) => q(announcements.get(String(id)) || null);

Notification.create = async (d) => { notifications.push(d); return d; };
Notification.insertMany = async (arr) => { notifications.push(...arr); return arr; };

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
    const parsedUrl = new URL(url, "http://127.0.0.1");
    req.query = Object.fromEntries(parsedUrl.searchParams.entries());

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

  // 2. Non-admin users blocked from admin endpoints
  let res = await request("GET", "/api/admin/dashboard", null, {
    Authorization: `Bearer ${studentToken}`,
  });
  assert.strictEqual(res.status, 403);

  res = await request("GET", "/api/admin/settings", null, {
    Authorization: `Bearer ${clientToken}`,
  });
  assert.strictEqual(res.status, 403);

  // 1. Admin dashboard metrics from real DB records
  res = await request("GET", "/api/admin/dashboard", null, {
    Authorization: `Bearer ${adminToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.metrics.totalStudents, 1);
  assert.strictEqual(res.data.data.metrics.totalClients, 1);
  assert.strictEqual(res.data.data.metrics.aiFlaggedGigs, 1);
  assert.strictEqual(res.data.data.metrics.platformCommission, 100);

  // 3. Admin searches & suspends/reactivates user
  res = await request("GET", "/api/admin/users?search=Riya", null, {
    Authorization: `Bearer ${adminToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.users.length, 1);

  res = await request(
    "PATCH",
    `/api/admin/users/${clientId}/status`,
    { accountStatus: "suspended", reason: "Policy violation check" },
    { Authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(users.get(String(clientId)).accountStatus, "suspended");

  res = await request(
    "PATCH",
    `/api/admin/users/${clientId}/status`,
    { accountStatus: "active" },
    { Authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(users.get(String(clientId)).accountStatus, "active");

  // 6 & 7. Admin views AI-flagged gigs & moderates gig
  res = await request("GET", "/api/admin/gigs?aiFlaggedOnly=true", null, {
    Authorization: `Bearer ${adminToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.length, 1);

  res = await request(
    "PATCH",
    `/api/admin/gigs/${gig1Id}/moderate`,
    { action: "suspend", reason: "Upfront fee policy violation" },
    { Authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(gigs.get(String(gig1Id)).status, "flagged");

  // 8 & 9. Report submission & resolution notifies reporter
  res = await request(
    "POST",
    "/api/reports",
    {
      targetType: "gig",
      reportedGig: String(gig1Id),
      category: "suspicious_gig",
      priority: "high",
      reason: "Requests advance fee",
    },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 201);
  const reportId = res.data.data._id;

  res = await request(
    "PATCH",
    `/api/reports/${reportId}`,
    { status: "resolved", resolutionNotes: "Gig suspended." },
    { Authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert(notifications.some((n) => String(n.user) === String(studentId) && n.title.includes("Resolved")));

  // 10, 11 & 12. Exam Mode enable, auto-expiry, and existing contracts unaffected
  const futureStart = new Date(Date.now() - 3600000).toISOString();
  const futureEnd = new Date(Date.now() + 86400000 * 3).toISOString();
  res = await request(
    "PUT",
    "/api/availability/exam-mode",
    {
      enabled: true,
      examTitle: "Semester Finals",
      startDate: futureStart,
      endDate: futureEnd,
      pauseRecommendations: true,
    },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.examMode.enabled, true);
  assert.strictEqual(res.data.data.activeContractsCount, 1);
  assert.strictEqual(contracts.get(String(contract1Id)).status, "in_progress");

  // Simulate expired Exam Mode endDate -> auto-deactivates on GET /api/availability/me
  availabilities.get(String(studentId)).examMode.endDate = new Date(Date.now() - 60000);
  res = await request("GET", "/api/availability/me", null, {
    Authorization: `Bearer ${studentToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.examMode.enabled, false);
  assert.strictEqual(res.data.data.availabilityStatus, "available");

  // 13. Admin announcements targeted to students
  res = await request(
    "POST",
    "/api/admin/announcements",
    {
      title: "Finals Exam Mode Available",
      message: "Protect your study schedule with Exam Mode.",
      category: "feature",
      targetAudience: "students",
    },
    { Authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(res.status, 201);

  res = await request("GET", "/api/admin/announcements/active", null, {
    Authorization: `Bearer ${studentToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.length, 1);

  res = await request("GET", "/api/admin/announcements/active", null, {
    Authorization: `Bearer ${clientToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.length, 0);

  // 14. Financial analytics
  res = await request("GET", "/api/admin/analytics", null, {
    Authorization: `Bearer ${adminToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.summary.totalCommissionCollected, 100);
  assert.strictEqual(res.data.data.summary.mockTestVolume, 1000);
  assert.strictEqual(res.data.data.summary.realRazorpayVolume, 0);

  // 16. Platform settings validation & history
  res = await request(
    "PUT",
    "/api/admin/settings",
    { commissionPercent: 12, maxImageUploadMb: 8 },
    { Authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.commissionPercent, 12);
  assert.strictEqual(res.data.data.history.length, 1);

  // 15. Audit logs recorded all admin actions
  res = await request("GET", "/api/admin/audit-logs", null, {
    Authorization: `Bearer ${adminToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert(res.data.data.logs.length >= 5, "Expected audit logs to capture admin actions");

  console.log("All Phase 10 Admin, Exam Mode & Platform Management tests passed!");
}

runTests().catch((err) => {
  console.error("Phase 10 test failed:", err);
  process.exit(1);
});
