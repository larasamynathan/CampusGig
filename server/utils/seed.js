// server/utils/seed.js
require("dotenv").config();
const { connectDB, disconnectDB } = require("../config/db");
const {
  User,
  StudentProfile,
  ClientProfile,
  Skill,
  Gig,
  GigApplication,
  Availability,
  Badge,
} = require("../models");

const SKILLS_DATA = [
  { name: "Figma UI Design", slug: "figma-ui-design", category: "Design" },
  { name: "Canva Graphic Design", slug: "canva-graphic-design", category: "Design" },
  { name: "React.js", slug: "react-js", category: "Coding" },
  { name: "Node.js", slug: "node-js", category: "Coding" },
  { name: "Python Scripting", slug: "python-scripting", category: "Coding" },
  { name: "Technical Content Writing", slug: "technical-content-writing", category: "Writing" },
  { name: "Reels & Shorts Video Editing", slug: "reels-shorts-video-editing", category: "Editing" },
  { name: "Excel & Google Sheets", slug: "excel-google-sheets", category: "Data Entry" },
  { name: "DSA & C++ Tutoring", slug: "dsa-cpp-tutoring", category: "Tutoring" },
  { name: "Instagram Growth Marketing", slug: "instagram-growth-marketing", category: "Marketing" },
];

const STUDENTS_DATA = [
  {
    name: "Ananya Verma",
    email: "ananya.verma@demo.campusgig.in",
    password: "DemoUser@123",
    role: "student",
    isEmailVerified: true,
    profile: {
      collegeName: "NIT Trichy",
      department: "Computer Science & Engineering",
      year: "3rd Year",
      collegeEmail: "ananya21cs@nitt.edu",
      bio: "Full-stack MERN developer and UI designer passionate about helping startups ship clean MVPs.",
      interests: ["Web Development", "UI/UX", "EdTech"],
      availability: "available",
      verificationStatus: "verified",
      portfolioLinks: {
        github: "https://github.com/ananya-demo",
        linkedin: "https://linkedin.com/in/ananya-demo",
      },
      rating: 4.9,
      reviewsCount: 8,
      completedGigsCount: 10,
      totalEarnings: 14500,
    },
    skillSlugs: ["react-js", "node-js", "figma-ui-design"],
  },
  {
    name: "Rohan Deshmukh",
    email: "rohan.deshmukh@demo.campusgig.in",
    password: "DemoUser@123",
    role: "student",
    isEmailVerified: true,
    profile: {
      collegeName: "Symbiosis Institute of Computer Studies",
      department: "BBA IT",
      year: "2nd Year",
      collegeEmail: "rohan.d@sicsr.ac.in",
      bio: "Visual storyteller creating high-converting Canva creatives, event posters, and Instagram Reels.",
      interests: ["Graphic Design", "Social Media", "Video Editing"],
      availability: "available",
      verificationStatus: "verified",
      portfolioLinks: {
        behance: "https://behance.net/rohan-demo",
      },
      rating: 4.7,
      reviewsCount: 6,
      completedGigsCount: 7,
      totalEarnings: 9800,
    },
    skillSlugs: ["canva-graphic-design", "reels-shorts-video-editing", "instagram-growth-marketing"],
  },
  {
    name: "Karthik Nair",
    email: "karthik.nair@demo.campusgig.in",
    password: "DemoUser@123",
    role: "student",
    isEmailVerified: true,
    profile: {
      collegeName: "Anna University, CEG",
      department: "Information Technology",
      year: "4th Year",
      collegeEmail: "karthik.it@ceg.annauniv.edu",
      bio: "Python automation enthusiast, data analyst, and C++/DSA peer mentor.",
      interests: ["Data Automation", "Mentoring", "Technical Writing"],
      availability: "busy",
      verificationStatus: "pending",
      portfolioLinks: {
        github: "https://github.com/karthik-demo",
      },
      rating: 4.8,
      reviewsCount: 4,
      completedGigsCount: 5,
      totalEarnings: 6200,
    },
    skillSlugs: ["python-scripting", "excel-google-sheets", "dsa-cpp-tutoring"],
  },
];

