import { useEffect, useState } from "react";
import { Search, ShieldAlert, RotateCcw, Ban } from "lucide-react";
import api from "../../services/api";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";
import { Skeleton } from "../../components/ui/Skeleton";
import { formatCurrency, formatDate } from "../../lib/utils";

interface AdminGigRow {
  _id: string;
  title: string;
  category: string;
  status: string;
  aiFlagged?: boolean;
  aiRiskScore?: number;
  aiRiskLevel?: string;
  moderationReason?: string;
  budget: { min: number; max: number };
  createdAt: string;
  client?: { name: string; email: string };
}

export default function AdminGigs() {
  const [gigs, setGigs] = useState<AdminGigRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState<"all" | "ai" | "reported">("all");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const loadGigs = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (tab === "ai") params.set("aiFlaggedOnly", "true");
      if (tab === "reported") params.set("reportedOnly", "true");
      const { data } = await api.get(`/admin/gigs?${params.toString()}`);
      setGigs(data.data ?? []);
    } catch {
      setErrorMsg("Failed to load gigs for moderation.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGigs();
  }, [tab]);

  const handleModerate = async (
    gig: AdminGigRow,
    action: "suspend" | "remove" | "restore"
  ) => {
    const reason =
      action === "restore"
        ? "Restored by administrator"
        : window.prompt(`Moderation reason to ${action} "${gig.title}":`, "") ?? "";
    if (action !== "restore" && !reason.trim()) return;

    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.patch(`/admin/gigs/${gig._id}/moderate`, { action, reason });
      setSuccessMsg(`Gig "${gig.title}" ${action}ed.`);
      await loadGigs();
    } catch {
      setErrorMsg("Could not moderate gig.");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">Gig Moderation</h1>
          <p className="text-sm text-[#6E5A72]">
            Review published, reported, and AI-flagged gigs. AI scores assist human review.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={tab === "all" ? "primary" : "outline"}
            onClick={() => setTab("all")}
          >
            All Gigs
          </Button>
          <Button
            size="sm"
            variant={tab === "ai" ? "primary" : "outline"}
            onClick={() => setTab("ai")}
            leftIcon={<ShieldAlert className="w-3.5 h-3.5" />}
          >
            AI-Flagged
          </Button>
          <Button
            size="sm"
            variant={tab === "reported" ? "primary" : "outline"}
            onClick={() => setTab("reported")}
          >
            Reported
          </Button>
        </div>
      </div>

      {errorMsg && <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />}
      {successMsg && <Alert type="success" message={successMsg} onClose={() => setSuccessMsg("")} />}

      <Card>
        <CardBody className="flex gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#6E5A72] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <Input
              placeholder="Search gigs by title or description..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button onClick={loadGigs}>Search</Button>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-sm font-bold text-[#2A1B2D]">Gigs ({gigs.length})</h2>
        </CardHeader>
        <CardBody className="space-y-3">
          {loading ? (
            <Skeleton className="h-32 w-full" />
          ) : gigs.length === 0 ? (
            <p className="text-sm text-[#6E5A72] py-8 text-center">No gigs found.</p>
          ) : (
            gigs.map((g) => (
              <div
                key={g._id}
                className="p-4 rounded-xl border border-[#D8CBB8] flex flex-col md:flex-row md:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#2A1B2D]">{g.title}</span>
                    <Badge variant="plum">{g.category}</Badge>
                    <Badge
                      variant={
                        g.status === "open"
                          ? "marigold"
                          : g.status === "flagged"
                          ? "red"
                          : "sand"
                      }
                    >
                      {g.status}
                    </Badge>
                    {g.aiFlagged && (
                      <Badge variant="red">
                        AI Flagged ({g.aiRiskLevel} · {g.aiRiskScore ?? "?"}/100)
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-[#6E5A72]">
                    Client: {g.client?.name} ({g.client?.email}) · Budget:{" "}
                    {formatCurrency(g.budget?.min)}–{formatCurrency(g.budget?.max)} · Posted{" "}
                    {formatDate(g.createdAt)}
                  </p>
                  {g.moderationReason && (
                    <p className="text-xs text-[#E4572E]">
                      Moderation note: {g.moderationReason}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 shrink-0">
                  {g.status === "open" ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleModerate(g, "suspend")}
                        leftIcon={<Ban className="w-3.5 h-3.5" />}
                      >
                        Suspend
                      </Button>
                      <Button
                        size="sm"
                        variant="danger"
                        onClick={() => handleModerate(g, "remove")}
                      >
                        Remove
                      </Button>
                    </>
                  ) : (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => handleModerate(g, "restore")}
                      leftIcon={<RotateCcw className="w-3.5 h-3.5" />}
                    >
                      Restore
                    </Button>
                  )}
                </div>
              </div>
            ))
          )}
        </CardBody>
      </Card>
    </div>
  );
}
