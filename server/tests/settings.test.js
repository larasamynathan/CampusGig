// server/tests/settings.test.js
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_campusgig_settings_32chars";

const assert = require("assert");
const { EventEmitter } = require("events");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");

const {
  User,
  StudentProfile,
  ClientProfile,
  Availability,
  Contract,
  Badge,
  Review,
  PortfolioItem,
} = require("../models");
const { signAccessToken } = require("../services/authService");

const studentId = new mongoose.Types.ObjectId();
const clientId = new mongoose.Types.ObjectId();

const users = new Map();
const studentProfiles = new Map();
const clientProfiles = new Map();
let activeContractCount = 0;

async function initStore() {
  const hash = await bcrypt.hash("OldPass@123", 10);
  users.set(String(studentId), {
    _id: studentId,
    name: "Lara Student",
    email: "lara@student.in",
    password: hash,
    role: "student",
    accountStatus: "active",
    isActive: true,
    isEmailVerified: true,
    tokenVersion: 0,
    notificationPreferences: {
      messages: true,
      applications: true,
      contracts: true,
      payments: true,
      announcements: true,
      emailNotifications: true,
      inAppNotifications: true,
    },
    privacySettings: {
      publicProfileVisible: true,
      portfolioVisible: true,
      showCollegeInfo: true,
      showSkills: true,
      showContactDetails: true,
    },
    appearancePreference: "light",
    deletionRequest: { requested: false, requestedAt: null, reason: "" },
    async comparePassword(cand) {
      return bcrypt.compare(cand, this.password);
    },
    toJSON() {
      const copy = { ...this };
      delete copy.password;
      return copy;
    },
    async save() {
      if (this.password && !this.password.startsWith("$2")) {
        this.password = await bcrypt.hash(this.password, 10);
      }
      users.set(String(this._id), this);
      return this;
    },
  });

  users.set(String(clientId), {
    _id: clientId,
    name: "Arjun Client",
    email: "arjun@client.in",
    password: hash,
    role: "client",
    accountStatus: "active",
    isActive: true,
    isEmailVerified: true,
    tokenVersion: 0,
    notificationPreferences: {
      messages: true,
      applications: true,
      contracts: true,
      payments: true,
      announcements: true,
      emailNotifications: true,
      inAppNotifications: true,
    },
    privacySettings: {
      publicProfileVisible: true,
      portfolioVisible: true,
      showCollegeInfo: true,
      showSkills: true,
      showContactDetails: true,
    },
    appearancePreference: "light",
    deletionRequest: { requested: false, requestedAt: null, reason: "" },
    async comparePassword(cand) {
      return bcrypt.compare(cand, this.password);
    },
    toJSON() {
      const copy = { ...this };
      delete copy.password;
      return copy;
    },
    async save() {
      users.set(String(this._id), this);
      return this;
    },
  });

  studentProfiles.set(String(studentId), {
    _id: new mongoose.Types.ObjectId(),
    user: studentId,
    collegeName: "Anna University",
    department: "CSE",
    year: "3rd Year",
    verificationStatus: "unverified",
    skills: [{ name: "Java", level: "intermediate" }],
    toObject() {
      return { ...this };
    },
    async save() {
      studentProfiles.set(String(this.user), this);
      return this;
    },
  });

  clientProfiles.set(String(clientId), {
    _id: new mongoose.Types.ObjectId(),
    user: clientId,
    companyName: "Studio X",
    industry: "Design",
    contactDetails: { city: "Chennai", website: "https://studiox.in" },
    toObject() {
      return { ...this };
    },
    async save() {
      clientProfiles.set(String(this.user), this);
      return this;
    },
  });
}

function q(val) {
  return {
    select() { return q(val); },
    populate() { return q(val); },
    sort() { return q(val); },
    limit() { return q(val); },
    then(res, rej) { return Promise.resolve(val).then(res, rej); },
  };
}

function applyDotSet(target, setObj) {
  for (const [k, v] of Object.entries(setObj)) {
    if (k.includes(".")) {
      const [parent, child] = k.split(".");
      target[parent] = { ...(target[parent] || {}), [child]: v };
    } else {
      target[k] = v;
    }
  }
}

User.findById = (id) => q(users.get(String(id)) || null);
User.findOne = (query = {}) => q(users.get(String(query._id)) || null);
User.findByIdAndUpdate = async (id, upd) => {
  const u = users.get(String(id));
  if (!u) return null;
  if (upd.$set) applyDotSet(u, upd.$set);
  return u;
};

