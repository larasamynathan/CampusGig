import { useEffect, useState } from "react";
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
import {
  Wallet,
  Clock,
  CheckCircle2,
  Percent,
  Info,
  Briefcase,
} from "lucide-react";
import api from "../../services/api";
import { StatCard } from "../../components/ui/StatCard";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Skeleton } from "../../components/ui/Skeleton";
import { Alert } from "../../components/ui/Alert";
import { formatCurrency, formatDate } from "../../lib/utils";

interface ProjectBreakdownRow {
  paymentId: string;
  contractId: string;
  contractCode: string;
  projectTitle: string;
  category: string;
  clientName: string;
  grossAmount: number;
  commissionRate: number;
  platformCommission: number;
  netEarnings: number;
  paymentStatus: string;
  payoutStatus: string;
  isSimulated: boolean;
  paidAt: string;
}

interface EarningsResponse {
  activeProvider?: string;
  availableYears?: number[];
  summary: {
    grossEarnings: number;
    totalCommission: number;
    totalEarnings: number;
    completedProjectEarnings?: number;
    pendingPayments?: number;
    pendingEarnings: number;
    availablePayoutBalance: number;
    paidOutBalance: number;
    commissionRate: number;
  };
  monthlyEarnings: Array<{
    month: string;
    gross?: number;
    commission?: number;
    earnings: number;
  }>;
  yearlyEarnings?: Array<{
    year: string;
    gross: number;
    commission: number;
    earnings: number;
  }>;
  projectBreakdown?: ProjectBreakdownRow[];
  payments: Array<{
    _id: string;
    amount: number;
    platformCommission: number;
    studentPayout: number;
    paymentStatus: string;
    isSimulated?: boolean;
    invoiceNumber?: string;
    transactionId?: string;
    paidAt?: string;
    contract?: { contractCode?: string; gig?: { title: string } };
    client?: { name: string };
  }>;
  payouts: Array<{
    _id: string;
    grossAmount: number;
    platformCommission: number;
    netAmount: number;
    status: string;
    isSimulated: boolean;
    payoutReference?: string;
    notes?: string;
    paidAt?: string;
    createdAt: string;
    contract?: { contractCode?: string; gig?: { title: string } };
  }>;
}

