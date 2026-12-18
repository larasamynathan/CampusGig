import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  Upload,
  Play,
  Download,
  History,
  CheckCircle2,
  AlertCircle,
  Clock,
} from "lucide-react";
import api from "../../services/api";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Modal } from "../../components/ui/Modal";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { formatCurrency, formatDate, formatRelativeTime } from "../../lib/utils";

interface UploadedFileMeta {
  fileName: string;
  fileType: string;
  size: number;
}

interface RevisionEntry {
  submissionNumber: number;
  description: string;
  submissionNotes: string;
  status: string;
  clientFeedback?: string;
  submittedAt: string;
  reviewedAt?: string;
}

interface DeliverableItem {
  _id: string;
  title: string;
  description: string;
  submissionNotes: string;
  externalLink?: string;
  submissionStatus: "submitted" | "under_review" | "approved" | "revision_requested";
  clientFeedback?: string;
  submissionNumber: number;
  uploadedFiles: UploadedFileMeta[];
  revisionHistory: RevisionEntry[];
  createdAt: string;
}

interface ContractDetail {
  _id: string;
  contractCode?: string;
  agreedPrice: number;
  description: string;
  startDate: string;
  deadline: string;
  status: string;
  progressPercentage: number;
  revisionLimit: number;
  revisionsUsed: number;
  paymentStatus: string;
  gig?: { title: string; category: string; estimatedWorkload?: string };
  client?: { name: string; email: string };
  activityLog: Array<{
    action: string;
    actorRole: string;
    message: string;
    timestamp: string;
  }>;
}

