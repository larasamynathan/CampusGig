// server/tests/phase6.test.js
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_campusgig_phase6_32chars_min";
process.env.CLIENT_URL = "http://localhost:5173";

const assert = require("assert");
const { EventEmitter } = require("events");
const { Readable } = require("stream");
const mongoose = require("mongoose");

const {
  User,
  Gig,
  GigApplication,
  Contract,
  Deliverable,
  Notification,
} = require("../models");
const cloudinaryService = require("../services/cloudinaryService");
const { signAccessToken } = require("../services/authService");

const users = new Map();
const gigs = new Map();
const applications = new Map();
const contracts = new Map();
const deliverables = new Map();
const notifications = [];

cloudinaryService.uploadDeliverableFile = async (_buffer, mimetype, contractId) => ({
  url: `https://res.cloudinary.com/demo/raw/authenticated/campusgig/deliverables/${contractId}/file.pdf`,
  publicId: `campusgig/deliverables/${contractId}/file`,
  resourceType: mimetype.startsWith("image/") ? "image" : "raw",
});
cloudinaryService.getSignedVerificationDocUrl = (publicId) =>
  `https://res.cloudinary.com/demo/signed/${publicId}?sig=phase6`;

const studentId = new mongoose.Types.ObjectId();
const clientId = new mongoose.Types.ObjectId();
const outsiderId = new mongoose.Types.ObjectId();

for (const [id, name, role] of [
  [studentId, "Ananya Student", "student"],
  [clientId, "Meera Client", "client"],
  [outsiderId, "Outsider Student", "student"],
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

function makeGigDoc(raw) {
  return {
    ...raw,
    async save() { gigs.set(String(this._id), { ...this }); return this; },
  };
}

const gigId = new mongoose.Types.ObjectId();
gigs.set(gigId.toString(), {
  _id: gigId,
  title: "Build Portfolio Landing Page",
  description: "Full React + Tailwind landing page.",
  category: "Coding",
  client: clientId,
  deadline: new Date(Date.now() + 7 * 86400000),
  studentsRequired: 1,
  hiredCount: 0,
  status: "open",
});
Gig.findById = (id) => q(gigs.get(String(id)) ? makeGigDoc(gigs.get(String(id))) : null);

const appId = new mongoose.Types.ObjectId();
applications.set(appId.toString(), {
  _id: appId,
  gig: gigId,
  student: studentId,
  proposedPrice: 500,
  status: "pending",
  async save() { applications.set(String(this._id), { ...this }); return this; },
});
GigApplication.findById = (id) => q(applications.get(String(id)) || null);

function makeContractDoc(raw) {
  return {
    ...raw,
    async save() { contracts.set(String(this._id), { ...this }); return this; },
  };
}

Contract.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = {
    _id: id,
    contractCode: "CG-2026-TEST",
    revisionLimit: 2,
    revisionsUsed: 0,
    progressPercentage: 0,
    paymentStatus: "unpaid",
    isPortfolioEligible: false,
    activityLog: [],
    ...data,
    createdAt: new Date(),
  };
  contracts.set(id.toString(), doc);
  return makeContractDoc(doc);
};
Contract.find = (filter = {}) => {
  let list = Array.from(contracts.values());
  if (filter.student) list = list.filter((c) => String(c.student) === String(filter.student));
  if (filter.client) list = list.filter((c) => String(c.client) === String(filter.client));
  return q(list.map(makeContractDoc));
};
Contract.findById = (id) => {
  const c = contracts.get(String(id));
  if (!c) return q(null);
  return q(makeContractDoc({
    ...c,
    gig: gigs.get(String(c.gig)) || c.gig,
  }));
};
Contract.countDocuments = async (filter = {}) => {
  let cnt = 0;
  for (const c of contracts.values()) {
    if (filter.gig && String(c.gig) !== String(filter.gig)) continue;
    if (filter._id?.$ne && String(c._id) === String(filter._id.$ne)) continue;
    if (filter.status?.$in && !filter.status.$in.includes(c.status)) continue;
    cnt += 1;
  }
  return cnt;
};

function makeDelivDoc(raw) {
  return {
    ...raw,
    toObject() { return JSON.parse(JSON.stringify(this)); },
    async save() { deliverables.set(String(this._id), { ...this }); return this; },
  };
}

Deliverable.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = { _id: id, ...data, createdAt: new Date() };
  deliverables.set(id.toString(), doc);
  return makeDelivDoc(doc);
};
Deliverable.countDocuments = async (filter = {}) => {
  return Array.from(deliverables.values()).filter(
    (d) => String(d.contract) === String(filter.contract)
  ).length;
};
Deliverable.find = (filter = {}) => {
  const list = Array.from(deliverables.values()).filter(
    (d) => String(d.contract) === String(filter.contract)
  );
  return q(list.map(makeDelivDoc));
};
Deliverable.findById = (id) => {
  const d = deliverables.get(String(id));
  return q(d ? makeDelivDoc(d) : null);
};

