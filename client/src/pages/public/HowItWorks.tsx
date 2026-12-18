import { GraduationCap, Briefcase, Shield, Zap, Star } from "lucide-react";

const studentSteps = [
  {
    n: "1",
    title: "Sign up & verify",
    desc: "Register with your college email. Upload your college ID for one-time admin verification.",
  },
  {
    n: "2",
    title: "Build your profile",
    desc: "Add your skills, bio, portfolio links and set your availability.",
  },
  {
    n: "3",
    title: "Find the right gig",
    desc: "Browse or use AI recommendations to discover gigs that match your skills and schedule.",
  },
  {
    n: "4",
    title: "Apply & deliver",
    desc: "Submit a proposal, get hired, complete the work and get paid securely.",
  },
];

const clientSteps = [
  {
    n: "1",
    title: "Create a free account",
    desc: "Register as a client — it's free and takes under a minute.",
  },
  {
    n: "2",
    title: "Post your gig",
    desc: "Describe your project, set a beginner-friendly budget and pick a deadline.",
  },
  {
    n: "3",
    title: "Review applicants",
    desc: "Browse student profiles, portfolios and proposals. Shortlist and hire the best fit.",
  },
  {
    n: "4",
    title: "Review & pay",
    desc: "Approve delivered work and release payment securely via Razorpay.",
  },
];

export default function HowItWorks() {
  return (
    <div className="page-container py-16">
      <div className="text-center mb-14">
        <h1 className="section-title">How CampusGig Works</h1>
        <p className="section-subtitle">
          Simple steps to start freelancing or hiring
        </p>
      </div>

      <div className="grid md:grid-cols-2 gap-12">
        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#FCE2D9] border border-[#2A1B2D] flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-[#E4572E]" />
            </div>
            <h2 className="text-xl font-bold text-[#2A1B2D]">For Students</h2>
          </div>
          <div className="space-y-5">
            {studentSteps.map((s) => (
              <div key={s.n} className="flex gap-4">
                <div className="w-8 h-8 rounded-lg bg-[#E4572E] text-[#FBF6EE] border border-[#2A1B2D] text-sm font-bold flex items-center justify-center shrink-0">
                  {s.n}
                </div>
                <div>
                  <h4 className="font-semibold text-[#2A1B2D] mb-0.5">
                    {s.title}
                  </h4>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#FBE6B2] border border-[#2A1B2D] flex items-center justify-center">
              <Briefcase className="w-5 h-5 text-[#2A1B2D]" />
            </div>
            <h2 className="text-xl font-bold text-[#2A1B2D]">For Clients</h2>
          </div>
          <div className="space-y-5">
            {clientSteps.map((s) => (
              <div key={s.n} className="flex gap-4">
                <div className="w-8 h-8 rounded-lg bg-[#2A1B2D] text-[#FBF6EE] border border-[#2A1B2D] text-sm font-bold flex items-center justify-center shrink-0">
                  {s.n}
                </div>
                <div>
                  <h4 className="font-semibold text-[#2A1B2D] mb-0.5">
                    {s.title}
                  </h4>
                  <p className="text-sm text-slate-500 leading-relaxed">
                    {s.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-16 grid sm:grid-cols-3 gap-6">
        {[
          {
            icon: Shield,
            title: "Verified Students",
            desc: "Every student is college-verified.",
          },
          {
            icon: Zap,
            title: "Secure Payments",
            desc: "Razorpay-powered safe transactions.",
          },
          {
            icon: Star,
            title: "Quality Work",
            desc: "Ratings and reviews on every gig.",
          },
        ].map((f) => (
          <div key={f.title} className="card p-5 flex items-start gap-4">
            <div className="w-10 h-10 rounded-xl bg-[#FCE2D9] border border-[#2A1B2D] flex items-center justify-center shrink-0">
              <f.icon className="w-5 h-5 text-[#E4572E]" />
            </div>
            <div>
              <h4 className="font-semibold text-[#2A1B2D] text-sm mb-0.5">
                {f.title}
              </h4>
              <p className="text-xs text-slate-500">{f.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
