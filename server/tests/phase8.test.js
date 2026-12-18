// server/tests/phase8.test.js
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_campusgig_phase8_32chars_min";
process.env.PAYMENT_PROVIDER = "mock";
process.env.PLATFORM_COMMISSION_PERCENT = "10";
process.env.CLOUDINARY_CLOUD_NAME = "demo";
process.env.CLOUDINARY_API_KEY = "demo_key";
process.env.CLOUDINARY_API_SECRET = "demo_secret";

const assert = require("assert");
const { EventEmitter } = require("events");
const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;

const {
  User,
  StudentProfile,
  PortfolioItem,
  Review,
  Contract,
  Payment,
  Payout,
  Gig,
  Badge,
  Notification,
} = require("../models");
const { signAccessToken } = require("../services/authService");

const users = new Map();
const studentProfiles = new Map();
const portfolios = new Map();
const reviews = new Map();
const contracts = new Map();
const payments = new Map();
const payouts = new Map();
const gigs = new Map();
const notifications = [];

const student1Id = new mongoose.Types.ObjectId();
const student2Id = new mongoose.Types.ObjectId();
const client1Id = new mongoose.Types.ObjectId();
const client2Id = new mongoose.Types.ObjectId();
const adminId = new mongoose.Types.ObjectId();

for (const [id, name, role] of [
  [student1Id, "Aarav Student", "student"],
  [student2Id, "Priya Student", "student"],
  [client1Id, "Rohan Client", "client"],
  [client2Id, "Other Client", "client"],
  [adminId, "Admin Moderator", "admin"],
]) {
  users.set(String(id), {
    _id: id,
    name,
    email: `${name.toLowerCase().replace(/\s+/g, "")}@demo.in`,
    role,
    avatar: "",
    accountStatus: "active",
    isActive: true,
    tokenVersion: 0,
  });
}

studentProfiles.set(String(student1Id), {
  _id: new mongoose.Types.ObjectId(),
  user: student1Id,
  collegeName: "IIT Madras",
  department: "Computer Science",
  degree: "B.Tech",
  year: "3rd Year",
  collegeEmail: "aarav@smail.iitm.ac.in",
  collegeEmailVerified: true,
  verificationStatus: "verified",
  bio: "Full-stack student developer",
  experience: "2 internships",
  skills: [{ name: "React", level: "advanced" }],
  completedGigsCount: 1,
  rating: 0,
  totalReviews: 0,
  toObject() {
    return { ...this };
  },
});

const gig1Id = new mongoose.Types.ObjectId();
gigs.set(String(gig1Id), {
  _id: gig1Id,
  title: "Campus Event Portal",
  category: "Coding",
  client: client1Id,
  status: "open",
});

const completedContractId = new mongoose.Types.ObjectId();
contracts.set(String(completedContractId), {
  _id: completedContractId,
  contractCode: "CG-2026-P8-01",
  gig: gig1Id,
  client: client1Id,
  student: student1Id,
  agreedPrice: 2000,
  status: "completed",
  paymentStatus: "paid",
  completedAt: new Date("2026-04-10T10:00:00Z"),
});

const activeContractId = new mongoose.Types.ObjectId();
contracts.set(String(activeContractId), {
  _id: activeContractId,
  contractCode: "CG-2026-P8-02",
  gig: gig1Id,
  client: client1Id,
  student: student1Id,
  agreedPrice: 1500,
  status: "in_progress",
  paymentStatus: "unpaid",
});

const payment1Id = new mongoose.Types.ObjectId();
payments.set(String(payment1Id), {
  _id: payment1Id,
  contract: completedContractId,
  client: client1Id,
  student: student1Id,
  amount: 2000,
  commissionRate: 10,
  platformCommission: 200,
  studentPayout: 1800,
  paymentStatus: "paid",
  payoutStatus: "pending",
  isSimulated: true,
  invoiceNumber: "INV-2026-001",
  transactionId: "MOCK-TXN-001",
  paidAt: new Date("2026-04-12T10:00:00Z"),
  createdAt: new Date("2026-04-12T10:00:00Z"),
});