StudentProfile.findOne = (query) => q(studentProfiles.get(String(query.user)) || null);
ClientProfile.findOne = (query) => q(clientProfiles.get(String(query.user)) || null);
Availability.findOne = () => q({ availabilityStatus: "available", hoursPerWeek: 10 });
Contract.countDocuments = async () => activeContractCount;
Badge.find = () => q([]);
Review.find = () => q([]);
PortfolioItem.find = () => q([{ _id: new mongoose.Types.ObjectId(), title: "Demo App" }]);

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
  await initStore();
  let studentToken = signAccessToken(users.get(String(studentId)));
  const clientToken = signAccessToken(users.get(String(clientId)));

  // 1. Unauthorized rejected
  let res = await request("GET", "/api/settings");
  assert.strictEqual(res.status, 401);

  // 2. Fetch student & client settings
  res = await request("GET", "/api/settings", null, {
    Authorization: `Bearer ${studentToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.account.role, "student");
  assert.strictEqual(res.data.data.account.password, undefined);

  res = await request("GET", "/api/settings", null, {
    Authorization: `Bearer ${clientToken}`,
  });
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.roleDetails.clientProfile.companyName, "Studio X");

  // 3. Update student account (cannot elevate role)
  res = await request(
    "PUT",
    "/api/settings/account",
    {
      name: "Lara Samynathan",
      phone: "9876543210",
      collegeName: "IIT Madras",
      department: "Computer Science",
      role: "admin",
    },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.account.name, "Lara Samynathan");
  assert.strictEqual(res.data.data.account.role, "student");
  assert.strictEqual(studentProfiles.get(String(studentId)).collegeName, "IIT Madras");

  // 4. Update client account
  res = await request(
    "PUT",
    "/api/settings/account",
    { name: "Arjun K", companyName: "Studio Nova", industry: "EdTech", city: "Bengaluru" },
    { Authorization: `Bearer ${clientToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(clientProfiles.get(String(clientId)).companyName, "Studio Nova");

  // 5. Password change validation & token rotation
  res = await request(
    "PUT",
    "/api/settings/password",
    { currentPassword: "OldPass@123", newPassword: "NewPass@123", confirmPassword: "Mismatch" },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 400);

  res = await request(
    "PUT",
    "/api/settings/password",
    { currentPassword: "WrongPass@1", newPassword: "NewPass@123", confirmPassword: "NewPass@123" },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 401);

  const oldStudentToken = studentToken;
  res = await request(
    "PUT",
    "/api/settings/password",
    { currentPassword: "OldPass@123", newPassword: "NewPass@123", confirmPassword: "NewPass@123" },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);
  studentToken = res.data.data.token;
  assert(studentToken);

  // Old token is invalidated via tokenVersion bump
  res = await request("GET", "/api/settings", null, {
    Authorization: `Bearer ${oldStudentToken}`,
  });
  assert.strictEqual(res.status, 401);

  // 6. Notification preferences
  res = await request(
    "PUT",
    "/api/settings/notifications",
    { payments: false, announcements: false },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.notificationPreferences.payments, false);
  assert.strictEqual(res.data.data.notificationPreferences.contracts, true);

  // 7. Privacy settings + backend enforcement
  res = await request(
    "PUT",
    "/api/settings/privacy",
    { portfolioVisible: false, publicProfileVisible: true },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);

  res = await request("GET", `/api/portfolio/student/${studentId}`);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.length, 0);

  await request(
    "PUT",
    "/api/settings/privacy",
    { publicProfileVisible: false },
    { Authorization: `Bearer ${studentToken}` }
  );
  res = await request("GET", `/api/profiles/students/${studentId}`);
  assert.strictEqual(res.status, 403);

  // 8. Appearance setting
  res = await request(
    "PUT",
    "/api/settings/appearance",
    { appearancePreference: "system" },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.appearancePreference, "system");

  // 9. Deletion request safeguards
  res = await request(
    "POST",
    "/api/settings/deletion-request",
    { confirmationText: "NOPE" },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 400);

  activeContractCount = 1;
  res = await request(
    "POST",
    "/api/settings/deletion-request",
    { confirmationText: "DELETE", reason: "Done freelancing" },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 400);

  activeContractCount = 0;
  res = await request(
    "POST",
    "/api/settings/deletion-request",
    { confirmationText: "DELETE", reason: "Done freelancing" },
    { Authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.deletionRequest.requested, true);

  console.log("All Student & Client Settings tests passed!");
}

runTests().catch((err) => {
  console.error("Settings test failed:", err);
  process.exit(1);
});