export default function StudentProjectWorkspace() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [contract, setContract] = useState<ContractDetail | null>(null);
  const [deliverables, setDeliverables] = useState<DeliverableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  // New deliverable form
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [externalLink, setExternalLink] = useState("");
  const [files, setFiles] = useState<FileList | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Resubmit modal
  const [resubmitTarget, setResubmitTarget] = useState<DeliverableItem | null>(null);
  const [resubmitDesc, setResubmitDesc] = useState("");
  const [resubmitNotes, setResubmitNotes] = useState("");
  const [resubmitFiles, setResubmitFiles] = useState<FileList | null>(null);

  const loadWorkspace = useCallback(() => {
    setLoading(true);
    api
      .get(`/contracts/${id}`)
      .then((res) => {
        setContract(res.data.data.contract);
        setDeliverables(res.data.data.deliverables ?? []);
      })
      .catch((err) =>
        setErrorMsg(err.response?.data?.message ?? "Failed to load workspace.")
      )
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const handleStartOrUpdateProgress = async (progress: number) => {
    if (!contract) return;
    setErrorMsg("");
    try {
      await api.patch(`/contracts/${contract._id}/status`, {
        status: "in_progress",
        progressPercentage: progress,
      });
      setSuccessMsg(`Progress updated to ${progress}%.`);
      loadWorkspace();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not update progress."
      );
    }
  };

  const handleSubmitDeliverable = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!contract) return;
    setErrorMsg("");
    setSuccessMsg("");
    setSubmitting(true);

    const formData = new FormData();
    formData.append("title", title);
    formData.append("description", description);
    formData.append("submissionNotes", notes);
    if (externalLink) formData.append("externalLink", externalLink);
    if (files) {
      Array.from(files).forEach((f) => formData.append("files", f));
    }

    try {
      const res = await api.post(`/deliverables/contract/${contract._id}`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSuccessMsg(res.data.message);
      setTitle("");
      setDescription("");
      setNotes("");
      setExternalLink("");
      setFiles(null);
      loadWorkspace();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Deliverable upload failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resubmitTarget) return;
    setErrorMsg("");
    setSubmitting(true);

    const formData = new FormData();
    formData.append("description", resubmitDesc);
    formData.append("submissionNotes", resubmitNotes);
    if (resubmitFiles) {
      Array.from(resubmitFiles).forEach((f) => formData.append("files", f));
    }

    try {
      const res = await api.put(
        `/deliverables/${resubmitTarget._id}/resubmit`,
        formData,
        { headers: { "Content-Type": "multipart/form-data" } }
      );
      setSuccessMsg(res.data.message);
      setResubmitTarget(null);
      loadWorkspace();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Resubmission failed."
      );
    } finally {
      setSubmitting(false);
    }
  };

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

  const canSubmit = ["active", "in_progress", "revision_requested"].includes(
    contract.status
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate("/student/projects")}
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
        <Badge variant="blue" className="capitalize self-start sm:self-center">
          {contract.status.replace("_", " ")}
        </Badge>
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

      {/* Overview & Progress */}
      <div className="grid md:grid-cols-4 gap-4">
        <Card>
          <CardBody className="p-4">
            <p className="text-2xs text-slate-400 uppercase font-semibold">Agreed Budget</p>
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
            <p className="text-2xs text-slate-400 uppercase font-semibold">Client</p>
            <p className="text-sm font-bold text-[#2A1B2D] mt-1">
              {contract.client?.name}
            </p>
          </CardBody>
        </Card>
      </div>

      {/* Progress Bar & Start Button */}
      <Card>
        <CardBody className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 space-y-2">
            <div className="flex justify-between text-sm font-semibold">
              <span className="text-[#2A1B2D]">Project Progress</span>
              <span className="text-[#E4572E]">{contract.progressPercentage}%</span>
            </div>
            <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-teal rounded-full transition-all"
                style={{ width: `${contract.progressPercentage}%` }}
              />
            </div>
          </div>
          {contract.status === "active" && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() => handleStartOrUpdateProgress(25)}
              leftIcon={<Play className="w-4 h-4" />}
            >
              Start Working
            </Button>
          )}
          {contract.status === "in_progress" && (
            <div className="flex gap-2">
              {[50, 75].map((pct) => (
                <Button
                  key={pct}
                  size="sm"
                  variant="outline"
                  onClick={() => handleStartOrUpdateProgress(pct)}
                >
                  Mark {pct}%
                </Button>
              ))}
            </div>
          )}
        </CardBody>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Submit Deliverable Form */}
          {canSubmit && (
            <Card>
              <CardHeader>
                <h3 className="text-sm font-semibold text-[#2A1B2D]">
                  Submit Deliverable
                </h3>
              </CardHeader>
              <CardBody>
                <form onSubmit={handleSubmitDeliverable} className="space-y-4">
                  <Input
                    label="Deliverable Title"
                    placeholder="e.g. Final Landing Page Source Code & Screenshots"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    required
                  />
                  <div className="form-group">
                    <label className="label">Description</label>
                    <textarea
                      rows={3}
                      className="input"
                      placeholder="Summarize what you built and how to review it..."
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      required
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="form-group">
                      <label className="label">
                        Upload Files (PDF, DOCX, ZIP, PNG, JPG · Max 10 MB)
                      </label>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.doc,.docx,.zip,.png,.jpg,.jpeg"
                        className="input py-2"
                        onChange={(e) => setFiles(e.target.files)}
                      />
                    </div>
                    <Input
                      label="External Link (Optional)"
                      placeholder="https://github.com/... or Figma link"
                      value={externalLink}
                      onChange={(e) => setExternalLink(e.target.value)}
                    />
                  </div>
                  <Input
                    label="Submission Notes (Optional)"
                    placeholder="Any notes for the client..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />
                  <Button
                    type="submit"
                    isLoading={submitting}
                    leftIcon={<Upload className="w-4 h-4" />}
                  >
                    Submit Deliverable
                  </Button>
                </form>
              </CardBody>
            </Card>
          )}

          {/* Deliverables & Revision History */}
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">
                Submitted Deliverables ({deliverables.length})
              </h3>
            </CardHeader>
            <CardBody className="space-y-4">
              {deliverables.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No deliverables submitted yet.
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
                        {d.submissionStatus === "approved" && (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {d.submissionStatus === "revision_requested" && (
                          <AlertCircle className="w-3 h-3" />
                        )}
                        {d.submissionStatus.replace("_", " ")}
                      </Badge>
                    </div>

                    {d.clientFeedback && (
                      <Alert
                        type={
                          d.submissionStatus === "revision_requested"
                            ? "warning"
                            : "info"
                        }
                        message={`Client Feedback: ${d.clientFeedback}`}
                      />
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

                    {d.submissionStatus === "revision_requested" && (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          setResubmitTarget(d);
                          setResubmitDesc(d.description);
                          setResubmitNotes("");
                        }}
                      >
                        Upload Revised Deliverable
                      </Button>
                    )}

                    {d.revisionHistory?.length > 0 && (
                      <div className="pt-2 border-t border-slate-100 space-y-1.5">
                        <p className="text-2xs font-semibold uppercase text-slate-400 flex items-center gap-1">
                          <History className="w-3 h-3" /> Revision History
                        </p>
                        {d.revisionHistory.map((rev) => (
                          <div
                            key={rev.submissionNumber}
                            className="text-xs text-slate-600 flex items-center justify-between"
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

        {/* Activity Timeline */}
        <Card className="h-fit">
          <CardHeader>
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Activity Timeline
            </h3>
          </CardHeader>
          <CardBody className="space-y-4">
            {contract.activityLog?.length === 0 ? (
              <p className="text-xs text-slate-500">No activity recorded yet.</p>
            ) : (
              [...(contract.activityLog ?? [])].reverse().map((act, i) => (
                <div key={i} className="flex items-start gap-2.5 text-xs">
                  <Clock className="w-3.5 h-3.5 text-[#E4572E] shrink-0 mt-0.5" />
                  <div>
                    <p className="text-[#2A1B2D] font-medium">{act.message}</p>
                    <p className="text-2xs text-slate-400">
                      {formatRelativeTime(act.timestamp)}
                    </p>
                  </div>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      </div>

      {/* Resubmit Modal */}
      <Modal
        isOpen={Boolean(resubmitTarget)}
        onClose={() => setResubmitTarget(null)}
        title={`Resubmit "${resubmitTarget?.title}"`}
      >
        <form onSubmit={handleResubmit} className="p-6 space-y-4">
          <div className="form-group">
            <label className="label">Updated Description</label>
            <textarea
              rows={3}
              className="input"
              required
              value={resubmitDesc}
              onChange={(e) => setResubmitDesc(e.target.value)}
            />
          </div>
          <Input
            label="What did you revise?"
            placeholder="Addressed feedback..."
            value={resubmitNotes}
            onChange={(e) => setResubmitNotes(e.target.value)}
          />
          <div className="form-group">
            <label className="label">Upload Revised Files (Optional)</label>
            <input
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.zip,.png,.jpg,.jpeg"
              className="input py-2"
              onChange={(e) => setResubmitFiles(e.target.files)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={() => setResubmitTarget(null)}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Submit Revision
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
