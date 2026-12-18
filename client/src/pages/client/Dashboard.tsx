import { useEffect, useState } from "react";
import {
  Briefcase,
  FolderOpen,
  Wallet,
  ArrowRight,
  PlusCircle,
  CheckCircle2,
  Clock,
  Star,
  Search,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import api from "../../services/api";
import { useAuth } from "../../contexts/AuthContext";
import { StatCard } from "../../components/ui/StatCard";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { EmptyState } from "../../components/ui/EmptyState";
import { AnnouncementBanner } from "../../components/ui/AnnouncementBanner";
import { formatCurrency } from "../../lib/utils";

interface GigSummary {
  _id: string;
  title: string;
  category: string;
  status: string;
  applicantsCount: number;
}

interface ClientAnalyticsData {
  summary: {
    totalProjectsPosted: number;
    activeProjects: number;
    completedProjects: number;
    totalAmountSpent: number;
    pendingPayments: number;
    pendingPaymentsCount: number;
    reviewsCount: number;
  };
  monthlySpending: Array<{ month: string; spent: number; count: number }>;
}

export default function ClientDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [gigs, setGigs] = useState<GigSummary[]>([]);
  const [analytics, setAnalytics] = useState<ClientAnalyticsData | null>(null);

  useEffect(() => {
    Promise.allSettled([
      api.get("/gigs/client/my-gigs"),
      api.get("/payments/client/analytics"),
    ]).then(([gRes, aRes]) => {
      if (gRes.status === "fulfilled") setGigs(gRes.value.data.data ?? []);
      if (aRes.status === "fulfilled") setAnalytics(aRes.value.data.data ?? null);
    });
  }, []);

  const summary = analytics?.summary ?? {
    totalProjectsPosted: gigs.length,
    activeProjects: 0,
    completedProjects: 0,
    totalAmountSpent: 0,
    pendingPayments: 0,
    pendingPaymentsCount: 0,
    reviewsCount: 0,
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2A1B2D]">
            Welcome back, {user?.name?.split(" ")[0] ?? "Client"}
          </h1>
          <p className="text-[#4A354E] mt-1 text-sm">
            Manage posted gigs, active projects, student portfolios, spending analytics, and reviews.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/client/discover">
            <Button variant="outline" leftIcon={<Search className="w-4 h-4" />}>
              Discover Students
            </Button>
          </Link>
          <Link to="/client/post-gig">
            <Button leftIcon={<PlusCircle className="w-4 h-4" />}>
              Post a New Gig
            </Button>
          </Link>
        </div>
      </div>

      <AnnouncementBanner />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Projects Posted"
          value={summary.totalProjectsPosted}
          icon={Briefcase}
          iconBg="bg-[#EDE5FA]"
          iconColor="text-[#2A1B2D]"
        />
        <StatCard
          title="Active Projects"
          value={summary.activeProjects}
          icon={FolderOpen}
          iconBg="bg-[#FBE6B2]"
          iconColor="text-[#2A1B2D]"
        />
        <StatCard
          title="Completed Projects"
          value={summary.completedProjects}
          icon={CheckCircle2}
          iconBg="bg-[#FCE2D9]"
          iconColor="text-[#E4572E]"
        />
        <StatCard
          title="Total Spent"
          value={formatCurrency(summary.totalAmountSpent)}
          icon={Wallet}
          iconBg="bg-[#FCE2D9]"
          iconColor="text-[#E4572E]"
        />
        <StatCard
          title="Pending Payments"
          value={formatCurrency(summary.pendingPayments)}
          icon={Clock}
          iconBg="bg-[#FBE6B2]"
          iconColor="text-[#2A1B2D]"
        />
      </div>

      {/* Spending Chart */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-[#2A1B2D]">
            Monthly Project Spending (INR)
          </h3>
          <Link
            to="/client/payments"
            className="text-xs font-bold text-[#E4572E] hover:underline"
          >
            View Transactions →
          </Link>
        </CardHeader>
        <CardBody>
          {!analytics?.monthlySpending?.length ? (
            <p className="text-sm text-[#6E5A72] py-8 text-center">
              No verified payments recorded yet.
            </p>
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.monthlySpending}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D8CBB8" />
                  <XAxis dataKey="month" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip
                    formatter={(val) => formatCurrency(Number(val ?? 0))}
                  />
                  <Bar
                    dataKey="spent"
                    name="Amount Spent"
                    fill="#E4572E"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardBody>
      </Card>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#2A1B2D]">Your Posted Gigs</h3>
            <Link
              to="/client/gigs"
              className="text-xs font-bold text-[#E4572E] hover:underline"
            >
              Manage all
            </Link>
          </CardHeader>
          <CardBody>
            {gigs.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No gigs posted yet"
                description="Post your first gig to hire verified college students."
                action={() => navigate("/client/post-gig")}
                actionLabel="Post a Gig"
              />
            ) : (
              <div className="divide-y divide-[#D8CBB8]/60">
                {gigs.slice(0, 5).map((g) => (
                  <div
                    key={g._id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#2A1B2D]">
                        {g.title}
                      </p>
                      <p className="text-xs text-[#6E5A72]">
                        {g.category} · {g.applicantsCount ?? 0} applicants
                      </p>
                    </div>
                    <Badge
                      variant={g.status === "open" ? "marigold" : "sand"}
                      className="capitalize"
                    >
                      {g.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        <Card className="h-fit">
          <CardHeader>
            <h3 className="text-sm font-bold text-[#2A1B2D]">Quick Actions</h3>
          </CardHeader>
          <CardBody className="space-y-2.5">
            <Link
              to="/client/discover"
              className="flex items-center justify-between p-3 rounded-xl border border-[#D8CBB8] hover:border-[#2A1B2D] transition-colors text-sm font-semibold text-[#2A1B2D]"
            >
              <span className="flex items-center gap-2">
                <Search className="w-4 h-4 text-[#E4572E]" />
                Browse Student Portfolios
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/client/reviews"
              className="flex items-center justify-between p-3 rounded-xl border border-[#D8CBB8] hover:border-[#2A1B2D] transition-colors text-sm font-semibold text-[#2A1B2D]"
            >
              <span className="flex items-center gap-2">
                <Star className="w-4 h-4 text-[#F4B942] fill-[#F4B942]" />
                Reviews ({summary.reviewsCount})
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/client/projects"
              className="flex items-center justify-between p-3 rounded-xl border border-[#D8CBB8] hover:border-[#2A1B2D] transition-colors text-sm font-semibold text-[#2A1B2D]"
            >
              <span className="flex items-center gap-2">
                <FolderOpen className="w-4 h-4 text-[#E4572E]" />
                Active Workspaces
              </span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
