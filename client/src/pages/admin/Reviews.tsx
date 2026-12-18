import { useEffect, useState } from "react";
import { Star, EyeOff, Eye } from "lucide-react";
import api from "../../services/api";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Alert";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";
import { formatDate } from "../../lib/utils";
import type { ReviewItem } from "../../types";

export default function AdminReviews() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "hidden">("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadReviews = async () => {
    setLoading(true);
    try {
      const q = statusFilter !== "all" ? `?status=${statusFilter}` : "";
      const { data } = await api.get(`/reviews/admin${q}`);
      setReviews(data.data ?? []);
    } catch {
      setErrorMsg("Failed to load reviews for moderation.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReviews();
  }, [statusFilter]);

  const toggleModeration = async (rev: ReviewItem) => {
    const nextStatus = rev.status === "hidden" ? "published" : "hidden";
    const moderationNote =
      nextStatus === "hidden"
        ? window.prompt("Optional moderation reason:", rev.moderationNote || "") ?? ""
        : "";

    setBusyId(rev._id);
    setErrorMsg("");
    setSuccessMsg("");
    try {
      await api.patch(`/reviews/${rev._id}/moderate`, {
        status: nextStatus,
        moderationNote,
      });
      setSuccessMsg(`Review marked as ${nextStatus}.`);
      await loadReviews();
    } catch {
      setErrorMsg("Failed to update review moderation status.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Review Moderation
          </h1>
          <p className="text-sm text-[#6E5A72]">
            Inspect client reviews and hide inappropriate feedback when necessary.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {(["all", "published", "hidden"] as const).map((tab) => (
            <Button
              key={tab}
              size="sm"
              variant={statusFilter === tab ? "primary" : "outline"}
              onClick={() => setStatusFilter(tab)}
              className="capitalize"
            >
              {tab}
            </Button>
          ))}
        </div>
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}
      {successMsg && (
        <Alert type="success" message={successMsg} onClose={() => setSuccessMsg("")} />
      )}

      <Card>
        <CardHeader>
          <h2 className="text-sm font-bold text-[#2A1B2D]">
            Platform Reviews ({reviews.length})
          </h2>
        </CardHeader>
        <CardBody>
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : reviews.length === 0 ? (
            <EmptyState
              icon={Star}
              title="No reviews found"
              description="No reviews match the selected moderation filter."
            />
          ) : (
            <div className="space-y-3">
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  className="p-4 rounded-xl border border-[#D8CBB8] flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-[#2A1B2D]">
                        {rev.reviewer?.name || "Client"} → {rev.reviewee?.name || "Student"}
                      </span>
                      <Badge variant={rev.status === "hidden" ? "red" : "marigold"}>
                        {rev.status}
                      </Badge>
                      <span className="inline-flex items-center gap-0.5 text-xs font-bold text-[#2A1B2D]">
                        <Star className="w-3.5 h-3.5 text-[#F4B942] fill-[#F4B942]" />
                        {rev.rating}/5
                      </span>
                      <span className="text-2xs text-[#6E5A72]">
                        {formatDate(rev.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-[#6E5A72]">
                      Project: {typeof rev.gig === "object" ? rev.gig?.title : "Gig"}
                    </p>
                    <p className="text-sm text-[#4A354E]">{rev.feedback}</p>
                    {rev.moderationNote && (
                      <p className="text-xs text-[#E4572E] font-medium">
                        Moderation note: {rev.moderationNote}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant={rev.status === "hidden" ? "outline" : "secondary"}
                    isLoading={busyId === rev._id}
                    onClick={() => toggleModeration(rev)}
                    leftIcon={
                      rev.status === "hidden" ? (
                        <Eye className="w-3.5 h-3.5" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5" />
                      )
                    }
                  >
                    {rev.status === "hidden" ? "Restore" : "Hide Review"}
                  </Button>
                </div>
              ))}
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