const CLIENTS_DATA = [
  {
    name: "Meera Nair",
    email: "meera.client@demo.campusgig.in",
    password: "DemoUser@123",
    role: "client",
    isEmailVerified: true,
    profile: {
      companyName: "CraftBox Studio",
      clientType: "startup",
      description: "Boutique D2C & creative agency hiring college talent for quick digital sprints.",
      contactDetails: {
        email: "hello@craftbox.demo",
        website: "https://craftbox.demo",
        city: "Bengaluru",
      },
      isStudentFriendly: true,
      totalGigsPosted: 4,
      rating: 4.9,
    },
  },
  {
    name: "Siddharth Rao",
    email: "siddharth.client@demo.campusgig.in",
    password: "DemoUser@123",
    role: "client",
    isEmailVerified: true,
    profile: {
      companyName: "EduSpark Labs",
      clientType: "startup",
      description: "Student-focused edtech startup building micro-courses and interactive study guides.",
      contactDetails: {
        email: "team@eduspark.demo",
        website: "https://eduspark.demo",
        city: "Hyderabad",
      },
      isStudentFriendly: true,
      totalGigsPosted: 3,
      rating: 4.8,
    },
  },
];

async function upsertUser(userData) {
  let user = await User.findOne({ email: userData.email });
  if (!user) {
    user = await User.create({
      name: userData.name,
      email: userData.email,
      password: userData.password,
      role: userData.role,
      isEmailVerified: userData.isEmailVerified,
      accountStatus: "active",
    });
  }
  return user;
}

