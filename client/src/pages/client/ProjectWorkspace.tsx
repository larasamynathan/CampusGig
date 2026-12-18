import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Download,
  CheckCircle2,
  RotateCcw,
  History,
  Clock,
  ExternalLink,
  Star,
} from "lucide-react";
import api from "../../services/api";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { formatCurrency, formatDate, formatRelativeTime } from "../../lib/utils";

interface DeliverableItem {
  _id: string;
  title: string;
  description: string;
  submissionNotes: string;
  externalLink?: string;
  submissionStatus: "submitted" | "under_review" | "approved" | "revision_requested";
  clientFeedback?: string;
  submissionNumber: number;
  uploadedFiles: Array<{ fileName: string; fileType: string; size: number }>;
  revisionHistory: Array<{
    submissionNumber: number;
    status: string;
    clientFeedback?: string;
    submittedAt: string;
  }>;
}

interface ContractDetail {
  _id: string;
  contractCode?: string;
  agreedPrice: number;
  deadline: string;
  status: string;
  progressPercentage: number;
  revisionLimit: number;
  revisionsUsed: number;
  paymentStatus: string;
  gig?: { title: string; category: string };
  student?: { name: string; email: string };
  activityLog: Array<{ message: string; timestamp: string }>;
}

export default function ClientProjectWorkspace() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [contract, setContract] = useState<ContractDetail | null>(null);
  const [deliverables, setDeliverables] = useState<DeliverableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const [revTarget, setRevTarget] = useState<DeliverableItem | null>(null);
  const [revFeedback, setRevFeedback] = useState("");

  const [approveTarget, setApproveTarget] = useState<DeliverableItem | null>(null);
  const [completeOnApprove, setCompleteOnApprove] = useState(true);

  const [existingReview, setExistingReview] = useState<{
    rating: number;
    feedback: string;
  } | null>(null);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewFeedback, setReviewFeedback] = useState("");

  const loadWorkspace = useCallback(() => {
    setLoading(true);
    Promise.all([
      api.get(`/contracts/${id}`),
      api.get(`/reviews/contract/${id}`).catch(() => ({ data: { data: null } })),
    ])
      .then(([cRes, rRes]) => {
        setContract(cRes.data.data.contract);
        setDeliverables(cRes.data.data.deliverables ?? []);
        setExistingReview(rRes.data.data ?? null);
      })
      .catch((err) =>
        setErrorMsg(err.response?.data?.message ?? "Failed to load workspace.")
      )
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleDownload = async (delivId: string, fileIndex: number) => {
    try {
      const res = await api.get(
        `/deliverables/${delivId}/files/${fileIndex}/download`
      );
      window.open(res.data.data.downloadUrl, "_blank", "noopener,noreferrer");
    } catch {
      setErrorMsg("Could not generate authorized download link.");
    }
  };

  const handleRequestRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revTarget) return;
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await api.patch(`/deliverables/${revTarget._id}/review`, {
        action: "revision_requested",
        feedback: revFeedback,
      });
      setSuccessMsg(res.data.message);
      setRevTarget(null);
      setRevFeedback("");
      loadWorkspace();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not request revision."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleApprove = async () => {
    if (!approveTarget) return;
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await api.patch(`/deliverables/${approveTarget._id}/review`, {
        action: "approved",
        completeProject: completeOnApprove,
      });
      setSuccessMsg(res.data.message);
      setApproveTarget(null);
      loadWorkspace();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not approve deliverable."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract) return;
    setErrorMsg("");
    setSubmitting(true);
    try {
      const res = await api.post("/reviews", {
        contractId: contract._id,
        rating: reviewRating,
        feedback: reviewFeedback,
      });
      setExistingReview(res.data.data);
      setSuccessMsg("Review submitted successfully.");
      setReviewOpen(false);
      setReviewFeedback("");
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not submit review."
      );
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

  if (!contract) {
    return <Alert type="error" message={errorMsg || "Contract not found."} />;
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/client/projects")}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
          >
            Back
          </Button>
          <div>
            <span className="text-2xs font-mono text-slate-400">
              {contract.contractCode}
            </span>
            <h1 className="text-xl sm:text-2xl font-black text-[#2A1B2D]">
              {contract.gig?.title}
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="blue" className="capitalize">
            {contract.status.replace("_", " ")}
          </Badge>
          <Badge variant="slate" className="capitalize">
            Payment: {contract.paymentStatus}
          </Badge>
          {contract.status === "completed" && contract.paymentStatus !== "paid" && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => navigate(`/client/contracts/${contract._id}/pay`)}
            >
              Pay Now (₹{contract.agreedPrice})
            </Button>
          )}
        </div>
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

      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardBody className="p-4">
            <p className="text-2xs text-slate-400 uppercase font-semibold">Agreed Price</p>
            <p className="text-lg font-black text-[#2A1B2D]">
              {formatCurrency(contract.agreedPrice)}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="p-4">
            <p className="text-2xs text-slate-400 uppercase font-semibold">Deadline</p>
            <p className="text-sm font-bold text-[#2A1B2D] flex items-center gap-1 mt-1">
              <Calendar className="w-4 h-4 text-[#E4572E]" />
              {formatDate(contract.deadline)}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="p-4">
            <p className="text-2xs text-slate-400 uppercase font-semibold">Revisions Used</p>
            <p className="text-lg font-bold text-[#2A1B2D]">
              {contract.revisionsUsed} / {contract.revisionLimit}
            </p>
          </CardBody>
        </Card>
        <Card>
          <CardBody className="p-4">
            <p className="text-2xs text-slate-400 uppercase font-semibold">Student</p>
            <p className="text-sm font-bold text-[#2A1B2D] mt-1">
              {contract.student?.name}
            </p>
          </CardBody>
        </Card>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">
                Review Deliverables ({deliverables.length})
              </h3>
            </CardHeader>
            <CardBody className="space-y-4">
              {deliverables.length === 0 ? (
                <p className="text-sm text-slate-500">
                  Waiting for the student to submit deliverables.
                </p>
              ) : (
                deliverables.map((d) => (
                  <div
                    key={d._id}
                    className="p-4 rounded-xl border border-slate-200 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-[#2A1B2D] text-sm">
                          {d.title}{" "}
                          <span className="text-xs font-normal text-slate-400">
                            (Submission #{d.submissionNumber})
                          </span>
                        </h4>
                        <p className="text-xs text-slate-600 mt-1">
                          {d.description}
                        </p>
                        {d.submissionNotes && (
                          <p className="text-xs text-slate-500 italic mt-1">
                            Note: {d.submissionNotes}
                          </p>
                        )}
                      </div>
                      <Badge
                        variant={
                          d.submissionStatus === "approved"
                            ? "teal"
                            : d.submissionStatus === "revision_requested"
                            ? "orange"
                            : "blue"
                        }
                        className="capitalize shrink-0"
                      >
                        {d.submissionStatus.replace("_", " ")}
                      </Badge>
                    </div>

                    {d.externalLink && (
                      <a
                        href={d.externalLink}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-[#E4572E] hover:underline"
                      >
                        Open External Deliverable <ExternalLink className="w-3 h-3" />
                      </a>
                    )}

                    {d.uploadedFiles?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {d.uploadedFiles.map((f, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleDownload(d._id, idx)}
                            className="btn btn-outline btn-sm"
                          >
                            <Download className="w-3.5 h-3.5" />
                            {f.fileName}
                          </button>
                        ))}
                      </div>
                    )}

                    {d.submissionStatus === "submitted" && (
                      <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => setApproveTarget(d)}
                          leftIcon={<CheckCircle2 className="w-4 h-4" />}
                        >
                          Approve Work
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={
                            contract.revisionsUsed >= contract.revisionLimit
                          }
                          onClick={() => setRevTarget(d)}
                          leftIcon={<RotateCcw className="w-4 h-4" />}
                        >
                          Request Revision ({contract.revisionLimit - contract.revisionsUsed} left)
                        </Button>
                      </div>
                    )}

                    {d.revisionHistory?.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 space-y-1">
                        <p className="text-2xs font-semibold uppercase text-slate-400 flex items-center gap-1">
                          <History className="w-3 h-3" /> Submission History
                        </p>
                        {d.revisionHistory.map((rev) => (
                          <div
                            key={rev.submissionNumber}
                            className="text-xs text-slate-600 flex justify-between"
                          >
                            <span>
                              #{rev.submissionNumber} · {rev.status.replace("_", " ")}
                            </span>
                            <span className="text-slate-400">
                              {formatRelativeTime(rev.submittedAt)}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardBody>
          </Card>
        </div>

        <Card className="h-fit">
          <CardHeader>
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Activity Timeline
            </h3>
          </CardHeader>
          <CardBody className="space-y-4">
            {[...(contract.activityLog ?? [])].reverse().map((act, i) => (
              <div key={i} className="flex items-start gap-2.5 text-xs">
                <Clock className="w-3.5 h-3.5 text-[#E4572E] shrink-0 mt-0.5" />
                <div>
                  <p className="text-[#2A1B2D] font-medium">{act.message}</p>
                  <p className="text-2xs text-slate-400">
                    {formatRelativeTime(act.timestamp)}
                  </p>
                </div>
              </div>
            ))}
          </CardBody>
        </Card>
      </div>

      {contract.status === "completed" && (
        <Card>
          <CardHeader className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#2A1B2D] flex items-center gap-2">
              <Star className="w-4 h-4 text-[#F4B942] fill-[#F4B942]" />
              Student Review & Rating
            </h3>
            {!existingReview && (
              <Button size="sm" onClick={() => setReviewOpen(true)}>
                Rate & Review Student
              </Button>
            )}
          </CardHeader>
          <CardBody>
            {existingReview ? (
              <div className="space-y-1.5">
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Star
                      key={s}
                      className={`w-4 h-4 ${
                        s <= existingReview.rating
                          ? "text-[#F4B942] fill-[#F4B942]"
                          : "text-[#D8CBB8]"
                      }`}
                    />
                  ))}
                  <span className="text-xs font-bold text-[#2A1B2D] ml-1">
                    {existingReview.rating}/5
                  </span>
                </div>
                <p className="text-sm text-[#4A354E]">{existingReview.feedback}</p>
              </div>
            ) : (
              <p className="text-xs text-[#6E5A72]">
                This contract is completed. Share feedback on {contract.student?.name}'s communication, quality, and timely delivery.
              </p>
            )}
          </CardBody>
        </Card>
      )}

      {/* Request Revision Modal */}
      <Modal
        isOpen={Boolean(revTarget)}
        onClose={() => setRevTarget(null)}
        title="Request Revision"
      >
        <form onSubmit={handleRequestRevision} className="p-6 space-y-4">
          <p className="text-xs text-slate-500">
            Revisions used: {contract.revisionsUsed} / {contract.revisionLimit}
          </p>
          <div className="form-group">
            <label className="label">Specific Revision Feedback</label>
            <textarea
              rows={4}
              className="input"
              required
              minLength={5}
              placeholder="Describe clearly what changes are needed..."
              value={revFeedback}
              onChange={(e) => setRevFeedback(e.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setRevTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Send Revision Request
            </Button>
          </div>
        </form>
      </Modal>

      {/* Approve Modal */}
      <Modal
        isOpen={Boolean(approveTarget)}
        onClose={() => setApproveTarget(null)}
        title="Approve Deliverable?"
        size="sm"
      >
        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">
            Approve <strong>{approveTarget?.title}</strong>?
          </p>
          <label className="flex items-center gap-2 text-xs text-[#4A354E] cursor-pointer">
            <input
              type="checkbox"
              checked={completeOnApprove}
              onChange={(e) => setCompleteOnApprove(e.target.checked)}
              className="accent-[#E4572E]"
            />
            Also mark the entire contract as <strong>Completed</strong> (eligible for payment in Phase 7 & portfolio in Phase 8)
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setApproveTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              isLoading={submitting}
              onClick={handleApprove}
            >
              Confirm Approval
            </Button>
          </div>
        </div>
      </Modal>

      {/* Review Student Modal */}
      <Modal
        isOpen={reviewOpen}
        onClose={() => setReviewOpen(false)}
        title={`Review ${contract?.student?.name || "Student"}`}
      >
        <form onSubmit={handleSubmitReview} className="p-6 space-y-4">
          <div className="space-y-1.5">
            <label className="label">Star Rating</label>
            <div className="flex items-center gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setReviewRating(star)}
                  className="p-1"
                  aria-label={`${star} stars`}
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= reviewRating
                        ? "text-[#F4B942] fill-[#F4B942]"
                        : "text-[#D8CBB8]"
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
          <div className="form-group">
            <label className="label">Written Feedback</label>
            <textarea
              rows={4}
              className="input"
              placeholder="Share feedback on communication, work quality, professionalism, and timely delivery..."
              value={reviewFeedback}
              onChange={(e) => setReviewFeedback(e.target.value)}
              required
              minLength={5}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setReviewOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
