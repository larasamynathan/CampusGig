import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Shield, ArrowRight, CheckCircle2, Clock, XCircle } from "lucide-react";
import api from "../../services/api";
import { Badge } from "../../components/ui/Badge";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { Alert } from "../../components/ui/Alert";
import { formatDate } from "../../lib/utils";

interface VerificationReqItem {
  _id: string;
  student: {
    _id: string;
    name: string;
    email: string;
  };
  collegeDetails: {
    collegeName: string;
    department: string;
    year: string;
    collegeEmail: string;
    isCollegeEmailVerified: boolean;
  };
  approvalStatus: "pending" | "approved" | "rejected";
  createdAt: string;
}

export default function AdminVerifications() {
  const [requests, setRequests] = useState<VerificationReqItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setLoading(true);
    const query = statusFilter === "all" ? "" : `?status=${statusFilter}`;
    api
      .get<{ data: VerificationReqItem[] }>(
        `/verification/admin/requests${query}`
      )
      .then((res) => setRequests(res.data.data))
      .catch((err) =>
        setErrorMsg(
          err.response?.data?.message ?? "Failed to load verification requests."
        )
      )
      .finally(() => setLoading(false));
  }, [statusFilter]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Student Verification Queue
          </h1>
          <p className="text-sm text-slate-500">
            Review college ID submissions and approve or reject verification requests.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "pending", "approved", "rejected"].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`btn btn-sm capitalize ${
                statusFilter === st
                  ? "btn-primary"
                  : "bg-white border border-slate-200 text-slate-600"
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}

      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-[#2A1B2D]">
            Requests ({requests.length})
          </h3>
        </CardHeader>
        <CardBody className="p-0">
          {loading ? (
            <div className="py-16 flex justify-center">
              <Spinner size="lg" />
            </div>
          ) : requests.length === 0 ? (
            <EmptyState
              icon={Shield}
              title="No verification requests"
              description="No student ID verification requests match this filter."
            />
          ) : (
            <div className="divide-y divide-slate-100">
              {requests.map((r) => (
                <div
                  key={r._id}
                  className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/60"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold text-[#2A1B2D]">
                        {r.student?.name ?? "Student"}
                      </p>
                      <Badge
                        variant={
                          r.approvalStatus === "approved"
                            ? "teal"
                            : r.approvalStatus === "rejected"
                            ? "red"
                            : "yellow"
                        }
                      >
                        {r.approvalStatus === "approved" && (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {r.approvalStatus === "pending" && (
                          <Clock className="w-3 h-3" />
                        )}
                        {r.approvalStatus === "rejected" && (
                          <XCircle className="w-3 h-3" />
                        )}
                        <span className="capitalize">{r.approvalStatus}</span>
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-600">
                      {r.collegeDetails?.collegeName} ·{" "}
                      {r.collegeDetails?.department} ({r.collegeDetails?.year})
                    </p>
                    <p className="text-2xs text-slate-400">
                      Submitted {formatDate(r.createdAt)} · College Email:{" "}
                      {r.collegeDetails?.isCollegeEmailVerified
                        ? "Verified"
                        : "Unverified"}
                    </p>
                  </div>

                  <Link
                    to={`/admin/verifications/${r._id}`}
                    className="btn btn-outline btn-sm shrink-0"
                  >
                    Inspect <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
