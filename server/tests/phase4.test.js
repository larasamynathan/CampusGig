// server/tests/phase4.test.js
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_campusgig_phase4_32chars_min";
process.env.CLIENT_URL = "http://localhost:5173";

const assert = require("assert");
const { EventEmitter } = require("events");
const mongoose = require("mongoose");

const {
  User,
  StudentProfile,
  ClientProfile,
  Availability,
  VerificationRequest,
  Badge,
  Notification,
  AdminAuditLog,
} = require("../models");
const emailService = require("../services/emailService");
const cloudinaryService = require("../services/cloudinaryService");
const { signAccessToken } = require("../services/authService");

// In-memory stores
const users = new Map();
const studentProfiles = new Map();
const clientProfiles = new Map();
const availabilities = new Map();
const verificationRequests = new Map();
const badges = new Map();
const notifications = [];
const sentEmails = [];
AdminAuditLog.create = async (d) => d;

emailService.sendVerificationOTP = async (email, name, otp) => {
  sentEmails.push({ email, name, otp });
  return { delivered: true };
};

cloudinaryService.uploadAvatar = async (_buffer, userId) => ({
  url: `https://res.cloudinary.com/demo/image/upload/campusgig/avatars/avatar_${userId}.png`,
  publicId: `campusgig/avatars/avatar_${userId}`,
});

cloudinaryService.uploadVerificationDocument = async (_buffer, mimetype, userId) => ({
  url: `https://res.cloudinary.com/demo/image/authenticated/campusgig/verification_docs/verify_${userId}.png`,
  publicId: `campusgig/verification_docs/verify_${userId}`,
  resourceType: mimetype === "application/pdf" ? "raw" : "image",
});

cloudinaryService.getSignedVerificationDocUrl = (publicId) =>
  `https://res.cloudinary.com/demo/signed/${publicId}?sig=test`;

// Create test users
const studentId = new mongoose.Types.ObjectId();
const clientId = new mongoose.Types.ObjectId();
const adminId = new mongoose.Types.ObjectId();

users.set(studentId.toString(), {
  _id: studentId,
  name: "Ananya Verma",
  email: "ananya@demo.in",
  role: "student",
  accountStatus: "active",
  isActive: true,
  tokenVersion: 0,
  avatar: null,
  toJSON() {
    return { _id: this._id, name: this.name, email: this.email, role: this.role, avatar: this.avatar };
  },
});

users.set(clientId.toString(), {
  _id: clientId,
  name: "Meera Nair",
  email: "meera@studio.in",
  role: "client",
  accountStatus: "active",
  isActive: true,
  tokenVersion: 0,
  avatar: null,
  toJSON() {
    return { _id: this._id, name: this.name, email: this.email, role: this.role, avatar: this.avatar };
  },
});

users.set(adminId.toString(), {
  _id: adminId,
  name: "Admin User",
  email: "admin@campusgig.in",
  role: "admin",
  accountStatus: "active",
  isActive: true,
  tokenVersion: 0,
  avatar: null,
  toJSON() {
    return { _id: this._id, name: this.name, email: this.email, role: this.role };
  },
});

// Helper to wrap query-like returns
function q(val) {
  return {
    select() { return q(val); },
    populate() { return q(val); },
    sort() { return q(val); },
    limit() { return Promise.resolve(val); },
    then(res, rej) { return Promise.resolve(val).then(res, rej); },
  };
}

User.findById = (id) => q(users.get(String(id)) || null);
User.findByIdAndUpdate = async (id, upd) => {
  const u = users.get(String(id));
  if (!u) return null;
  Object.assign(u, upd.$set || upd);
  return u;
};

function makeStudentProfileDoc(raw) {
  return {
    ...raw,
    async save() {
      studentProfiles.set(String(this.user), { ...this });
      return this;
    },
  };
}

