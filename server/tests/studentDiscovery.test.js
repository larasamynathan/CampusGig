// server/tests/studentDiscovery.test.js
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test_jwt_secret_for_campusgig_discovery_32chars";

const assert = require("assert");
const { EventEmitter } = require("events");
const mongoose = require("mongoose");

const {
  User,
  StudentProfile,
  Badge,
  Review,
  PortfolioItem,
} = require("../models");

const laraId = new mongoose.Types.ObjectId(); // unverified, NO StudentProfile yet!
const arjunId = new mongoose.Types.ObjectId(); // verified, has Java skill
const meeraId = new mongoose.Types.ObjectId(); // unverified, has StudentProfile with React skill
const suspendedId = new mongoose.Types.ObjectId(); // suspended, should be excluded

const allUsers = [
  {
    _id: laraId,
    name: "Lara Samynathan",
    email: "lara@student.in",
    password: "hashed_secret_password",
    role: "student",
    accountStatus: "active",
    isActive: true,
    avatar: "",
    createdAt: new Date("2026-04-01T10:00:00Z"),
  },
  {
    _id: arjunId,
    name: "Arjun Kumar",
    email: "arjun@iitm.ac.in",
    password: "hashed_secret_password",
    role: "student",
    accountStatus: "active",
    isActive: true,
    avatar: "",
    createdAt: new Date("2026-04-02T10:00:00Z"),
  },
  {
    _id: meeraId,
    name: "Meera Nair",
    email: "meera@college.edu",
    password: "hashed_secret_password",
    role: "student",
    accountStatus: "active",
    isActive: true,
    avatar: "",
    createdAt: new Date("2026-04-03T10:00:00Z"),
  },
  {
    _id: suspendedId,
    name: "Suspended Student",
    email: "suspended@college.edu",
    role: "student",
    accountStatus: "suspended",
    isActive: false,
    createdAt: new Date("2026-04-04T10:00:00Z"),
  },
];

const profiles = [
  {
    _id: new mongoose.Types.ObjectId(),
    user: arjunId,
    collegeName: "IIT Madras",
    department: "Computer Science",
    degree: "B.Tech",
    year: "3rd Year",
    collegeEmail: "arjun@smail.iitm.ac.in",
    collegeEmailVerified: true,
    verificationStatus: "verified",
    bio: "Backend Java & Spring developer",
    skills: [{ name: "Java", level: "advanced" }],
    interests: ["Backend"],
    preferredCategories: ["Coding"],
    availability: "available",
    rating: 4.9,
    totalReviews: 4,
    completedGigsCount: 3,
    toObject() {
      return { ...this };
    },
  },
  {
    _id: new mongoose.Types.ObjectId(),
    user: meeraId,
    collegeName: "Anna University",
    department: "Information Technology",
    degree: "B.E",
    year: "2nd Year",
    collegeEmail: "meera@annauniv.edu",
    collegeEmailVerified: false,
    verificationStatus: "unverified",
    bio: "Frontend React designer",
    skills: [{ name: "React", level: "intermediate" }],
    interests: ["UI/UX"],
    preferredCategories: ["Design"],
    availability: "available",
    rating: 0,
    totalReviews: 0,
    completedGigsCount: 0,
    toObject() {
      return { ...this };
    },
  },
];

function q(val) {
  return {
    select() { return q(val); },
    populate() { return q(val); },
    sort() { return q(val); },
    limit() { return q(val); },
    then(res, rej) { return Promise.resolve(val).then(res, rej); },
  };
}

User.find = (query = {}) => {
  const list = allUsers.filter((u) => {
    if (query.role && u.role !== query.role) return false;
    if (query.accountStatus && u.accountStatus !== query.accountStatus) return false;
    if (query.isActive?.$ne === false && u.isActive === false) return false;
    return true;
  });
  return q(list);
};

