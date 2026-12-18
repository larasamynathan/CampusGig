import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Users,
  CheckCircle2,
  XCircle,
  BookmarkCheck,
  ShieldCheck,
  Star,
  ExternalLink,
} from "lucide-react";
import api from "../../services/api";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Alert";
import { Modal } from "../../components/ui/Modal";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { formatCurrency } from "../../lib/utils";

interface ClientGigOption {
  _id: string;
  title: string;
  applicantsCount: number;
}

interface ApplicantItem {
  _id: string;
  proposal: string;
  proposedPrice: number;
  estimatedDays: number;
  relevantSkills: string[];
  portfolioLinks: string[];
  status: "pending" | "shortlisted" | "accepted" | "rejected" | "withdrawn";
  student: { _id: string; name: string; email: string; avatar?: string | null };
  studentProfile?: {
    collegeName?: string;
    department?: string;
    year?: string;
    verificationStatus?: string;
    rating?: number;
    completedGigsCount?: number;
  } | null;
}

export default function GigApplications() {
  const { gigId } = useParams<{ gigId: string }>();
  const navigate = useNavigate();

  const [myGigs, setMyGigs] = useState<ClientGigOption[]>([]);
  const [selectedGigId, setSelectedGigId] = useState(gigId ?? "");
  const [applications, setApplications] = useState<ApplicantItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState("");
  const [acceptTarget, setAcceptTarget] = useState<ApplicantItem | null>(null);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  useEffect(() => {
    api
      .get("/gigs/client/my-gigs")
      .then((res) => {
        const list: ClientGigOption[] = res.data.data ?? [];
        setMyGigs(list);
        if (!gigId && list.length > 0) {
          setSelectedGigId(list[0]._id);
        } else if (gigId) {
          setSelectedGigId(gigId);
        } else {
          setLoading(false);
        }
      })
      .catch(() => setLoading(false));
  }, [gigId]);

  const fetchApplications = (targetGigId: string) => {
    if (!targetGigId) return;
    setLoading(true);
    api
      .get(`/applications/gig/${targetGigId}`)
      .then((res) => setApplications(res.data.data.applications ?? []))
      .catch((err) =>
        setErrorMsg(
          err.response?.data?.message ?? "Failed to load applications."
        )
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (selectedGigId) {
      fetchApplications(selectedGigId);
    }
  }, [selectedGigId]);

  const handleStatusChange = async (
    appId: string,
    status: "shortlisted" | "rejected" | "accepted"
  ) => {
    setErrorMsg("");
    setSuccessMsg("");
    setUpdatingId(appId);
    try {
      const res = await api.patch(`/applications/${appId}/status`, { status });
      setSuccessMsg(res.data.message);
      setAcceptTarget(null);
      fetchApplications(selectedGigId);
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Action failed."
      );
      setAcceptTarget(null);
    } finally {
      setUpdatingId("");
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Applicant Management
          </h1>
          <p className="text-sm text-slate-500">
            Compare student proposals, shortlist candidates, and hire with one click.
          </p>
        </div>

        {myGigs.length > 0 && (
          <select
            className="input w-full sm:w-72"
            value={selectedGigId}
            onChange={(e) => {
              setSelectedGigId(e.target.value);
              navigate(`/client/gigs/${e.target.value}/applications`);
            }}
          >
            {myGigs.map((g) => (
              <option key={g._id} value={g._id}>
                {g.title} ({g.applicantsCount})
              </option>
            ))}
          </select>
        )}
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
      ) : myGigs.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={Users}
              title="No gigs posted yet"
              description="Post a gig first to start receiving student applications."
            />
          </CardBody>
        </Card>
      ) : applications.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={Users}
              title="No applications yet for this gig"
              description="Students will appear here as soon as they submit proposals."
            />
          </CardBody>
        </Card>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => (
            <Card key={app._id}>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Avatar name={app.student?.name} src={app.student?.avatar} />
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`/client/students/${app.student?._id}`}
                        className="font-bold text-[#2A1B2D] hover:text-[#E4572E] hover:underline"
                      >
                        {app.student?.name}
                      </Link>
                      {app.studentProfile?.verificationStatus === "verified" && (
                        <Badge variant="verified">
                          <ShieldCheck className="w-3 h-3" /> Verified Student
                        </Badge>
                      )}
                      <Badge
                        variant={
                          app.status === "accepted"
                            ? "teal"
                            : app.status === "shortlisted"
                            ? "blue"
                            : app.status === "rejected"
                            ? "red"
                            : "yellow"
                        }
                        className="capitalize"
                      >
                        {app.status}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500">
                      {app.studentProfile?.collegeName ?? "College Student"} ·{" "}
                      {app.studentProfile?.department ?? ""}{" "}
                      {app.studentProfile?.rating ? (
                        <span className="inline-flex items-center gap-0.5 text-yellow-600 font-semibold ml-1">
                          <Star className="w-3 h-3 fill-current" />
                          {app.studentProfile.rating.toFixed(1)}
                        </span>
                      ) : null}
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <p className="text-base font-black text-[#2A1B2D]">
                    {formatCurrency(app.proposedPrice)}
                  </p>
                  <p className="text-2xs text-slate-500">
                    Est. {app.estimatedDays} days
                  </p>
                </div>
              </CardHeader>

              <CardBody className="space-y-3">
                <p className="text-sm text-[#4A354E] leading-relaxed">
                  {app.proposal}
                </p>

                {app.relevantSkills?.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {app.relevantSkills.map((sk) => (
                      <Badge key={sk} variant="slate">
                        {sk}
                      </Badge>
                    ))}
                  </div>
                )}

                {app.portfolioLinks?.length > 0 && (
                  <div className="flex flex-wrap gap-3 text-xs">
                    {app.portfolioLinks.map((lnk, i) => (
                      <a
                        key={i}
                        href={lnk}
                        target="_blank"
                        rel="noreferrer"
                        className="text-[#E4572E] hover:underline inline-flex items-center gap-1"
                      >
                        Portfolio Link {i + 1} <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                  </div>
                )}

                {["pending", "shortlisted"].includes(app.status) && (
                  <div className="pt-3 border-t border-slate-100 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      isLoading={updatingId === app._id}
                      onClick={() => setAcceptTarget(app)}
                      leftIcon={<CheckCircle2 className="w-4 h-4" />}
                    >
                      Accept & Create Contract
                    </Button>
                    {app.status === "pending" && (
                      <Button
                        size="sm"
                        variant="outline"
                        isLoading={updatingId === app._id}
                        onClick={() => handleStatusChange(app._id, "shortlisted")}
                        leftIcon={<BookmarkCheck className="w-4 h-4" />}
                      >
                        Shortlist
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-red-600 hover:bg-red-50"
                      isLoading={updatingId === app._id}
                      onClick={() => handleStatusChange(app._id, "rejected")}
                      leftIcon={<XCircle className="w-4 h-4" />}
                    >
                      Reject
                    </Button>
                  </div>
                )}
              </CardBody>
            </Card>
          ))}
        </div>
      )}

      {/* Confirm Contract Modal */}
      <Modal
        isOpen={Boolean(acceptTarget)}
        onClose={() => setAcceptTarget(null)}
        title="Accept Applicant & Create Contract?"
        size="sm"
      >
        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-600">
            Accepting <strong>{acceptTarget?.student?.name}</strong> at{" "}
            <strong>{formatCurrency(acceptTarget?.proposedPrice ?? 0)}</strong>{" "}
            will create an active Contract for this gig.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAcceptTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="secondary"
              isLoading={Boolean(updatingId)}
              onClick={() =>
                acceptTarget && handleStatusChange(acceptTarget._id, "accepted")
              }
            >
              Confirm & Hire
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
