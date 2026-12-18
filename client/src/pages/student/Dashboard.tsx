import { useEffect, useState } from "react";
import {
  Briefcase,
  FileText,
  Wallet,
  Star,
  ArrowRight,
  ShieldCheck,
  Calendar,
} from "lucide-react";
import { Link } from "react-router-dom";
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
import { formatCurrency, formatDate } from "../../lib/utils";

interface ContractRow {
  _id: string;
  agreedPrice: number;
  deadline: string;
  status: string;
  progressPercentage: number;
  gig?: { title: string; category: string };
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [activeContracts, setActiveContracts] = useState<ContractRow[]>([]);
  const [applicationsCount, setApplicationsCount] = useState(0);
  const [netEarnings, setNetEarnings] = useState(0);
  const [monthlyEarnings, setMonthlyEarnings] = useState<
    Array<{ month: string; earnings: number }>
  >([]);
  const [completionPct, setCompletionPct] = useState(0);
  const [verificationStatus, setVerificationStatus] = useState("unverified");
  const [rating, setRating] = useState(0);

  useEffect(() => {
    Promise.allSettled([
      api.get("/contracts/student?group=active"),
      api.get("/applications/student/my-applications"),
      api.get("/payments/student/earnings"),
      api.get("/profiles/me"),
    ]).then(([cRes, aRes, eRes, pRes]) => {
      if (cRes.status === "fulfilled") {
        setActiveContracts(cRes.value.data.data ?? []);
      }
      if (aRes.status === "fulfilled") {
        setApplicationsCount((aRes.value.data.data ?? []).length);
      }
      if (eRes.status === "fulfilled") {
        setNetEarnings(eRes.value.data.data?.summary?.totalEarnings ?? 0);
        setMonthlyEarnings(eRes.value.data.data?.monthlyEarnings ?? []);
      }
      if (pRes.status === "fulfilled") {
        setCompletionPct(pRes.value.data.data?.completionPercentage ?? 0);
        setVerificationStatus(
          pRes.value.data.data?.profile?.verificationStatus ?? "unverified"
        );
        setRating(pRes.value.data.data?.profile?.rating ?? 0);
      }
    });
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2A1B2D]">
            Welcome back, {user?.name?.split(" ")[0] ?? "Student"}
          </h1>
          <p className="text-[#4A354E] mt-1 text-sm">
            Live overview of your active contracts, applications, and earnings.
          </p>
        </div>
        <Link to="/student/explore">
          <Button rightIcon={<ArrowRight className="w-4 h-4" />}>
            Find New Gigs
          </Button>
        </Link>
      </div>

      <AnnouncementBanner />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Active Projects"
          value={activeContracts.length}
          icon={Briefcase}
        />
        <StatCard
          title="Applications Sent"
          value={applicationsCount}
          icon={FileText}
        />
        <StatCard
          title="Net Earnings"
          value={formatCurrency(netEarnings)}
          icon={Wallet}
        />
        <StatCard
          title="Profile Rating"
          value={rating ? `${rating.toFixed(1)} / 5` : "New"}
          icon={Star}
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <h3 className="text-sm font-bold text-[#2A1B2D]">
              Active Contracts
            </h3>
            <Link
              to="/student/projects"
              className="text-xs text-[#E4572E] hover:underline font-bold"
            >
              View all
            </Link>
          </CardHeader>
          <CardBody>
            {activeContracts.length === 0 ? (
              <EmptyState
                icon={Briefcase}
                title="No active contracts yet"
                description="Browse gigs and send proposals to land your first contract."
                className="py-8"
              />
            ) : (
              <div className="space-y-3">
                {activeContracts.slice(0, 4).map((c) => (
                  <Link
                    key={c._id}
                    to={`/student/contracts/${c._id}`}
                    className="block p-4 rounded-xl border-[1.5px] border-[#D8CBB8] hover:border-[#2A1B2D] bg-[#F4ECE1]/50 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-bold text-[#2A1B2D] text-sm">
                        {c.gig?.title ?? "Contract"}
                      </p>
                      <Badge variant="marigold" className="capitalize">
                        {c.status.replace("_", " ")}
                      </Badge>
                    </div>
                    <p className="text-xs text-[#6E5A72] mt-1">
                      {formatCurrency(c.agreedPrice)} · Due{" "}
                      {formatDate(c.deadline)} · {c.progressPercentage ?? 0}%
                      complete
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </CardBody>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardBody className="space-y-3">
              <div className="flex items-center justify-between text-sm font-bold text-[#2A1B2D]">
                <span>Profile Completion</span>
                <span className="text-[#E4572E]">{completionPct}%</span>
              </div>
              <div className="w-full h-2.5 bg-[#EFE5D8] rounded-full overflow-hidden border border-[#D8CBB8]">
                <div
                  className="h-full bg-[#E4572E] rounded-full"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
              <Link
                to="/student/profile/edit"
                className="text-xs font-bold text-[#E4572E] hover:underline block"
              >
                Update profile &amp; skills →
              </Link>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-[#2A1B2D] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#E4572E]" />
                  Verification
                </span>
                <Badge variant="marigold" className="capitalize">
                  {verificationStatus}
                </Badge>
              </div>
              <Link
                to="/student/verification"
                className="text-xs font-bold text-[#E4572E] hover:underline block"
              >
                Manage college verification →
              </Link>
              <Link
                to="/student/availability"
                className="text-xs font-bold text-[#4A354E] hover:underline flex items-center gap-1 pt-1"
              >
                <Calendar className="w-3.5 h-3.5" /> Update availability
              </Link>
            </CardBody>
          </Card>
        </div>
      </div>

      {monthlyEarnings.length > 0 && (
        <Card>
          <CardHeader>
            <h3 className="text-sm font-bold text-[#2A1B2D]">
              Monthly Net Earnings
            </h3>
          </CardHeader>
          <CardBody>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyEarnings}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D8CBB8" />
                  <XAxis dataKey="month" fontSize={12} stroke="#4A354E" />
                  <YAxis fontSize={12} stroke="#4A354E" />
                  <Tooltip
                    formatter={(val) => formatCurrency(Number(val ?? 0))}
                  />
                  <Bar
                    dataKey="earnings"
                    fill="#E4572E"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardBody>
        </Card>
      )}
    </div>
  );
}