Notification.findOne = () => q(null);
Notification.create = async (d) => {
  const doc = { _id: new mongoose.Types.ObjectId(), isRead: false, createdAt: new Date(), ...d };
  notifications.push(doc);
  return doc;
};
Notification.find = (filter = {}) => {
  return q(notifications.filter((n) => String(n.user) === String(filter.user)));
};
Notification.countDocuments = async (filter = {}) => {
  return notifications.filter(
    (n) => String(n.user) === String(filter.user) && (filter.isRead === undefined || n.isRead === filter.isRead)
  ).length;
};
Notification.findOneAndUpdate = async (query, upd) => {
  const n = notifications.find(
    (item) => String(item._id) === String(query._id) && String(item.user) === String(query.user)
  );
  if (n && upd.$set) Object.assign(n, upd.$set);
  return n || null;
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
  const sToken = signAccessToken(users.get(studentId.toString()));
  const cToken = signAccessToken(users.get(clientId.toString()));
  const oToken = signAccessToken(users.get(outsiderId.toString()));

  // 1. Accept application -> creates Contract
  const acceptRes = await request(
    "PATCH",
    `/api/applications/${appId}/status`,
    { status: "accepted" },
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(acceptRes.status, 200);
  const contractId = acceptRes.data.data.contract._id.toString();
  console.log("✅ PASS: Contract created after application acceptance");

  // 2. Student & client contract access + unauthorized outsider blocked (403)
  const stuContracts = await request("GET", "/api/contracts/student", null, { authorization: `Bearer ${sToken}` });
  assert.strictEqual(stuContracts.status, 200);
  assert.strictEqual(stuContracts.data.data.length, 1);

  const cliContracts = await request("GET", "/api/contracts/client", null, { authorization: `Bearer ${cToken}` });
  assert.strictEqual(cliContracts.status, 200);
  assert.strictEqual(cliContracts.data.data.length, 1);

  const outAccess = await request("GET", `/api/contracts/${contractId}`, null, { authorization: `Bearer ${oToken}` });
  assert.strictEqual(outAccess.status, 403);
  console.log("✅ PASS: Student/client contract access & unauthorized access blocked (403)");

  // 3. Invalid deliverable file upload rejected (400)
  const { uploadDeliverablesMiddleware } = require("../middleware/upload");
  const mw = uploadDeliverablesMiddleware("files", 5);
  await new Promise((resolve) => {
    const boundary = "----delivbad";
    const payload = Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="files"; filename="script.exe"\r\nContent-Type: application/x-msdownload\r\n\r\nbad\r\n--${boundary}--\r\n`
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
  console.log("✅ PASS: Invalid deliverable file type rejected (400)");

  // 4. Deliverable upload (in-process controller with uploaded PDF buffer)
  const { submitDeliverable, resubmitDeliverable } = require("../controllers/deliverableController");
  const delivRes = await new Promise((resolve, reject) => {
    const req = {
      params: { contractId },
      user: users.get(studentId.toString()),
      body: { title: "Landing Page v1", description: "Completed responsive landing page.", submissionNotes: "Ready for review" },
      files: [{ buffer: Buffer.from("pdfdata"), mimetype: "application/pdf", originalname: "build.pdf", size: 7 }],
    };
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(d) { resolve({ status: this.statusCode, data: d }); } };
    submitDeliverable(req, res, reject);
  });
  assert.strictEqual(delivRes.status, 201);
  const delivId = delivRes.data.data._id.toString();
  assert.strictEqual(delivRes.data.data.uploadedFiles[0].url, undefined); // Protected!

  // Authorized client downloads via signed URL; outsider blocked (403)
  const dlClient = await request("GET", `/api/deliverables/${delivId}/files/0/download`, null, { authorization: `Bearer ${cToken}` });
  assert.strictEqual(dlClient.status, 200);
  assert.ok(dlClient.data.data.downloadUrl.includes("sig=phase6"));

  const dlOutsider = await request("GET", `/api/deliverables/${delivId}/files/0/download`, null, { authorization: `Bearer ${oToken}` });
  assert.strictEqual(dlOutsider.status, 403);
  console.log("✅ PASS: Deliverable upload, protected URLs & signed download authorization");

  // 5. Client requests revision
  const revRes = await request(
    "PATCH",
    `/api/deliverables/${delivId}/review`,
    { action: "revision_requested", feedback: "Please make the hero CTA button larger on mobile." },
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(revRes.status, 200);
  assert.strictEqual(revRes.data.data.contract.status, "revision_requested");
  assert.strictEqual(revRes.data.data.contract.revisionsUsed, 1);
  console.log("✅ PASS: Client revision request & feedback recorded");

  // 6. Student resubmits revised deliverable -> revisionHistory updated
  const resubRes = await new Promise((resolve, reject) => {
    const req = {
      params: { id: delivId },
      user: users.get(studentId.toString()),
      body: { description: "Updated hero CTA button sizing for mobile.", submissionNotes: "Fixed v2" },
      files: [{ buffer: Buffer.from("zipdata"), mimetype: "application/zip", originalname: "build_v2.zip", size: 7 }],
    };
    const res = { statusCode: 200, status(c) { this.statusCode = c; return this; }, json(d) { resolve({ status: this.statusCode, data: d }); } };
    resubmitDeliverable(req, res, reject);
  });
  assert.strictEqual(resubRes.status, 200);
  assert.strictEqual(resubRes.data.data.submissionNumber, 2);
  assert.strictEqual(resubRes.data.data.revisionHistory.length, 2);
  console.log("✅ PASS: Student resubmission & revision history tracked");

  // 7. Client approves deliverable & marks project completed (paymentStatus stays unpaid)
  const appDelivRes = await request(
    "PATCH",
    `/api/deliverables/${delivId}/review`,
    { action: "approved", completeProject: true },
    { authorization: `Bearer ${cToken}` }
  );
  assert.strictEqual(appDelivRes.status, 200);
  assert.strictEqual(appDelivRes.data.data.contract.status, "completed");
  assert.strictEqual(appDelivRes.data.data.contract.isPortfolioEligible, true);
  assert.strictEqual(appDelivRes.data.data.contract.paymentStatus, "unpaid");
  console.log("✅ PASS: Client approval & final project completion (paymentStatus remains unpaid)");

  // 8. Notifications created & mark read
  const notifRes = await request("GET", "/api/notifications", null, { authorization: `Bearer ${sToken}` });
  assert.strictEqual(notifRes.status, 200);
  assert.ok(notifRes.data.data.notifications.length >= 3);
  const firstNotifId = notifRes.data.data.notifications[0]._id;
  const readRes = await request("PATCH", `/api/notifications/${firstNotifId}/read`, null, { authorization: `Bearer ${sToken}` });
  assert.strictEqual(readRes.status, 200);
  assert.strictEqual(readRes.data.data.isRead, true);
  console.log("✅ PASS: Notifications created & read/unread status updated");

  console.log("\n🎉 All Phase 6 tests passed!");
  process.exit(0);
}

runTests().catch((err) => {
  console.error("❌ Phase 6 test failed:", err);
  process.exit(1);
});
