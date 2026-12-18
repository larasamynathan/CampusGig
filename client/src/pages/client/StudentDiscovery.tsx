import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  ShieldCheck,
  ShieldAlert,
  Star,
  GraduationCap,
  Briefcase,
  ArrowRight,
  Users,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import api from "../../services/api";
import { Card, CardBody } from "../../components/ui/Card";
import { Avatar } from "../../components/ui/Avatar";
import { Badge } from "../../components/ui/Badge";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { Skeleton } from "../../components/ui/Skeleton";

interface StudentProfileSummary {
  _id: string;
  user: { _id: string; name: string; avatar?: string | null };
  collegeName?: string;
  department?: string;
  year?: string;
  bio?: string;
  skills: { name: string; level?: string }[];
  verificationStatus: string;
  availability: string;
  rating: number;
  totalReviews: number;
  completedGigsCount: number;
}

export default function StudentDiscovery() {
  const [students, setStudents] = useState<StudentProfileSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [verificationFilter, setVerificationFilter] = useState<
    "all" | "verified" | "unverified"
  >("all");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "12");
    if (debouncedSearch.trim()) params.set("search", debouncedSearch.trim());
    if (verificationFilter !== "all") {
      params.set("verificationStatus", verificationFilter);
    }

    api
      .get(`/profiles/students?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        const payload = res.data.data;
        if (Array.isArray(payload)) {
          setStudents(payload);
          setTotalCount(payload.length);
          setTotalPages(1);
        } else {
          setStudents(payload?.students ?? []);
          setTotalCount(payload?.pagination?.total ?? 0);
          setTotalPages(payload?.pagination?.pages ?? 1);
        }
      })
      .catch(() => {
        if (!active) return;
        setStudents([]);
        setTotalCount(0);
        setTotalPages(1);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedSearch, verificationFilter, page]);

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Find Students
          </h1>
          <p className="text-sm text-[#6E5A72]">
            Discover registered college students across CampusGig — view profiles, skills, portfolios, and reviews.
          </p>
        </div>
        <Badge variant="plum">{totalCount} Students Found</Badge>
      </div>

      <Card>
        <CardBody className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1 relative">
            <Search className="w-4 h-4 text-[#6E5A72] absolute left-3.5 top-1/2 -translate-y-1/2 z-10" />
            <Input
              placeholder="Search by full or partial name, skill (e.g. Java, React), college, or department..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex flex-wrap gap-2">
            {(
              [
                { key: "all", label: "All Students" },
                { key: "verified", label: "Verified Only" },
                { key: "unverified", label: "Not Verified" },
              ] as const
            ).map((opt) => (
              <Button
                key={opt.key}
                type="button"
                size="sm"
                variant={verificationFilter === opt.key ? "primary" : "outline"}
                onClick={() => {
                  setVerificationFilter(opt.key);
                  setPage(1);
                }}
              >
                {opt.label}
              </Button>
            ))}
          </div>
        </CardBody>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Card key={i}>
              <CardBody className="space-y-3">
                <Skeleton className="h-12 w-12 rounded-full" />
                <Skeleton className="h-5 w-1/2" />
                <Skeleton className="h-4 w-full" />
              </CardBody>
            </Card>
          ))}
        </div>
      ) : students.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={Users}
              title="No matching students found"
              description={
                debouncedSearch
                  ? `No student accounts matched "${debouncedSearch}". Try a different name, skill, or filter.`
                  : "No registered student accounts match the selected filter."
              }
              action={
                debouncedSearch || verificationFilter !== "all"
                  ? () => {
                      setSearch("");
                      setVerificationFilter("all");
                    }
                  : undefined
              }
              actionLabel="Reset Filters"
            />
          </CardBody>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {students.map((s) => {
              const isVerified = s.verificationStatus === "verified";
              const collegeText = s.collegeName
                ? `${s.collegeName}${s.department ? ` · ${s.department}` : ""}${
                    s.year ? ` (${s.year})` : ""
                  }`
                : s.department || "Registered Student · Profile pending";

              return (
                <Card key={s.user?._id || s._id} className="flex flex-col justify-between">
                  <CardBody className="flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <Avatar
                          name={s.user?.name}
                          src={s.user?.avatar}
                          size="md"
                        />
                        <div className="min-w-0 flex-1 space-y-1">
                          <Link
                            to={`/client/students/${s.user?._id}`}
                            className="text-base font-bold text-[#2A1B2D] hover:text-[#E4572E] transition-colors block truncate"
                          >
                            {s.user?.name}
                          </Link>
                          <p className="text-xs text-[#6E5A72] flex items-center gap-1 truncate">
                            <GraduationCap className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{collegeText}</span>
                          </p>
                          <div className="pt-0.5">
                            {isVerified ? (
                              <Badge variant="marigold">
                                <ShieldCheck className="w-3 h-3" /> Verified Student
                              </Badge>
                            ) : (
                              <Badge variant="sand">
                                <ShieldAlert className="w-3 h-3" /> Not Verified
                              </Badge>
                            )}
                          </div>
                        </div>
                      </div>

                      {s.bio && (
                        <p className="text-xs text-[#4A354E] line-clamp-2 leading-relaxed">
                          {s.bio}
                        </p>
                      )}

                      {s.skills?.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {s.skills.slice(0, 4).map((sk) => (
                            <Badge key={sk.name} variant="lilac">
                              {sk.name}
                            </Badge>
                          ))}
                          {s.skills.length > 4 && (
                            <Badge variant="sand">+{s.skills.length - 4}</Badge>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-[#D8CBB8] flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3 text-[#4A354E]">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          <Star className="w-3.5 h-3.5 text-[#F4B942] fill-[#F4B942]" />
                          {s.rating > 0 ? s.rating.toFixed(1) : "New"} (
                          {s.totalReviews || 0})
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Briefcase className="w-3.5 h-3.5" />
                          {s.completedGigsCount || 0}
                        </span>
                      </div>
                      <Link to={`/client/students/${s.user?._id}`}>
                        <Button
                          size="sm"
                          variant="outline"
                          rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                        >
                          View Profile
                        </Button>
                      </Link>
                    </div>
                  </CardBody>
                </Card>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <Button
                size="sm"
                variant="outline"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
              >
                Previous
              </Button>
              <span className="text-xs font-semibold text-[#6E5A72]">
                Page {page} of {totalPages}
              </span>
              <Button
                size="sm"
                variant="outline"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                rightIcon={<ChevronRight className="w-4 h-4" />}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
