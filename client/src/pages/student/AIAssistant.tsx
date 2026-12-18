import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Sparkles,
  RefreshCw,
  IndianRupee,
  FileText,
  ShieldAlert,
  TrendingUp,
  MessageSquare,
  Copy,
  Check,
  Send,
  Flag,
  ArrowUpRight,
} from "lucide-react";
import api from "../../services/api";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";
import { Skeleton } from "../../components/ui/Skeleton";
import { GIG_CATEGORIES, formatCurrency } from "../../lib/utils";

type TabKey =
  | "recommendations"
  | "pricing"
  | "proposal"
  | "scam"
  | "skills"
  | "chat";

interface OpenGigOption {
  _id: string;
  title: string;
  category: string;
  budget: { min: number; max: number };
  estimatedWorkload: string;
  skillTags: string[];
}

interface RecommendationItem {
  gig: OpenGigOption;
  matchScore: number;
  explanation: string;
  missingSkills: string[];
  beginnerFriendlyNote?: string;
}

export default function StudentAIAssistant() {
  const [tab, setTab] = useState<TabKey>("recommendations");
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [openGigs, setOpenGigs] = useState<OpenGigOption[]>([]);

  // Recommendations
  const [recs, setRecs] = useState<RecommendationItem[]>([]);
  const [loadingRecs, setLoadingRecs] = useState(false);

  // Pricing
  const [pCat, setPCat] = useState("Design");
  const [pDesc, setPDesc] = useState("");
  const [pSkills, setPSkills] = useState("");
  const [pComplexity, setPComplexity] = useState("medium");
  const [pHours, setPHours] = useState("4");
  const [pLevel, setPLevel] = useState("beginner");
  const [pricingResult, setPricingResult] = useState<{
    minPrice: number;
    recommendedPrice: number;
    maxPrice: number;
    explanation: string;
    factors: string[];
    disclaimer: string;
  } | null>(null);
  const [loadingPricing, setLoadingPricing] = useState(false);

  // Proposal
  const [propGigId, setPropGigId] = useState("");
  const [propTitle, setPropTitle] = useState("");
  const [propDesc, setPropDesc] = useState("");
  const [generatedProposal, setGeneratedProposal] = useState("");
  const [propProjects, setPropProjects] = useState<string[]>([]);
  const [propTips, setPropTips] = useState<string[]>([]);
  const [loadingProp, setLoadingProp] = useState(false);
  const [copied, setCopied] = useState(false);

  // Scam check
  const [scamGigId, setScamGigId] = useState("");
  const [scamText, setScamText] = useState("");
  const [scamResult, setScamResult] = useState<{
    gigId: string | null;
    riskScore: number;
    riskLevel: "Low" | "Medium" | "High";
    indicators: string[];
    recommendations: string[];
    disclaimer: string;
  } | null>(null);
  const [loadingScam, setLoadingScam] = useState(false);

  // Skill Roadmap
  const [roadmap, setRoadmap] = useState<{
    currentStrengths: string[];
    skillsToImprove: string[];
    learningTopics: string[];
    roadmapSteps: { step: number; title: string; action: string }[];
    suggestedPortfolioProjects: string[];
  } | null>(null);
  const [loadingSkills, setLoadingSkills] = useState(false);

  // Chat
  const [chatInput, setChatInput] = useState("");
  const [chatHistory, setChatHistory] = useState<
    { role: "user" | "assistant"; text: string }[]
  >([]);
  const [loadingChat, setLoadingChat] = useState(false);

  useEffect(() => {
    api
      .get("/ai/status")
      .then((res) => setAiConfigured(Boolean(res.data.data?.configured)))
      .catch(() => setAiConfigured(false));

    api
      .get("/gigs?limit=20&status=open")
      .then((res) => setOpenGigs(res.data.data?.gigs ?? []))
      .catch(() => {});
  }, []);

  const extractErr = (err: unknown, fallback: string) =>
    (err as { response?: { data?: { message?: string } } })?.response?.data
      ?.message || fallback;

  const fetchRecommendations = async () => {
    setErrorMsg("");
    setLoadingRecs(true);
    try {
      const { data } = await api.get("/ai/recommendations");
      setRecs(data.data?.recommendations ?? []);
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not generate gig recommendations."));
    } finally {
      setLoadingRecs(false);
    }
  };

  useEffect(() => {
    if (aiConfigured && recs.length === 0 && tab === "recommendations") {
      fetchRecommendations();
    }
  }, [aiConfigured]);

  const handlePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoadingPricing(true);
    try {
      const { data } = await api.post("/ai/pricing", {
        category: pCat,
        description: pDesc,
        skills: pSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        complexity: pComplexity,
        estimatedHours: Number(pHours) || 4,
        experienceLevel: pLevel,
      });
      setPricingResult(data.data);
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not generate pricing estimate."));
    } finally {
      setLoadingPricing(false);
    }
  };

  const handleProposal = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoadingProp(true);
    try {
      const payload = propGigId
        ? { gigId: propGigId }
        : { gigTitle: propTitle, gigDescription: propDesc };
      const { data } = await api.post("/ai/proposal", payload);
      setGeneratedProposal(data.data?.proposal || "");
      setPropProjects(data.data?.highlightedProjects || []);
      setPropTips(data.data?.suitabilityTips || []);
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not generate proposal."));
    } finally {
      setLoadingProp(false);
    }
  };

  const handleScamCheck = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setLoadingScam(true);
    try {
      const payload = scamGigId
        ? { gigId: scamGigId }
        : { description: scamText };
      const { data } = await api.post("/ai/scam-check", payload);
      setScamResult(data.data);
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not run safety check."));
    } finally {
      setLoadingScam(false);
    }
  };

  const handleReportGig = async (gigId: string) => {
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.post("/reports", {
        targetType: "gig",
        reportedGig: gigId,
        reason: `AI safety check flagged ${scamResult?.riskLevel || "suspicious"} risk indicators.`,
        description: (scamResult?.indicators || []).join("; "),
      });
      setSuccessMsg("Gig reported to administrators for review.");
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not submit report."));
    }
  };

  const fetchSkills = async () => {
    setErrorMsg("");
    setLoadingSkills(true);
    try {
      const { data } = await api.get("/ai/skill-roadmap");
      setRoadmap(data.data);
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not generate skill roadmap."));
    } finally {
      setLoadingSkills(false);
    }
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const userMsg = chatInput.trim();
    const nextHistory = [...chatHistory, { role: "user" as const, text: userMsg }];
    setChatHistory(nextHistory);
    setChatInput("");
    setLoadingChat(true);
    setErrorMsg("");
    try {
      const { data } = await api.post("/ai/assistant", {
        message: userMsg,
        history: chatHistory,
      });
      setChatHistory([
        ...nextHistory,
        { role: "assistant", text: data.data?.reply || "" },
      ]);
    } catch (err) {
      setErrorMsg(extractErr(err, "AI assistant could not respond."));
    } finally {
      setLoadingChat(false);
    }
  };

  const tabs: { key: TabKey; label: string; icon: typeof Sparkles }[] = [
    { key: "recommendations", label: "Recommended Gigs", icon: Sparkles },
    { key: "pricing", label: "Smart Pricing", icon: IndianRupee },
    { key: "proposal", label: "Proposal Helper", icon: FileText },
    { key: "scam", label: "Scam Check", icon: ShieldAlert },
    { key: "skills", label: "Skill Roadmap", icon: TrendingUp },
    { key: "chat", label: "Career Chat", icon: MessageSquare },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-black text-[#2A1B2D]">
              CampusGig AI Studio
            </h1>
            <Badge variant="marigold">Powered by Gemini</Badge>
          </div>
          <p className="text-sm text-[#6E5A72]">
            Personalized gig matching, INR pricing estimates, proposal drafting, scam checks, and career guidance.
          </p>
        </div>
      </div>

      {aiConfigured === false && (
        <Alert
          type="warning"
          message="Gemini AI is not configured on the backend yet. Add a valid GEMINI_API_KEY in server/.env to enable live AI generation."
        />
      )}

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}
      {successMsg && (
        <Alert type="success" message={successMsg} onClose={() => setSuccessMsg("")} />
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {tabs.map(({ key, label, icon: Icon }) => (
          <Button
            key={key}
            size="sm"
            variant={tab === key ? "primary" : "outline"}
            onClick={() => setTab(key)}
            leftIcon={<Icon className="w-3.5 h-3.5" />}
          >
            {label}
          </Button>
        ))}
      </div>

      {/* 1. Recommended Gigs */}
      {tab === "recommendations" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-[#6E5A72]">
              Matches open, non-expired gigs against your skills, availability, and portfolio.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={fetchRecommendations}
              isLoading={loadingRecs}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Refresh Matches
            </Button>
          </div>

          {loadingRecs ? (
            <div className="grid md:grid-cols-2 gap-4">
              {[1, 2, 3, 4].map((i) => (
                <Skeleton key={i} className="h-48 w-full rounded-2xl" />
              ))}
            </div>
          ) : recs.length === 0 ? (
            <Card>
              <CardBody className="py-10 text-center space-y-3">
                <p className="text-sm text-[#6E5A72]">
                  Click Refresh Matches to analyze open gigs with Gemini AI.
                </p>
              </CardBody>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 gap-4">
              {recs.map((rec) => (
                <Card key={rec.gig._id} className="flex flex-col justify-between">
                  <CardBody className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <Badge variant="plum" className="mb-1.5">
                          {rec.gig.category}
                        </Badge>
                        <h3 className="text-base font-bold text-[#2A1B2D]">
                          {rec.gig.title}
                        </h3>
                      </div>
                      <Badge variant="marigold">{rec.matchScore}% Match</Badge>
                    </div>

                    <p className="text-xs text-[#4A354E] leading-relaxed">
                      {rec.explanation}
                    </p>

                    {rec.missingSkills?.length > 0 && (
                      <div className="text-xs">
                        <span className="font-semibold text-[#6E5A72]">
                          Skills to brush up:{" "}
                        </span>
                        <span className="text-[#E4572E] font-medium">
                          {rec.missingSkills.join(", ")}
                        </span>
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1">
                      {(rec.gig.skillTags || []).slice(0, 4).map((s) => (
                        <Badge key={s} variant="lilac">
                          {s}
                        </Badge>
                      ))}
                    </div>

                    <div className="pt-3 border-t border-[#D8CBB8] flex items-center justify-between text-xs">
                      <div>
                        <span className="font-bold text-[#2A1B2D]">
                          {formatCurrency(rec.gig.budget?.min)} –{" "}
                          {formatCurrency(rec.gig.budget?.max)}
                        </span>
                        <span className="text-[#6E5A72] ml-2">
                          · {rec.gig.estimatedWorkload}
                        </span>
                      </div>
                      <Link
                        to={`/student/gigs/${rec.gig._id}`}
                        className="btn btn-primary btn-sm"
                      >
                        View <ArrowUpRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </CardBody>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 2. Smart Pricing */}
      {tab === "pricing" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Smart Pricing Inputs
              </h2>
            </CardHeader>
            <CardBody>
              <form onSubmit={handlePricing} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="label">Category</label>
                    <select
                      className="input"
                      value={pCat}
                      onChange={(e) => setPCat(e.target.value)}
                    >
                      {GIG_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.label}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="label">Experience Level</label>
                    <select
                      className="input"
                      value={pLevel}
                      onChange={(e) => setPLevel(e.target.value)}
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="label">Complexity</label>
                    <select
                      className="input"
                      value={pComplexity}
                      onChange={(e) => setPComplexity(e.target.value)}
                    >
                      <option value="low">Low</option>
                      <option value="medium">Medium</option>
                      <option value="high">High</option>
                    </select>
                  </div>
                  <Input
                    label="Estimated Time (Hours)"
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={pHours}
                    onChange={(e) => setPHours(e.target.value)}
                  />
                </div>

                <Input
                  label="Required Skills (comma-separated)"
                  placeholder="Canva, Figma, Social Media"
                  value={pSkills}
                  onChange={(e) => setPSkills(e.target.value)}
                />

                <div className="form-group">
                  <label className="label">Project Description</label>
                  <textarea
                    rows={3}
                    className="input"
                    placeholder="e.g. Design 3 Instagram posters for a college fest..."
                    value={pDesc}
                    onChange={(e) => setPDesc(e.target.value)}
                    required
                    minLength={10}
                  />
                </div>

                <Button type="submit" isLoading={loadingPricing}>
                  Estimate Price in ₹
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                AI Pricing Estimate
              </h2>
              <Badge variant="sand">Estimate Only</Badge>
            </CardHeader>
            <CardBody>
              {!pricingResult ? (
                <p className="text-sm text-[#6E5A72] py-10 text-center">
                  Enter task details to get a suggested INR pricing range.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 rounded-xl border border-[#D8CBB8]">
                      <p className="text-2xs uppercase text-[#6E5A72]">Minimum</p>
                      <p className="text-lg font-black text-[#2A1B2D]">
                        {formatCurrency(pricingResult.minPrice)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FBE6B2] border border-[#2A1B2D]">
                      <p className="text-2xs uppercase text-[#2A1B2D] font-bold">
                        Recommended
                      </p>
                      <p className="text-lg font-black text-[#2A1B2D]">
                        {formatCurrency(pricingResult.recommendedPrice)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl border border-[#D8CBB8]">
                      <p className="text-2xs uppercase text-[#6E5A72]">Maximum</p>
                      <p className="text-lg font-black text-[#2A1B2D]">
                        {formatCurrency(pricingResult.maxPrice)}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#4A354E] leading-relaxed">
                    {pricingResult.explanation}
                  </p>
                  {pricingResult.factors?.length > 0 && (
                    <ul className="list-disc pl-5 text-xs text-[#4A354E] space-y-1">
                      {pricingResult.factors.map((f, idx) => (
                        <li key={idx}>{f}</li>
                      ))}
                    </ul>
                  )}
                  <Alert type="info" message={pricingResult.disclaimer} />
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* 3. Proposal Helper */}
      {tab === "proposal" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Select Gig or Paste Details
              </h2>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleProposal} className="space-y-4">
                <div className="form-group">
                  <label className="label">Choose an Open Gig (optional)</label>
                  <select
                    className="input"
                    value={propGigId}
                    onChange={(e) => setPropGigId(e.target.value)}
                  >
                    <option value="">-- Or enter gig details below --</option>
                    {openGigs.map((g) => (
                      <option key={g._id} value={g._id}>
                        {g.title} ({formatCurrency(g.budget?.min)})
                      </option>
                    ))}
                  </select>
                </div>

                {!propGigId && (
                  <>
                    <Input
                      label="Gig Title"
                      value={propTitle}
                      onChange={(e) => setPropTitle(e.target.value)}
                      required
                    />
                    <div className="form-group">
                      <label className="label">Gig Description</label>
                      <textarea
                        rows={4}
                        className="input"
                        value={propDesc}
                        onChange={(e) => setPropDesc(e.target.value)}
                        required
                      />
                    </div>
                  </>
                )}

                <Button type="submit" isLoading={loadingProp}>
                  Generate Personalized Proposal
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Editable Proposal Draft
              </h2>
              {generatedProposal && (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    navigator.clipboard.writeText(generatedProposal);
                    setCopied(true);
                    setTimeout(() => setCopied(false), 1800);
                  }}
                  leftIcon={
                    copied ? (
                      <Check className="w-3.5 h-3.5" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )
                  }
                >
                  {copied ? "Copied" : "Copy"}
                </Button>
              )}
            </CardHeader>
            <CardBody className="space-y-3">
              <textarea
                rows={8}
                className="input"
                placeholder="Your AI-generated proposal will appear here for editing..."
                value={generatedProposal}
                onChange={(e) => setGeneratedProposal(e.target.value)}
              />
              {propProjects.length > 0 && (
                <div className="text-xs text-[#4A354E]">
                  <strong>Highlighted Portfolio Projects:</strong>{" "}
                  {propProjects.join(", ")}
                </div>
              )}
              {propTips.length > 0 && (
                <ul className="list-disc pl-5 text-xs text-[#6E5A72] space-y-1">
                  {propTips.map((t, i) => (
                    <li key={i}>{t}</li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* 4. Scam Check */}
      {tab === "scam" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Analyze a Gig for Safety
              </h2>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleScamCheck} className="space-y-4">
                <div className="form-group">
                  <label className="label">Select an Open Gig (optional)</label>
                  <select
                    className="input"
                    value={scamGigId}
                    onChange={(e) => setScamGigId(e.target.value)}
                  >
                    <option value="">-- Or paste suspicious text below --</option>
                    {openGigs.map((g) => (
                      <option key={g._id} value={g._id}>
                        {g.title}
                      </option>
                    ))}
                  </select>
                </div>
                {!scamGigId && (
                  <div className="form-group">
                    <label className="label">Gig Description / Message</label>
                    <textarea
                      rows={4}
                      className="input"
                      placeholder="Paste gig description or client request to check for red flags..."
                      value={scamText}
                      onChange={(e) => setScamText(e.target.value)}
                      required
                    />
                  </div>
                )}
                <Button type="submit" isLoading={loadingScam}>
                  Run AI Safety Check
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Safety Analysis Result
              </h2>
            </CardHeader>
            <CardBody>
              {!scamResult ? (
                <p className="text-sm text-[#6E5A72] py-10 text-center">
                  Select a gig or paste text to inspect potential scam indicators.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-[#2A1B2D]">
                      Risk Score: {scamResult.riskScore}/100
                    </span>
                    <Badge
                      variant={
                        scamResult.riskLevel === "High"
                          ? "red"
                          : scamResult.riskLevel === "Medium"
                          ? "marigold"
                          : "lilac"
                      }
                    >
                      {scamResult.riskLevel} Risk
                    </Badge>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#2A1B2D] mb-1">
                      Indicators
                    </p>
                    <ul className="list-disc pl-5 text-xs text-[#4A354E] space-y-1">
                      {scamResult.indicators.map((ind, i) => (
                        <li key={i}>{ind}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-[#2A1B2D] mb-1">
                      Recommendations
                    </p>
                    <ul className="list-disc pl-5 text-xs text-[#6E5A72] space-y-1">
                      {scamResult.recommendations.map((rec, i) => (
                        <li key={i}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                  <Alert type="info" message={scamResult.disclaimer} />
                  {scamResult.gigId && (
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleReportGig(scamResult.gigId!)}
                      leftIcon={<Flag className="w-3.5 h-3.5" />}
                    >
                      Report Gig to Admin
                    </Button>
                  )}
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {/* 5. Skill Roadmap */}
      {tab === "skills" && (
        <Card>
          <CardHeader className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#2A1B2D]">
              AI Skill Improvement Roadmap
            </h2>
            <Button
              size="sm"
              onClick={fetchSkills}
              isLoading={loadingSkills}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
            >
              Generate Roadmap
            </Button>
          </CardHeader>
          <CardBody>
            {!roadmap ? (
              <p className="text-sm text-[#6E5A72] py-10 text-center">
                Click Generate Roadmap to compare your skills with current CampusGig demand.
              </p>
            ) : (
              <div className="space-y-5">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl border border-[#D8CBB8]">
                    <p className="text-xs font-bold text-[#2A1B2D] mb-2">
                      Skills to Improve
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {roadmap.skillsToImprove.map((s) => (
                        <Badge key={s} variant="coral">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="p-4 rounded-xl border border-[#D8CBB8]">
                    <p className="text-xs font-bold text-[#2A1B2D] mb-2">
                      Learning Topics
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {roadmap.learningTopics.map((t) => (
                        <Badge key={t} variant="lilac">
                          {t}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#2A1B2D]">
                    Actionable Roadmap
                  </p>
                  {roadmap.roadmapSteps.map((st) => (
                    <div
                      key={st.step}
                      className="p-3 rounded-xl border border-[#D8CBB8] flex items-start gap-3"
                    >
                      <Badge variant="marigold">Step {st.step}</Badge>
                      <div>
                        <p className="text-sm font-bold text-[#2A1B2D]">
                          {st.title}
                        </p>
                        <p className="text-xs text-[#4A354E]">{st.action}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div>
                  <p className="text-xs font-bold text-[#2A1B2D] mb-2">
                    Suggested Portfolio Projects
                  </p>
                  <ul className="list-disc pl-5 text-xs text-[#4A354E] space-y-1">
                    {roadmap.suggestedPortfolioProjects.map((p, i) => (
                      <li key={i}>{p}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </CardBody>
        </Card>
      )}

      {/* 6. Career Chat */}
      {tab === "chat" && (
        <Card>
          <CardHeader className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-[#2A1B2D]">
              CampusGig Student AI Assistant
            </h2>
            <Badge variant="sand">AI Guidance</Badge>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="h-80 overflow-y-auto space-y-3 p-3 rounded-xl border border-[#D8CBB8] bg-[#F4ECE1]/40">
              {chatHistory.length === 0 ? (
                <p className="text-xs text-[#6E5A72] text-center py-12">
                  Ask about finding gigs, improving your profile, pricing in ₹, writing proposals, or spotting scams.
                </p>
              ) : (
                chatHistory.map((m, i) => (
                  <div
                    key={i}
                    className={`p-3 rounded-xl text-sm max-w-[85%] whitespace-pre-line ${
                      m.role === "user"
                        ? "ml-auto bg-[#E4572E] text-[#FBF6EE]"
                        : "bg-[#FBF6EE] border border-[#D8CBB8] text-[#2A1B2D]"
                    }`}
                  >
                    {m.text}
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleChat} className="flex gap-2">
              <Input
                placeholder="Ask CampusGig AI anything..."
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                className="flex-1"
              />
              <Button
                type="submit"
                isLoading={loadingChat}
                leftIcon={<Send className="w-4 h-4" />}
              >
                Send
              </Button>
            </form>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
