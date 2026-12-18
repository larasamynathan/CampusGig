import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Users,
  Bookmark,
  Star,
  ShieldCheck,
  Send,
  ShieldAlert,
  Sparkles,
  Flag,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Avatar } from "../../components/ui/Avatar";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";
import { Modal } from "../../components/ui/Modal";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { formatCurrency, formatDate, getCategoryCover } from "../../lib/utils";

interface GigDetail {
  _id: string;
  title: string;
  description: string;
  category: string;
  skillTags: string[];
  budget: { min: number; max: number };
  deadline: string;
  estimatedWorkload: string;
  experienceLevel: string;
  studentsRequired: number;
  applicantsCount: number;
  status: string;
  createdAt: string;
  client?: { _id: string; name: string; email?: string; avatar?: string | null };
  clientProfile?: {
    companyName?: string;
    industry?: string;
    description?: string;
    isStudentFriendly?: boolean;
    rating?: number;
    totalGigsPosted?: number;
    contactDetails?: { city?: string };
  } | null;
}

export default function GigDetails() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [gig, setGig] = useState<GigDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSaved, setIsSaved] = useState(false);
  const [checkingSafety, setCheckingSafety] = useState(false);
  const [safetyResult, setSafetyResult] = useState<{
    riskScore: number;
    riskLevel: "Low" | "Medium" | "High";
    indicators: string[];
    disclaimer: string;
  } | null>(null);
  const [draftingProposal, setDraftingProposal] = useState(false);

  const [applyOpen, setApplyOpen] = useState(false);
  const [proposal, setProposal] = useState("");
  const [proposedPrice, setProposedPrice] = useState("");
  const [estimatedDays, setEstimatedDays] = useState("3");
  const [relevantSkills, setRelevantSkills] = useState("");
  const [portfolioLinks, setPortfolioLinks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    api
      .get(`/gigs/${id}`)
      .then((res) => {
        const g: GigDetail = res.data.data;
        setGig(g);
        setProposedPrice(String(g.budget.min));
      })
      .catch((err) =>
        setErrorMsg(err.response?.data?.message ?? "Failed to load gig details.")
      )
      .finally(() => setLoading(false));

    if (user?.role === "student") {
      api
        .get("/saved-gigs")
        .then((res) => {
          const found = (res.data.data ?? []).some(
            (item: { gig: { _id: string } }) => item.gig._id === id
          );
          setIsSaved(found);
        })
        .catch(() => {});
    }
  }, [id, user]);

  const handleToggleSave = async () => {
    if (!gig) return;
    try {
      if (isSaved) {
        await api.delete(`/saved-gigs/${gig._id}`);
        setIsSaved(false);
        showToast("Removed from saved gigs.", "info");
      } else {
        await api.post(`/saved-gigs/${gig._id}`);
        setIsSaved(true);
        showToast("Gig saved!", "success");
      }
    } catch {
      showToast("Could not update bookmark.", "error");
    }
  };

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!gig) return;
    setErrorMsg("");
    setSubmitting(true);
    try {
      await api.post("/applications", {
        gig: gig._id,
        proposal,
        proposedPrice: Number(proposedPrice),
        estimatedDays: Number(estimatedDays) || 3,
        relevantSkills: relevantSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        portfolioLinks: portfolioLinks
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      });
      setApplyOpen(false);
      showToast("Proposal submitted! Track it in My Applications.", "success");
      setGig({ ...gig, applicantsCount: gig.applicantsCount + 1 });
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not submit application.";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!gig) {
    return (
      <div className="page-container py-10">
        <Alert type="error" message={errorMsg || "Gig not found."} />
      </div>
    );
  }

  const cover = getCategoryCover(gig.category);

  return (
    <div className="page-container py-8 pb-24 lg:pb-10 space-y-6">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate(-1)}
        leftIcon={<ArrowLeft className="w-4 h-4" />}
      >
        Back to Gigs
      </Button>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <Card>
            <div className="h-56 sm:h-72 border-b-[1.5px] border-[#D8CBB8] overflow-hidden bg-[#EFE5D8]">
              <img
                src={cover}
                alt={gig.title}
                className="w-full h-full object-cover"
              />
            </div>

            <CardBody className="space-y-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="plum">{gig.category}</Badge>
                <Badge variant="lilac" className="capitalize">
                  {gig.experienceLevel}
                </Badge>
                <Badge
                  variant={gig.status === "open" ? "marigold" : "sand"}
                  className="capitalize"
                >
                  {gig.status.replace("_", " ")}
                </Badge>
              </div>

              <h1 className="text-2xl sm:text-4xl font-extrabold text-[#2A1B2D] leading-tight">
                {gig.title}
              </h1>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-2xl bg-[#F4ECE1] border-[1.5px] border-[#D8CBB8]">
                <div>
                  <p className="text-2xs text-[#6E5A72] uppercase font-bold">
                    Budget
                  </p>
                  <p className="text-sm font-extrabold text-[#2A1B2D]">
                    {formatCurrency(gig.budget.min)} –{" "}
                    {formatCurrency(gig.budget.max)}
                  </p>
                </div>
                <div>
                  <p className="text-2xs text-[#6E5A72] uppercase font-bold">
                    Deadline
                  </p>
                  <p className="text-sm font-bold text-[#2A1B2D] flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-[#E4572E]" />
                    {formatDate(gig.deadline)}
                  </p>
                </div>
                <div>
                  <p className="text-2xs text-[#6E5A72] uppercase font-bold">
                    Workload
                  </p>
                  <p className="text-sm font-bold text-[#2A1B2D] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#2A1B2D]" />
                    {gig.estimatedWorkload}
                  </p>
                </div>
                <div>
                  <p className="text-2xs text-[#6E5A72] uppercase font-bold">
                    Applicants
                  </p>
                  <p className="text-sm font-bold text-[#2A1B2D] flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#4A354E]" />
                    {gig.applicantsCount} ({gig.studentsRequired} needed)
                  </p>
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold text-[#2A1B2D] mb-2">
                  Project Brief
                </h3>
                <p className="text-sm text-[#4A354E] leading-relaxed whitespace-pre-line">
                  {gig.description}
                </p>
              </div>

              {gig.skillTags?.length > 0 && (
                <div>
                  <h3 className="text-base font-bold text-[#2A1B2D] mb-2">
                    Required Skills
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {gig.skillTags.map((tag) => (
                      <Badge key={tag} variant="lilac">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          <Card className="border-[#2A1B2D] shadow-[4px_4px_0px_#2A1B2D]">
            <CardBody className="space-y-4">
              <div>
                <p className="text-xs font-bold uppercase text-[#6E5A72]">
                  Project Budget
                </p>
                <p className="text-2xl font-extrabold text-[#2A1B2D]">
                  {formatCurrency(gig.budget.min)} –{" "}
                  {formatCurrency(gig.budget.max)}
                </p>
              </div>

              {user?.role === "student" ? (
                <div className="space-y-2.5">
                  <Button
                    className="w-full"
                    size="lg"
                    disabled={gig.status !== "open"}
                    onClick={() => setApplyOpen(true)}
                    leftIcon={<Send className="w-4 h-4" />}
                  >
                    {gig.status === "open"
                      ? "Submit Proposal"
                      : "Gig Closed"}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleToggleSave}
                    leftIcon={
                      <Bookmark
                        className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`}
                      />
                    }
                  >
                    {isSaved ? "Saved in Bookmarks" : "Save Gig for Later"}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    isLoading={checkingSafety}
                    onClick={async () => {
                      setCheckingSafety(true);
                      try {
                        const { data } = await api.post("/ai/scam-check", {
                          gigId: gig._id,
                        });
                        setSafetyResult(data.data);
                      } catch (err: unknown) {
                        showToast(
                          (err as { response?: { data?: { message?: string } } })
                            ?.response?.data?.message ||
                            "AI safety check unavailable.",
                          "error"
                        );
                      } finally {
                        setCheckingSafety(false);
                      }
                    }}
                    leftIcon={<ShieldAlert className="w-4 h-4" />}
                  >
                    Check Safety with AI
                  </Button>
                  {safetyResult && (
                    <div className="p-3 rounded-xl border border-[#D8CBB8] space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[#2A1B2D]">
                          Safety Risk: {safetyResult.riskScore}/100
                        </span>
                        <Badge
                          variant={
                            safetyResult.riskLevel === "High"
                              ? "red"
                              : safetyResult.riskLevel === "Medium"
                              ? "marigold"
                              : "lilac"
                          }
                        >
                          {safetyResult.riskLevel} Risk
                        </Badge>
                      </div>
                      <ul className="list-disc pl-4 text-[#4A354E] space-y-0.5">
                        {safetyResult.indicators.slice(0, 3).map((ind, i) => (
                          <li key={i}>{ind}</li>
                        ))}
                      </ul>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-[#E4572E] px-0"
                        onClick={async () => {
                          try {
                            await api.post("/reports", {
                              targetType: "gig",
                              reportedGig: gig._id,
                              reason: `Student reported ${safetyResult.riskLevel} risk listing`,
                              description: safetyResult.indicators.join("; "),
                            });
                            showToast("Listing reported for admin review.", "success");
                          } catch {
                            showToast("Could not submit report.", "error");
                          }
                        }}
                        leftIcon={<Flag className="w-3.5 h-3.5" />}
                      >
                        Report Suspicious Gig
                      </Button>
                    </div>
                  )}
                </div>
              ) : !user ? (
                <Link to="/login" className="block">
                  <Button className="w-full" size="lg">
                    Sign in as Student to Apply
                  </Button>
                </Link>
              ) : (
                <p className="text-xs text-[#6E5A72] text-center">
                  Signed in as {user.role}. Switch to a student account to
                  apply.
                </p>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h3 className="text-sm font-bold text-[#2A1B2D]">
                About the Client
              </h3>
              {gig.clientProfile?.isStudentFriendly && (
                <Badge variant="marigold">
                  <ShieldCheck className="w-3 h-3" /> Student-Friendly
                </Badge>
              )}
            </CardHeader>
            <CardBody className="space-y-3 text-sm">
              <div className="flex items-center gap-3">
                <Avatar
                  name={gig.clientProfile?.companyName || gig.client?.name}
                  src={gig.client?.avatar}
                />
                <div>
                  <p className="font-bold text-[#2A1B2D]">
                    {gig.clientProfile?.companyName || gig.client?.name}
                  </p>
                  {gig.clientProfile?.industry && (
                    <p className="text-xs text-[#6E5A72]">
                      {gig.clientProfile.industry}
                      {gig.clientProfile.contactDetails?.city
                        ? ` · ${gig.clientProfile.contactDetails.city}`
                        : ""}
                    </p>
                  )}
                </div>
              </div>
              {gig.clientProfile?.description && (
                <p className="text-xs text-[#4A354E] leading-relaxed">
                  {gig.clientProfile.description}
                </p>
              )}
              <div className="pt-2.5 border-t-[1.5px] border-[#D8CBB8] flex items-center justify-between text-xs text-[#4A354E]">
                <span className="flex items-center gap-1 font-bold text-[#2A1B2D]">
                  <Star className="w-3.5 h-3.5 fill-[#F4B942] text-[#2A1B2D]" />
                  {gig.clientProfile?.rating
                    ? gig.clientProfile.rating.toFixed(1)
                    : "New"}
                </span>
                <span>
                  {gig.clientProfile?.totalGigsPosted ?? 1} gigs posted
                </span>
              </div>
            </CardBody>
          </Card>
        </div>
      </div>

      {/* Sticky Mobile CTA */}
      {user?.role === "student" && gig.status === "open" && (
        <div className="fixed bottom-0 inset-x-0 z-30 lg:hidden bg-[#FBF6EE] border-t-[1.5px] border-[#2A1B2D] px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-2xs font-bold uppercase text-[#6E5A72]">Budget</p>
            <p className="text-sm font-extrabold text-[#2A1B2D]">
              {formatCurrency(gig.budget.min)} – {formatCurrency(gig.budget.max)}
            </p>
          </div>
          <Button size="sm" onClick={() => setApplyOpen(true)}>
            Submit Proposal
          </Button>
        </div>
      )}

      <Modal
        isOpen={applyOpen}
        onClose={() => setApplyOpen(false)}
        title={`Apply for "${gig.title}"`}
        size="lg"
      >
        <form onSubmit={handleApply} className="p-6 space-y-4">
          <div className="form-group">
            <div className="flex items-center justify-between gap-2 mb-1">
              <label className="label mb-0">Proposal / Cover Message</label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                isLoading={draftingProposal}
                onClick={async () => {
                  setDraftingProposal(true);
                  try {
                    const { data } = await api.post("/ai/proposal", {
                      gigId: gig._id,
                    });
                    if (data.data?.proposal) {
                      setProposal(data.data.proposal);
                      showToast("AI proposal draft inserted! Review and edit before submitting.", "success");
                    }
                  } catch (err: unknown) {
                    showToast(
                      (err as { response?: { data?: { message?: string } } })
                        ?.response?.data?.message || "Could not draft proposal with AI.",
                      "error"
                    );
                  } finally {
                    setDraftingProposal(false);
                  }
                }}
                leftIcon={<Sparkles className="w-3.5 h-3.5" />}
              >
                Draft with AI
              </Button>
            </div>
            <textarea
              rows={4}
              className="input"
              required
              minLength={15}
              placeholder="Explain why you're a great fit, relevant coursework/projects, and your approach..."
              value={proposal}
              onChange={(e) => setProposal(e.target.value)}
            />
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Proposed Price (Rs.)"
              type="number"
              min={50}
              required
              value={proposedPrice}
              onChange={(e) => setProposedPrice(e.target.value)}
            />
            <Input
              label="Estimated Completion (Days)"
              type="number"
              min={1}
              required
              value={estimatedDays}
              onChange={(e) => setEstimatedDays(e.target.value)}
            />
          </div>

          <Input
            label="Relevant Skills (comma separated)"
            placeholder="React.js, Tailwind CSS, Figma"
            value={relevantSkills}
            onChange={(e) => setRelevantSkills(e.target.value)}
          />
          <Input
            label="Portfolio / Sample Links (comma separated)"
            placeholder="https://github.com/..., https://behance.net/..."
            value={portfolioLinks}
            onChange={(e) => setPortfolioLinks(e.target.value)}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setApplyOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Submit Proposal
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