export default function StudentEarnings() {
  const [data, setData] = useState<EarningsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [chartMode, setChartMode] = useState<"monthly" | "yearly">("monthly");
  const [selectedYear, setSelectedYear] = useState<string>("all");

  useEffect(() => {
    setLoading(true);
    const query = selectedYear !== "all" ? `?year=${selectedYear}` : "";
    api
      .get(`/payments/student/earnings${query}`)
      .then((res) => setData(res.data.data))
      .catch((err) =>
        setErrorMsg(err.response?.data?.message ?? "Failed to load earnings.")
      )
      .finally(() => setLoading(false));
  }, [selectedYear]);

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-12 w-64 rounded-xl" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-28 w-full rounded-2xl" />
          ))}
        </div>
        <Skeleton className="h-72 w-full rounded-2xl" />
      </div>
    );
  }

  if (errorMsg) return <Alert type="error" message={errorMsg} />;
  if (!data) return null;

  const {
    summary,
    monthlyEarnings,
    yearlyEarnings = [],
    projectBreakdown = [],
    payments,
    payouts,
    availableYears = [],
    activeProvider,
  } = data;

  const chartData =
    chartMode === "yearly"
      ? yearlyEarnings.map((y) => ({
          label: y.year,
          earnings: y.earnings,
          commission: y.commission,
        }))
      : monthlyEarnings.map((m) => ({
          label: m.month,
          earnings: m.earnings,
          commission: m.commission ?? 0,
        }));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Earnings & Analytics
          </h1>
          <p className="text-sm text-[#6E5A72]">
            Calculated from verified payment records · Platform commission: {summary.commissionRate}%.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availableYears.length > 0 && (
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="input py-1.5 px-3 text-xs w-auto"
              aria-label="Filter by year"
            >
              <option value="all">All Years</option>
              {availableYears.map((yr) => (
                <option key={yr} value={String(yr)}>
                  {yr}
                </option>
              ))}
            </select>
          )}
          <Button
            size="sm"
            variant={chartMode === "monthly" ? "primary" : "outline"}
            onClick={() => setChartMode("monthly")}
          >
            Monthly
          </Button>
          <Button
            size="sm"
            variant={chartMode === "yearly" ? "primary" : "outline"}
            onClick={() => setChartMode("yearly")}
          >
            Yearly
          </Button>
        </div>
      </div>

      {activeProvider === "mock" && (
        <Alert
          type="info"
          message="TEST PAYMENT MODE: Simulated/test transactions are clearly marked TEST/SIMULATED and do not represent real bank transfers."
        />
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard
          title="Total Net Earnings"
          value={formatCurrency(summary.totalEarnings)}
          icon={Wallet}
          iconBg="bg-[#FCE2D9]"
          iconColor="text-[#E4572E]"
        />
        <StatCard
          title="Completed Projects"
          value={formatCurrency(summary.completedProjectEarnings ?? summary.totalEarnings)}
          icon={Briefcase}
          iconBg="bg-[#FBE6B2]"
          iconColor="text-[#2A1B2D]"
        />
        <StatCard
          title="Pending Payments"
          value={formatCurrency(summary.pendingPayments ?? 0)}
          icon={Clock}
          iconBg="bg-[#EDE5FA]"
          iconColor="text-[#2A1B2D]"
        />
        <StatCard
          title="Available Balance"
          value={formatCurrency(summary.availablePayoutBalance)}
          icon={CheckCircle2}
          iconBg="bg-[#F4ECE1]"
          iconColor="text-[#2A1B2D]"
        />
        <StatCard
          title={`Commission (${summary.commissionRate}%)`}
          value={formatCurrency(summary.totalCommission)}
          icon={Percent}
          iconBg="bg-[#EDE5FA]"
          iconColor="text-[#E4572E]"
        />
      </div>

      {/* Earnings Chart */}
      <Card>
        <CardHeader className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[#2A1B2D]">
            {chartMode === "yearly" ? "Yearly" : "Monthly"} Net Earnings vs Commission (INR)
          </h3>
        </CardHeader>
        <CardBody>
          {chartData.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#6E5A72] flex flex-col items-center gap-2">
              <Info className="w-5 h-5 text-[#6E5A72]" />
              No verified payment records yet for the selected period.
            </div>
          ) : (
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#D8CBB8" />
                  <XAxis dataKey="label" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip
                    formatter={(val) => formatCurrency(Number(val ?? 0))}
                  />
                  <Legend />
                  <Bar
                    dataKey="earnings"
                    name="Net Earnings"
                    fill="#E4572E"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="commission"
                    name="Platform Commission"
                    fill="#F4B942"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </CardBody>
      </Card>

      {/* Project-wise Breakdown */}
      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-[#2A1B2D]">
            Project-Wise Earnings Breakdown ({projectBreakdown.length})
          </h3>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {projectBreakdown.length === 0 ? (
            <p className="p-6 text-sm text-[#6E5A72]">
              No project earnings recorded yet.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F4ECE1] border-b border-[#D8CBB8] text-left text-xs uppercase text-[#6E5A72]">
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Gross</th>
                  <th className="px-4 py-3">Commission</th>
                  <th className="px-4 py-3">Net Earned</th>
                  <th className="px-4 py-3">Payment</th>
                  <th className="px-4 py-3">Payout</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8CBB8]/60">
                {projectBreakdown.map((row) => (
                  <tr key={row.paymentId}>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-[#2A1B2D]">
                        {row.projectTitle}
                      </p>
                      <p className="text-2xs text-[#6E5A72]">{row.contractCode}</p>
                    </td>
                    <td className="px-4 py-3 text-[#4A354E]">{row.clientName}</td>
                    <td className="px-4 py-3">{formatCurrency(row.grossAmount)}</td>
                    <td className="px-4 py-3 text-[#6E5A72]">
                      -{formatCurrency(row.platformCommission)}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#E4572E]">
                      {formatCurrency(row.netEarnings)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge variant="marigold" className="capitalize">
                          {row.paymentStatus}
                        </Badge>
                        {row.isSimulated && <Badge variant="sand">TEST</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={row.payoutStatus === "paid" ? "plum" : "lilac"}
                        className="capitalize"
                      >
                        {row.payoutStatus}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      {/* Payout History */}
      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-[#2A1B2D]">
            Payout Tracking ({payouts.length})
          </h3>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {payouts.length === 0 ? (
            <p className="p-6 text-sm text-[#6E5A72]">No payouts queued yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F4ECE1] border-b border-[#D8CBB8] text-left text-xs uppercase text-[#6E5A72]">
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Gross</th>
                  <th className="px-4 py-3">Commission</th>
                  <th className="px-4 py-3">Net Payout</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Reference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8CBB8]/60">
                {payouts.map((po) => (
                  <tr key={po._id}>
                    <td className="px-4 py-3 font-medium text-[#2A1B2D]">
                      {po.contract?.gig?.title ?? po.contract?.contractCode}
                    </td>
                    <td className="px-4 py-3">{formatCurrency(po.grossAmount)}</td>
                    <td className="px-4 py-3 text-[#6E5A72]">
                      -{formatCurrency(po.platformCommission)}
                    </td>
                    <td className="px-4 py-3 font-bold text-[#E4572E]">
                      {formatCurrency(po.netAmount)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          po.status === "paid"
                            ? "marigold"
                            : po.status === "failed"
                            ? "red"
                            : "lilac"
                        }
                        className="capitalize"
                      >
                        {po.status} {po.isSimulated ? "(Simulated)" : ""}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-[#6E5A72]">
                      {po.payoutReference || formatDate(po.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>

      {/* Verified Transaction History */}
      <Card>
        <CardHeader>
          <h3 className="text-sm font-semibold text-[#2A1B2D]">
            Verified Payment Transaction History ({payments.length})
          </h3>
        </CardHeader>
        <CardBody className="p-0 overflow-x-auto">
          {payments.length === 0 ? (
            <p className="p-6 text-sm text-[#6E5A72]">No verified payments yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F4ECE1] border-b border-[#D8CBB8] text-left text-xs uppercase text-[#6E5A72]">
                  <th className="px-4 py-3">Project</th>
                  <th className="px-4 py-3">Client</th>
                  <th className="px-4 py-3">Net Earned</th>
                  <th className="px-4 py-3">Invoice / Txn</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8CBB8]/60">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3 font-medium text-[#2A1B2D]">
                      {p.contract?.gig?.title ?? p.contract?.contractCode}
                    </td>
                    <td className="px-4 py-3">{p.client?.name}</td>
                    <td className="px-4 py-3 font-bold text-[#2A1B2D]">
                      {formatCurrency(p.studentPayout)}
                    </td>
                    <td className="px-4 py-3 text-xs font-mono text-[#6E5A72]">
                      {p.invoiceNumber} · {p.transactionId}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#6E5A72]">
                      {formatDate(p.paidAt || "")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
