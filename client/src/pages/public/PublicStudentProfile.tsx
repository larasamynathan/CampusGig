import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ShieldCheck,
  GraduationCap,
  Star,
  Briefcase,
  FolderKanban,
  Code2,
  Globe,
  ExternalLink,
  Award,
  Calendar,
} from "lucide-react";
import api from "../../services/api";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Skeleton } from "../../components/ui/Skeleton";
import { EmptyState } from "../../components/ui/EmptyState";
import { formatDate } from "../../lib/utils";
import type { PortfolioProject, ReviewItem, ReviewSummary } from "../../types";

interface PublicStudentData {
  profile: {
    user: { _id: string; name: string; avatar?: string | null };
    collegeName: string;
    department: string;
    degree?: string;
    year: string;
    collegeEmail?: string;
    collegeEmailVerified: boolean;
    verificationStatus: string;
    bio?: string;
    experience?: string;
    skills: { name: string; level: string }[];
    portfolioLinks?: {
      github?: string;
      linkedin?: string;
      behance?: string;
      website?: string;
    };
    completedGigsCount: number;
    rating: number;
    totalReviews: number;
  };
  badges: { _id: string; name: string; description: string }[];
  reviews: ReviewItem[];
  portfolioProjects: PortfolioProject[];
  ratingStats?: ReviewSummary;
}

