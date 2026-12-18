import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  ShieldCheck,
  ArrowRight,
  Lock,
  Sparkles,
  FileCheck2,
  Star,
} from "lucide-react";
import api from "../../services/api";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { CategoryCard } from "../../components/marketplace/CategoryCard";
import { GigCard, type GigCardData } from "../../components/marketplace/GigCard";

const SAMPLE_FEATURED_GIGS: GigCardData[] = [
  {
    _id: "sample-1",
    title: "Clean 5-slide Instagram carousel & event poster in Canva or Figma",
    description:
      "Fast turnaround for college fests, student clubs, and D2C launches with editable source files.",
    category: "Design",
    skillTags: ["Figma", "Canva", "Social Media"],
    budget: { min: 350, max: 350 },
    deadline: new Date(Date.now() + 3 * 86400000).toISOString(),
    estimatedWorkload: "2 days delivery",
    experienceLevel: "beginner",
    studentName: "Rohan Kulkarni",
    collegeInfo: "COEP Pune · 2nd Year",
    rating: 4.9,
    isSample: true,
    coverImage:
      "https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=800&q=80",
  },
  {
    _id: "sample-2",
    title: "Responsive React + Tailwind landing page with contact form",
    description:
      "Mobile-first single-page site built cleanly in TypeScript with deploy-ready code.",
    category: "Coding",
    skillTags: ["React", "TypeScript", "Tailwind"],
    budget: { min: 900, max: 900 },
    deadline: new Date(Date.now() + 5 * 86400000).toISOString(),
    estimatedWorkload: "4 days delivery",
    experienceLevel: "intermediate",
    studentName: "Ananya Subramanian",
    collegeInfo: "NIT Trichy · 3rd Year",
    rating: 5.0,
    isSample: true,
    coverImage:
      "https://images.unsplash.com/photo-1498050108023-c5249f4df085?auto=format&fit=crop&w=800&q=80",
  },
  {
    _id: "sample-3",
    title: "Edit 3 crisp 30-second product demo reels with synced captions",
    description:
      "Paced cuts, clean subtitles, and royalty-free background audio ready for Instagram & Shorts.",
    category: "Video Editing",
    skillTags: ["Premiere Pro", "Captions", "Reels"],
    budget: { min: 500, max: 500 },
    deadline: new Date(Date.now() + 3 * 86400000).toISOString(),
    estimatedWorkload: "3 days delivery",
    experienceLevel: "beginner",
    studentName: "Devika Menon",
    collegeInfo: "Christ University · 2nd Year",
    rating: 4.8,
    isSample: true,
    coverImage:
      "https://images.unsplash.com/photo-1574717024653-61fd2cf4d44d?auto=format&fit=crop&w=800&q=80",
  },
  {
    _id: "sample-4",
    title: "Structured Python & DSA doubt-clearing notes + 2hr session",
    description:
      "Clear handwritten-style PDF notes and live walkthroughs for 1st-year engineering courses.",
    category: "Tutoring",
    skillTags: ["Python", "DSA", "Notes"],
    budget: { min: 250, max: 250 },
    deadline: new Date(Date.now() + 2 * 86400000).toISOString(),
    estimatedWorkload: "2 days delivery",
    experienceLevel: "beginner",
    studentName: "Siddharth Verma",
    collegeInfo: "IIIT Hyderabad · 4th Year",
    rating: 4.9,
    isSample: true,
    coverImage:
      "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=800&q=80",
  },
];

const HERO_CHIPS = ["Design", "Coding", "Writing", "Video", "Tutoring"];

const STEPS = [
  {
    num: "01",
    title: "Verify your campus identity",
    desc: "Students confirm their college email and upload a valid student ID. Clients post a clear brief with a fixed budget in Rs.",
  },
  {
    num: "02",
    title: "Agree on scope & start a contract",
    desc: "Review proposals, compare student portfolios, and lock in an agreed price, deadline, and revision limit before work begins.",
  },
  {
    num: "03",
    title: "Deliver, review & settle safely",
    desc: "Students upload files inside the project workspace. Clients review, request revisions if needed, and approve payment.",
  },
];

