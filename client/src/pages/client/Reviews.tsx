import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Star, MessageSquarePlus, CheckCircle2 } from "lucide-react";
import api from "../../services/api";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Alert } from "../../components/ui/Alert";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { formatCurrency, formatDate } from "../../lib/utils";
import type { ReviewItem } from "../../types";

interface PendingContract {
  _id: string;
  contractCode: string;
  agreedPrice: number;
  completedAt?: string;
  gig?: { _id: string; title: string; category?: string };
  student?: { _id: string; name: string; avatar?: string | null };
}

function StarPicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <span className="text-xs font-semibold text-[#4A354E]">{label}</span>
      <div className="flex items-center gap-1">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            className="p-0.5 transition-transform hover:scale-110"
            aria-label={`${label}: ${star} stars`}
          >
            <Star
              className={`w-4 h-4 ${
                star <= value
                  ? "text-[#F4B942] fill-[#F4B942]"
                  : "text-[#D8CBB8]"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function ClientReviews() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [pending, setPending] = useState<PendingContract[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const [target, setTarget] = useState<PendingContract | null>(null);
  const [rating, setRating] = useState(5);
  const [communicationRating, setCommunicationRating] = useState(5);
  const [qualityRating, setQualityRating] = useState(5);
  const [professionalismRating, setProfessionalismRating] = useState(5);
  const [timelinessRating, setTimelinessRating] = useState(5);
  const [feedback, setFeedback] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/reviews/client/me");
      setReviews(data.data?.reviews ?? []);
      setPending(data.data?.pendingContracts ?? []);
    } catch {
      setErrorMsg("Failed to load reviews.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openModal = (contract: PendingContract) => {
    setTarget(contract);
    setRating(5);
    setCommunicationRating(5);
    setQualityRating(5);
    setProfessionalismRating(5);
    setTimelinessRating(5);
    setFeedback("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!target) return;
    setErrorMsg("");
    setSuccessMsg("");
    setSubmitting(true);
    try {
      await api.post("/reviews", {
        contractId: target._id,
        rating,
        communicationRating,
        qualityRating,
        professionalismRating,
        timelinessRating,
        feedback,
      });
      setSuccessMsg("Review submitted successfully.");
      setTarget(null);
      await loadData();
    } catch (err: unknown) {
      const msg =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message || "Could not submit review.";
      setErrorMsg(msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-[#2A1B2D]">
          Client Reviews & Feedback
        </h1>
        <p className="text-sm text-[#6E5A72]">
          Rate completed student projects on communication, quality, professionalism, and timely delivery.
        </p>
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}
      {successMsg && (
        <Alert type="success" message={successMsg} onClose={() => setSuccessMsg("")} />
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-36 w-full rounded-2xl" />
          <Skeleton className="h-48 w-full rounded-2xl" />
        </div>
      ) : (
        <>
          {/* Pending Contracts to Review */}
          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Completed Projects Awaiting Review ({pending.length})
              </h2>
            </CardHeader>
            <CardBody>
              {pending.length === 0 ? (
                <p className="text-xs text-[#6E5A72]">
                  All completed contracts have been reviewed.
                </p>
              ) : (
                <div className="space-y-3">
                  {pending.map((c) => (
                    <div
                      key={c._id}
                      className="p-4 rounded-xl border border-[#D8CBB8] flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3">
                        <Avatar
                          name={c.student?.name}
                          src={c.student?.avatar}
                          size="sm"
                        />
                        <div>
                          <p className="text-sm font-bold text-[#2A1B2D]">
                            {c.gig?.title || c.contractCode}
                          </p>
                          <p className="text-xs text-[#6E5A72]">
                            Student:{" "}
                            <Link
                              to={`/client/students/${c.student?._id}`}
                              className="font-semibold text-[#2A1B2D] hover:text-[#E4572E] hover:underline"
                            >
                              {c.student?.name}
                            </Link>{" "}
                            · {formatCurrency(c.agreedPrice)}
                          </p>
                        </div>
                      </div>
                      <Button
                        size="sm"
                        onClick={() => openModal(c)}
                        leftIcon={<MessageSquarePlus className="w-3.5 h-3.5" />}
                      >
                        Leave Review
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>

          {/* Submitted Review History */}
          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Submitted Review History ({reviews.length})
              </h2>
            </CardHeader>
            <CardBody>
              {reviews.length === 0 ? (
                <EmptyState
                  icon={Star}
                  title="No reviews submitted yet"
                  description="Once a student completes a contract, you can leave a verified review here."
                />
              ) : (
                <div className="space-y-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev._id}
                      className="p-4 rounded-xl border border-[#D8CBB8] space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={rev.reviewee?.name}
                            src={rev.reviewee?.avatar}
                            size="sm"
                          />
                          <div>
                            <Link
                              to={`/client/students/${rev.reviewee?._id}`}
                              className="text-sm font-bold text-[#2A1B2D] hover:text-[#E4572E] hover:underline"
                            >
                              {rev.reviewee?.name}
                            </Link>
                            <p className="text-xs text-[#6E5A72]">
                              {typeof rev.gig === "object" ? rev.gig?.title : "Project"}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="flex items-center gap-0.5 justify-end">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= rev.rating
                                    ? "text-[#F4B942] fill-[#F4B942]"
                                    : "text-[#D8CBB8]"
                                }`}
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-1.5 justify-end mt-1">
                            {rev.status === "hidden" && (
                              <Badge variant="red">Hidden by Admin</Badge>
                            )}
                            <span className="text-2xs text-[#6E5A72]">
                              {formatDate(rev.createdAt)}
                            </span>
                          </div>
                        </div>
                      </div>
                      <p className="text-sm text-[#4A354E] leading-relaxed">
                        {rev.feedback}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardBody>
          </Card>
        </>
      )}

      {/* Write Review Modal */}
      <Modal
        isOpen={Boolean(target)}
        onClose={() => setTarget(null)}
        title={`Review ${target?.student?.name || "Student"}`}
      >
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="p-3 rounded-xl bg-[#EDE5FA]/60 border border-[#D8CBB8] text-xs">
            <p className="font-bold text-[#2A1B2D]">{target?.gig?.title}</p>
            <p className="text-[#6E5A72]">Contract: {target?.contractCode}</p>
          </div>

          <div className="space-y-2.5 p-3 rounded-xl border border-[#D8CBB8]">
            <StarPicker label="Overall Rating" value={rating} onChange={setRating} />
            <StarPicker
              label="Communication"
              value={communicationRating}
              onChange={setCommunicationRating}
            />
            <StarPicker
              label="Work Quality"
              value={qualityRating}
              onChange={setQualityRating}
            />
            <StarPicker
              label="Professionalism"
              value={professionalismRating}
              onChange={setProfessionalismRating}
            />
            <StarPicker
              label="Timely Delivery"
              value={timelinessRating}
              onChange={setTimelinessRating}
            />
          </div>

          <div className="form-group">
            <label className="label">Written Feedback</label>
            <textarea
              rows={4}
              className="input"
              placeholder="Share details about communication, quality of deliverables, and punctuality..."
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              required
              minLength={5}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setTarget(null)}>
              Cancel
            </Button>
            <Button
              type="submit"
              isLoading={submitting}
              leftIcon={<CheckCircle2 className="w-4 h-4" />}
            >
              Submit Review
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
