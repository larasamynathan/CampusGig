import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { useToast } from "../../contexts/ToastContext";
import { Input } from "../../components/ui/Input";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { GigCard, type GigCardData } from "../../components/marketplace/GigCard";
import { GigCardSkeleton } from "../../components/ui/Skeleton";
import { GIG_CATEGORIES } from "../../lib/utils";

export default function ExploreGigs() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [params, setParams] = useSearchParams();

  const [gigs, setGigs] = useState<GigCardData[]>([]);
  const [savedIds, setSavedIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const [search, setSearch] = useState(params.get("search") ?? "");
  const [category, setCategory] = useState(params.get("category") ?? "All");
  const [experienceLevel, setExperienceLevel] = useState("");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [skillsFilter, setSkillsFilter] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);

  const fetchGigs = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      query.set("page", String(page));
      query.set("limit", "9");
      query.set("sort", sort);
      if (search.trim()) query.set("search", search.trim());
      if (category !== "All") query.set("category", category);
      if (experienceLevel) query.set("experienceLevel", experienceLevel);
      if (minBudget) query.set("minBudget", minBudget);
      if (maxBudget) query.set("maxBudget", maxBudget);
      if (skillsFilter.trim()) query.set("skills", skillsFilter.trim());

      const res = await api.get(`/gigs?${query.toString()}`);
      setGigs(res.data.data ?? []);
      setTotalPages(res.data.pagination?.totalPages ?? 1);
      setTotal(res.data.pagination?.total ?? 0);
    } catch {
      setGigs([]);
    } finally {
      setLoading(false);
    }
  }, [
    page,
    sort,
    search,
    category,
    experienceLevel,
    minBudget,
    maxBudget,
    skillsFilter,
  ]);

  useEffect(() => {
    fetchGigs();
  }, [fetchGigs]);

  useEffect(() => {
    if (user?.role !== "student") return;
    api
      .get("/saved-gigs")
      .then((res) => {
        const ids = new Set<string>(
          (res.data.data ?? []).map(
            (item: { gig: { _id: string } }) => item.gig._id
          )
        );
        setSavedIds(ids);
      })
      .catch(() => {});
  }, [user]);

  const handleToggleSave = async (gigId: string) => {
    if (!user || user.role !== "student") return;
    try {
      if (savedIds.has(gigId)) {
        await api.delete(`/saved-gigs/${gigId}`);
        setSavedIds((prev) => {
          const next = new Set(prev);
          next.delete(gigId);
          return next;
        });
        showToast("Removed from saved gigs.", "info");
      } else {
        await api.post(`/saved-gigs/${gigId}`);
        setSavedIds((prev) => new Set(prev).add(gigId));
        showToast("Gig saved to your bookmarks!", "success");
      }
    } catch {
      showToast("Could not update saved gigs.", "error");
    }
  };

  const resetFilters = () => {
    setSearch("");
    setCategory("All");
    setExperienceLevel("");
    setMinBudget("");
    setMaxBudget("");
    setSkillsFilter("");
    setParams({});
    setPage(1);
  };

  const detailBase = user?.role === "student" ? "/student/gigs" : "/gigs";

  const filterSidebar = (
    <div className="card p-5 space-y-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#2A1B2D]">
          Filters
        </h3>
        <button
          type="button"
          onClick={resetFilters}
          className="text-xs font-bold text-[#E4572E] hover:underline"
        >
          Clear all
        </button>
      </div>

      <div className="space-y-2">
        <label className="label">Category</label>
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              setCategory("All");
              setPage(1);
            }}
            className={`text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
              category === "All"
                ? "bg-[#F4B942] text-[#2A1B2D] border-[1.5px] border-[#2A1B2D]"
                : "text-[#4A354E] hover:bg-[#EDE5FA]"
            }`}
          >
            All Categories
          </button>
          {GIG_CATEGORIES.map((c) => {
            const active =
              category.toLowerCase() === c.label.toLowerCase() ||
              category.toLowerCase() === c.value.toLowerCase();
            return (
              <button
                key={c.value}
                type="button"
                onClick={() => {
                  setCategory(c.label);
                  setPage(1);
                }}
                className={`text-left px-3 py-2 rounded-xl text-xs font-semibold transition-colors ${
                  active
                    ? "bg-[#F4B942] text-[#2A1B2D] border-[1.5px] border-[#2A1B2D]"
                    : "text-[#4A354E] hover:bg-[#EDE5FA]"
                }`}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="form-group">
        <label className="label">Experience Level</label>
        <select
          className="input"
          value={experienceLevel}
          onChange={(e) => {
            setExperienceLevel(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        <Input
          label="Min (Rs.)"
          type="number"
          placeholder="100"
          value={minBudget}
          onChange={(e) => {
            setMinBudget(e.target.value);
            setPage(1);
          }}
        />
        <Input
          label="Max (Rs.)"
          type="number"
          placeholder="2000"
          value={maxBudget}
          onChange={(e) => {
            setMaxBudget(e.target.value);
            setPage(1);
          }}
        />
      </div>

      <Input
        label="Skills"
        placeholder="React, Figma"
        value={skillsFilter}
        onChange={(e) => {
          setSkillsFilter(e.target.value);
          setPage(1);
        }}
      />
    </div>
  );

  return (
    <div className="page-container py-8 space-y-6">
      {/* Header + Search */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b-[1.5px] border-[#D8CBB8] pb-6">
        <div>
          <h1 className="section-title">Explore open gigs</h1>
          <p className="section-subtitle">
            {total} active {total === 1 ? "gig" : "gigs"} available across
            campus skills.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 w-full lg:w-auto">
          <div className="flex-1 sm:w-72">
            <Input
              placeholder="Search skills or keywords..."
              leftIcon={<Search className="w-4 h-4" />}
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <select
            className="input sm:w-48"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
          >
            <option value="newest">Newest First</option>
            <option value="budget_high">Budget: High to Low</option>
            <option value="budget_low">Budget: Low to High</option>
            <option value="deadline">Deadline: Soonest</option>
          </select>
          <Button
            variant="outline"
            className="lg:hidden"
            onClick={() => setMobileFiltersOpen((v) => !v)}
            leftIcon={
              mobileFiltersOpen ? (
                <X className="w-4 h-4" />
              ) : (
                <SlidersHorizontal className="w-4 h-4" />
              )
            }
          >
            Filters
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block lg:col-span-3 sticky top-20">
          {filterSidebar}
        </aside>

        {/* Mobile Filters */}
        {mobileFiltersOpen && (
          <div className="lg:hidden">{filterSidebar}</div>
        )}

        {/* Gig Grid */}
        <div className="lg:col-span-9 space-y-6">
          {loading ? (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <GigCardSkeleton key={i} />
              ))}
            </div>
          ) : gigs.length === 0 ? (
            <div className="card">
              <EmptyState
                icon={Search}
                title="No matching gigs found"
                description="Try clearing some filters or searching for different keywords."
                action={resetFilters}
                actionLabel="Reset All Filters"
              />
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {gigs.map((gig) => (
                <GigCard
                  key={gig._id}
                  gig={gig}
                  detailHref={`${detailBase}/${gig._id}`}
                  canSave={user?.role === "student"}
                  isSaved={savedIds.has(gig._id)}
                  onToggleSave={handleToggleSave}
                />
              ))}
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-3 pt-4">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                leftIcon={<ChevronLeft className="w-4 h-4" />}
              >
                Previous
              </Button>
              <span className="text-xs font-bold text-[#2A1B2D]">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                rightIcon={<ChevronRight className="w-4 h-4" />}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
