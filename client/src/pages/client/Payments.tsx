import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Wallet, FileText, RefreshCw, Printer } from "lucide-react";
import api from "../../services/api";
import { Badge } from "../../components/ui/Badge";
import { Button } from "../../components/ui/Button";
import { Modal } from "../../components/ui/Modal";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { EmptyState } from "../../components/ui/EmptyState";
import { Alert } from "../../components/ui/Alert";
import { formatCurrency, formatDate } from "../../lib/utils";

interface ClientPaymentItem {
  _id: string;
  amount: number;
  commissionRate: number;
  platformCommission: number;
  studentPayout: number;
  paymentProvider?: "mock" | "razorpay";
  isSimulated?: boolean;
  paymentStatus: string;
  invoiceNumber?: string;
  transactionId?: string;
  failureReason?: string;
  paidAt?: string;
  createdAt: string;
  contract?: {
    _id: string;
    contractCode?: string;
    gig?: { title: string; category: string };
  };
  student?: { name: string; email: string };
}

export default function ClientPayments() {
  const [payments, setPayments] = useState<ClientPaymentItem[]>([]);
  const [totalPaid, setTotalPaid] = useState(0);
  const [activeProvider, setActiveProvider] = useState<"mock" | "razorpay">("mock");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState("");
  const [invoiceTarget, setInvoiceTarget] = useState<ClientPaymentItem | null>(
    null
  );

  useEffect(() => {
    api
      .get("/payments/client")
      .then((res) => {
        setPayments(res.data.data.payments ?? []);
        setTotalPaid(res.data.data.totalPaid ?? 0);
        setActiveProvider(res.data.data.activeProvider ?? "mock");
      })
      .catch((err) =>
        setErrorMsg(err.response?.data?.message ?? "Failed to load payments.")
      )
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">Client Payments</h1>
          <p className="text-sm text-slate-500">
            Track contract payments, download invoices, and retry failed transactions.
          </p>
        </div>
        <Card>
          <CardBody className="px-5 py-3 flex items-center gap-3">
            <Wallet className="w-5 h-5 text-[#E4572E]" />
            <div>
              <p className="text-2xs uppercase text-slate-400 font-semibold">
                Total Paid
              </p>
              <p className="text-lg font-black text-[#2A1B2D]">
                {formatCurrency(totalPaid)}
              </p>
            </div>
          </CardBody>
        </Card>
      </div>

      {activeProvider === "mock" && (
        <Alert
          type="warning"
          message="TEST PAYMENT MODE: Simulated mock payment provider is active. Transactions labelled TEST/SIMULATED do not transfer real money."
        />
      )}

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}

      {payments.length === 0 ? (
        <Card>
          <CardBody>
            <EmptyState
              icon={Wallet}
              title="No payment transactions yet"
              description="Complete a contract workspace and pay securely via Razorpay Test Mode."
            />
          </CardBody>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <h3 className="text-sm font-semibold text-[#2A1B2D]">
              Payment History ({payments.length})
            </h3>
          </CardHeader>
          <CardBody className="p-0 overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-[#F4ECE1] border-b border-[#D8CBB8] text-left text-xs uppercase text-[#6E5A72]">
                  <th className="px-4 py-3">Contract / Gig</th>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8CBB8]/60">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-[#2A1B2D]">
                        {p.contract?.gig?.title ?? "Contract"}
                      </p>
                      <p className="text-2xs text-slate-400">
                        {p.contract?.contractCode}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-[#4A354E]">
                      {p.student?.name}
                    </td>
                    <td className="px-4 py-3.5 font-bold text-[#2A1B2D]">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap items-center gap-1.5">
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
                        {(p.isSimulated || p.paymentProvider === "mock") && (
                          <Badge variant="slate">TEST / SIMULATED</Badge>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-500">
                      {formatDate(p.paidAt || p.createdAt)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {p.paymentStatus === "paid" ? (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setInvoiceTarget(p)}
                          leftIcon={<FileText className="w-3.5 h-3.5" />}
                        >
                          Invoice
                        </Button>
                      ) : p.paymentStatus === "failed" && p.contract?._id ? (
                        <Link to={`/client/contracts/${p.contract._id}/pay`}>
                          <Button
                            size="sm"
                            variant="secondary"
                            leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                          >
                            Retry
                          </Button>
                        </Link>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardBody>
        </Card>
      )}

      {/* Invoice Modal */}
      <Modal
        isOpen={Boolean(invoiceTarget)}
        onClose={() => setInvoiceTarget(null)}
        title={`Invoice ${invoiceTarget?.invoiceNumber ?? ""}`}
      >
        {invoiceTarget && (
          <div className="p-6 space-y-4 text-sm">
            <div className="flex justify-between border-b border-[#D8CBB8] pb-3">
              <div>
                <p className="font-black text-[#2A1B2D] text-lg">CampusGig</p>
                <p className="text-xs text-slate-500">
                  Payment Receipt (Test Mode)
                </p>
              </div>
              <div className="text-right text-xs text-slate-500">
                <p>Invoice: {invoiceTarget.invoiceNumber}</p>
                <p>Txn: {invoiceTarget.transactionId}</p>
                <p>
                  Date: {formatDate(invoiceTarget.paidAt || invoiceTarget.createdAt)}
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <p>
                <strong>Project:</strong> {invoiceTarget.contract?.gig?.title}
              </p>
              <p>
                <strong>Student:</strong> {invoiceTarget.student?.name}
              </p>
            </div>
            <div className="p-4 rounded-xl bg-[#F4ECE1] border border-[#D8CBB8] space-y-1.5">
              <div className="flex justify-between">
                <span>Gross Amount</span>
                <span className="font-semibold">
                  {formatCurrency(invoiceTarget.amount)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>Platform Commission ({invoiceTarget.commissionRate}%)</span>
                <span>{formatCurrency(invoiceTarget.platformCommission)}</span>
              </div>
              <div className="flex justify-between text-xs text-slate-500">
                <span>Student Net Payout</span>
                <span>{formatCurrency(invoiceTarget.studentPayout)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => window.print()}
                leftIcon={<Printer className="w-4 h-4" />}
              >
                Print Receipt
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
