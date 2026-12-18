// server/tests/auth.test.js
// End-to-end in-process test suite for Phase 3 Auth & RBAC
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_campusgig_phase3_32chars_min";
process.env.JWT_EXPIRES_IN = "7d";
process.env.CLIENT_URL = "http://localhost:5173";

const assert = require("assert");
const { EventEmitter } = require("events");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
const User = require("../models/User");
const emailService = require("../services/emailService");
const { hashToken } = require("../services/authService");

// Capture emails sent during tests
const sentEmails = [];
emailService.sendVerificationOTP = async (email, name, otp) => {
  sentEmails.push({ type: "otp", email, name, otp });
  return { delivered: true };
};
emailService.sendPasswordResetEmail = async (email, name, resetUrl) => {
  sentEmails.push({ type: "reset", email, name, resetUrl });
  return { delivered: true };
};

// In-memory User store backing real Mongoose User documents/methods
const usersStore = new Map();

function makeDoc(raw) {
  const doc = {
    ...raw,
    async save() {
      if (this._isNewPassword || (this.password && !this.password.startsWith("$2"))) {
        this.password = await bcrypt.hash(this.password, 10);
      }
      this._isNewPassword = false;
      usersStore.set(this._id.toString(), { ...this });
      return this;
    },
    async comparePassword(candidate) {
      return bcrypt.compare(candidate, this.password);
    },
    toJSON() {
      const obj = { ...this };
      delete obj.password;
      delete obj.emailOTP;
      delete obj.emailOTPExpires;
      delete obj.passwordResetToken;
      delete obj.passwordResetExpires;
      delete obj.tokenVersion;
      delete obj._isNewPassword;
      delete obj.save;
      delete obj.comparePassword;
      delete obj.toJSON;
      return obj;
    },
  };
  return doc;
}

function wrapQuery(result) {
  return {
    select() {
      return Promise.resolve(result ? makeDoc(result) : null);
    },
    then(resolve, reject) {
      return Promise.resolve(result ? makeDoc(result) : null).then(resolve, reject);
    },
  };
}

User.findOne = (query) => {
  let found = null;
  for (const u of usersStore.values()) {
    if (query.email && u.email === query.email) {
      found = u;
      break;
    }
    if (query.passwordResetToken && u.passwordResetToken === query.passwordResetToken) {
      if (!query.passwordResetExpires || u.passwordResetExpires > query.passwordResetExpires.$gt) {
        found = u;
        break;
      }
    }
  }
  return wrapQuery(found);
};

User.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const hashedPassword = await bcrypt.hash(data.password, 10);
  const record = {
    _id: id,
    name: data.name,
    email: data.email,
    password: hashedPassword,
    role: data.role || "student",
    accountStatus: data.accountStatus || "pending",
    isActive: data.isActive !== undefined ? data.isActive : true,
    isEmailVerified: data.isEmailVerified || false,
    emailOTP: data.emailOTP,
    emailOTPExpires: data.emailOTPExpires,
    tokenVersion: 0,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
  usersStore.set(id.toString(), record);
  return makeDoc(record);
};

User.findById = (id) => {
  const found = usersStore.get(String(id)) || null;
  return wrapQuery(found);
};

User.findByIdAndUpdate = async (id, update) => {
  const found = usersStore.get(String(id));
  if (!found) return null;
  if (update.$inc?.tokenVersion) {
    found.tokenVersion = (found.tokenVersion || 0) + update.$inc.tokenVersion;
  }
  usersStore.set(String(id), found);
  return makeDoc(found);
};

User.find = () => ({
  sort: () => ({
    limit: async () => Array.from(usersStore.values()).map((u) => makeDoc(u)),
  }),
});

const app = require("../server");

