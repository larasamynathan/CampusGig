// server/tests/phase7.test.js
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_campusgig_phase7_32chars_min";
process.env.PAYMENT_PROVIDER = "mock";
process.env.PLATFORM_COMMISSION_PERCENT = "10";

const assert = require("assert");
const crypto = require("crypto");
const { EventEmitter } = require("events");
const mongoose = require("mongoose");

const {
  User,
  Contract,
  Payment,
  Payout,
  StudentProfile,
  Notification,
} = require("../models");
const paymentService = require("../services/paymentService");
const { signAccessToken } = require("../services/authService");

const users = new Map();
const contracts = new Map();
const payments = new Map();
const payouts = new Map();
const studentProfiles = new Map();
const notifications = [];

const studentId = new mongoose.Types.ObjectId();
const clientId = new mongoose.Types.ObjectId();
const otherClientId = new mongoose.Types.ObjectId();
const adminId = new mongoose.Types.ObjectId();

for (const [id, name, role] of [
  [studentId, "Ananya Student", "student"],
  [clientId, "Meera Client", "client"],
  [otherClientId, "Other Client", "client"],
  [adminId, "Admin User", "admin"],
]) {
  users.set(id.toString(), {
    _id: id,
    name,
    email: `${name.toLowerCase().replace(" ", "")}@demo.in`,
    role,
    accountStatus: "active",
    isActive: true,
    tokenVersion: 0,
  });
}

studentProfiles.set(studentId.toString(), { user: studentId, totalEarnings: 0 });

const contract1Id = new mongoose.Types.ObjectId();
contracts.set(contract1Id.toString(), {
  _id: contract1Id,
  contractCode: "CG-2026-MOCK1",
  gig: new mongoose.Types.ObjectId(),
  client: clientId,
  student: studentId,
  agreedPrice: 1000,
  status: "completed",
  paymentStatus: "unpaid",
  activityLog: [],
});

const contract2Id = new mongoose.Types.ObjectId();
contracts.set(contract2Id.toString(), {
  _id: contract2Id,
  contractCode: "CG-2026-RZP1",
  gig: new mongoose.Types.ObjectId(),
  client: clientId,
  student: studentId,
  agreedPrice: 500,
  status: "completed",
  paymentStatus: "unpaid",
  activityLog: [],
});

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
Contract.findById = (id) => q(contracts.get(String(id)) || null);
Contract.find = () => q([]);
Contract.findByIdAndUpdate = async (id, upd) => {
  const c = contracts.get(String(id));
  if (!c) return null;
  if (upd.$set) Object.assign(c, upd.$set);
  if (upd.$push?.activityLog) c.activityLog.push(upd.$push.activityLog);
  return c;
};
StudentProfile.findOneAndUpdate = async (query, upd) => {
  const sp = studentProfiles.get(String(query.user));
  if (sp && upd.$inc?.totalEarnings) sp.totalEarnings += upd.$inc.totalEarnings;
  return sp;
};
Notification.create = async (d) => { notifications.push(d); return d; };

function makePaymentDoc(raw) {
  return {
    ...raw,
    async save() { payments.set(String(this._id), { ...this }); return this; },
  };
}

Payment.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = { _id: id, processedWebhookEvents: [], auditLogs: [], ...data, createdAt: new Date() };
  payments.set(id.toString(), doc);
  return makePaymentDoc(doc);
};
Payment.findOne = (query) => {
  let found = null;
  for (const p of payments.values()) {
    if (query.razorpayOrderId && p.razorpayOrderId === query.razorpayOrderId) {
      found = p;
      break;
    }
  }
  return q(found ? makePaymentDoc(found) : null);
};
Payment.findById = (id) => {
  const p = payments.get(String(id));
  return q(p ? makePaymentDoc(p) : null);
};
Payment.findByIdAndUpdate = async (id, upd) => {
  const p = payments.get(String(id));
  if (p && upd.$set) Object.assign(p, upd.$set);
  return p;
};
Payment.find = (filter = {}) => {
  let list = Array.from(payments.values());
  if (filter.client) list = list.filter((p) => String(p.client) === String(filter.client));
  if (filter.student) list = list.filter((p) => String(p.student) === String(filter.student));
  if (filter.paymentStatus) list = list.filter((p) => p.paymentStatus === filter.paymentStatus);
  return q(list.map(makePaymentDoc));
};

