// server/tests/phase5.test.js
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_campusgig_phase5_32chars_min";
process.env.CLIENT_URL = "http://localhost:5173";

const assert = require("assert");
const { EventEmitter } = require("events");
const mongoose = require("mongoose");

const {
  User,
  ClientProfile,
  StudentProfile,
  Gig,
  GigApplication,
  Contract,
  SavedGig,
  Notification,
} = require("../models");
const { signAccessToken } = require("../services/authService");

const users = new Map();
const gigs = new Map();
const applications = new Map();
const contracts = new Map();
const savedGigs = new Map();
const notifications = [];

const student1Id = new mongoose.Types.ObjectId();
const student2Id = new mongoose.Types.ObjectId();
const client1Id = new mongoose.Types.ObjectId();
const client2Id = new mongoose.Types.ObjectId();

for (const [id, name, role] of [
  [student1Id, "Ananya Student", "student"],
  [student2Id, "Rohan Student", "student"],
  [client1Id, "Meera Client", "client"],
  [client2Id, "Other Client", "client"],
]) {
  users.set(id.toString(), {
    _id: id,
    name,
    email: `${name.toLowerCase().replace(" ", "")}@demo.in`,
    role,
    accountStatus: "active",
    isActive: true,
    tokenVersion: 0,
    avatar: null,
  });
}

function q(val) {
  return {
    select() { return q(val); },
    populate() { return q(val); },
    sort() { return q(val); },
    skip() { return q(val); },
    limit() { return Promise.resolve(val); },
    then(res, rej) { return Promise.resolve(val).then(res, rej); },
  };
}

User.findById = (id) => q(users.get(String(id)) || null);
ClientProfile.find = () => q([]);
ClientProfile.findOne = () => q(null);
ClientProfile.findOneAndUpdate = async () => null;
StudentProfile.find = () => q([]);
Notification.create = async (d) => { notifications.push(d); return d; };

function makeGigDoc(raw) {
  return {
    ...raw,
    toObject() { return { ...this }; },
    async save() { gigs.set(String(this._id), { ...this }); return this; },
    async deleteOne() { gigs.delete(String(this._id)); },
  };
}

Gig.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = {
    _id: id,
    ...data,
    status: data.status || "open",
    applicantsCount: 0,
    hiredCount: 0,
    studentsRequired: data.studentsRequired || 1,
    createdAt: new Date(),
  };
  gigs.set(id.toString(), doc);
  return makeGigDoc(doc);
};

Gig.find = (filter = {}) => {
  let list = Array.from(gigs.values());
  if (filter.status) list = list.filter((g) => g.status === filter.status);
  if (filter.category) list = list.filter((g) => g.category === filter.category);
  if (filter.experienceLevel) list = list.filter((g) => g.experienceLevel === filter.experienceLevel);
  if (filter.client) list = list.filter((g) => String(g.client) === String(filter.client));
  if (filter["budget.max"]?.$gte) list = list.filter((g) => g.budget.max >= filter["budget.max"].$gte);
  if (filter["budget.min"]?.$lte) list = list.filter((g) => g.budget.min <= filter["budget.min"].$lte);
  if (filter.$or) {
    const regex = filter.$or[0].title;
    list = list.filter((g) => regex.test(g.title) || regex.test(g.description));
  }
  return q(list.map(makeGigDoc));
};
Gig.countDocuments = async (filter = {}) => {
  const res = await Gig.find(filter);
  return res.length;
};
Gig.findById = (id) => {
  const g = gigs.get(String(id));
  return q(g ? makeGigDoc(g) : null);
};
Gig.findByIdAndUpdate = async (id, upd) => {
  const g = gigs.get(String(id));
  if (!g) return null;
  if (upd.$inc?.applicantsCount) g.applicantsCount += upd.$inc.applicantsCount;
  return makeGigDoc(g);
};

function makeAppDoc(raw) {
  return {
    ...raw,
    toObject() { return { ...this }; },
    async save() { applications.set(String(this._id), { ...this }); return this; },
  };
}

