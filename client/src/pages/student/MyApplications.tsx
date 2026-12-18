import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { FileText, Edit3, Trash2 } from "lucide-react";
import api from "../../services/api";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { formatCurrency, formatDate } from "../../lib/utils";

interface AppItem {
  _id: string;
  proposal: string;
  proposedPrice: number;
  estimatedDays: number;
  status: "pending" | "shortlisted" | "accepted" | "rejected" | "withdrawn";
  createdAt: string;
  gig?: {
    _id: string;
    title: string;
    category: string;
    deadline: string;
    client?: { name: string };
  };
}

const badgeMap = {
  pending: "yellow",
  shortlisted: "blue",
  accepted: "teal",
  rejected: "red",
  withdrawn: "slate",
} as const;

export default function MyApplications() {
  const [apps, setApps] = useState<AppItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [editing, setEditing] = useState<AppItem | null>(null);
  const [proposal, setProposal] = useState("");
  const [proposedPrice, setProposedPrice] = useState("");
  const [saving, setSaving] = useState(false);

  const [withdrawTarget, setWithdrawTarget] = useState<AppItem | null>(null);

  const fetchApps = () => {
    setLoading(true);
    api
      .get("/applications/student/my-applications")
      .then((res) => setApps(res.data.data ?? []))
      .catch((err) =>
        setErrorMsg(
          err.response?.data?.message ?? "Failed to load applications."
        )
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchApps();
  }, []);

  const openEdit = (item: AppItem) => {
    setEditing(item);
    setProposal(item.proposal);
    setProposedPrice(String(item.proposedPrice));
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    setErrorMsg("");
    try {
      await api.put(`/applications/${editing._id}`, {
        proposal,
        proposedPrice: Number(proposedPrice),
      });
      setEditing(null);
      setSuccessMsg("Application updated successfully.");
      fetchApps();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to update application."
      );
    } finally {
      setSaving(false);
    }
  };

  const handleWithdraw = async () => {
    if (!withdrawTarget) return;
    try {
      await api.patch(`/applications/${withdrawTarget._id}/withdraw`);
      setWithdrawTarget(null);
      setSuccessMsg("Application withdrawn.");
      fetchApps();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not withdraw application."
      );
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">My Applications</h1>
          <p className="text-sm text-slate-500">
            Track your gig proposals, edits, and hiring status.
          </p>
        </div>
        <Link to="/student/explore">
          <Button size="sm">Browse More Gigs</Button>
        </Link>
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

      {apps.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={FileText}
              title="No applications submitted yet"
              description="Explore open gigs and send your first proposal."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-4">
          {apps.map((a) => (
            <Card key={a._id}>
              <CardBody className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-1.5 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to={`/student/gigs/${a.gig?._id}`}
                      className="text-base font-bold text-[#2A1B2D] hover:text-[#E4572E]"
                    >
                      {a.gig?.title ?? "Gig"}
                    </Link>
                    <Badge variant={badgeMap[a.status]} className="capitalize">
                      {a.status}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-500">
                    {a.gig?.category} · Proposed{" "}
                    <strong className="text-[#2A1B2D]">
                      {formatCurrency(a.proposedPrice)}
                    </strong>{" "}
                    · {a.estimatedDays} days · Applied {formatDate(a.createdAt)}
                  </p>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {a.proposal}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {a.status === "pending" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEdit(a)}
                      leftIcon={<Edit3 className="w-3.5 h-3.5" />}
                    >
                      Edit
                    </Button>
                  )}
                  {["pending", "shortlisted"].includes(a.status) && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:bg-red-50"
                      onClick={() => setWithdrawTarget(a)}
                      leftIcon={<Trash2 className="w-3.5 h-3.5" />}
                    >
                      Withdraw
                    </Button>
                  )}
                </div>
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {/* Edit Modal */}
      <Modal
        isOpen={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit Proposal"
      >
        <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
          <div className="form-group">
            <label className="label">Proposal</label>
            <textarea
              rows={4}
              className="input"
              required
              minLength={15}
              value={proposal}
              onChange={(e) => setProposal(e.target.value)}
            />
          </div>
          <Input
            label="Proposed Price (₹)"
            type="number"
            min={50}
            required
            value={proposedPrice}
            onChange={(e) => setProposedPrice(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setEditing(null)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>

      {/* Withdraw Confirm Modal */}
      <Modal
        isOpen={Boolean(withdrawTarget)}
        onClose={() => setWithdrawTarget(null)}
        title="Withdraw Application?"
        size="sm"
      >
        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">
            Are you sure you want to withdraw your application for{" "}
            <strong>{withdrawTarget?.gig?.title}</strong>?
          </p>
          <div className="flex justify-end gap-2">
            <Button
              variant="ghost"
              onClick={() => setWithdrawTarget(null)}
            >
              Keep
            </Button>
            <Button variant="danger" onClick={handleWithdraw}>
              Withdraw
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
