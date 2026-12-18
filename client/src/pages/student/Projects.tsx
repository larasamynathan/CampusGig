import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FolderOpen, Calendar, ArrowRight } from "lucide-react";
import api from "../../services/api";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardBody } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { Alert } from "../../components/ui/Alert";
import { formatCurrency, formatDate } from "../../lib/utils";

interface ContractItem {
  _id: string;
  contractCode?: string;
  agreedPrice: number;
  deadline: string;
  status: string;
  progressPercentage: number;
  revisionsUsed: number;
  revisionLimit: number;
  gig?: { _id: string; title: string; category: string };
  client?: { _id: string; name: string };
}

const statusVariant = {
  active: "blue",
  in_progress: "blue",
  submitted: "purple",
  revision_requested: "orange",
  completed: "teal",
  cancelled: "slate",
  disputed: "red",
} as const;

export default function StudentProjects() {
  const [contracts, setContracts] = useState<ContractItem[]>([]);
  const [tab, setTab] = useState<"active" | "completed" | "all">("active");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setLoading(true);
    const q = tab === "all" ? "" : `?group=${tab}`;
    api
      .get(`/contracts/student${q}`)
      .then((res) => setContracts(res.data.data ?? []))
      .catch((err) =>
        setErrorMsg(err.response?.data?.message ?? "Failed to load contracts.")
      )
      .finally(() => setLoading(false));
  }, [tab]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            My Contracts & Projects
          </h1>
          <p className="text-sm text-slate-500">
            Manage active projects, submit deliverables, and view completed work.
          </p>
        </div>

        <div className="flex gap-2">
          {(["active", "completed", "all"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              className={`btn btn-sm capitalize ${
                tab === t
                  ? "btn-primary"
                  : "bg-white border border-slate-200 text-slate-600"
              }`}
            >
              {t === "active"
                ? "Active Projects"
                : t === "completed"
                ? "Completed"
                : "All Contracts"}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}

      {loading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : contracts.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={FolderOpen}
              title={`No ${tab === "all" ? "" : tab} contracts`}
              description="Apply to gigs and get hired to start working on contracts."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {contracts.map((c) => {
            const v =
              statusVariant[c.status as keyof typeof statusVariant] ?? "slate";
            return (
              <Card key={c._id} hover>
                <CardBody className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-2xs font-mono text-slate-400">
                        {c.contractCode ?? c._id.slice(-6).toUpperCase()}
                      </span>
                      <h3 className="text-base font-bold text-[#2A1B2D]">
                        {c.gig?.title ?? "Project Contract"}
                      </h3>
                    </div>
                    <Badge variant={v} className="capitalize shrink-0">
                      {c.status.replace("_", " ")}
                    </Badge>
                  </div>

                  <p className="text-xs text-slate-500">
                    Client: <strong className="text-[#4A354E]">{c.client?.name}</strong> ·{" "}
                    {c.gig?.category}
                  </p>

                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="text-slate-500">Progress</span>
                      <span className="font-semibold text-[#2A1B2D]">
                        {c.progressPercentage ?? 0}%
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-gradient-teal rounded-full"
                        style={{ width: `${c.progressPercentage ?? 0}%` }}
                      />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div className="text-xs text-slate-500 space-y-0.5">
                      <p className="font-bold text-[#2A1B2D] text-sm">
                        {formatCurrency(c.agreedPrice)}
                      </p>
                      <p className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" /> Due{" "}
                        {formatDate(c.deadline)}
                      </p>
                    </div>
                    <Link to={`/student/contracts/${c._id}`}>
                      <Button
                        size="sm"
                        rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                      >
                        Open Workspace
                      </Button>
                    </Link>
                  </div>
                </CardBody>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