StudentProfile.findOne = (query) => {
  const p = studentProfiles.get(String(query.user));
  return q(p ? makeStudentProfileDoc(p) : null);
};
StudentProfile.findOneAndUpdate = async (query, upd) => {
  const key = String(query.user);
  const existing = studentProfiles.get(key) || { user: query.user, verificationStatus: "unverified" };
  const merged = { ...existing, ...(upd.$set || {}) };
  studentProfiles.set(key, merged);
  return makeStudentProfileDoc(merged);
};

ClientProfile.findOne = (query) => q(clientProfiles.get(String(query.user)) || null);
ClientProfile.findOneAndUpdate = async (query, upd) => {
  const key = String(query.user);
  const existing = clientProfiles.get(key) || { user: query.user };
  const merged = { ...existing, ...(upd.$set || {}) };
  clientProfiles.set(key, merged);
  return merged;
};

Availability.findOne = (query) => q(availabilities.get(String(query.student)) || null);
Availability.create = async (data) => {
  availabilities.set(String(data.student), data);
  return data;
};
Availability.findOneAndUpdate = async (query, upd) => {
  const key = String(query.student);
  const merged = { ...(availabilities.get(key) || {}), ...(upd.$set || {}), student: query.student };
  availabilities.set(key, merged);
  return merged;
};

function makeVRDoc(raw) {
  return {
    ...raw,
    toObject() {
      return JSON.parse(JSON.stringify(this));
    },
    async save() {
      verificationRequests.set(String(this._id), { ...this });
      return this;
    },
  };
}

VerificationRequest.findOne = (query) => {
  let match = null;
  for (const r of verificationRequests.values()) {
    if (String(r.student) === String(query.student)) {
      if (!query.approvalStatus || r.approvalStatus === query.approvalStatus) {
        match = r;
      }
    }
  }
  return q(match ? makeVRDoc(match) : null);
};
VerificationRequest.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = { _id: id, ...data, createdAt: new Date() };
  verificationRequests.set(id.toString(), doc);
  return makeVRDoc(doc);
};
VerificationRequest.find = (filter = {}) => {
  const list = Array.from(verificationRequests.values())
    .filter((r) => !filter.approvalStatus || r.approvalStatus === filter.approvalStatus)
    .map((r) => ({ ...r, student: users.get(String(r.student)) }));
  return q(list);
};
VerificationRequest.findById = (id) => {
  const r = verificationRequests.get(String(id));
  if (!r) return q(null);
  return q(makeVRDoc({ ...r, student: users.get(String(r.student)) || r.student }));
};

Badge.find = (query) => q(Array.from(badges.values()).filter((b) => String(b.student) === String(query.student)));
Badge.findOneAndUpdate = async (query, upd) => {
  const key = `${query.student}_${query.badgeCode}`;
  badges.set(key, upd.$setOnInsert);
  return upd.$setOnInsert;
};
Notification.create = async (data) => {
  notifications.push(data);
  return data;
};

const app = require("../server");

