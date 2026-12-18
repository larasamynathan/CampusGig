import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Edit3,
  ShieldCheck,
  Clock,
  AlertCircle,
  GraduationCap,
  Code2,
  Link2,
  Globe,
  Award,
  Briefcase,
  Star,
  Wallet,
  MailCheck,
} from "lucide-react";
import api from "../../services/api";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { Alert } from "../../components/ui/Alert";

interface StudentSkill {
  name: string;
  level: "beginner" | "intermediate" | "advanced";
}

interface StudentProfileData {
  collegeName: string;
  department: string;
  degree?: string;
  year: string;
  collegeEmail?: string;
  collegeEmailVerified?: boolean;
  bio?: string;
  experience?: string;
  skills: StudentSkill[];
  interests: string[];
  preferredCategories: string[];
  availability: string;
  weeklyAvailabilityHours?: number;
  verificationStatus: "unverified" | "pending" | "verified" | "rejected";
  portfolioLinks?: {
    github?: string;
    linkedin?: string;
    behance?: string;
    website?: string;
  };
  rating: number;
  reviewsCount: number;
  completedGigsCount: number;
  totalEarnings: number;
}

interface BadgeItem {
  _id: string;
  badgeName: string;
  description: string;
}

interface ProfileResponse {
  user: {
    _id: string;
    name: string;
    email: string;
    avatar?: string | null;
  };
  profile: StudentProfileData | null;
  badges: BadgeItem[];
  completionPercentage: number;
}

