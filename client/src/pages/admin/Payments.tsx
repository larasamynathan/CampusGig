import { useEffect, useState } from "react";
import { Wallet, TrendingUp, AlertTriangle, Clock } from "lucide-react";
import api from "../../services/api";
import { StatCard } from "../../components/ui/StatCard";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { Alert } from "../../components/ui/Alert";
import { formatCurrency, formatDate } from "../../lib/utils";

interface AdminOverview {
  metrics: {
    totalVolume: number;
    platformRevenue: number;
    paidCount: number;
    failedCount: number;
    pendingPayoutsCount: number;
  };
  payments: Array<{
    _id: string;
    amount: number;
    platformCommission: number;
    paymentStatus: string;
    failureReason?: string;
    invoiceNumber?: string;
    createdAt: string;
    client?: { name: string };
    student?: { name: string };
    contract?: { contractCode?: string };
  }>;
  payouts: Array<{
    _id: string;
    netAmount: number;
    status: string;
    isSimulated: boolean;
    payoutReference?: string;
    student?: { name: string; email: string };
    contract?: { contractCode?: string };
  }>;
}

export default function AdminPayments() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

  const fetchOverview = () => {
    setLoading(true);
    const q = statusFilter === "all" ? "" : `?paymentStatus=${statusFilter}`;
    api
      .get(`/payments/admin/overview${q}`)
      .then((res) => setData(res.data.data))
      .catch((err) =>
        setErrorMsg(
          err.response?.data?.message ?? "Failed to load payment monitoring."
        )
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOverview();
  }, [statusFilter]);

  const handlePayoutUpdate = async (
    payoutId: string,
    status: "processing" | "paid" | "failed"
  ) => {
    setErrorMsg("");
    setSuccessMsg("");
    try {
      const res = await api.patch(`/payments/admin/payouts/${payoutId}`, {
        status,
      });
      setSuccessMsg(res.data.message);
      fetchOverview();
    } catch (err: unknown) {
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not update payout."
      );
    }
  };

  if (loading && !data) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-black text-[#2A1B2D]">
          Payments & Simulated Payouts
        </h1>
        <p className="text-sm text-slate-500">
          Monitor Razorpay Test Mode transactions, failed payments, and simulated student payouts.
        </p>
      </div>

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}
      {successMsg && (
        <Alert
          type="success"
          message={successMsg}
          onClose={() => setSuccessMsg("")}
        />
      )}

      {data && (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              title="Gross Volume"
              value={formatCurrency(data.metrics.totalVolume)}
              icon={Wallet}
              iconBg="bg-[#FCE2D9]"
              iconColor="text-[#E4572E]"
            />
            <StatCard
              title="Platform Revenue"
              value={formatCurrency(data.metrics.platformRevenue)}
              icon={TrendingUp}
              iconBg="bg-[#FBE6B2]"
              iconColor="text-[#2A1B2D]"
            />
            <StatCard
              title="Pending Payouts"
              value={data.metrics.pendingPayoutsCount}
              icon={Clock}
              iconBg="bg-yellow-50"
              iconColor="text-yellow-600"
            />
            <StatCard
              title="Failed Payments"
              value={data.metrics.failedCount}
              icon={AlertTriangle}
              iconBg="bg-red-50"
              iconColor="text-red-600"
            />
          </div>

          {/* Payout Management */}
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">
                Simulated Payout Queue ({data.payouts.length})
              </h3>
            </CardHeader>
            <CardBody className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Contract</th>
                    <th className="px-4 py-3">Net Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.payouts.map((po) => (
                    <tr key={po._id}>
                      <td className="px-4 py-3 font-medium text-[#2A1B2D]">
                        {po.student?.name}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs">
                        {po.contract?.contractCode}
                      </td>
                      <td className="px-4 py-3 font-bold text-[#2A1B2D]">
                        {formatCurrency(po.netAmount)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            po.status === "paid"
                              ? "teal"
                              : po.status === "failed"
                              ? "red"
                              : "yellow"
                          }
                          className="capitalize"
                        >
                          {po.status} (Simulated)
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right space-x-2">
                        {po.status === "pending" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() =>
                              handlePayoutUpdate(po._id, "processing")
                            }
                          >
                            Process
                          </Button>
                        )}
                        {["pending", "processing"].includes(po.status) && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handlePayoutUpdate(po._id, "paid")}
                          >
                            Mark Paid
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>

          {/* Payment Monitoring */}
          <Card>
            <CardHeader>
              <h3 className="text-sm font-semibold text-[#2A1B2D]">
                All Payment Transactions
              </h3>
              <div className="flex gap-1.5">
                {["all", "paid", "failed", "initiated"].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`btn btn-sm capitalize ${
                      statusFilter === st
                        ? "btn-primary"
                        : "bg-white border border-slate-200 text-slate-600"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
            </CardHeader>
            <CardBody className="p-0 overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 text-left text-xs uppercase text-slate-500">
                    <th className="px-4 py-3">Contract</th>
                    <th className="px-4 py-3">Client → Student</th>
                    <th className="px-4 py-3">Amount</th>
                    <th className="px-4 py-3">Commission</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.payments.map((p) => (
                    <tr key={p._id}>
                      <td className="px-4 py-3 font-mono text-xs">
                        {p.contract?.contractCode}
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {p.client?.name} → {p.student?.name}
                      </td>
                      <td className="px-4 py-3 font-bold">
                        {formatCurrency(p.amount)}
                      </td>
                      <td className="px-4 py-3 text-[#E4572E] font-semibold">
                        {formatCurrency(p.platformCommission)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          variant={
                            p.paymentStatus === "paid"
                              ? "teal"
                              : p.paymentStatus === "failed"
                              ? "red"
                              : "yellow"
                          }
                          className="capitalize"
                        >
                          {p.paymentStatus}
                        </Badge>
                        {p.failureReason && (
                          <p className="text-2xs text-red-500 mt-0.5">
                            {p.failureReason}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500">
                        {formatDate(p.createdAt)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardBody>
          </Card>
        </>
      )}
    </div>
  );
}
