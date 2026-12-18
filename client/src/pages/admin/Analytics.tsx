import { useEffect, useState } from "react";
import { Wallet, CheckCircle2, XCircle, Clock, ShieldCheck } from "lucide-react";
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
import { Button } from "../../components/ui/Button";
import { Alert } from "../../components/ui/Alert";
import { Skeleton } from "../../components/ui/Skeleton";
import { formatCurrency, formatDate } from "../../lib/utils";

interface FinancialAnalytics {
  summary: {
    successfulCount: number;
    failedCount: number;
    pendingCount: number;
    refundedCount: number;
    totalVolume: number;
    totalCommissionCollected: number;
    realRazorpayVolume: number;
    mockTestVolume: number;
  };
  providerBreakdown: { provider: string; count: number; volume: number }[];
  monthlySummary: { month: string; volume: number; commission: number }[];
  payments: {
    _id: string;
    amount: number;
    platformCommission: number;
    paymentStatus: string;
    paymentProvider: string;
    isSimulated: boolean;
    invoiceNumber?: string;
    createdAt: string;
    client?: { name: string };
    student?: { name: string };
  }[];
}

interface AuditLogRow {
  _id: string;
  actionType: string;
  targetEntity: string;
  description: string;
  createdAt: string;
  admin?: { name: string; email: string };
}

export default function AdminAnalytics() {
  const [tab, setTab] = useState<"financial" | "audit">("financial");
  const [data, setData] = useState<FinancialAnalytics | null>(null);
  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([api.get("/admin/analytics"), api.get("/admin/audit-logs")])
      .then(([aRes, lRes]) => {
        setData(aRes.data.data);
        setLogs(lRes.data.data?.logs ?? []);
      })
      .catch(() => setErrorMsg("Failed to load platform analytics."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (errorMsg || !data) {
    return <Alert type="error" message={errorMsg || "Unable to load analytics."} />;
  }

  const { summary, providerBreakdown, monthlySummary, payments } = data;

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Financial Analytics & Audit Logs
          </h1>
          <p className="text-sm text-[#6E5A72]">
            Verified payment records, provider breakdown, and immutable admin audit trail.
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            size="sm"
            variant={tab === "financial" ? "primary" : "outline"}
            onClick={() => setTab("financial")}
          >
            Financial Monitoring
          </Button>
          <Button
            size="sm"
            variant={tab === "audit" ? "primary" : "outline"}
            onClick={() => setTab("audit")}
            leftIcon={<ShieldCheck className="w-3.5 h-3.5" />}
          >
            Admin Audit Logs ({logs.length})
          </Button>
        </div>
      </div>

      {tab === "financial" ? (
        <>
          <Alert
            type="info"
            message={`Mock/Test Volume: ${formatCurrency(summary.mockTestVolume)} · Live Razorpay Volume: ${formatCurrency(summary.realRazorpayVolume)}. Simulated test payments are never reported as real bank revenue.`}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Successful Payments"
              value={summary.successfulCount}
              icon={CheckCircle2}
              iconBg="bg-[#FBE6B2]"
              iconColor="text-[#2A1B2D]"
            />
            <StatCard
              title="Failed / Pending"
              value={`${summary.failedCount} / ${summary.pendingCount}`}
              icon={XCircle}
              iconBg="bg-[#FCE2D9]"
              iconColor="text-[#E4572E]"
            />
            <StatCard
              title="Total Volume"
              value={formatCurrency(summary.totalVolume)}
              icon={Wallet}
              iconBg="bg-[#EDE5FA]"
              iconColor="text-[#2A1B2D]"
            />
            <StatCard
              title="Commission Collected"
              value={formatCurrency(summary.totalCommissionCollected)}
              icon={Clock}
              iconBg="bg-[#FCE2D9]"
              iconColor="text-[#E4572E]"
            />
          </div>

          <div className="grid lg:grid-cols-3 gap-6">
            <Card className="lg:col-span-2">
              <CardHeader>
                <h2 className="text-sm font-bold text-[#2A1B2D]">
                  Monthly Transaction Volume vs Commission
                </h2>
              </CardHeader>
              <CardBody>
                {monthlySummary.length === 0 ? (
                  <p className="text-xs text-[#6E5A72] py-10 text-center">
                    No paid transactions yet.
                  </p>
                ) : (
                  <div className="h-64">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={monthlySummary}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#D8CBB8" />
                        <XAxis dataKey="month" fontSize={12} />
                        <YAxis fontSize={12} />
                        <Tooltip formatter={(val) => formatCurrency(Number(val ?? 0))} />
                        <Legend />
                        <Bar dataKey="volume" name="Gross Volume" fill="#E4572E" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="commission" name="Commission" fill="#F4B942" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardBody>
            </Card>

            <Card>
              <CardHeader>
                <h2 className="text-sm font-bold text-[#2A1B2D]">
                  Payment Provider Breakdown
                </h2>
              </CardHeader>
              <CardBody className="space-y-3">
                {providerBreakdown.map((pb) => (
                  <div
                    key={pb.provider}
                    className="p-3 rounded-xl border border-[#D8CBB8] space-y-1"
                  >
                    <p className="text-xs font-bold text-[#2A1B2D]">{pb.provider}</p>
                    <p className="text-sm font-black text-[#E4572E]">
                      {formatCurrency(pb.volume)}
                    </p>
                    <p className="text-2xs text-[#6E5A72]">{pb.count} transactions</p>
                  </div>
                ))}
              </CardBody>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <h2 className="text-sm font-bold text-[#2A1B2D]">
                Recent Transactions ({payments.length})
              </h2>
            </CardHeader>
            <CardBody className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-[#F4ECE1] border-b border-[#D8CBB8] text-left text-xs uppercase text-[#6E5A72]">
                    <th className="px-4 py-3">Client → Student</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Commission</th>
                    <th className="px-4 py-3">Provider</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D8CBB8]/60">
                  {payments.slice(0, 25).map((p) => (
                    <tr key={p._id}>
                      <td className="px-4 py-3 text-xs">
                        {p.client?.name} → {p.student?.name}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#2A1B2D]">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="px-4 py-3 text-[#6E5A72]">
                        {formatCurrency(p.platformCommission)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant={p.isSimulated ? "sand" : "marigold"}>
                          {p.isSimulated ? "TEST / MOCK" : p.paymentProvider}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            p.paymentStatus === "paid"
                              ? "marigold"
                              : p.paymentStatus === "failed"
                              ? "red"
                              : "lilac"
                          }
                        >
                          {p.paymentStatus}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#6E5A72]">
                        {formatDate(p.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </>
      ) : (
        <Card>
          <CardHeader>
            <h2 className="text-sm font-bold text-[#2A1B2D]">
              Immutable Admin Audit Trail ({logs.length})
            </h2>
          </CardHeader>
          <CardBody className="space-y-3">
            {logs.length === 0 ? (
              <p className="text-xs text-[#6E5A72] py-8 text-center">
                No administrative actions logged yet.
              </p>
            ) : (
              logs.map((log) => (
                <div
                  key={log._id}
                  className="p-3.5 rounded-xl border border-[#D8CBB8] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="plum">{log.targetEntity}</Badge>
                      <Badge variant="lilac">{log.actionType}</Badge>
                      <span className="text-xs font-semibold text-[#2A1B2D]">
                        {log.admin?.name || "Admin"}
                      </span>
                    </div>
                    <p className="text-sm text-[#4A354E] mt-1">{log.description}</p>
                  </div>
                  <span className="text-2xs text-[#6E5A72] shrink-0">
                    {formatDate(log.createdAt)}
                  </span>
                </div>
              ))
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