export default function PublicStudentProfile() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<PublicStudentData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedProject, setSelectedProject] = useState<PortfolioProject | null>(null);

  useEffect(() => {
    if (!userId) return;
    setLoading(true);
    api
      .get(`/profiles/students/${userId}`)
      .then((res) => setData(res.data.data))
      .catch(() => setErrorMsg("Could not load student profile."))
      .finally(() => setLoading(false));
  }, [userId]);

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
        <Skeleton className="h-44 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (errorMsg || !data) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-12">
        <Card>
          <CardBody className="text-center py-10 space-y-3">
            <p className="text-base font-bold text-[#2A1B2D]">
              {errorMsg || "Student profile not found"}
            </p>
            <Button variant="outline" onClick={() => navigate(-1)}>
              Go Back
            </Button>
          </CardBody>
        </Card>
      </div>
    );
  }

  const { profile, portfolioProjects = [], reviews = [], badges = [], ratingStats } = data;
  const avgRating = ratingStats?.averageRating ?? profile.rating ?? 0;
  const totalReviews = ratingStats?.totalReviews ?? profile.totalReviews ?? reviews.length;

  return (
    <div className="max-w-5xl mx-auto px-4 py-6 space-y-6 animate-fade-in">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate(-1)}
        leftIcon={<ArrowLeft className="w-4 h-4" />}
      >
        Back
      </Button>

      {/* Header Card */}
      <Card>
        <CardBody className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <Avatar name={profile.user?.name} src={profile.user?.avatar} size="xl" />
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-black text-[#2A1B2D]">
                  {profile.user?.name}
                </h1>
                {profile.verificationStatus === "verified" ? (
                  <Badge variant="marigold">
                    <ShieldCheck className="w-3 h-3" /> Verified Student
                  </Badge>
                ) : (
                  <Badge variant="sand">Not Verified</Badge>
                )}
              </div>
              <p className="text-sm text-[#4A354E] flex items-center gap-1.5 font-medium">
                <GraduationCap className="w-4 h-4 text-[#E4572E]" />
                {profile.collegeName} · {profile.department}
                {profile.degree ? ` (${profile.degree})` : ""} · {profile.year}
              </p>
              <div className="flex flex-wrap items-center gap-4 text-xs text-[#6E5A72] pt-1">
                <span className="inline-flex items-center gap-1 font-semibold text-[#2A1B2D]">
                  <Star className="w-3.5 h-3.5 text-[#F4B942] fill-[#F4B942]" />
                  {avgRating > 0 ? avgRating.toFixed(1) : "New"} ({totalReviews}{" "}
                  {totalReviews === 1 ? "review" : "reviews"})
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-[#2A1B2D]">
                  <Briefcase className="w-3.5 h-3.5 text-[#E4572E]" />
                  {profile.completedGigsCount || 0} completed projects
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {profile.portfolioLinks?.github && (
              <a
                href={profile.portfolioLinks.github}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm"
              >
                <Code2 className="w-4 h-4" /> GitHub
              </a>
            )}
            {profile.portfolioLinks?.linkedin && (
              <a
                href={profile.portfolioLinks.linkedin}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm"
              >
                <Briefcase className="w-4 h-4" /> LinkedIn
              </a>
            )}
            {profile.portfolioLinks?.website && (
              <a
                href={profile.portfolioLinks.website}
                target="_blank"
                rel="noreferrer"
                className="btn btn-outline btn-sm"
              >
                <Globe className="w-4 h-4" /> Website
              </a>
            )}
          </div>
        </CardBody>
      </Card>

      {/* Bio + Skills */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <h2 className="text-sm font-bold text-[#2A1B2D]">About & Experience</h2>
          </CardHeader>
          <CardBody className="space-y-3">
            <p className="text-sm text-[#4A354E] leading-relaxed">
              {profile.bio || "No professional introduction added yet."}
            </p>
            {profile.experience && (
              <div className="pt-2 border-t border-[#D8CBB8]">
                <p className="text-xs font-bold text-[#2A1B2D] mb-1">Experience</p>
                <p className="text-sm text-[#4A354E] leading-relaxed">
                  {profile.experience}
                </p>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h2 className="text-sm font-bold text-[#2A1B2D]">Skills & Expertise</h2>
          </CardHeader>
          <CardBody className="space-y-3">
            {profile.skills?.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {profile.skills.map((s) => (
                  <Badge key={s.name} variant="lilac">
                    {s.name} · {s.level}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#6E5A72]">No skills listed.</p>
            )}

            {badges.length > 0 && (
              <div className="pt-3 border-t border-[#D8CBB8] space-y-2">
                <p className="text-xs font-bold text-[#2A1B2D]">Earned Badges</p>
                <div className="flex flex-wrap gap-1.5">
                  {badges.map((b) => (
                    <Badge key={b._id} variant="marigold">
                      <Award className="w-3 h-3" /> {b.name}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Portfolio Projects */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#2A1B2D]">
            Portfolio Projects ({portfolioProjects.length})
          </h2>
        </CardHeader>
        <CardBody>
          {portfolioProjects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title="No public portfolio projects yet"
              description="This student hasn't published portfolio projects yet."
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {portfolioProjects.map((proj) => {
                const cover = proj.thumbnail?.url || proj.screenshots?.[0]?.url;
                const tech = proj.technologies?.length ? proj.technologies : proj.skills || [];
                return (
                  <div
                    key={proj._id}
                    onClick={() => setSelectedProject(proj)}
                    className="rounded-xl border-[1.5px] border-[#D8CBB8] bg-[#F4ECE1]/40 overflow-hidden cursor-pointer hover:border-[#2A1B2D] transition-all flex flex-col"
                  >
                    <div className="h-36 bg-[#EDE5FA] border-b border-[#D8CBB8] overflow-hidden">
                      {cover ? (
                        <img
                          src={cover}
                          alt={proj.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#6E5A72]">
                          <FolderKanban className="w-8 h-8 opacity-40" />
                        </div>
                      )}
                    </div>
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-2">
                      <div>
                        <Badge variant="plum" className="mb-1.5">
                          {proj.category}
                        </Badge>
                        <h3 className="text-sm font-bold text-[#2A1B2D] line-clamp-1">
                          {proj.title}
                        </h3>
                        <p className="text-xs text-[#4A354E] line-clamp-2 mt-1">
                          {proj.description}
                        </p>
                      </div>
                      {tech.length > 0 && (
                        <div className="flex flex-wrap gap-1 pt-2">
                          {tech.slice(0, 3).map((t) => (
                            <Badge key={t} variant="lilac">
                              {t}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Client Reviews */}
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-bold text-[#2A1B2D]">
            Client Reviews ({totalReviews})
          </h2>
          {ratingStats && totalReviews > 0 && (
            <div className="flex flex-wrap gap-3 text-xs text-[#4A354E]">
              <span>Communication: <strong>{ratingStats.aspectAverages.communication}/5</strong></span>
              <span>Quality: <strong>{ratingStats.aspectAverages.quality}/5</strong></span>
              <span>Professionalism: <strong>{ratingStats.aspectAverages.professionalism}/5</strong></span>
              <span>Timeliness: <strong>{ratingStats.aspectAverages.timeliness}/5</strong></span>
            </div>
          )}
        </CardHeader>
        <CardBody>
          {reviews.length === 0 ? (
            <p className="text-sm text-[#6E5A72] py-4 text-center">
              No client reviews yet.
            </p>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  className="p-4 rounded-xl border border-[#D8CBB8] bg-[#F4ECE1]/40 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar
                        name={rev.reviewer?.name}
                        src={rev.reviewer?.avatar}
                        size="sm"
                      />
                      <div>
                        <p className="text-sm font-bold text-[#2A1B2D]">
                          {rev.reviewer?.name || "Client"}
                        </p>
                        {typeof rev.gig === "object" && rev.gig?.title && (
                          <p className="text-xs text-[#6E5A72]">
                            Project: {rev.gig.title}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center gap-0.5 justify-end">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-3.5 h-3.5 ${
                              star <= rev.rating
                                ? "text-[#F4B942] fill-[#F4B942]"
                                : "text-[#D8CBB8]"
                            }`}
                          />
                        ))}
                      </div>
                      <p className="text-2xs text-[#6E5A72] mt-0.5">
                        {formatDate(rev.createdAt)}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#4A354E] leading-relaxed">
                    {rev.feedback}
                  </p>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      {/* Portfolio Project Detail Modal */}
      <Modal
        isOpen={Boolean(selectedProject)}
        onClose={() => setSelectedProject(null)}
        title={selectedProject?.title || "Project Details"}
        size="lg"
      >
        {selectedProject && (
          <div className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
            {(selectedProject.thumbnail?.url ||
              selectedProject.screenshots?.length > 0) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedProject.thumbnail?.url && (
                  <img
                    src={selectedProject.thumbnail.url}
                    alt={selectedProject.title}
                    className="w-full h-44 object-cover rounded-xl border border-[#D8CBB8]"
                  />
                )}
                {selectedProject.screenshots?.map((s) => (
                  <img
                    key={s.url}
                    src={s.url}
                    alt="Screenshot"
                    className="w-full h-44 object-cover rounded-xl border border-[#D8CBB8]"
                  />
                ))}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="plum">{selectedProject.category}</Badge>
              {selectedProject.completionDate && (
                <span className="text-xs text-[#6E5A72] flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDate(selectedProject.completionDate)}
                </span>
              )}
            </div>
            <p className="text-sm text-[#4A354E] leading-relaxed whitespace-pre-line">
              {selectedProject.description}
            </p>
            {(selectedProject.technologies || []).length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {selectedProject.technologies.map((t) => (
                  <Badge key={t} variant="lilac">
                    {t}
                  </Badge>
                ))}
              </div>
            )}
            <div className="flex flex-wrap gap-2 pt-2">
              {selectedProject.githubUrl && (
                <a
                  href={selectedProject.githubUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  <Code2 className="w-4 h-4" /> GitHub Repo
                </a>
              )}
              {(selectedProject.liveUrl || selectedProject.projectUrl) && (
                <a
                  href={selectedProject.liveUrl || selectedProject.projectUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="btn btn-primary btn-sm"
                >
                  <ExternalLink className="w-4 h-4" /> Live Demo
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
