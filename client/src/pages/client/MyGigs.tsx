import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  PlusCircle,
  Edit3,
  Trash2,
  Users,
  Lock,
  Unlock,
  Briefcase,
} from "lucide-react";
import api from "../../services/api";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { formatCurrency, formatDate } from "../../lib/utils";

interface ClientGig {
  _id: string;
  title: string;
  category: string;
  budget: { min: number; max: number };
  deadline: string;
  status: string;
  applicantsCount: number;
  hiredCount: number;
  studentsRequired: number;
}

export default function MyGigs() {
  const [gigs, setGigs] = useState<ClientGig[]>([]);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ClientGig | null>(null);

  const fetchMyGigs = () => {
    setLoading(true);
    const q = statusFilter === "all" ? "" : `?status=${statusFilter}`;
    api
      .get(`/gigs/client/my-gigs${q}`)
      .then((res) => setGigs(res.data.data ?? []))
      .catch((err) =>
        setErrorMsg(err.response?.data?.message ?? "Failed to load your gigs.")
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchMyGigs();
  }, [statusFilter]);

  const handleToggleStatus = async (gig: ClientGig) => {
    const nextStatus = gig.status === "open" ? "closed" : "open";
    try {
      await api.patch(`/gigs/${gig._id}/status`, { status: nextStatus });
      setSuccessMsg(`Gig marked as ${nextStatus}.`);
      fetchMyGigs();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not update status."
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/gigs/${deleteTarget._id}`);
      setDeleteTarget(null);
      setSuccessMsg("Gig deleted successfully.");
      fetchMyGigs();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not delete gig."
      );
      setDeleteTarget(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">My Posted Gigs</h1>
          <p className="text-sm text-slate-500">
            Manage your gigs, review applicants, and track hiring progress.
          </p>
        </div>
        <Link to="/client/post-gig">
          <Button leftIcon={<PlusCircle className="w-4 h-4" />}>
            Post a New Gig
          </Button>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2">
        {["all", "open", "draft", "in_progress", "closed"].map((st) => (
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
            {st.replace("_", " ")}
          </button>
        ))}
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}
      {successMsg && (
        <Alert
          type="success"
          message={successMsg}
          onClose={() => setSuccessMsg("")}
        />
      )}

      {loading ? (
        <div className="py-16 flex justify-center">
          <Spinner size="lg" />
        </div>
      ) : gigs.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={Briefcase}
              title="No gigs found"
              description="Post your first gig to start receiving proposals from verified college students."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-4">
          {gigs.map((g) => (
            <Card key={g._id}>
              <CardBody className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-bold text-[#2A1B2D]">
                      {g.title}
                    </h3>
                    <Badge
                      variant={
                        g.status === "open"
                          ? "teal"
                          : g.status === "in_progress"
                          ? "blue"
                          : g.status === "closed"
                          ? "slate"
                          : "yellow"
                      }
                      className="capitalize"
                    >
                      {g.status.replace("_", " ")}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    {g.category} · {formatCurrency(g.budget.min)}–
                    {formatCurrency(g.budget.max)} · Due {formatDate(g.deadline)} ·{" "}
                    <strong>{g.applicantsCount}</strong> applicants · Hired{" "}
                    {g.hiredCount}/{g.studentsRequired}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link to={`/client/gigs/${g._id}/applications`}>
                    <Button
                      size="sm"
                      variant="secondary"
                      leftIcon={<Users className="w-3.5 h-3.5" />}
                    >
                      Applications ({g.applicantsCount})
                    </Button>
                  </Link>
                  <Link to={`/client/gigs/${g._id}/edit`}>
                    <Button
                      size="sm"
                      variant="outline"
                      leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                    >
                      Edit
                    </Button>
                  </Link>
                  {["open", "draft", "closed"].includes(g.status) && (
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleToggleStatus(g)}
                      leftIcon={
                        g.status === "open" ? (
                          <Lock className="w-3.5 h-3.5" />
                        ) : (
                          <Unlock className="w-3.5 h-3.5" />
                        )
                      }
                    >
                      {g.status === "open" ? "Close" : "Publish"}
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-red-600 hover:bg-red-50"
                    onClick={() => setDeleteTarget(g)}
                    leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                  >
                    Delete
                  </Button>
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Gig?"
        size="sm"
      >
        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to delete <strong>{deleteTarget?.title}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete Gig
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