User.findOne = (query = {}) => {
  const found = allUsers.find((u) => {
    if (query._id && String(u._id) !== String(query._id)) return false;
    if (query.role && u.role !== query.role) return false;
    if (query.accountStatus && u.accountStatus !== query.accountStatus) return false;
    if (query.isActive?.$ne === false && u.isActive === false) return false;
    return true;
  });
  return q(found || null);
};

StudentProfile.find = (query = {}) => {
  const ids = query.user?.$in ? query.user.$in.map(String) : null;
  const list = profiles.filter((p) => !ids || ids.includes(String(p.user)));
  return q(list);
};

StudentProfile.findOne = (query = {}) => {
  const found = profiles.find((p) => String(p.user) === String(query.user)) || null;
  return q(found);
};

Badge.find = () => q([]);
Review.find = () => q([]);
PortfolioItem.find = () => q([]);

const app = require("../server");

function request(method, url) {
  return new Promise((resolve) => {
    const req = new EventEmitter();
    req.method = method;
    req.url = url;
    req.originalUrl = url;
    req.headers = { "content-type": "application/json" };
    req.ip = "127.0.0.1";
    req.connection = { remoteAddress: "127.0.0.1" };
    req.socket = req.connection;
    req.body = {};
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
  // 1 & 2. Empty search returns BOTH verified and unverified active students (excluding suspended)
  let res = await request("GET", "/api/profiles/students");
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.students.length, 3);
  assert(!res.data.data.students.some((s) => String(s.user._id) === String(suspendedId)));
  // Ensure no sensitive fields leaked
  for (const s of res.data.data.students) {
    assert.strictEqual(s.user.password, undefined);
    assert.strictEqual(s.collegeEmail, undefined);
  }

  // 3. Search by full name, first name, partial name, lowercase & uppercase
  for (const qStr of ["Lara", "lara", "LARA", "Samynathan", "Lara Samynathan", "Samyn"]) {
    res = await request("GET", `/api/profiles/students?search=${encodeURIComponent(qStr)}`);
    assert.strictEqual(res.status, 200);
    assert.strictEqual(res.data.data.students.length, 1, `Expected 1 result for "${qStr}"`);
    assert.strictEqual(res.data.data.students[0].user.name, "Lara Samynathan");
    assert.strictEqual(res.data.data.students[0].verificationStatus, "unverified");
  }

  // 4. Search by skill ("Java")
  res = await request("GET", "/api/profiles/students?search=Java");
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.students.length, 1);
  assert.strictEqual(res.data.data.students[0].user.name, "Arjun Kumar");
  assert.strictEqual(res.data.data.students[0].verificationStatus, "verified");

  // 5. No matching result returns empty list cleanly
  res = await request("GET", "/api/profiles/students?search=NonExistentXYZ");
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.students.length, 0);
  assert.strictEqual(res.data.data.pagination.total, 0);

  // 6. Pagination works without duplicates
  const page1 = await request("GET", "/api/profiles/students?page=1&limit=2");
  const page2 = await request("GET", "/api/profiles/students?page=2&limit=2");
  assert.strictEqual(page1.data.data.students.length, 2);
  assert.strictEqual(page2.data.data.students.length, 1);
  const ids = [
    ...page1.data.data.students.map((s) => String(s.user._id)),
    ...page2.data.data.students.map((s) => String(s.user._id)),
  ];
  assert.strictEqual(new Set(ids).size, 3, "Pagination must not return duplicates");

  // 7. Individual profile works even for newly registered student without StudentProfile yet
  res = await request("GET", `/api/profiles/students/${laraId}`);
  assert.strictEqual(res.status, 200);
  assert.strictEqual(res.data.data.profile.user.name, "Lara Samynathan");
  assert.strictEqual(res.data.data.profile.verificationStatus, "unverified");

  console.log("All Find Students discovery tests passed!");
}

runTests().catch((err) => {
  console.error("Student discovery test failed:", err);
  process.exit(1);
});