async function seed() {
  if (!process.env.MONGO_URI && !process.env.MONGODB_URI) {
    console.error("❌ MONGO_URI is not set in server/.env. Configure MongoDB Atlas first.");
    process.exit(1);
  }

  await connectDB();
  console.log("🌱 Seeding CampusGig database (idempotent mode)...");

  // 1. Seed Skills
  const skillMap = new Map();
  for (const s of SKILLS_DATA) {
    const doc = await Skill.findOneAndUpdate(
      { slug: s.slug },
      { $setOnInsert: s },
      { upsert: true, new: true }
    );
    skillMap.set(s.slug, doc);
  }
  console.log(`✅ Skills ready: ${skillMap.size}`);

  // 2. Seed Admin User
  await upsertUser({
    name: "CampusGig Admin",
    email: "admin@demo.campusgig.in",
    password: "DemoAdmin@123",
    role: "admin",
    isEmailVerified: true,
  });

  // 3. Seed Students + Profiles + Availability + Badges
  const studentUsers = [];
  for (const s of STUDENTS_DATA) {
    const user = await upsertUser(s);
    studentUsers.push(user);

    const mappedSkills = s.skillSlugs
      .map((slug) => skillMap.get(slug))
      .filter(Boolean)
      .map((sk, idx) => ({
        skill: sk._id,
        name: sk.name,
        level: idx === 0 ? "advanced" : "intermediate",
      }));

    await StudentProfile.findOneAndUpdate(
      { user: user._id },
      {
        $setOnInsert: {
          user: user._id,
          ...s.profile,
          skills: mappedSkills,
        },
      },
      { upsert: true, new: true }
    );

    await Availability.findOneAndUpdate(
      { student: user._id },
      {
        $setOnInsert: {
          student: user._id,
          availabilityStatus: s.profile.availability,
          hoursPerWeek: 12,
          preferredDays: ["Friday", "Saturday", "Sunday"],
        },
      },
      { upsert: true, new: true }
    );

    if (s.profile.verificationStatus === "verified") {
      await Badge.findOneAndUpdate(
        { student: user._id, badgeCode: "VERIFIED_CAMPUS" },
        {
          $setOnInsert: {
            student: user._id,
            badgeName: "Verified Campus Talent",
            badgeCode: "VERIFIED_CAMPUS",
            description: "Completed college email and student ID verification.",
          },
        },
        { upsert: true, new: true }
      );
    }
  }
  console.log(`✅ Student profiles ready: ${studentUsers.length}`);

  // 4. Seed Clients + Profiles
  const clientUsers = [];
  for (const c of CLIENTS_DATA) {
    const user = await upsertUser(c);
    clientUsers.push(user);

    await ClientProfile.findOneAndUpdate(
      { user: user._id },
      {
        $setOnInsert: {
          user: user._id,
          ...c.profile,
        },
      },
      { upsert: true, new: true }
    );
  }
  console.log(`✅ Client profiles ready: ${clientUsers.length}`);

  // 5. Seed Gigs
  const inDays = (days) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const gigsData = [
    {
      title: "Design 5 Instagram Carousel Posts for Campus Launch",
      description:
        "Looking for a creative student designer to craft 5 clean, modern Instagram carousel posts in Canva or Figma using our brand colors.",
      category: "Design",
      requiredSkills: [skillMap.get("canva-graphic-design")?._id, skillMap.get("figma-ui-design")?._id].filter(Boolean),
      skillTags: ["Canva", "Figma", "Social Media"],
      budget: { min: 300, max: 500, currency: "INR" },
      deadline: inDays(5),
      estimatedWorkload: "3-4 hours",
      experienceLevel: "beginner",
      isBeginnerFriendly: true,
      client: clientUsers[0]._id,
      status: "open",
    },
    {
      title: "Build Responsive React Landing Page Section",
      description:
        "Need a Tailwind CSS + React component for our product pricing and FAQ section. Clean code and mobile responsiveness required.",
      category: "Coding",
      requiredSkills: [skillMap.get("react-js")?._id].filter(Boolean),
      skillTags: ["React.js", "Tailwind CSS", "Responsive"],
      budget: { min: 800, max: 1500, currency: "INR" },
      deadline: inDays(7),
      estimatedWorkload: "6-8 hours",
      experienceLevel: "intermediate",
      isBeginnerFriendly: true,
      client: clientUsers[0]._id,
      status: "open",
    },
    {
      title: "Edit 3 Short-Form Product Demo Reels (30s each)",
      description:
        "We have raw screen recordings and voiceover clips. Need crisp cuts, captions, and background music for 3 Instagram Reels.",
      category: "Editing",
      requiredSkills: [skillMap.get("reels-shorts-video-editing")?._id].filter(Boolean),
      skillTags: ["Reels", "Captions", "Video Editing"],
      budget: { min: 400, max: 750, currency: "INR" },
      deadline: inDays(4),
      estimatedWorkload: "4 hours",
      experienceLevel: "beginner",
      isBeginnerFriendly: true,
      client: clientUsers[0]._id,
      status: "open",
    },
    {
      title: "Write 2 Beginner-Friendly Python Tutorial Articles",
      description:
        "Write two 800-word tutorials explaining Python lists, dictionaries, and list comprehensions with clear examples for 1st-year students.",
      category: "Writing",
      requiredSkills: [skillMap.get("technical-content-writing")?._id, skillMap.get("python-scripting")?._id].filter(Boolean),
      skillTags: ["Python", "Technical Writing", "Tutorials"],
      budget: { min: 350, max: 600, currency: "INR" },
      deadline: inDays(6),
      estimatedWorkload: "4-5 hours",
      experienceLevel: "beginner",
      isBeginnerFriendly: true,
      client: clientUsers[1]._id,
      status: "open",
    },
    {
      title: "Clean & Format 300-Row College Event Spreadsheet",
      description:
        "Remove duplicates, standardize phone numbers, and add summary pivot formulas in Google Sheets for our campus webinar registrations.",
      category: "Data Entry",
      requiredSkills: [skillMap.get("excel-google-sheets")?._id].filter(Boolean),
      skillTags: ["Google Sheets", "Excel", "Data Cleaning"],
      budget: { min: 200, max: 400, currency: "INR" },
      deadline: inDays(3),
      estimatedWorkload: "2-3 hours",
      experienceLevel: "beginner",
      isBeginnerFriendly: true,
      client: clientUsers[1]._id,
      status: "open",
    },
    {
      title: "1-on-1 DSA & Recursion Doubt-Clearing Sessions (3 hrs)",
      description:
        "Looking for a senior CS/IT student to conduct three 1-hour online tutoring sessions on recursion, trees, and basic dynamic programming.",
      category: "Tutoring",
      requiredSkills: [skillMap.get("dsa-cpp-tutoring")?._id].filter(Boolean),
      skillTags: ["DSA", "C++", "Tutoring"],
      budget: { min: 600, max: 900, currency: "INR" },
      deadline: inDays(10),
      estimatedWorkload: "3 hours",
      experienceLevel: "intermediate",
      isBeginnerFriendly: true,
      client: clientUsers[1]._id,
      status: "open",
    },
  ];

  const seededGigs = [];
  for (const g of gigsData) {
    const gig = await Gig.findOneAndUpdate(
      { title: g.title, client: g.client },
      { $setOnInsert: g },
      { upsert: true, new: true }
    );
    seededGigs.push(gig);
  }
  console.log(`✅ Gigs ready: ${seededGigs.length}`);

  // 6. Seed GigApplications (compound unique index: gig + student)
  const applicationsData = [
    {
      gig: seededGigs[0]._id,
      student: studentUsers[1]._id,
      proposal:
        "Hi Meera! I have designed 20+ Instagram carousels for college fests in Canva and Figma. I can deliver all 5 slides within 3 days.",
      proposedPrice: 450,
      estimatedDays: 3,
      status: "shortlisted",
    },
    {
      gig: seededGigs[1]._id,
      student: studentUsers[0]._id,
      proposal:
        "I build React + Tailwind interfaces daily and can deliver a clean, accessible, mobile-first pricing & FAQ section with smooth transitions.",
      proposedPrice: 1200,
      estimatedDays: 4,
      status: "pending",
    },
    {
      gig: seededGigs[2]._id,
      student: studentUsers[1]._id,
      proposal:
        "I edit short-form reels with dynamic captions and synced audio. Happy to share a 15-second sample cut first!",
      proposedPrice: 600,
      estimatedDays: 3,
      status: "pending",
    },
    {
      gig: seededGigs[3]._id,
      student: studentUsers[2]._id,
      proposal:
        "I regularly mentor 1st-year students in Python and can write clear, example-driven articles with runnable snippets.",
      proposedPrice: 500,
      estimatedDays: 4,
      status: "pending",
    },
    {
      gig: seededGigs[4]._id,
      student: studentUsers[2]._id,
      proposal:
        "I can clean, deduplicate, and set up automated summary formulas in Google Sheets within 24 hours.",
      proposedPrice: 300,
      estimatedDays: 1,
      status: "accepted",
    },
  ];

  let appCount = 0;
  for (const a of applicationsData) {
    await GigApplication.findOneAndUpdate(
      { gig: a.gig, student: a.student },
      { $setOnInsert: a },
      { upsert: true, new: true }
    );
    appCount += 1;
  }

  // Sync applicantsCount accurately
  for (const gig of seededGigs) {
    const count = await GigApplication.countDocuments({ gig: gig._id });
    await Gig.findByIdAndUpdate(gig._id, { applicantsCount: count });
  }
  console.log(`✅ Applications ready: ${appCount}`);

  console.log("🎉 CampusGig seed completed without duplicates!");
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error("❌ Seed failed:", err);
  await disconnectDB();
  process.exit(1);
});