function makePayoutDoc(raw) {
  return {
    ...raw,
    async save() { payouts.set(String(this._id), { ...this }); return this; },
  };
}
Payout.findOne = (query) => {
  let found = null;
  for (const po of payouts.values()) {
    if (query.contract && String(po.contract) === String(query.contract)) { found = po; break; }
    if (query.payment && String(po.payment) === String(query.payment)) { found = po; break; }
  }
  return q(found ? makePayoutDoc(found) : null);
};
Payout.create = async (data) => {
  for (const po of payouts.values()) {
    if (String(po.contract) === String(data.contract)) {
      const err = new Error("Duplicate payout");
      err.code = 11000;
      throw err;
    }
  }
  const id = new mongoose.Types.ObjectId();
  const doc = { _id: id, auditTrail: [], ...data, createdAt: new Date() };
  payouts.set(id.toString(), doc);
  return makePayoutDoc(doc);
};
Payout.findById = (id) => {
  const po = payouts.get(String(id));
  return q(po ? makePayoutDoc(po) : null);
};
Payout.find = (filter = {}) => {
  let list = Array.from(payouts.values());
  if (filter.student) list = list.filter((po) => String(po.student) === String(filter.student));
  return q(list.map(makePayoutDoc));
};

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
  const cToken = signAccessToken(users.get(clientId.toString()));
  const ocToken = signAccessToken(users.get(otherClientId.toString()));
  const sToken = signAccessToken(users.get(studentId.toString()));

  // 1. Commission calculation (₹1,000 -> ₹100 commission, ₹900 student net)
  const bd = paymentService.calculateBreakdown(1000, 10);
  assert.strictEqual(bd.platformCommission, 100);
  assert.strictEqual(bd.studentPayout, 900);
  console.log("✅ PASS: Commission calculation (₹1,000 -> ₹100 commission, ₹900 student net)");

  // 2. Unauthorized payment attempts (student & wrong client)
  const stuOrder = await request(
    "POST",
    "/api/payments/create-order",
    { contractId: contract1Id.toString() },
    { authorization: `Bearer ${sToken}` }
  );
  assert.strictEqual(stuOrder.status, 403);

  const ocOrder = await request(
    "POST",
    "/api/payments/create-order",
    { contractId: contract1Id.toString() },
    { authorization: `Bearer ${ocToken}` }
  );
  assert.strictEqual(ocOrder.status, 403);
  console.log("✅ PASS: Unauthorized payment attempts blocked (403)");

  // 3. Failed mock payment + invalid state transition after failure
  const failOrder = await request(
    "POST",
    "/api/payments/create-order",
    { contractId: contract1Id.toString(), amount: 1 }, // frontend amount ignored!
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(failOrder.status, 201);
  assert.strictEqual(failOrder.data.data.provider, "mock");
  assert.strictEqual(failOrder.data.data.isSimulated, true);
  assert.strictEqual(failOrder.data.data.amount, 1000);
  const failedPaymentId = failOrder.data.data.paymentId.toString();

  // Student cannot confirm their own payment (403)
  const stuConfirm = await request(
    "POST",
    "/api/payments/mock/complete",
    { paymentId: failedPaymentId, outcome: "success" },
    { authorization: `Bearer ${sToken}` }
  );
  assert.strictEqual(stuConfirm.status, 403);

  const failRes = await request(
    "POST",
    "/api/payments/mock/complete",
    { paymentId: failedPaymentId, outcome: "failed", reason: "Insufficient test balance" },
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(failRes.status, 200);
  assert.strictEqual(failRes.data.data.payment.paymentStatus, "failed");

  // Cannot transition from failed -> paid directly without new order
  const badTransition = await request(
    "POST",
    "/api/payments/mock/complete",
    { paymentId: failedPaymentId, outcome: "success" },
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(badTransition.status, 400);
  console.log("✅ PASS: Failed mock payment & invalid status transition blocked (400)");

  // 4. Successful mock payment + student earnings update + duplicate payment prevention
  const okOrder = await request(
    "POST",
    "/api/payments/create-order",
    { contractId: contract1Id.toString() },
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(okOrder.status, 201);
  const okPaymentId = okOrder.data.data.paymentId.toString();

  const okRes = await request(
    "POST",
    "/api/payments/mock/complete",
    { paymentId: okPaymentId, outcome: "success" },
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(okRes.status, 200);
  assert.strictEqual(okRes.data.data.payment.paymentStatus, "paid");
  assert.ok(okRes.data.data.payment.transactionId.startsWith("TEST_TXN_"));
  assert.strictEqual(okRes.data.data.payout.netAmount, 900);
  assert.strictEqual(studentProfiles.get(studentId.toString()).totalEarnings, 900);

  // Duplicate confirmation blocked (409) & duplicate order blocked (409)
  const dupConfirm = await request(
    "POST",
    "/api/payments/mock/complete",
    { paymentId: okPaymentId, outcome: "success" },
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(dupConfirm.status, 409);

  const dupOrder = await request(
    "POST",
    "/api/payments/create-order",
    { contractId: contract1Id.toString() },
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(dupOrder.status, 409);
  console.log("✅ PASS: Successful mock payment, student earnings updated & duplicate blocked (409)");

  // 5. Client transaction history & Student earnings dashboard
  const cliHist = await request("GET", "/api/payments/client", null, { authorization: `Bearer ${cToken}` });
  assert.strictEqual(cliHist.status, 200);
  assert.strictEqual(cliHist.data.data.totalPaid, 1000);
  assert.strictEqual(cliHist.data.data.activeProvider, "mock");

  const stuEarn = await request("GET", "/api/payments/student/earnings", null, { authorization: `Bearer ${sToken}` });
  assert.strictEqual(stuEarn.status, 200);
  assert.strictEqual(stuEarn.data.data.summary.totalEarnings, 900);
  console.log("✅ PASS: Client transaction history & Student earnings dashboard");

  // 6. Missing Razorpay credentials when PAYMENT_PROVIDER=razorpay (never silently falls back to mock!)
  process.env.PAYMENT_PROVIDER = "razorpay";
  process.env.RAZORPAY_KEY_ID = "rzp_test_xxxxxxxxxx"; // placeholder
  process.env.RAZORPAY_KEY_SECRET = "your_razorpay_secret"; // placeholder

  const missingCredsRes = await request(
    "POST",
    "/api/payments/create-order",
    { contractId: contract2Id.toString() },
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(missingCredsRes.status, 503);
  assert.ok(missingCredsRes.data.message.includes("Razorpay"));
  console.log("✅ PASS: Missing/placeholder Razorpay credentials rejected (503, no silent fallback)");

  // 7. Razorpay signature & webhook verification when valid credentials are present
  process.env.RAZORPAY_KEY_ID = "rzp_test_realkey123";
  process.env.RAZORPAY_KEY_SECRET = "real_test_secret_123";
  process.env.RAZORPAY_WEBHOOK_SECRET = "real_webhook_secret_123";

  const sig = crypto
    .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
    .update("order_rzp_1|pay_rzp_1")
    .digest("hex");
  assert.strictEqual(
    paymentService.razorpayProvider.verifyPaymentSignature({
      orderId: "order_rzp_1",
      paymentId: "pay_rzp_1",
      signature: sig,
    }),
    true
  );
  console.log("✅ PASS: Razorpay signature verification ready for future credentials");

  console.log("\n🎉 All Phase 7 dual-provider tests passed!");
  process.exit(0);
}

runTests().catch((err) => {
  console.error("❌ Phase 7 test failed:", err);
  process.exit(1);
});