function request(method, url, body = null, headers = {}, file = null) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = { "content-type": "application/json", ...headers };
    req.ip = "127.0.0.1";
    req.connection = { remoteAddress: "127.0.0.1" };
    req.socket = req.connection;
    req.body = body || {};
    req.query = {};
    if (file) req.file = file;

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
  const studentToken = signAccessToken(users.get(studentId.toString()));
  const clientToken = signAccessToken(users.get(clientId.toString()));
  const adminToken = signAccessToken(users.get(adminId.toString()));

  // 1. Student profile creation & editing
  const stuCreate = await request(
    "PUT",
    "/api/profiles/student",
    {
      name: "Ananya Verma",
      collegeName: "NIT Trichy",
      department: "CSE",
      degree: "B.Tech",
      year: "3rd Year",
      bio: "Full-stack MERN developer and UI/UX designer.",
      skills: [{ name: "React.js", level: "advanced" }],
      interests: ["Web Apps"],
      preferredCategories: ["Coding"],
      weeklyAvailabilityHours: 14,
      portfolioLinks: { github: "https://github.com/ananya" },
    },
    { authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(stuCreate.status, 200);
  assert.ok(stuCreate.data.data.completionPercentage >= 75);
  console.log("✅ PASS: Student profile creation & editing + completion %");

  // 2. Client profile creation & editing
  const cliCreate = await request(
    "PUT",
    "/api/profiles/client",
    {
      name: "Meera Nair",
      companyName: "CraftBox Studio",
      clientType: "startup",
      industry: "Design & D2C",
      description: "Creative studio hiring verified college talent.",
      contactDetails: { email: "hello@craftbox.in", city: "Bengaluru" },
    },
    { authorization: `Bearer ${clientToken}` }
  );
  assert.strictEqual(cliCreate.status, 200);
  assert.strictEqual(cliCreate.data.data.profile.companyName, "CraftBox Studio");
  console.log("✅ PASS: Client profile creation & editing");

  // 3. Invalid profile data
  const badStu = await request(
    "PUT",
    "/api/profiles/student",
    { collegeName: "", department: "CS", year: "InvalidYear" },
    { authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(badStu.status, 400);
  console.log("✅ PASS: Invalid profile data rejected (400)");

  // 4. Unauthorized profile access
  const unauthProf = await request("GET", "/api/profiles/me");
  assert.strictEqual(unauthProf.status, 401);
  const wrongRoleProf = await request(
    "PUT",
    "/api/profiles/student",
    { collegeName: "Test", department: "CS", year: "1st Year" },
    { authorization: `Bearer ${clientToken}` }
  );
  assert.strictEqual(wrongRoleProf.status, 403);
  console.log("✅ PASS: Unauthorized & wrong-role profile access rejected (401/403)");

  // 5. College email domain check & OTP verification
  const badDomain = await request(
    "POST",
    "/api/verification/college-email/send-otp",
    { collegeName: "NIT Trichy", collegeEmail: "ananya@gmail.com" },
    { authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(badDomain.status, 400);

  const sendOtp = await request(
    "POST",
    "/api/verification/college-email/send-otp",
    { collegeName: "NIT Trichy", collegeEmail: "ananya@nitt.edu" },
    { authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(sendOtp.status, 200);
  const otp = sentEmails[sentEmails.length - 1].otp;

  // 6. Incorrect & expired OTP
  const wrongOtp = await request(
    "POST",
    "/api/verification/college-email/verify-otp",
    { otp: "000000" },
    { authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(wrongOtp.status, 400);

  const sp = studentProfiles.get(studentId.toString());
  sp.collegeEmailOTPExpires = new Date(Date.now() - 1000);
  const expOtp = await request(
    "POST",
    "/api/verification/college-email/verify-otp",
    { otp },
    { authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(expOtp.status, 400);

  sp.collegeEmailOTPExpires = new Date(Date.now() + 5 * 60 * 1000);
  const okOtp = await request(
    "POST",
    "/api/verification/college-email/verify-otp",
    { otp },
    { authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(okOtp.status, 200);
  assert.strictEqual(okOtp.data.data.collegeEmailVerified, true);
  console.log("✅ PASS: College email OTP verification (domain check, wrong, expired, valid)");

  // 7. Upload middleware validation (invalid type & oversized file)
  const { Readable } = require("stream");
  const { uploadDocumentMiddleware } = require("../middleware/upload");
  const mw = uploadDocumentMiddleware("document");
  await new Promise((resolve) => {
    const boundary = "----test";
    const payload = Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="document"; filename="malware.exe"\r\nContent-Type: application/x-msdownload\r\n\r\nhello\r\n--${boundary}--\r\n`
    );
    const fakeReq = Readable.from([payload]);
    fakeReq.headers = {
      "content-type": `multipart/form-data; boundary=${boundary}`,
      "content-length": String(payload.length),
    };
    mw(fakeReq, {}, (err) => {
      assert.ok(err && err.statusCode === 400);
      resolve();
    });
  });

  await new Promise((resolve) => {
    const boundary = "----testbig";
    const bigChunk = Buffer.alloc(5 * 1024 * 1024 + 50, "a");
    const head = Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="document"; filename="big.pdf"\r\nContent-Type: application/pdf\r\n\r\n`
    );
    const tail = Buffer.from(`\r\n--${boundary}--\r\n`);
    const payload = Buffer.concat([head, bigChunk, tail]);
    const fakeReq = Readable.from([payload]);
    fakeReq.headers = {
      "content-type": `multipart/form-data; boundary=${boundary}`,
      "content-length": String(payload.length),
    };
    mw(fakeReq, {}, (err) => {
      assert.ok(err && err.statusCode === 400);
      resolve();
    });
  });
  console.log("✅ PASS: Invalid file type and oversized file (>5 MB) rejected (400)");

  // 8. College ID submission + Admin rejection + resubmission + Admin approval
  const { submitVerificationDocument } = require("../controllers/verificationController");
  const submitRes = await new Promise((resolve, reject) => {
    const req = {
      user: users.get(studentId.toString()),
      file: { buffer: Buffer.from("pdf"), mimetype: "application/pdf", originalname: "id.pdf" },
      body: { documentType: "college_id" },
    };
    const res = {
      statusCode: 200,
      status(c) { this.statusCode = c; return this; },
      json(d) { resolve({ status: this.statusCode, data: d }); },
    };
    submitVerificationDocument(req, res, reject);
  });
  assert.strictEqual(submitRes.status, 201);
  assert.strictEqual(submitRes.data.data.request.documentReference.url, undefined);
  const reqId = submitRes.data.data.request._id.toString();

  // Admin reject without reason fails (400)
  const badReject = await request(
    "PATCH",
    `/api/verification/admin/requests/${reqId}`,
    { action: "rejected", reviewNotes: "no" },
    { authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(badReject.status, 400);

  // Admin reject with reason succeeds
  const okReject = await request(
    "PATCH",
    `/api/verification/admin/requests/${reqId}`,
    { action: "rejected", reviewNotes: "ID photo is blurry, please re-upload." },
    { authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(okReject.status, 200);
  assert.strictEqual(okReject.data.data.verificationStatus, "rejected");

  // Student resubmits
  const resubmitRes = await new Promise((resolve, reject) => {
    const req = {
      user: users.get(studentId.toString()),
      file: { buffer: Buffer.from("png"), mimetype: "image/png", originalname: "id_clear.png" },
      body: { documentType: "college_id" },
    };
    const res = {
      statusCode: 200,
      status(c) { this.statusCode = c; return this; },
      json(d) { resolve({ status: this.statusCode, data: d }); },
    };
    submitVerificationDocument(req, res, reject);
  });
  assert.strictEqual(resubmitRes.status, 201);
  const reqId2 = resubmitRes.data.data.request._id.toString();

  // Admin inspects signed URL & approves
  const adminDetail = await request(
    "GET",
    `/api/verification/admin/requests/${reqId2}`,
    null,
    { authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(adminDetail.status, 200);
  assert.ok(adminDetail.data.data.signedDocumentUrl.includes("sig=test"));

  const okApprove = await request(
    "PATCH",
    `/api/verification/admin/requests/${reqId2}`,
    { action: "approved", reviewNotes: "Verified against NIT Trichy ID." },
    { authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(okApprove.status, 200);
  assert.strictEqual(okApprove.data.data.verificationStatus, "verified");
  assert.ok(notifications.length >= 2);
  console.log("✅ PASS: College ID upload, private signed URL, admin reject/resubmit & approve");

  // 9. Availability update
  const availRes = await request(
    "PUT",
    "/api/availability/me",
    {
      availabilityStatus: "available",
      hoursPerWeek: 15,
      preferredDays: ["Friday", "Saturday", "Sunday"],
      preferredWorkingHours: { start: "17:00", end: "21:00" },
      acceptingNewGigs: true,
    },
    { authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(availRes.status, 200);
  assert.strictEqual(availRes.data.data.hoursPerWeek, 15);
  console.log("✅ PASS: Availability update");

  console.log("\n🎉 All Phase 4 tests passed!");
  process.exit(0);
}

runTests().catch((err) => {
  console.error("❌ Phase 4 test failed:", err);
  process.exit(1);
});
