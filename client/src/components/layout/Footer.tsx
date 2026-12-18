import { useState } from "react";
import { Link } from "react-router-dom";
import { Share2, Link2, Code2, Mail, ArrowRight } from "lucide-react";
import { useToast } from "../../contexts/ToastContext";

const links = {
  Marketplace: [
    { label: "Explore Gigs", to: "/gigs" },
    { label: "How It Works", to: "/how-it-works" },
    { label: "Post a Gig", to: "/register?role=client" },
    { label: "Join as Student", to: "/register?role=student" },
  ],
  Resources: [
    { label: "About CampusGig", to: "/about" },
    { label: "Sign In", to: "/login" },
    { label: "Reset Password", to: "/forgot-password" },
  ],
  Legal: [
    { label: "Privacy Policy", to: "/privacy" },
    { label: "Terms of Service", to: "/terms" },
  ],
};

export function Footer() {
  const { showToast } = useToast();
  const [email, setEmail] = useState("");

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    showToast("Subscribed to CampusGig campus updates!", "success");
    setEmail("");
  };

  return (
    <footer className="bg-[#2A1B2D] text-[#FBF6EE] border-t-[2px] border-[#2A1B2D] mt-20">
      <div className="page-container py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          {/* Brand + Newsletter */}
          <div className="md:col-span-5 space-y-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-xl bg-[#E4572E] border-[1.5px] border-[#FBF6EE] flex items-center justify-center text-[#FBF6EE] font-extrabold text-sm">
                CG
              </span>
              <span
                className="text-xl font-extrabold text-[#FBF6EE]"
                style={{ fontFamily: "var(--font-display)" }}
              >
                CampusGig
              </span>
            </Link>
            <p className="text-sm text-[#D8CBB8] leading-relaxed max-w-sm">
              Built for verified college students across India. Land starter
              gigs from Rs.100, gain real client feedback, and build a portfolio
              around your semester schedule.
            </p>

            <form onSubmit={handleSubscribe} className="max-w-sm space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-[#F4B942]">
                Campus Digest Newsletter
              </label>
              <div className="flex gap-2">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@college.edu.in"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-[#FBF6EE] text-[#2A1B2D] text-sm placeholder-[#6E5A72] border-[1.5px] border-[#D8CBB8] outline-none focus:ring-2 focus:ring-[#F4B942]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-[#E4572E] text-[#FBF6EE] font-semibold text-sm border-[1.5px] border-[#FBF6EE]/40 hover:bg-[#C9441E] transition-colors inline-flex items-center gap-1"
                >
                  Join <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>
          </div>

          {/* Link columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
            {Object.entries(links).map(([heading, items]) => (
              <div key={heading}>
                <h4 className="text-xs font-bold uppercase tracking-widest text-[#F4B942] mb-4">
                  {heading}
                </h4>
                <ul className="space-y-2.5">
                  {items.map((l) => (
                    <li key={l.to + l.label}>
                      <Link
                        to={l.to}
                        className="text-sm text-[#D8CBB8] hover:text-[#FBF6EE] transition-colors"
                      >
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#4A354E] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#D8CBB8]">
          <span>© 2026 CampusGig. Built for college students in India.</span>
          <div className="flex items-center gap-2.5">
            {[Share2, Link2, Code2, Mail].map((Icon, i) => (
              <a
                key={i}
                href="#top"
                aria-label="CampusGig link"
                className="w-8 h-8 rounded-xl border border-[#4A354E] hover:border-[#F4B942] hover:text-[#F4B942] flex items-center justify-center transition-colors"
              >
                <Icon className="w-3.5 h-3.5" />
              </a>
            ))}
          </div>
        </div>
      </div>
    </footer>
  );
}
