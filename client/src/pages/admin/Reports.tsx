import { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import api from "../../services/api";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Alert";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { formatDate } from "../../lib/utils";

interface ReportItem {
  _id: string;
  targetType: "gig" | "user";
  reason: string;
  description: string;
  status: "open" | "under_review" | "resolved" | "dismissed";
  resolutionNotes?: string;
  createdAt: string;
  reporter?: { name: string; email: string; role: string };
  reportedGig?: { _id: string; title: string; category: string; status: string };
  reportedUser?: { name: string; email: string; accountStatus: string };
}

export default function AdminReports() {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [filter, setFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadReports = async () => {
    setLoading(true);
    try {
      const q = filter !== "all" ? `?status=${filter}` : "";
      const { data } = await api.get(`/reports/admin${q}`);
      setReports(data.data ?? []);
    } catch {
      setErrorMsg("Failed to load reports.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [filter]);

  const handleUpdateStatus = async (
    id: string,
    status: "under_review" | "resolved" | "dismissed"
  ) => {
    const resolutionNotes =
      window.prompt(`Resolution notes for ${status}:`, "") ?? "";
    setBusyId(id);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.patch(`/reports/${id}`, { status, resolutionNotes });
      setSuccessMsg(`Report marked as ${status}.`);
      await loadReports();
    } catch {
      setErrorMsg("Could not update report.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Safety & Scam Reports
          </h1>
          <p className="text-sm text-[#6E5A72]">
            Review student-flagged listings and AI safety alerts before taking moderation action.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {["all", "open", "under_review", "resolved", "dismissed"].map((s) => (
            <Button
              key={s}
              size="sm"
              variant={filter === s ? "primary" : "outline"}
              onClick={() => setFilter(s)}
              className="capitalize"
            >
              {s.replace("_", " ")}
            </Button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}
      {successMsg && (
        <Alert type="success" message={successMsg} onClose={() => setSuccessMsg("")} />
      )}

      <Card>
        <CardHeader>
          <h2 className="text-sm font-bold text-[#2A1B2D]">
            Reports ({reports.length})
          </h2>
        </CardHeader>
        <CardBody>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : reports.length === 0 ? (
            <EmptyState
              icon={AlertTriangle}
              title="No reports found"
              description="No safety reports match the selected status."
            />
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <div
                  key={r._id}
                  className="p-4 rounded-xl border border-[#D8CBB8] flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge
                        variant={
                          r.status === "open"
                            ? "red"
                            : r.status === "resolved"
                            ? "marigold"
                            : "sand"
                        }
                      >
                        {r.status.replace("_", " ")}
                      </Badge>
                      <span className="text-sm font-bold text-[#2A1B2D]">
                        {r.reportedGig?.title || r.reportedUser?.name || "Target"}
                      </span>
                      <span className="text-2xs text-[#6E5A72]">
                        {formatDate(r.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5A72]">
                      Reported by {r.reporter?.name} ({r.reporter?.role})
                    </p>
                    <p className="text-sm font-medium text-[#2A1B2D]">{r.reason}</p>
                    {r.description && (
                      <p className="text-xs text-[#4A354E]">{r.description}</p>
                    )}
                    {r.resolutionNotes && (
                      <p className="text-xs text-[#E4572E]">
                        Admin note: {r.resolutionNotes}
                      </p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="outline"
                      isLoading={busyId === r._id}
                      onClick={() => handleUpdateStatus(r._id, "resolved")}
                      leftIcon={<CheckCircle2 className="w-3.5 h-3.5" />}
                    >
                      Resolve
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      isLoading={busyId === r._id}
                      onClick={() => handleUpdateStatus(r._id, "dismissed")}
                      leftIcon={<XCircle className="w-3.5 h-3.5" />}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
