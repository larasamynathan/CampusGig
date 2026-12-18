import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Edit3,
  Building2,
  Globe,
  Mail,
  Phone,
  MapPin,
  Briefcase,
  Star,
} from "lucide-react";
import api from "../../services/api";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { Alert } from "../../components/ui/Alert";

interface ClientProfileData {
  companyName: string;
  logo?: string;
  clientType: string;
  industry?: string;
  description?: string;
  contactDetails?: {
    email?: string;
    phone?: string;
    website?: string;
    city?: string;
  };
  isStudentFriendly?: boolean;
  totalGigsPosted?: number;
  rating?: number;
}

interface PublishedGig {
  _id: string;
  title: string;
  category: string;
  status: string;
  budget: { min: number; max: number };
}

interface ClientMeResponse {
  user: {
    _id: string;
    name: string;
    email: string;
    avatar?: string | null;
  };
  profile: ClientProfileData | null;
  publishedGigs: PublishedGig[];
  completionPercentage: number;
}

export default function ClientProfile() {
  const [data, setData] = useState<ClientMeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get<{ data: ClientMeResponse }>("/profiles/me")
      .then((res) => setData(res.data.data))
      .catch((err) =>
        setError(err.response?.data?.message ?? "Failed to load client profile.")
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (error) return <Alert type="error" message={error} />;

  const profile = data?.profile;
  const user = data?.user;
  const completion = data?.completionPercentage ?? 0;

  if (!profile) {
    return (
      <Card>
        <CardBody>
          <EmptyState
            icon={Building2}
            title="Set up your Client / Company Profile"
            description="Add your company details, industry, and contact information so verified students trust your gigs."
          />
          <div className="flex justify-center pb-6">
            <Link to="/client/profile/edit">
              <Button leftIcon={<Edit3 className="w-4 h-4" />}>
                Create Client Profile
              </Button>
            </Link>
          </div>
        </CardBody>
      </Card>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <Card>
        <CardBody className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <Avatar
              name={profile.companyName || user?.name}
              src={profile.logo || user?.avatar}
              size="xl"
            />
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-[#2A1B2D]">
                  {profile.companyName}
                </h1>
                {profile.isStudentFriendly && (
                  <Badge variant="teal">Student-Friendly Client</Badge>
                )}
                <Badge variant="blue" className="capitalize">
                  {profile.clientType.replace("_", " ")}
                </Badge>
              </div>
              <p className="text-sm text-slate-600">
                Contact: {user?.name} {profile.industry ? `· ${profile.industry}` : ""}
              </p>
            </div>
          </div>

          <Link to="/client/profile/edit">
            <Button size="sm" leftIcon={<Edit3 className="w-4 h-4" />}>
              Edit Company Profile
            </Button>
          </Link>
        </CardBody>
      </Card>

      <Card>
        <CardBody className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold text-[#2A1B2D]">Profile Completion</span>
            <span className="font-bold text-[#E4572E]">{completion}%</span>
          </div>
          <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-teal transition-all duration-500 rounded-full"
              style={{ width: `${completion}%` }}
            />
          </div>
        </CardBody>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">
                Company Overview
              </h3>
            </CardHeader>
            <CardBody>
              <p className="text-sm text-[#4A354E] leading-relaxed">
                {profile.description || "No company description added yet."}
              </p>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">
                Published Gigs
              </h3>
              <Badge variant="slate">{data?.publishedGigs?.length ?? 0} gigs</Badge>
            </CardHeader>
            <CardBody>
              {!data?.publishedGigs?.length ? (
                <p className="text-sm text-slate-500">
                  No gigs published yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {data.publishedGigs.map((g) => (
                    <div key={g._id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="text-sm font-semibold text-[#2A1B2D]">
                          {g.title}
                        </p>
                        <p className="text-xs text-slate-500">
                          {g.category} · ₹{g.budget.min}–₹{g.budget.max}
                        </p>
                      </div>
                      <Badge variant="blue" className="capitalize">
                        {g.status}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">
                Contact Details
              </h3>
            </CardHeader>
            <CardBody className="space-y-3 text-sm text-[#4A354E]">
              {profile.contactDetails?.email && (
                <p className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-400" />
                  {profile.contactDetails.email}
                </p>
              )}
              {profile.contactDetails?.phone && (
                <p className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-400" />
                  {profile.contactDetails.phone}
                </p>
              )}
              {profile.contactDetails?.city && (
                <p className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {profile.contactDetails.city}
                </p>
              )}
              {profile.contactDetails?.website && (
                <a
                  href={profile.contactDetails.website}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 text-[#E4572E] hover:underline"
                >
                  <Globe className="w-4 h-4" />
                  {profile.contactDetails.website}
                </a>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4" /> Gigs Posted
                </span>
                <span className="font-bold text-[#2A1B2D]">
                  {profile.totalGigsPosted ?? data?.publishedGigs?.length ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500 flex items-center gap-1.5">
                  <Star className="w-4 h-4 text-yellow-500" /> Client Rating
                </span>
                <span className="font-bold text-[#2A1B2D]">
                  {profile.rating ? `${profile.rating.toFixed(1)} ★` : "New"}
                </span>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