export default function StudentProfile() {
  const [data, setData] = useState<ProfileResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api
      .get<{ data: ProfileResponse }>("/profiles/me")
      .then((res) => {
        if (active) setData(res.data.data);
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message ?? "Failed to load profile.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) {
    return <Alert type="error" message={error} />;
  }

  const profile = data?.profile;
  const user = data?.user;
  const completion = data?.completionPercentage ?? 0;

  if (!profile) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            icon={GraduationCap}
            title="Complete your Student Profile"
            description="Add your college details, skills, and portfolio links so clients can discover and hire you."
          />
          <div className="flex justify-center pb-6">
            <Link to="/student/profile/edit">
              <Button leftIcon={<Edit3 className="w-4 h-4" />}>
                Create Student Profile
              </Button>
            </Link>
          </div>
        </CardBody>
      </Card>
    );
  }

  const statusBadge = {
    verified: { label: "Verified Student", variant: "verified" as const, Icon: ShieldCheck },
    pending: { label: "ID Under Review", variant: "yellow" as const, Icon: Clock },
    rejected: { label: "ID Rejected", variant: "red" as const, Icon: AlertCircle },
    unverified: { label: "Not Verified", variant: "slate" as const, Icon: AlertCircle },
  }[profile.verificationStatus];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header Card */}
      <Card>
        <CardBody className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <Avatar name={user?.name} src={user?.avatar} size="xl" />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-[#2A1B2D]">
                  {user?.name}
                </h1>
                <Badge variant={statusBadge.variant}>
                  <statusBadge.Icon className="w-3.5 h-3.5" />
                  {statusBadge.label}
                </Badge>
                {profile.collegeEmailVerified && (
                  <Badge variant="teal">
                    <MailCheck className="w-3.5 h-3.5" />
                    College Email Verified
                  </Badge>
                )}
              </div>
              <p className="text-sm text-slate-600 font-medium">
                {profile.degree ? `${profile.degree} · ` : ""}
                {profile.department} · {profile.year}
              </p>
              <p className="text-xs text-slate-500">{profile.collegeName}</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <Link to="/student/verification">
              <Button variant="outline" size="sm" leftIcon={<ShieldCheck className="w-4 h-4" />}>
                Verification
              </Button>
            </Link>
            <Link to="/student/profile/edit">
              <Button size="sm" leftIcon={<Edit3 className="w-4 h-4" />}>
                Edit Profile
              </Button>
            </Link>
          </div>
        </CardBody>
      </Card>

      {/* Profile Completion Bar */}
      <Card>
        <CardBody className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-[#2A1B2D]">
              Profile Completion
            </span>
            <span className="font-bold text-[#E4572E]">{completion}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-teal transition-all duration-500 rounded-full"
              style={{ width: `${completion}%` }}
            />
          </div>
          {completion < 100 && (
            <p className="text-xs text-slate-500">
              Complete your bio, skills, portfolio links, and verification to rank higher in client searches.
            </p>
          )}
        </CardBody>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Completed Gigs", value: profile.completedGigsCount, icon: Briefcase, color: "text-[#E4572E] bg-[#FCE2D9]" },
          { label: "Rating", value: profile.rating ? `${profile.rating.toFixed(1)} ★` : "New", icon: Star, color: "text-yellow-600 bg-yellow-50" },
          { label: "Total Earned", value: `₹${profile.totalEarnings}`, icon: Wallet, color: "text-[#2A1B2D] bg-[#FBE6B2]" },
          { label: "Weekly Hours", value: `${profile.weeklyAvailabilityHours ?? 10} hrs`, icon: Clock, color: "text-purple-600 bg-purple-50" },
        ].map((s) => (
          <Card key={s.label}>
            <CardBody className="flex items-center gap-3 p-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${s.color}`}>
                <s.icon className="w-5 h-5" />
              </div>
              <div>
                <p className="text-2xs text-slate-500 uppercase font-semibold">{s.label}</p>
                <p className="text-lg font-bold text-[#2A1B2D]">{s.value}</p>
              </div>
            </CardBody>
          </Card>
        ))}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">About & Experience</h3>
            </CardHeader>
            <CardBody className="space-y-4">
              <div>
                <p className="text-xs font-semibold text-slate-400 uppercase mb-1">Bio</p>
                <p className="text-sm text-[#4A354E] leading-relaxed">
                  {profile.bio || "No bio added yet."}
                </p>
              </div>
              {profile.experience && (
                <div>
                  <p className="text-xs font-semibold text-slate-400 uppercase mb-1">
                    Previous Experience
                  </p>
                  <p className="text-sm text-[#4A354E] leading-relaxed">
                    {profile.experience}
                  </p>
                </div>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">Skills & Proficiency</h3>
            </CardHeader>
            <CardBody>
              {profile.skills.length === 0 ? (
                <p className="text-sm text-slate-500">No skills added yet.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {profile.skills.map((s, idx) => (
                    <Badge
                      key={idx}
                      variant={
                        s.level === "advanced"
                          ? "teal"
                          : s.level === "intermediate"
                          ? "blue"
                          : "slate"
                      }
                      className="py-1 px-3"
                    >
                      {s.name} · <span className="capitalize">{s.level}</span>
                    </Badge>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">Portfolio Links</h3>
            </CardHeader>
            <CardBody className="space-y-2.5 text-sm">
              {profile.portfolioLinks?.github && (
                <a
                  href={profile.portfolioLinks.github}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-[#4A354E] hover:text-[#E4572E]"
                >
                  <Code2 className="w-4 h-4" /> GitHub Profile
                </a>
              )}
              {profile.portfolioLinks?.linkedin && (
                <a
                  href={profile.portfolioLinks.linkedin}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-[#4A354E] hover:text-[#E4572E]"
                >
                  <Link2 className="w-4 h-4" /> LinkedIn Profile
                </a>
              )}
              {profile.portfolioLinks?.website && (
                <a
                  href={profile.portfolioLinks.website}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-[#4A354E] hover:text-[#E4572E]"
                >
                  <Globe className="w-4 h-4" /> Personal Website
                </a>
              )}
              {!profile.portfolioLinks?.github &&
                !profile.portfolioLinks?.linkedin &&
                !profile.portfolioLinks?.website && (
                  <p className="text-slate-500 text-xs">No portfolio links added.</p>
                )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">Earned Badges</h3>
            </CardHeader>
            <CardBody>
              {!data?.badges?.length ? (
                <p className="text-xs text-slate-500">
                  Complete verification or gigs to earn badges.
                </p>
              ) : (
                <div className="space-y-3">
                  {data.badges.map((b) => (
                    <div key={b._id} className="flex items-start gap-2.5">
                      <Award className="w-4 h-4 text-[#E4572E] shrink-0 mt-0.5" />
                      <div>
                        <p className="text-xs font-semibold text-[#2A1B2D]">
                          {b.badgeName}
                        </p>
                        <p className="text-2xs text-slate-500">{b.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
