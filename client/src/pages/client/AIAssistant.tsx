import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Sparkles,
  IndianRupee,
  MessageSquare,
  Send,
  ArrowRight,
  Copy,
  Check,
} from "lucide-react";
import api from "../../services/api";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";
import { GIG_CATEGORIES, formatCurrency } from "../../lib/utils";

type ClientTab = "generator" | "budget" | "chat";

export default function ClientAIAssistant() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<ClientTab>("generator");
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);
  const [errorMsg, setErrorMsg] = useState("");

  // Gig Description Generator
  const [idea, setIdea] = useState("");
  const [prefCat, setPrefCat] = useState("");
  const [prefLevel, setPrefLevel] = useState("");
  const [draft, setDraft] = useState<{
    title: string;
    description: string;
    category: string;
    experienceLevel: string;
    skillTags: string[];
    deliverables: string[];
    estimatedWorkload: string;
    suggestedBudgetMin: number;
    suggestedBudgetMax: number;
  } | null>(null);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [copied, setCopied] = useState(false);

  // Budget Estimator
  const [bCat, setBCat] = useState("Coding");
  const [bDesc, setBDesc] = useState("");
  const [bSkills, setBSkills] = useState("");
  const [bHours, setBHours] = useState("6");
  const [budgetRes, setBudgetRes] = useState<{
    minPrice: number;
    recommendedPrice: number;
    maxPrice: number;
    explanation: string;
    disclaimer: string;
  } | null>(null);
  const [loadingBudget, setLoadingBudget] = useState(false);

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
  }, []);

  const extractErr = (err: unknown, fallback: string) =>
    (err as { response?: { data?: { message?: string } } })?.response?.data
      ?.message || fallback;

  const handleGenerateDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoadingDraft(true);
    try {
      const { data } = await api.post("/ai/gig-description", {
        idea,
        category: prefCat || undefined,
        experienceLevel: prefLevel || undefined,
      });
      setDraft(data.data);
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not generate gig description."));
    } finally {
      setLoadingDraft(false);
    }
  };

  const handleEstimateBudget = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setLoadingBudget(true);
    try {
      const { data } = await api.post("/ai/pricing", {
        category: bCat,
        description: bDesc,
        skills: bSkills
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        estimatedHours: Number(bHours) || 6,
      });
      setBudgetRes(data.data);
    } catch (err) {
      setErrorMsg(extractErr(err, "Could not estimate budget."));
    } finally {
      setLoadingBudget(false);
    }
  };

  const handleChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;
    const msg = chatInput.trim();
    const next = [...chatHistory, { role: "user" as const, text: msg }];
    setChatHistory(next);
    setChatInput("");
    setLoadingChat(true);
    setErrorMsg("");
    try {
      const { data } = await api.post("/ai/assistant", {
        message: msg,
        history: chatHistory,
      });
      setChatHistory([
        ...next,
        { role: "assistant", text: data.data?.reply || "" },
      ]);
    } catch (err) {
      setErrorMsg(extractErr(err, "AI advisor could not respond."));
    } finally {
      setLoadingChat(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <div className="flex items-center gap-2">
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Client AI Assistant
          </h1>
          <Badge variant="marigold">Powered by Gemini</Badge>
        </div>
        <p className="text-sm text-[#6E5A72]">
          Draft clear gig descriptions, estimate student-friendly INR budgets, and get hiring advice.
        </p>
      </div>

      {aiConfigured === false && (
        <Alert
          type="warning"
          message="Gemini AI is not configured on the backend yet. Set GEMINI_API_KEY in server/.env to enable live AI tools."
        />
      )}

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant={tab === "generator" ? "primary" : "outline"}
          onClick={() => setTab("generator")}
          leftIcon={<Sparkles className="w-3.5 h-3.5" />}
        >
          Gig Description Generator
        </Button>
        <Button
          size="sm"
          variant={tab === "budget" ? "primary" : "outline"}
          onClick={() => setTab("budget")}
          leftIcon={<IndianRupee className="w-3.5 h-3.5" />}
        >
          Budget Estimator
        </Button>
        <Button
          size="sm"
          variant={tab === "chat" ? "primary" : "outline"}
          onClick={() => setTab("chat")}
          leftIcon={<MessageSquare className="w-3.5 h-3.5" />}
        >
          Client Advisor Chat
        </Button>
      </div>

      {tab === "generator" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Describe Your Task Briefly
              </h2>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleGenerateDraft} className="space-y-4">
                <div className="form-group">
                  <label className="label">Basic Task Idea</label>
                  <textarea
                    rows={4}
                    className="input"
                    placeholder="e.g. Need a React developer to build a clean 3-page landing site for our college robotics club with registration form..."
                    value={idea}
                    onChange={(e) => setIdea(e.target.value)}
                    required
                    minLength={10}
                  />
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="label">Category (optional)</label>
                    <select
                      className="input"
                      value={prefCat}
                      onChange={(e) => setPrefCat(e.target.value)}
                    >
                      <option value="">Auto-detect</option>
                      {GIG_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.label}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="label">Level (optional)</label>
                    <select
                      className="input"
                      value={prefLevel}
                      onChange={(e) => setPrefLevel(e.target.value)}
                    >
                      <option value="">Auto-suggest</option>
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>
                </div>
                <Button type="submit" isLoading={loadingDraft}>
                  Generate Gig Draft
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Editable AI Gig Draft
              </h2>
              <Badge variant="sand">Review Before Publishing</Badge>
            </CardHeader>
            <CardBody>
              {!draft ? (
                <p className="text-sm text-[#6E5A72] py-12 text-center">
                  Your AI-generated title, description, skills, and deliverables will appear here.
                </p>
              ) : (
                <div className="space-y-3">
                  <Input
                    label="Title"
                    value={draft.title}
                    onChange={(e) =>
                      setDraft((d) => (d ? { ...d, title: e.target.value } : d))
                    }
                  />
                  <div className="form-group">
                    <label className="label">Description</label>
                    <textarea
                      rows={5}
                      className="input"
                      value={draft.description}
                      onChange={(e) =>
                        setDraft((d) =>
                          d ? { ...d, description: e.target.value } : d
                        )
                      }
                    />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    <Badge variant="plum">{draft.category}</Badge>
                    <Badge variant="marigold">{draft.experienceLevel}</Badge>
                    <Badge variant="sand">{draft.estimatedWorkload}</Badge>
                    {draft.skillTags.map((s) => (
                      <Badge key={s} variant="lilac">
                        {s}
                      </Badge>
                    ))}
                  </div>
                  {draft.deliverables.length > 0 && (
                    <div className="text-xs text-[#4A354E]">
                      <strong>Deliverables:</strong> {draft.deliverables.join(" · ")}
                    </div>
                  )}
                  <div className="flex flex-wrap gap-2 pt-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        navigator.clipboard.writeText(
                          `${draft.title}\n\n${draft.description}`
                        );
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
                      {copied ? "Copied" : "Copy Text"}
                    </Button>
                    <Button
                      size="sm"
                      onClick={() =>
                        navigate("/client/post-gig", { state: { aiDraft: draft } })
                      }
                      rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                    >
                      Edit & Publish in Post Gig
                    </Button>
                  </div>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {tab === "budget" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Project Budget Estimator
              </h2>
            </CardHeader>
            <CardBody>
              <form onSubmit={handleEstimateBudget} className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="form-group">
                    <label className="label">Category</label>
                    <select
                      className="input"
                      value={bCat}
                      onChange={(e) => setBCat(e.target.value)}
                    >
                      {GIG_CATEGORIES.map((c) => (
                        <option key={c.value} value={c.label}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <Input
                    label="Estimated Hours"
                    type="number"
                    min="1"
                    value={bHours}
                    onChange={(e) => setBHours(e.target.value)}
                  />
                </div>
                <Input
                  label="Skills (comma-separated)"
                  value={bSkills}
                  onChange={(e) => setBSkills(e.target.value)}
                  placeholder="React, Tailwind, Figma"
                />
                <div className="form-group">
                  <label className="label">Project Scope</label>
                  <textarea
                    rows={3}
                    className="input"
                    value={bDesc}
                    onChange={(e) => setBDesc(e.target.value)}
                    required
                    minLength={10}
                  />
                </div>
                <Button type="submit" isLoading={loadingBudget}>
                  Estimate Budget
                </Button>
              </form>
            </CardBody>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Suggested Budget (INR)
              </h2>
            </CardHeader>
            <CardBody>
              {!budgetRes ? (
                <p className="text-sm text-[#6E5A72] py-10 text-center">
                  Enter project scope to see a fair student budget range.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="p-3 rounded-xl border border-[#D8CBB8]">
                      <p className="text-2xs text-[#6E5A72]">Min</p>
                      <p className="text-lg font-black text-[#2A1B2D]">
                        {formatCurrency(budgetRes.minPrice)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl bg-[#FBE6B2] border border-[#2A1B2D]">
                      <p className="text-2xs text-[#2A1B2D] font-bold">Ideal</p>
                      <p className="text-lg font-black text-[#2A1B2D]">
                        {formatCurrency(budgetRes.recommendedPrice)}
                      </p>
                    </div>
                    <div className="p-3 rounded-xl border border-[#D8CBB8]">
                      <p className="text-2xs text-[#6E5A72]">Max</p>
                      <p className="text-lg font-black text-[#2A1B2D]">
                        {formatCurrency(budgetRes.maxPrice)}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-[#4A354E]">{budgetRes.explanation}</p>
                  <Alert type="info" message={budgetRes.disclaimer} />
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      )}

      {tab === "chat" && (
        <Card>
          <CardHeader>
            <h2 className="text-sm font-bold text-[#2A1B2D]">
              Client AI Advisor
            </h2>
          </CardHeader>
          <CardBody className="space-y-4">
            <div className="h-80 overflow-y-auto space-y-3 p-3 rounded-xl border border-[#D8CBB8] bg-[#F4ECE1]/40">
              {chatHistory.length === 0 ? (
                <p className="text-xs text-[#6E5A72] text-center py-12">
                  Ask how to scope a gig, pick skills, set student-friendly budgets, or manage deliverables.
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
                placeholder="Ask Client AI Advisor..."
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
