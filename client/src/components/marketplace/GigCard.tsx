import { Link } from "react-router-dom";
import {
  Bookmark,
  Clock,
  ShieldCheck,
  Star,
  ArrowUpRight,
} from "lucide-react";
import { Avatar } from "../ui/Avatar";
import { Badge } from "../ui/Badge";
import { formatCurrency, formatDate, getCategoryCover } from "../../lib/utils";

export interface GigCardData {
  _id: string;
  title: string;
  description: string;
  category: string;
  skillTags: string[];
  budget: { min: number; max: number };
  deadline: string;
  estimatedWorkload: string;
  experienceLevel: "beginner" | "intermediate" | "advanced";
  applicantsCount?: number;
  createdAt?: string;
  coverImage?: string;
  isSample?: boolean;
  studentName?: string;
  collegeInfo?: string;
  rating?: number;
  client?: { _id?: string; name: string; avatar?: string | null };
  clientProfile?: {
    companyName?: string;
    isStudentFriendly?: boolean;
    rating?: number;
  } | null;
}

interface GigCardProps {
  gig: GigCardData;
  detailHref: string;
  isSaved?: boolean;
  canSave?: boolean;
  onToggleSave?: (id: string) => void;
}

export function GigCard({
  gig,
  detailHref,
  isSaved = false,
  canSave = false,
  onToggleSave,
}: GigCardProps) {
  const displayAuthor =
    gig.studentName ||
    gig.clientProfile?.companyName ||
    gig.client?.name ||
    "Verified Poster";
  const displaySub =
    gig.collegeInfo ||
    (gig.clientProfile?.isStudentFriendly
      ? "Student-friendly client"
      : "CampusGig Project");
  const displayRating = gig.rating ?? gig.clientProfile?.rating;
  const cover = gig.coverImage || getCategoryCover(gig.category);

  return (
    <article className="card-hover flex flex-col justify-between group">
      <div>
        <div className="relative h-40 overflow-hidden border-b-[1.5px] border-[#2A1B2D] bg-[#EFE5D8]">
          <img
            src={cover}
            alt={gig.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <Badge variant="plum">{gig.category}</Badge>
            {gig.isSample && <Badge variant="marigold">Sample</Badge>}
          </div>
          {canSave && onToggleSave && (
            <button
              type="button"
              onClick={() => onToggleSave(gig._id)}
              aria-label="Save gig"
              className={`absolute top-3 right-3 p-2 rounded-xl border-[1.5px] border-[#2A1B2D] transition-colors ${
                isSaved
                  ? "bg-[#F4B942] text-[#2A1B2D]"
                  : "bg-[#FBF6EE] text-[#2A1B2D] hover:bg-[#EDE5FA]"
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
            </button>
          )}
        </div>

        <div className="p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar
                name={displayAuthor}
                src={gig.client?.avatar}
                size="sm"
              />
              <div className="min-w-0">
                <p className="text-xs font-bold text-[#2A1B2D] truncate">
                  {displayAuthor}
                </p>
                <p className="text-2xs text-[#6E5A72] truncate">{displaySub}</p>
              </div>
            </div>
            {(gig.isSample || gig.clientProfile?.isStudentFriendly) && (
              <Badge variant="marigold" className="shrink-0">
                <ShieldCheck className="w-3 h-3" />
                {gig.isSample ? "Verified Student" : "Verified"}
              </Badge>
            )}
          </div>

          <Link
            to={detailHref}
            className="block font-bold text-base text-[#2A1B2D] leading-snug group-hover:text-[#E4572E] transition-colors line-clamp-2"
          >
            {gig.title}
          </Link>

          <p className="text-xs text-[#4A354E] line-clamp-2 leading-relaxed">
            {gig.description}
          </p>

          {gig.skillTags?.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {gig.skillTags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="px-2.5 py-0.5 rounded-full bg-[#EDE5FA] text-[#2A1B2D] border border-[#CDB8F0] text-2xs font-semibold"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="px-5 py-3.5 border-t-[1.5px] border-[#D8CBB8] bg-[#F4ECE1]/60 flex items-center justify-between gap-3">
        <div className="space-y-0.5">
          <div className="flex items-center gap-2 text-xs text-[#6E5A72]">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> {gig.estimatedWorkload}
            </span>
            {displayRating ? (
              <span className="inline-flex items-center gap-0.5 font-bold text-[#2A1B2D]">
                <Star className="w-3 h-3 fill-[#F4B942] text-[#2A1B2D]" />
                {displayRating.toFixed(1)}
              </span>
            ) : (
              <span>Due {formatDate(gig.deadline)}</span>
            )}
          </div>
          <p className="text-sm font-extrabold text-[#2A1B2D]">
            {formatCurrency(gig.budget.min)}
            {gig.budget.max > gig.budget.min
              ? ` – ${formatCurrency(gig.budget.max)}`
              : ""}
          </p>
        </div>

        <Link
          to={detailHref}
          className="btn btn-primary btn-sm shrink-0"
        >
          View
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </article>
  );
}