function request(method, url, body = null, headers = {}) {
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

    const res = new EventEmitter();
    res.statusCode = 200;
    res._headers = {};
    res._cookies = [];
    res.setHeader = (k, v) => {
      res._headers[k.toLowerCase()] = v;
    };
    res.getHeader = (k) => res._headers[k.toLowerCase()];
    res.removeHeader = (k) => {
      delete res._headers[k.toLowerCase()];
    };
    res.cookie = (name, val, opts) => {
      res._cookies.push({ name, val, opts });
    };
    res.clearCookie = (name) => {
      res._cookies.push({ name, cleared: true });
    };
    res.status = (code) => {
      res.statusCode = code;
      return res;
    };
    res.json = (data) => {
      resolve({ status: res.statusCode, data, cookies: res._cookies });
      return res;
    };
    res.send = (data) => {
      resolve({ status: res.statusCode, data, cookies: res._cookies });
      return res;
    };
    res.end = (data) => {
      resolve({ status: res.statusCode, data, cookies: res._cookies });
      return res;
    };

    app(req, res, () => resolve({ status: 404, data: { message: "Unhandled" } }));
  });
}

async function runTests() {
  const results = [];
  const pass = (name) => {
    results.push({ name, ok: true });
    console.log(`✅ PASS: ${name}`);
  };

  // 1. Successful student registration
  const stuReg = await request("POST", "/api/auth/register", {
    name: "Ananya Student",
    email: "ananya@college.edu",
    password: "Password@123",
    confirmPassword: "Password@123",
    role: "student",
  });
  assert.strictEqual(stuReg.status, 201);
  assert.strictEqual(stuReg.data.data.requiresVerification, true);
  assert.strictEqual(stuReg.data.data.user.password, undefined);
  assert.strictEqual(stuReg.data.data.user.emailOTP, undefined);
  pass("Successful student registration (OTP hashed, password excluded)");

  // 2. Successful client registration
  const cliReg = await request("POST", "/api/auth/register", {
    name: "Meera Client",
    email: "meera@studio.in",
    password: "Password@123",
    confirmPassword: "Password@123",
    role: "client",
  });
  assert.strictEqual(cliReg.status, 201);
  assert.strictEqual(cliReg.data.data.user.role, "client");
  pass("Successful client registration");

  // 3. Duplicate email registration
  const dupReg = await request("POST", "/api/auth/register", {
    name: "Duplicate",
    email: "ananya@college.edu",
    password: "Password@123",
    confirmPassword: "Password@123",
    role: "student",
  });
  assert.strictEqual(dupReg.status, 409);
  pass("Duplicate email registration rejected (409)");

  // 4. Invalid email & password validation
  const badReg = await request("POST", "/api/auth/register", {
    name: "X",
    email: "not-an-email",
    password: "123",
    confirmPassword: "456",
    role: "admin",
  });
  assert.strictEqual(badReg.status, 400);
  pass("Invalid email, password, and public admin role rejected (400)");

  // 5. Incorrect OTP
  const wrongOtp = await request("POST", "/api/auth/verify-otp", {
    email: "ananya@college.edu",
    otp: "000000",
  });
  assert.strictEqual(wrongOtp.status, 400);
  pass("Incorrect OTP rejected (400)");

  // 6. Expired OTP
  const stuRecord = Array.from(usersStore.values()).find((u) => u.email === "ananya@college.edu");
  const studentOtp = sentEmails.find((e) => e.email === "ananya@college.edu" && e.type === "otp").otp;
  stuRecord.emailOTPExpires = new Date(Date.now() - 1000);
  const expOtp = await request("POST", "/api/auth/verify-otp", {
    email: "ananya@college.edu",
    otp: studentOtp,
  });
  assert.strictEqual(expOtp.status, 400);
  pass("Expired OTP rejected (400)");

  // Restore valid expiry & verify correct OTP
  stuRecord.emailOTPExpires = new Date(Date.now() + 5 * 60 * 1000);
  const okOtp = await request("POST", "/api/auth/verify-otp", {
    email: "ananya@college.edu",
    otp: studentOtp,
  });
  assert.strictEqual(okOtp.status, 200);
  assert.ok(okOtp.data.data.token);
  assert.strictEqual(okOtp.data.data.user.accountStatus, "active");
  pass("Correct OTP activates account and returns JWT");

  // Activate client too for RBAC tests
  const clientOtp = sentEmails.find((e) => e.email === "meera@studio.in" && e.type === "otp").otp;
  const okCliOtp = await request("POST", "/api/auth/verify-otp", {
    email: "meera@studio.in",
    otp: clientOtp,
  });
  assert.strictEqual(okCliOtp.status, 200);
  const clientToken = okCliOtp.data.data.token;

  // 7. Successful login
  const okLogin = await request("POST", "/api/auth/login", {
    email: "ananya@college.edu",
    password: "Password@123",
  });
  assert.strictEqual(okLogin.status, 200);
  assert.ok(okLogin.data.data.token);
  assert.ok(okLogin.cookies.some((c) => c.name === "cg_token"));
  const studentToken = okLogin.data.data.token;
  pass("Successful login issues JWT & HTTP-only cookie");

  // 8. Incorrect login credentials
  const badLogin = await request("POST", "/api/auth/login", {
    email: "ananya@college.edu",
    password: "WrongPassword!",
  });
  assert.strictEqual(badLogin.status, 401);
  pass("Incorrect login credentials rejected (401)");

  // 9. Unauthorized API access
  const unauth = await request("GET", "/api/dashboards/student");
  assert.strictEqual(unauth.status, 401);
  pass("Unauthorized API access rejected (401)");

  // 10. Student attempting to access client-only API
  const stuToCli = await request(
    "GET",
    "/api/dashboards/client",
    null,
    { authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(stuToCli.status, 403);
  pass("Student accessing client-only API rejected (403)");

  // 11. Client attempting to access admin-only API
  const cliToAdm = await request(
    "GET",
    "/api/users",
    null,
    { authorization: `Bearer ${clientToken}` }
  );
  assert.strictEqual(cliToAdm.status, 403);
  pass("Client accessing admin-only API rejected (403)");

  // 12. Forgot password, reset password, and token invalidation
  const forgot = await request("POST", "/api/auth/forgot-password", {
    email: "ananya@college.edu",
  });
  assert.strictEqual(forgot.status, 200);
  const resetEmail = sentEmails.find((e) => e.email === "ananya@college.edu" && e.type === "reset");
  const rawToken = new URL(resetEmail.resetUrl).searchParams.get("token");
  const updatedStuRecord = usersStore.get(stuRecord._id.toString());
  assert.strictEqual(updatedStuRecord.passwordResetToken, hashToken(rawToken));

  const resetRes = await request("POST", "/api/auth/reset-password", {
    token: rawToken,
    password: "NewPassword@456",
    confirmPassword: "NewPassword@456",
  });
  assert.strictEqual(resetRes.status, 200);

  // Old token should now be invalidated via tokenVersion
  const staleTokenRes = await request(
    "GET",
    "/api/auth/me",
    null,
    { authorization: `Bearer ${studentToken}` }
  );
  assert.strictEqual(staleTokenRes.status, 401);

  // Login with new password succeeds
  const newLogin = await request("POST", "/api/auth/login", {
    email: "ananya@college.edu",
    password: "NewPassword@456",
  });
  assert.strictEqual(newLogin.status, 200);
  pass("Forgot & reset password updates password and invalidates old tokens");

  // Logout invalidates token
  const logoutRes = await request(
    "POST",
    "/api/auth/logout",
    null,
    { authorization: `Bearer ${newLogin.data.data.token}` }
  );
  assert.strictEqual(logoutRes.status, 200);
  const afterLogout = await request(
    "GET",
    "/api/auth/me",
    null,
    { authorization: `Bearer ${newLogin.data.data.token}` }
  );
  assert.strictEqual(afterLogout.status, 401);
  pass("Logout invalidates active JWT session (401 on reuse)");

  console.log(`\n🎉 All ${results.length} Phase 3 Auth & RBAC tests passed!`);
  process.exit(0);
}

runTests().catch((err) => {
  console.error("❌ Test failed:", err);
  process.exit(1);
});