const STORIES = [
  {
    quote:
      "I picked up two Rs.400 poster gigs between lab sessions. Having a verified college badge made clients reply right away.",
    name: "Prerna Joshi",
    meta: "B.Des, 2nd Year · MIT Pune",
  },
  {
    quote:
      "We needed someone to clean a 400-row survey sheet and build a quick React form. Got three thoughtful student proposals in one evening.",
    name: "Arjun Malhotra",
    meta: "Founder, PaperTrail Co. (Client)",
  },
  {
    quote:
      "Exam Mode meant I didn't miss deadlines during end-sems, and my approved gigs went straight into a portfolio link I sent for internships.",
    name: "Harshvardhan Nair",
    meta: "B.Tech IT, 3rd Year · VIT Vellore",
  },
];

export default function Landing() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState("");
  const [gigs, setGigs] = useState<GigCardData[]>([]);
  const [usingSamples, setUsingSamples] = useState(false);

  useEffect(() => {
    api
      .get("/gigs?limit=4")
      .then((res) => {
        const fetched = res.data.data ?? [];
        if (fetched.length > 0) {
          setGigs(fetched);
          setUsingSamples(false);
        } else {
          setGigs(SAMPLE_FEATURED_GIGS);
          setUsingSamples(true);
        }
      })
      .catch(() => {
        setGigs(SAMPLE_FEATURED_GIGS);
        setUsingSamples(true);
      });
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/gigs?search=${encodeURIComponent(q)}` : "/gigs");
  };

  return (
    <div className="overflow-x-hidden">
      {/* ===== 1. ASYMMETRIC HERO ===== */}
      <section className="py-14 sm:py-20 border-b-[1.5px] border-[#D8CBB8]">
        <div className="page-container">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Left-aligned editorial column */}
            <div className="lg:col-span-7 space-y-7">
              <h1
                className="text-4xl sm:text-6xl lg:text-[68px] font-extrabold text-[#2A1B2D] leading-[1.03] tracking-tight"
                style={{ fontFamily: "var(--font-display)" }}
              >
                Hire{" "}
                <span className="relative inline-block">
                  verified students
                  <svg
                    viewBox="0 0 260 18"
                    fill="none"
                    className="absolute -bottom-2 left-0 w-full h-3.5 text-[#F4B942]"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M3 12C48 4 95 16 142 8C188 1 224 13 257 6"
                      stroke="currentColor"
                      strokeWidth="5"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>{" "}
                for digital work that fits real budgets.
              </h1>

              <p className="text-base sm:text-lg text-[#4A354E] max-w-xl leading-relaxed">
                Built for college students in India. Discover starter gigs from
                Rs.100, verified campus profiles, and escrow-protected milestone
                payments without the noise of crowded global job boards.
              </p>

              {/* Search Bar */}
              <form
                onSubmit={handleSearch}
                className="flex flex-col sm:flex-row gap-2.5 max-w-xl"
              >
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#6E5A72] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="What skill do you need? e.g. logo design, React, notes"
                    className="w-full pl-11 pr-4 py-3.5 rounded-2xl bg-[#FBF6EE] border-[1.5px] border-[#2A1B2D] shadow-[3px_3px_0px_#D8CBB8] text-sm text-[#2A1B2D] placeholder-[#6E5A72] outline-none focus:ring-2 focus:ring-[#F4B942]"
                  />
                </div>
                <Button type="submit" size="lg" className="shrink-0">
                  Search Gigs
                </Button>
              </form>

              {/* Popular Category Chips */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs font-bold uppercase tracking-wider text-[#6E5A72] mr-1">
                  Popular:
                </span>
                {HERO_CHIPS.map((chip) => (
                  <Link
                    key={chip}
                    to={`/gigs?category=${encodeURIComponent(
                      chip === "Video" ? "Video Editing" : chip
                    )}`}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-[#FBF6EE] border-[1.5px] border-[#D8CBB8] text-[#2A1B2D] hover:bg-[#EDE5FA] hover:border-[#2A1B2D] transition-colors"
                  >
                    {chip}
                  </Link>
                ))}
              </div>
            </div>

            {/* Right Asymmetric Sticker Stack */}
            <div className="lg:col-span-5 relative space-y-4">
              <div className="card p-5 border-[1.5px] border-[#2A1B2D] shadow-[5px_5px_0px_#2A1B2D] rotate-1 bg-[#FBF6EE]">
                <div className="flex items-center justify-between mb-3">
                  <Badge variant="marigold">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified Student Profiles
                  </Badge>
                  <span className="text-xs font-bold text-[#6E5A72]">
                    Starter gigs from Rs.100
                  </span>
                </div>
                <img
                  src="https://images.unsplash.com/photo-1522071820081-009f0129c71c?auto=format&fit=crop&w=900&q=80"
                  alt="College students collaborating on digital projects"
                  className="w-full h-48 object-cover rounded-xl border-[1.5px] border-[#2A1B2D]"
                />
                <div className="mt-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-bold text-[#2A1B2D] text-sm">
                      Campus-tested talent, clear deliverables
                    </p>
                    <p className="text-xs text-[#4A354E]">
                      College email OTP + ID verification reviewed by admins.
                    </p>
                  </div>
                  <Link
                    to="/register?role=student"
                    className="btn btn-secondary btn-sm shrink-0"
                  >
                    Join
                  </Link>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 -rotate-1">
                <div className="p-4 rounded-2xl bg-[#EDE5FA] border-[1.5px] border-[#2A1B2D] shadow-[3px_3px_0px_#2A1B2D]">
                  <p className="text-xs font-bold text-[#2A1B2D]">
                    Escrow-Protected
                  </p>
                  <p className="text-xs text-[#4A354E] mt-1">
                    Review deliverables before approving final release.
                  </p>
                </div>
                <div className="p-4 rounded-2xl bg-[#FBE6B2] border-[1.5px] border-[#2A1B2D] shadow-[3px_3px_0px_#2A1B2D]">
                  <p className="text-xs font-bold text-[#2A1B2D]">
                    Exam-Friendly
                  </p>
                  <p className="text-xs text-[#4A354E] mt-1">
                    Set weekly hours around classes &amp; semester exams.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ===== 2. VARIED CATEGORY BENTO GRID ===== */}
      <section className="py-16 sm:py-20">
        <div className="page-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="section-title">Browse by discipline</h2>
              <p className="section-subtitle">
                Short-term digital services students actually excel at.
              </p>
            </div>
            <Link
              to="/gigs"
              className="text-sm font-bold text-[#E4572E] hover:underline inline-flex items-center gap-1"
            >
              View all categories <ArrowRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <CategoryCard
              label="Coding"
              value="coding"
              iconName="Code2"
              subtitle="React pages, bug fixes, Python scripts, portfolio sites"
              featured
              className="sm:col-span-2"
            />
            <CategoryCard
              label="Design"
              value="design"
              iconName="Palette"
              subtitle="Canva decks, Figma UI, event posters"
            />
            <CategoryCard
              label="Video Editing"
              value="video-editing"
              iconName="Video"
              subtitle="Reels, YouTube cuts, subtitles"
            />
            <CategoryCard
              label="Writing"
              value="writing"
              iconName="PenTool"
              subtitle="Tech blogs, docs, study guides"
            />
            <CategoryCard
              label="Tutoring"
              value="tutoring"
              iconName="GraduationCap"
              subtitle="1-on-1 DSA, math, exam prep"
            />
            <CategoryCard
              label="Social Media"
              value="marketing"
              iconName="Megaphone"
              subtitle="Content calendars & campus outreach"
            />
            <CategoryCard
              label="Data Entry"
              value="data-entry"
              iconName="Database"
              subtitle="Sheets cleanup, formatting & research"
            />
          </div>
        </div>
      </section>

      {/* ===== 3. FEATURED GIGS ROW ===== */}
      <section className="py-16 sm:py-20 border-t-[1.5px] border-[#D8CBB8] bg-[#FBF6EE]/60">
        <div className="page-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="section-title">Featured student gigs</h2>
                {usingSamples && <Badge variant="lilac">Sample Preview</Badge>}
              </div>
              <p className="section-subtitle">
                {usingSamples
                  ? "Realistic sample listings showing how student gigs appear once posted."
                  : "Live open gigs posted by clients on CampusGig."}
              </p>
            </div>
            <Link to="/gigs">
              <Button variant="outline" size="sm">
                Explore Marketplace
              </Button>
            </Link>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {gigs.map((gig) => (
              <GigCard
                key={gig._id}
                gig={gig}
                detailHref={gig.isSample ? "/gigs" : `/gigs/${gig._id}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ===== 4. HOW IT WORKS (LARGE EDITORIAL NUMBERS) ===== */}
      <section className="py-16 sm:py-20 border-t-[1.5px] border-[#D8CBB8]">
        <div className="page-container">
          <div className="max-w-2xl mb-12">
            <h2 className="section-title">How CampusGig works</h2>
            <p className="section-subtitle">
              Straightforward from brief to final deliverable—no convoluted
              bidding wars.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {STEPS.map((s) => (
              <div key={s.num} className="card p-6 sm:p-7 space-y-4">
                <span
                  className="block text-5xl sm:text-6xl font-extrabold text-[#E4572E] leading-none"
                  style={{ fontFamily: "var(--font-display)" }}
                >
                  {s.num}
                </span>
                <h3 className="text-xl font-bold text-[#2A1B2D]">{s.title}</h3>
                <p className="text-sm text-[#4A354E] leading-relaxed">
                  {s.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== 5. ESCROW & SAFETY ON DARK PLUM ===== */}
      <section className="py-16 sm:py-20 bg-[#2A1B2D] text-[#FBF6EE] border-y-[2px] border-[#2A1B2D]">
        <div className="page-container">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <Badge variant="marigold">Payment &amp; Safety</Badge>
              <h2 className="text-3xl sm:text-4xl font-extrabold text-[#FBF6EE] leading-tight">
                Protected contracts before a single file is sent.
              </h2>
              <p className="text-sm sm:text-base text-[#D8CBB8] leading-relaxed">
                Every accepted proposal generates a structured contract with an
                agreed price, deadline, and revision cap. Clients review
                watermarked or authorized deliverables inside the workspace, and
                payment records track gross amount, 10% platform fee, and
                student net earnings transparently.
              </p>
              <div className="flex flex-wrap gap-3 pt-2">
                <Link to="/how-it-works">
                  <Button variant="secondary">Read Safety Guide</Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid sm:grid-cols-2 gap-4">
              {[
                {
                  icon: ShieldCheck,
                  title: "Verified College IDs",
                  desc: "Institutional email OTP + manual admin ID review before students earn the verified badge.",
                },
                {
                  icon: Lock,
                  title: "Protected Deliverables",
                  desc: "Project files are stored privately and served only to the contract client & student.",
                },
                {
                  icon: FileCheck2,
                  title: "Clear Revision Caps",
                  desc: "Both parties see the revision limit and full feedback timeline inside the workspace.",
                },
                {
                  icon: Sparkles,
                  title: "Transparent Breakdown",
                  desc: "Starter gigs from Rs.100 with clear commission math calculated on the backend.",
                },
              ].map((item) => (
                <div
                  key={item.title}
                  className="p-5 rounded-2xl bg-[#3A273E] border border-[#5A425E] space-y-2.5"
                >
                  <item.icon className="w-5 h-5 text-[#F4B942]" />
                  <h3 className="text-base font-bold text-[#FBF6EE]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#D8CBB8] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ===== 6. STUDENT STORIES ===== */}
      <section className="py-16 sm:py-20">
        <div className="page-container">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <h2 className="section-title">Stories from the campus desk</h2>
              <p className="section-subtitle">
                How students and small teams use CampusGig around coursework.
              </p>
            </div>
            <Badge variant="sand">Sample Stories</Badge>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {STORIES.map((s) => (
              <div
                key={s.name}
                className="card p-6 flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex gap-1 text-[#F4B942]">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Star
                        key={i}
                        className="w-4 h-4 fill-[#F4B942] text-[#2A1B2D]"
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#2A1B2D] leading-relaxed">
                    &ldquo;{s.quote}&rdquo;
                  </p>
                </div>
                <div className="pt-4 border-t-[1.5px] border-[#D8CBB8]">
                  <p className="text-sm font-bold text-[#2A1B2D]">{s.name}</p>
                  <p className="text-xs text-[#6E5A72]">{s.meta}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ===== 7. FINAL CTA BANNER ===== */}
      <section className="py-8">
        <div className="page-container">
          <div className="rounded-2xl bg-[#F4B942] border-[1.5px] border-[#2A1B2D] shadow-[5px_5px_0px_#2A1B2D] p-8 sm:p-12 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <h2 className="text-2xl sm:text-3xl font-extrabold text-[#2A1B2D]">
                Ready to post a brief or land your first gig?
              </h2>
              <p className="text-sm sm:text-base text-[#2A1B2D]/85">
                Create a free student or client account in under two minutes.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link to="/register?role=student">
                <Button size="lg">Join as Student</Button>
              </Link>
              <Link to="/register?role=client">
                <Button variant="outline" size="lg">
                  Post a Gig
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