const payout1Id = new mongoose.Types.ObjectId();
payouts.set(String(payout1Id), {
  _id: payout1Id,
  student: student1Id,
  contract: completedContractId,
  payment: payment1Id,
  grossAmount: 2000,
  platformCommission: 200,
  netAmount: 1800,
  status: "pending",
  isSimulated: true,
  createdAt: new Date("2026-04-12T10:05:00Z"),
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

// Mock Cloudinary upload_stream & destroy
cloudinary.uploader.upload_stream = (options, cb) => {
  const { Writable } = require("stream");
  return new Writable({
    write(_chunk, _enc, next) { next(); },
    final(next) {
      cb(null, {
        secure_url: `https://res.cloudinary.com/demo/image/upload/${options.public_id}.png`,
        public_id: `${options.folder}/${options.public_id}`,
      });
      next();
    },
  });
};
cloudinary.uploader.destroy = async () => ({ result: "ok" });

// Mock Mongoose model methods
User.findById = (id) => q(users.get(String(id)) || null);
User.findOne = (query = {}) => q(users.get(String(query._id)) || null);
Notification.create = async (d) => { notifications.push(d); return d; };
Badge.find = () => q([]);

StudentProfile.findOne = (query) => {
  const found = studentProfiles.get(String(query.user)) || null;
  if (!found) return q(null);
  return q({
    ...found,
    user: users.get(String(found.user)),
    toObject() {
      return { ...found, user: users.get(String(found.user)) };
    },
  });
};
StudentProfile.findOneAndUpdate = async (query, upd) => {
  const sp = studentProfiles.get(String(query.user));
  if (sp && upd.$set) Object.assign(sp, upd.$set);
  return sp;
};

PortfolioItem.find = (query = {}) => {
  const list = Array.from(portfolios.values()).filter((p) => {
    if (query.student && String(p.student) !== String(query.student)) return false;
    if (query.isPublic !== undefined && p.isPublic !== query.isPublic) return false;
    return true;
  });
  return q(list);
};
PortfolioItem.findById = (id) => {
  const item = portfolios.get(String(id));
  if (!item) return q(null);
  return q({
    ...item,
    async save() {
      portfolios.set(String(this._id), { ...this });
      return this;
    },
    async deleteOne() {
      portfolios.delete(String(this._id));
    },
  });
};
PortfolioItem.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = { _id: id, ...data, createdAt: new Date(), updatedAt: new Date() };
  portfolios.set(String(id), doc);
  return doc;
};

Contract.findById = (id) => {
  const c = contracts.get(String(id));
  if (!c) return q(null);
  return q({ ...c, gig: gigs.get(String(c.gig)) || c.gig });
};
Contract.find = (query = {}) => {
  const list = Array.from(contracts.values()).filter((c) => {
    if (query.client && String(c.client) !== String(query.client)) return false;
    if (query.student && String(c.student) !== String(query.student)) return false;
    if (query.status?.$in && !query.status.$in.includes(c.status)) return false;
    if (query.status && typeof query.status === "string" && c.status !== query.status) return false;
    if (query.paymentStatus?.$ne && c.paymentStatus === query.paymentStatus.$ne) return false;
    return true;
  });
  return q(list);
};

Gig.find = (query = {}) => {
  const list = Array.from(gigs.values()).filter((g) => {
    if (query.client && String(g.client) !== String(query.client)) return false;
    return true;
  });
  return q(list);
};

Payment.find = (query = {}) => {
  const list = Array.from(payments.values())
    .filter((p) => {
      if (query.student && String(p.student) !== String(query.student)) return false;
      if (query.client && String(p.client) !== String(query.client)) return false;
      if (query.paymentStatus && p.paymentStatus !== query.paymentStatus) return false;
      return true;
    })
    .map((p) => {
      const c = contracts.get(String(p.contract));
      const g = c ? gigs.get(String(c.gig)) : null;
      return {
        ...p,
        contract: c ? { ...c, gig: g } : p.contract,
        client: users.get(String(p.client)),
        student: users.get(String(p.student)),
      };
    });
  return q(list);
};

Payout.find = (query = {}) => {
  const list = Array.from(payouts.values())
    .filter((po) => !query.student || String(po.student) === String(query.student))
    .map((po) => {
      const c = contracts.get(String(po.contract));
      const g = c ? gigs.get(String(c.gig)) : null;
      return { ...po, contract: c ? { ...c, gig: g } : po.contract };
    });
  return q(list);
};

Review.findOne = (query = {}) => {
  const found = Array.from(reviews.values()).find((r) => {
    if (query.contract && String(r.contract) !== String(query.contract)) return false;
    if (query.reviewer && String(r.reviewer) !== String(query.reviewer)) return false;
    return true;
  });
  return q(found || null);
};
Review.findById = (id) => {
  const r = reviews.get(String(id));
  if (!r) return q(null);
  return q({
    ...r,
    async save() {
      reviews.set(String(this._id), { ...this });
      return this;
    },
  });
};
Review.find = (query = {}) => {
  const list = Array.from(reviews.values())
    .filter((r) => {
      if (query.reviewee && String(r.reviewee) !== String(query.reviewee)) return false;
      if (query.reviewer && String(r.reviewer) !== String(query.reviewer)) return false;
      if (query.status?.$ne && r.status === query.status.$ne) return false;
      if (typeof query.status === "string" && r.status !== query.status) return false;
      return true;
    })
    .map((r) => ({
      ...r,
      reviewer: users.get(String(r.reviewer)),
      reviewee: users.get(String(r.reviewee)),
      gig: gigs.get(String(r.gig)),
      contract: contracts.get(String(r.contract)),
    }));
  return q(list);
};
Review.countDocuments = async (query = {}) => {
  return Array.from(reviews.values()).filter(
    (r) => !query.reviewer || String(r.reviewer) === String(query.reviewer)
  ).length;
};
Review.create = async (data) => {
  const id = new mongoose.Types.ObjectId();
  const doc = { _id: id, ...data, createdAt: new Date(), updatedAt: new Date() };
  reviews.set(String(id), doc);
  return doc;
};

const app = require("../server");
const { uploadPortfolioImage } = require("../services/cloudinaryService");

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
  const student1Token = signAccessToken(users.get(String(student1Id)));
  const student2Token = signAccessToken(users.get(String(student2Id)));
  const client1Token = signAccessToken(users.get(String(client1Id)));
  const client2Token = signAccessToken(users.get(String(client2Id)));
  const adminToken = signAccessToken(users.get(String(adminId)));

  // 1. Student creates & updates a portfolio
  let res = await request(
    "POST",
    "/api/portfolio",
    {
      title: "AI Study Planner",
      description: "Built a collaborative study planner for college students.",
      category: "Coding",
      technologies: ["React", "TypeScript", "Node.js"],
      githubUrl: "https://github.com/demo/study-planner",
      liveUrl: "https://study-planner.demo.in",
    },
    { Authorization: `Bearer ${student1Token}` }
  );
  assert.strictEqual(res.status, 201, `Portfolio create failed: ${res.data?.message}`);
  const portfolioId = res.data.data._id;
  assert.deepStrictEqual(res.data.data.technologies, ["React", "TypeScript", "Node.js"]);

  res = await request(
    "PUT",
    `/api/portfolio/${portfolioId}`,
    { title: "AI Study Planner v2" },
    { Authorization: `Bearer ${student1Token}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.title, "AI Study Planner v2");

  // 2. Cloudinary portfolio image upload helper
  const uploadedImg = await uploadPortfolioImage(Buffer.from("fake-png"), student1Id, "thumb");
  assert(uploadedImg.url.includes("cloudinary.com"), "Thumbnail should be uploaded via Cloudinary");

  // 9a. Another student cannot edit student1's portfolio
  res = await request(
    "PUT",
    `/api/portfolio/${portfolioId}`,
    { title: "Hijacked" },
    { Authorization: `Bearer ${student2Token}` }
  );
  assert.strictEqual(res.status, 403);

  // 3. Client views student's portfolio & public profile
  res = await request("GET", `/api/profiles/students/${student1Id}`);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.portfolioProjects.length, 1);
  assert.strictEqual(res.data.data.portfolioProjects[0].title, "AI Study Planner v2");

  // 4. Client submits review only for completed contract
  res = await request(
    "POST",
    "/api/reviews",
    {
      contractId: String(activeContractId),
      rating: 5,
      feedback: "Should fail because contract is still in progress.",
    },
    { Authorization: `Bearer ${client1Token}` }
  );
  assert.strictEqual(res.status, 400);

  // Other client cannot review client1's contract
  res = await request(
    "POST",
    "/api/reviews",
    {
      contractId: String(completedContractId),
      rating: 5,
      feedback: "Unauthorized client review.",
    },
    { Authorization: `Bearer ${client2Token}` }
  );
  assert.strictEqual(res.status, 403);

  // Valid review by client1
  res = await request(
    "POST",
    "/api/reviews",
    {
      contractId: String(completedContractId),
      rating: 5,
      communicationRating: 5,
      qualityRating: 5,
      professionalismRating: 5,
      timelinessRating: 4,
      feedback: "Great communication, clean deliverables, and delivered on time!",
    },
    { Authorization: `Bearer ${client1Token}` }
  );
  assert.strictEqual(res.status, 201, `Review create failed: ${res.data?.message}`);
  const reviewId = res.data.data._id;
  assert.strictEqual(studentProfiles.get(String(student1Id)).rating, 5);
  assert.strictEqual(studentProfiles.get(String(student1Id)).totalReviews, 1);

  // 5. Duplicate review rejected
  res = await request(
    "POST",
    "/api/reviews",
    {
      contractId: String(completedContractId),
      rating: 4,
      feedback: "Duplicate review attempt.",
    },
    { Authorization: `Bearer ${client1Token}` }
  );
  assert.strictEqual(res.status, 409);

  // 6. Student views ratings and feedback + Admin moderation
  res = await request("GET", `/api/reviews/student/${student1Id}`);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.summary.averageRating, 5);
  assert.strictEqual(res.data.data.reviews.length, 1);

  res = await request(
    "PATCH",
    `/api/reviews/${reviewId}/moderate`,
    { status: "hidden", moderationNote: "Spam check" },
    { Authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(studentProfiles.get(String(student1Id)).totalReviews, 0);

  res = await request(
    "PATCH",
    `/api/reviews/${reviewId}/moderate`,
    { status: "published" },
    { Authorization: `Bearer ${adminToken}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(studentProfiles.get(String(student1Id)).totalReviews, 1);

  // 7. Student views earnings & monthly/yearly analytics
  res = await request(
    "GET",
    "/api/payments/student/earnings",
    null,
    { Authorization: `Bearer ${student1Token}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.summary.totalEarnings, 1800);
  assert.strictEqual(res.data.data.summary.totalCommission, 200);
  assert.strictEqual(res.data.data.summary.pendingPayments, 1500);
  assert.strictEqual(res.data.data.projectBreakdown.length, 1);

  // 8. Client views spending analytics
  res = await request(
    "GET",
    "/api/payments/client/analytics",
    null,
    { Authorization: `Bearer ${client1Token}` }
  );
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.summary.totalProjectsPosted, 1);
  assert.strictEqual(res.data.data.summary.activeProjects, 1);
  assert.strictEqual(res.data.data.summary.completedProjects, 1);
  assert.strictEqual(res.data.data.summary.totalAmountSpent, 2000);
  assert.strictEqual(res.data.data.summary.pendingPayments, 1500);

  // 9b. Unauthorized role checks
  res = await request(
    "GET",
    "/api/payments/client/analytics",
    null,
    { Authorization: `Bearer ${student1Token}` }
  );
  assert.strictEqual(res.status, 403);

  res = await request(
    "GET",
    "/api/payments/student/earnings",
    null,
    { Authorization: `Bearer ${client1Token}` }
  );
  assert.strictEqual(res.status, 403);

  console.log("All Phase 8 tests passed successfully!");
}

runTests().catch((err) => {
  console.error("Phase 8 test failed:", err);
  process.exit(1);
});
