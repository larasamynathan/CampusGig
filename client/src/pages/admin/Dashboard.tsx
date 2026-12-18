import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Shield,
  Briefcase,
  Wallet,
  AlertTriangle,
  Sparkles,
  CheckCircle2,
  ArrowRight,
  FileText,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import api from "../../services/api";
import { StatCard } from "../../components/ui/StatCard";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Badge } from "../../components/ui/Badge";
import { Skeleton } from "../../components/ui/Skeleton";
import { Alert } from "../../components/ui/Alert";
import { formatCurrency } from "../../lib/utils";

interface AdminDashboardData {
  metrics: {
    totalStudents: number;
    totalClients: number;
    verifiedStudents: number;
    pendingVerifications: number;
    totalGigs: number;
    activeGigs: number;
    completedProjects: number;
    pendingApplications: number;
    totalTransactions: number;
    platformCommission: number;
    reportedItems: number;
    aiFlaggedGigs: number;
    completionRate: number;
  };
  charts: {
    userGrowth: { month: string; students: number; clients: number }[];
    categoryDistribution: { category: string; count: number }[];
    monthlyActivity: { month: string; gigs: number; transactions: number }[];
  };
  pendingQueue: {
    verifications: { _id: string; student?: { name: string; email: string } }[];
    reports: { _id: string; reason: string; priority?: string }[];
    aiFlaggedGigs: { _id: string; title: string; aiRiskScore?: number }[];
  };
}

export default function AdminDashboard() {
  const [data, setData] = useState<AdminDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    api
      .get("/admin/dashboard")
      .then((res) => setData(res.data.data))
      .catch(() => setErrorMsg("Failed to load admin dashboard metrics."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (errorMsg || !data) {
    return <Alert type="error" message={errorMsg || "Unable to load dashboard."} />;
  }

  const { metrics, charts, pendingQueue } = data;

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">Admin Dashboard</h1>
          <p className="text-sm text-[#6E5A72] mt-1">
            Live platform metrics, moderation queues, and growth analytics
          </p>
        </div>
        <Badge variant="marigold">
          Completion Rate: {metrics.completionRate}%
        </Badge>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Students / Clients"
          value={`${metrics.totalStudents} / ${metrics.totalClients}`}
          icon={Users}
          iconBg="bg-[#FCE2D9]"
          iconColor="text-[#E4572E]"
        />
        <StatCard
          title="Verified / Pending IDs"
          value={`${metrics.verifiedStudents} / ${metrics.pendingVerifications}`}
          icon={Shield}
          iconBg="bg-[#FBE6B2]"
          iconColor="text-[#2A1B2D]"
        />
        <StatCard
          title="Active / Total Gigs"
          value={`${metrics.activeGigs} / ${metrics.totalGigs}`}
          icon={Briefcase}
          iconBg="bg-[#EDE5FA]"
          iconColor="text-[#2A1B2D]"
        />
        <StatCard
          title="Platform Commission"
          value={formatCurrency(metrics.platformCommission)}
          icon={Wallet}
          iconBg="bg-[#FBE6B2]"
          iconColor="text-[#2A1B2D]"
        />
        <StatCard
          title="Completed Projects"
          value={metrics.completedProjects}
          icon={CheckCircle2}
          iconBg="bg-[#FCE2D9]"
          iconColor="text-[#E4572E]"
        />
        <StatCard
          title="Pending Applications"
          value={metrics.pendingApplications}
          icon={FileText}
          iconBg="bg-[#EDE5FA]"
          iconColor="text-[#2A1B2D]"
        />
        <StatCard
          title="Open Reports"
          value={metrics.reportedItems}
          icon={AlertTriangle}
          iconBg="bg-[#FCE2D9]"
          iconColor="text-[#E4572E]"
        />
        <StatCard
          title="AI-Flagged Gigs"
          value={metrics.aiFlaggedGigs}
          icon={Sparkles}
          iconBg="bg-[#FBE6B2]"
          iconColor="text-[#2A1B2D]"
        />
      </div>

      {/* Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-[#2A1B2D]">
              Student vs Client Registration Growth
            </h3>
          </CardHeader>
          <CardBody>
            {charts.userGrowth.length === 0 ? (
              <p className="text-xs text-[#6E5A72] py-10 text-center">No user data yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.userGrowth}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#D8CBB8" />
                    <XAxis dataKey="month" fontSize={12} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="students" name="Students" fill="#E4572E" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="clients" name="Clients" fill="#F4B942" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-[#2A1B2D]">
              Gig Category Distribution
            </h3>
          </CardHeader>
          <CardBody>
            {charts.categoryDistribution.length === 0 ? (
              <p className="text-xs text-[#6E5A72] py-10 text-center">No gigs posted yet.</p>
            ) : (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.categoryDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#D8CBB8" />
                    <XAxis dataKey="category" fontSize={11} />
                    <YAxis fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="count" name="Gigs" fill="#2A1B2D" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {/* Moderation Queue */}
      <div className="grid lg:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#2A1B2D]">Pending Verifications</h3>
            <Link to="/admin/verifications" className="text-xs font-bold text-[#E4572E] hover:underline">
              Review
            </Link>
          </CardHeader>
          <CardBody className="space-y-2">
            {pendingQueue.verifications.length === 0 ? (
              <p className="text-xs text-[#6E5A72]">All caught up.</p>
            ) : (
              pendingQueue.verifications.map((v) => (
                <Link
                  key={v._id}
                  to={`/admin/verifications/${v._id}`}
                  className="flex items-center justify-between p-2.5 rounded-xl border border-[#D8CBB8] hover:border-[#2A1B2D] text-xs"
                >
                  <span className="font-semibold text-[#2A1B2D]">{v.student?.name}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              ))
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#2A1B2D]">Open Safety Reports</h3>
            <Link to="/admin/reports" className="text-xs font-bold text-[#E4572E] hover:underline">
              View All
            </Link>
          </CardHeader>
          <CardBody className="space-y-2">
            {pendingQueue.reports.length === 0 ? (
              <p className="text-xs text-[#6E5A72]">No open reports.</p>
            ) : (
              pendingQueue.reports.map((r) => (
                <Link
                  key={r._id}
                  to="/admin/reports"
                  className="flex items-center justify-between p-2.5 rounded-xl border border-[#D8CBB8] hover:border-[#2A1B2D] text-xs"
                >
                  <span className="truncate font-semibold text-[#2A1B2D]">{r.reason}</span>
                  <Badge variant="red">{r.priority || "medium"}</Badge>
                </Link>
              ))
            )}
          </CardBody>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-[#2A1B2D]">AI-Flagged Gigs</h3>
            <Link to="/admin/gigs" className="text-xs font-bold text-[#E4572E] hover:underline">
              Moderate
            </Link>
          </CardHeader>
          <CardBody className="space-y-2">
            {pendingQueue.aiFlaggedGigs.length === 0 ? (
              <p className="text-xs text-[#6E5A72]">No AI-flagged gigs.</p>
            ) : (
              pendingQueue.aiFlaggedGigs.map((g) => (
                <Link
                  key={g._id}
                  to="/admin/gigs"
                  className="flex items-center justify-between p-2.5 rounded-xl border border-[#D8CBB8] hover:border-[#2A1B2D] text-xs"
                >
                  <span className="truncate font-semibold text-[#2A1B2D]">{g.title}</span>
                  <Badge variant="marigold">Risk {g.aiRiskScore ?? "?"}</Badge>
                </Link>
              ))
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
}
