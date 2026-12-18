import { useEffect, useState } from "react";
import {
  MailCheck,
  FileCheck2,
  Upload,
  ShieldCheck,
  Clock,
  AlertCircle,
} from "lucide-react";
import api from "../../services/api";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Badge } from "../../components/ui/Badge";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";

interface VerificationStatusResponse {
  collegeEmail: string;
  collegeName: string;
  collegeEmailVerified: boolean;
  verificationStatus: "unverified" | "pending" | "verified" | "rejected";
  latestRequest: {
    _id: string;
    approvalStatus: "pending" | "approved" | "rejected";
    reviewNotes?: string;
    documentReference?: { fileName?: string; documentType?: string };
    createdAt: string;
  } | null;
}

export default function StudentVerification() {
  const [statusData, setStatusData] = useState<VerificationStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);

  const [collegeName, setCollegeName] = useState("");
  const [collegeEmail, setCollegeEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const [docType, setDocType] = useState("college_id");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  const [sendingOtp, setSendingOtp] = useState(false);
  const [verifyingOtp, setVerifyingOtp] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState(false);

  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchStatus = async () => {
    try {
      const res = await api.get<{ data: VerificationStatusResponse }>(
        "/verification/my-status"
      );
      setStatusData(res.data.data);
      setCollegeName(res.data.data.collegeName || "");
      setCollegeEmail(res.data.data.collegeEmail || "");
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Failed to load verification status.";
      setErrorMsg(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSendingOtp(true);
    try {
      const res = await api.post("/verification/college-email/send-otp", {
        collegeName,
        collegeEmail,
      });
      setOtpSent(true);
      setSuccessMsg(res.data.message);
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not send college email OTP.";
      setErrorMsg(msg);
    } finally {
      setSendingOtp(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setVerifyingOtp(true);
    try {
      const res = await api.post("/verification/college-email/verify-otp", {
        otp,
      });
      setSuccessMsg(res.data.message);
      setOtp("");
      setOtpSent(false);
      await fetchStatus();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Invalid or expired OTP.";
      setErrorMsg(msg);
    } finally {
      setVerifyingOtp(false);
    }
  };

  const handleUploadDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg("Please select a College ID image or PDF file.");
      return;
    }
    setErrorMsg("");
    setSuccessMsg("");
    setUploadingDoc(true);

    const formData = new FormData();
    formData.append("document", selectedFile);
    formData.append("documentType", docType);

    try {
      const res = await api.post("/verification/document", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setSuccessMsg(res.data.message);
      setSelectedFile(null);
      await fetchStatus();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Document upload failed.";
      setErrorMsg(msg);
    } finally {
      setUploadingDoc(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  const vStatus = statusData?.verificationStatus ?? "unverified";

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Student Verification
          </h1>
          <p className="text-sm text-slate-500">
            Verify your official college email and submit your College ID for the Verified Student badge.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {statusData?.collegeEmailVerified && (
            <Badge variant="teal">
              <MailCheck className="w-3.5 h-3.5" /> Email Verified
            </Badge>
          )}
          <Badge
            variant={
              vStatus === "verified"
                ? "verified"
                : vStatus === "pending"
                ? "yellow"
                : vStatus === "rejected"
                ? "red"
                : "slate"
            }
          >
            {vStatus === "verified" && <ShieldCheck className="w-3.5 h-3.5" />}
            {vStatus === "pending" && <Clock className="w-3.5 h-3.5" />}
            {vStatus === "rejected" && <AlertCircle className="w-3.5 h-3.5" />}
            ID Status: <span className="capitalize">{vStatus}</span>
          </Badge>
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

      {vStatus === "rejected" && statusData?.latestRequest?.reviewNotes && (
        <Alert
          type="warning"
          message={`Previous submission was rejected: ${statusData.latestRequest.reviewNotes}. Please upload a clearer document below.`}
        />
      )}

      {/* Step 1: College Email OTP Verification */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <MailCheck className="w-4 h-4 text-[#E4572E]" />
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              1. Official College Email Verification
            </h3>
          </div>
          {statusData?.collegeEmailVerified ? (
            <Badge variant="teal">Verified</Badge>
          ) : (
            <Badge variant="slate">Unverified</Badge>
          )}
        </CardHeader>
        <CardBody className="space-y-4">
          {statusData?.collegeEmailVerified ? (
            <p className="text-sm text-[#2A1B2D] font-medium">
              Your college email <strong>{statusData.collegeEmail}</strong> is verified.
            </p>
          ) : (
            <>
              <form onSubmit={handleSendOtp} className="grid sm:grid-cols-2 gap-4">
                <Input
                  label="College Name"
                  value={collegeName}
                  onChange={(e) => setCollegeName(e.target.value)}
                  placeholder="e.g. NIT Trichy"
                  required
                />
                <Input
                  label="Official College Email"
                  type="email"
                  value={collegeEmail}
                  onChange={(e) => setCollegeEmail(e.target.value)}
                  placeholder="rollno@college.edu.in"
                  hint="Must be an approved institutional domain (.edu.in, .ac.in, .edu)"
                  required
                />
                <div className="sm:col-span-2">
                  <Button type="submit" size="sm" isLoading={sendingOtp}>
                    Send Verification OTP
                  </Button>
                </div>
              </form>

              {otpSent && (
                <form
                  onSubmit={handleVerifyOtp}
                  className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-end gap-3"
                >
                  <div className="flex-1 w-full">
                    <Input
                      label="Enter 6-digit OTP"
                      value={otp}
                      onChange={(e) => setOtp(e.target.value)}
                      maxLength={6}
                      placeholder="123456"
                      required
                    />
                  </div>
                  <Button
                    type="submit"
                    variant="secondary"
                    size="sm"
                    isLoading={verifyingOtp}
                  >
                    Verify College Email
                  </Button>
                </form>
              )}
            </>
          )}
        </CardBody>
      </Card>

      {/* Step 2: College ID Document Upload */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <FileCheck2 className="w-4 h-4 text-[#E4572E]" />
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              2. College ID Document Verification (Admin Reviewed)
            </h3>
          </div>
        </CardHeader>
        <CardBody className="space-y-4">
          {vStatus === "verified" ? (
            <Alert
              type="success"
              message="Your College ID has been approved by an Admin. Your Verified Student badge is active!"
            />
          ) : vStatus === "pending" ? (
            <Alert
              type="info"
              message={`Your document (${statusData?.latestRequest?.documentReference?.fileName ?? "College ID"}) is currently under admin review.`}
            />
          ) : (
            <form onSubmit={handleUploadDocument} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div className="form-group">
                  <label className="label">Document Type</label>
                  <select
                    className="input"
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                  >
                    <option value="college_id">College ID Card</option>
                    <option value="bonafide">Bonafide Certificate</option>
                    <option value="fee_receipt">Current Semester Fee Receipt</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="label">Upload Document (JPG, PNG, PDF · Max 5 MB)</label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,application/pdf"
                    className="input py-2"
                    onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                  />
                </div>
              </div>
              <p className="text-xs text-slate-500">
                Your document is stored privately in Cloudinary and is only accessible to authorized CampusGig admins for verification.
              </p>
              <Button
                type="submit"
                isLoading={uploadingDoc}
                leftIcon={<Upload className="w-4 h-4" />}
              >
                {vStatus === "rejected" ? "Resubmit Verification Document" : "Submit for Admin Verification"}
              </Button>
            </form>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
