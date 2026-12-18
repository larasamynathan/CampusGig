import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  ExternalLink,
  MailCheck,
  Shield,
} from "lucide-react";
import api from "../../services/api";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";

interface VerificationDetailData {
  request: {
    _id: string;
    student: { _id: string; name: string; email: string };
    collegeDetails: {
      collegeName: string;
      department: string;
      year: string;
      collegeEmail: string;
      isCollegeEmailVerified: boolean;
    };
    documentReference?: {
      documentType?: string;
      fileName?: string;
      resourceType?: "image" | "raw";
    };
    approvalStatus: "pending" | "approved" | "rejected";
    reviewNotes?: string;
  };
  signedDocumentUrl: string | null;
}

export default function AdminVerificationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [detail, setDetail] = useState<VerificationDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [reviewNotes, setReviewNotes] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    api
      .get<{ data: VerificationDetailData }>(
        `/verification/admin/requests/${id}`
      )
      .then((res) => {
        setDetail(res.data.data);
        setReviewNotes(res.data.data.request.reviewNotes ?? "");
      })
      .catch((err) =>
        setErrorMsg(
          err.response?.data?.message ?? "Failed to load verification details."
        )
      )
      .finally(() => setLoading(false));
  }, [id]);

  const handleDecision = async (action: "approved" | "rejected") => {
    setErrorMsg("");
    setSuccessMsg("");
    if (action === "rejected" && reviewNotes.trim().length < 5) {
      setErrorMsg("Please enter a clear rejection reason (at least 5 characters).");
      return;
    }
    setSubmitting(true);
    try {
      const res = await api.patch(`/verification/admin/requests/${id}`, {
        action,
        reviewNotes,
      });
      setSuccessMsg(res.data.message);
      setTimeout(() => navigate("/admin/verifications"), 1000);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to update verification request.";
      setErrorMsg(msg);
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

  if (!detail) {
    return <Alert type="error" message={errorMsg || "Request not found."} />;
  }

  const { request, signedDocumentUrl } = detail;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Review Verification Request
          </h1>
          <p className="text-sm text-slate-500">
            Inspect student academic details and private ID document
          </p>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/admin/verifications")}
          leftIcon={<ArrowLeft className="w-4 h-4" />}
        >
          Back to Queue
        </Button>
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}
      {successMsg && <Alert type="success" message={successMsg} />}

      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#E4572E]" />
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Student & College Details
            </h3>
          </div>
          <Badge
            variant={
              request.approvalStatus === "approved"
                ? "teal"
                : request.approvalStatus === "rejected"
                ? "red"
                : "yellow"
            }
            className="capitalize"
          >
            {request.approvalStatus}
          </Badge>
        </CardHeader>
        <CardBody className="grid sm:grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Student Name</p>
            <p className="font-semibold text-[#2A1B2D]">{request.student?.name}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Account Email</p>
            <p className="text-[#4A354E]">{request.student?.email}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">College</p>
            <p className="text-[#4A354E]">{request.collegeDetails?.collegeName}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase font-semibold">Department & Year</p>
            <p className="text-[#4A354E]">
              {request.collegeDetails?.department} · {request.collegeDetails?.year}
            </p>
          </div>
          <div className="sm:col-span-2 flex items-center gap-2">
            <p className="text-xs text-slate-400 uppercase font-semibold">College Email:</p>
            <span className="text-[#4A354E]">{request.collegeDetails?.collegeEmail}</span>
            {request.collegeDetails?.isCollegeEmailVerified && (
              <Badge variant="teal">
                <MailCheck className="w-3 h-3" /> OTP Verified
              </Badge>
            )}
          </div>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-[#2A1B2D]">
            Submitted Document ({request.documentReference?.documentType?.replace("_", " ")})
          </h3>
          {signedDocumentUrl && (
            <a
              href={signedDocumentUrl}
              target="_blank"
              rel="noreferrer"
              className="text-xs text-[#E4572E] font-semibold flex items-center gap-1 hover:underline"
            >
              Open Signed URL (5m expiry) <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </CardHeader>
        <CardBody>
          {!signedDocumentUrl ? (
            <p className="text-sm text-slate-500">
              No signed document URL available (configure Cloudinary credentials in server/.env).
            </p>
          ) : request.documentReference?.resourceType === "raw" ? (
            <a
              href={signedDocumentUrl}
              target="_blank"
              rel="noreferrer"
              className="btn btn-outline btn-sm"
            >
              View PDF Document <ExternalLink className="w-4 h-4" />
            </a>
          ) : (
            <img
              src={signedDocumentUrl}
              alt="Student College ID"
              className="max-h-96 rounded-xl border border-slate-200 object-contain mx-auto"
            />
          )}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-[#2A1B2D]">Admin Decision</h3>
        </CardHeader>
        <CardBody className="space-y-4">
          <div className="form-group">
            <label className="label">
              Review Notes / Rejection Reason (required if rejecting)
            </label>
            <textarea
              rows={3}
              className="input"
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="e.g. Document is clear and matches college details, OR ID card photo is blurry..."
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <Button
              variant="secondary"
              isLoading={submitting}
              onClick={() => handleDecision("approved")}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              Approve Verification
            </Button>
            <Button
              variant="danger"
              isLoading={submitting}
              onClick={() => handleDecision("rejected")}
              leftIcon={<XCircle className="w-4 h-4" />}
            >
              Reject Request
            </Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