GigApplication.findOne = (query) => {
  let found = null;
  for (const a of applications.values()) {
    if (String(a.gig) === String(query.gig) && String(a.student) === String(query.student)) {
      found = a;
      break;
    }
  }
  return q(found ? makeAppDoc(found) : null);
};
GigApplication.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = { _id: id, ...data, createdAt: new Date() };
  applications.set(id.toString(), doc);
  return makeAppDoc(doc);
};
GigApplication.find = (filter = {}) => {
  let list = Array.from(applications.values());
  if (filter.gig) list = list.filter((a) => String(a.gig) === String(filter.gig));
  if (filter.student) list = list.filter((a) => String(a.student) === String(filter.student));
  return q(list.map(makeAppDoc));
};
GigApplication.findById = (id) => {
  const a = applications.get(String(id));
  return q(a ? makeAppDoc(a) : null);
};

Contract.countDocuments = async (filter = {}) => {
  let count = 0;
  for (const c of contracts.values()) {
    if (String(c.gig) === String(filter.gig)) count += 1;
  }
  return count;
};
Contract.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = { _id: id, ...data };
  contracts.set(id.toString(), doc);
  return doc;
};

SavedGig.findOneAndUpdate = async (query, upd) => {
  const key = `${query.student}_${query.gig}`;
  const doc = { _id: new mongoose.Types.ObjectId(), ...upd.$setOnInsert };
  savedGigs.set(key, doc);
  return doc;
};
SavedGig.find = (query) => {
  const list = Array.from(savedGigs.values())
    .filter((s) => String(s.student) === String(query.student))
    .map((s) => ({ ...s, gig: gigs.get(String(s.gig)) || null }));
  return q(list);
};
SavedGig.findOneAndDelete = async (query) => {
  savedGigs.delete(`${query.student}_${query.gig}`);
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
    if (url.includes("?")) {
      const qs = new URLSearchParams(url.split("?")[1]);
      for (const [k, v] of qs.entries()) req.query[k] = v;
    }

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
  const s1Token = signAccessToken(users.get(student1Id.toString()));
  const s2Token = signAccessToken(users.get(student2Id.toString()));
  const c1Token = signAccessToken(users.get(client1Id.toString()));
  const c2Token = signAccessToken(users.get(client2Id.toString()));

  const futureDate = new Date(Date.now() + 7 * 86400000).toISOString();

  // 1. Client creates, edits, and closes gig
  const createRes = await request(
    "POST",
    "/api/gigs",
    {
      title: "Build Responsive Landing Page",
      description: "Need a modern React + Tailwind CSS landing page for a campus event.",
      category: "Coding",
      skillTags: ["React", "Tailwind"],
      budget: { min: 300, max: 600 },
      deadline: futureDate,
      experienceLevel: "beginner",
      studentsRequired: 1,
    },
    { authorization: `Bearer ${c1Token}` }
  );
  assert.strictEqual(createRes.status, 201);
  const gigId = createRes.data.data._id.toString();

  const editRes = await request(
    "PUT",
    `/api/gigs/${gigId}`,
    { title: "Build Responsive React Landing Page" },
    { authorization: `Bearer ${c1Token}` }
  );
  assert.strictEqual(editRes.status, 200);

  // Unauthorized client cannot edit
  const unauthEdit = await request(
    "PUT",
    `/api/gigs/${gigId}`,
    { title: "Hacked Title" },
    { authorization: `Bearer ${c2Token}` }
  );
  assert.strictEqual(unauthEdit.status, 403);
  console.log("✅ PASS: Client creates/edits gig & unauthorized edit blocked (403)");

  // 2. Student browses, searches, filters & paginates gigs
  const browseRes = await request("GET", "/api/gigs?category=Coding&search=React&minBudget=200&page=1&limit=5");
  assert.strictEqual(browseRes.status, 200);
  assert.strictEqual(browseRes.data.data.length, 1);
  assert.strictEqual(browseRes.data.pagination.total, 1);
  console.log("✅ PASS: Student search, category/budget filters & pagination");

  // 3. Save / unsave gig
  const saveRes = await request("POST", `/api/saved-gigs/${gigId}`, null, { authorization: `Bearer ${s1Token}` });
  assert.strictEqual(saveRes.status, 201);
  const listSaved = await request("GET", "/api/saved-gigs", null, { authorization: `Bearer ${s1Token}` });
  assert.strictEqual(listSaved.data.data.length, 1);
  console.log("✅ PASS: Student saves and views saved gigs");

  // 4. Student submits application & duplicate prevented
  const applyRes = await request(
    "POST",
    "/api/applications",
    {
      gig: gigId,
      proposal: "I have built 5 React + Tailwind landing pages and can deliver in 3 days.",
      proposedPrice: 450,
      estimatedDays: 3,
    },
    { authorization: `Bearer ${s1Token}` }
  );
  assert.strictEqual(applyRes.status, 201);
  const app1Id = applyRes.data.data._id.toString();

  const dupApply = await request(
    "POST",
    "/api/applications",
    {
      gig: gigId,
      proposal: "Duplicate application attempt should be blocked.",
      proposedPrice: 400,
    },
    { authorization: `Bearer ${s1Token}` }
  );
  assert.strictEqual(dupApply.status, 409);
  console.log("✅ PASS: Student submits application & duplicate prevented (409)");

  // 5. Second student applies & withdraws
  const apply2Res = await request(
    "POST",
    "/api/applications",
    {
      gig: gigId,
      proposal: "I can also build this landing page with clean components.",
      proposedPrice: 500,
    },
    { authorization: `Bearer ${s2Token}` }
  );
  assert.strictEqual(apply2Res.status, 201);
  const app2Id = apply2Res.data.data._id.toString();

  const withdrawRes = await request(
    "PATCH",
    `/api/applications/${app2Id}/withdraw`,
    null,
    { authorization: `Bearer ${s2Token}` }
  );
  assert.strictEqual(withdrawRes.status, 200);
  assert.strictEqual(withdrawRes.data.data.status, "withdrawn");
  console.log("✅ PASS: Student withdraws application");

  // 6. Client shortlists & accepts applicant -> creates Contract
  const shortlistRes = await request(
    "PATCH",
    `/api/applications/${app1Id}/status`,
    { status: "shortlisted" },
    { authorization: `Bearer ${c1Token}` }
  );
  assert.strictEqual(shortlistRes.status, 200);
  assert.strictEqual(shortlistRes.data.data.application.status, "shortlisted");

  const acceptRes = await request(
    "PATCH",
    `/api/applications/${app1Id}/status`,
    { status: "accepted" },
    { authorization: `Bearer ${c1Token}` }
  );
  assert.strictEqual(acceptRes.status, 200);
  assert.ok(acceptRes.data.data.contract);
  assert.strictEqual(acceptRes.data.data.contract.agreedPrice, 450);
  assert.strictEqual(acceptRes.data.data.gigStatus, "in_progress");
  console.log("✅ PASS: Client shortlists & accepts applicant -> Contract created & gig marked in_progress");

  // 7. Unauthorized API access
  const stuCreateGig = await request(
    "POST",
    "/api/gigs",
    { title: "Test", description: "Should fail for student", category: "Coding", budget: { min: 100, max: 200 }, deadline: futureDate },
    { authorization: `Bearer ${s1Token}` }
  );
  assert.strictEqual(stuCreateGig.status, 403);
  console.log("✅ PASS: Unauthorized role API access blocked (403)");

  // 8. Client closes gig
  const closeRes = await request(
    "PATCH",
    `/api/gigs/${gigId}/status`,
    { status: "closed" },
    { authorization: `Bearer ${c1Token}` }
  );
  assert.strictEqual(closeRes.status, 200);
  assert.strictEqual(closeRes.data.data.status, "closed");
  console.log("✅ PASS: Client closes gig");

  console.log("\n🎉 All Phase 5 tests passed!");
  process.exit(0);
}

runTests().catch((err) => {
  console.error("❌ Phase 5 test failed:", err);
  process.exit(1);
});
