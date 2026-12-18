import { useEffect, useState, useCallback } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  CreditCard,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  ArrowLeft,
  FlaskConical,
  RefreshCw,
} from "lucide-react";
import api from "../../services/api";
import { Button } from "../../components/ui/Button";
import { Badge } from "../../components/ui/Badge";
import { Alert } from "../../components/ui/Alert";
import { Card, CardBody, CardHeader } from "../../components/ui/Card";
import { Spinner } from "../../components/ui/Spinner";
import { formatCurrency } from "../../lib/utils";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: unknown) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

interface OrderPayload {
  provider: "mock" | "razorpay";
  isSimulated: boolean;
  orderId: string;
  amount: number;
  amountInPaise: number;
  currency: string;
  keyId?: string;
  paymentId: string;
  contract: { _id: string; contractCode: string; title: string };
  breakdown: {
    grossAmount: number;
    commissionRate: number;
    platformCommission: number;
    studentPayout: number;
  };
}

export default function ClientCheckout() {
  const { contractId } = useParams<{ contractId: string }>();
  const navigate = useNavigate();

  const [orderData, setOrderData] = useState<OrderPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [status, setStatus] = useState<"ready" | "success" | "failed">("ready");
  const [errorMsg, setErrorMsg] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState("");
  const [transactionId, setTransactionId] = useState("");

  const initOrder = useCallback(() => {
    setLoading(true);
    setErrorMsg("");
    setStatus("ready");
    api
      .post("/payments/create-order", { contractId })
      .then((res) => setOrderData(res.data.data))
      .catch((err) =>
        setErrorMsg(
          err.response?.data?.message ?? "Could not initialize payment order."
        )
      )
      .finally(() => setLoading(false));
  }, [contractId]);

  useEffect(() => {
    initOrder();
  }, [initOrder]);

  const handleMockOutcome = async (outcome: "success" | "failed") => {
    if (!orderData) return;
    setErrorMsg("");
    setProcessing(true);
    try {
      const res = await api.post("/payments/mock/complete", {
        paymentId: orderData.paymentId,
        outcome,
        reason:
          outcome === "failed"
            ? "Simulated payment failure triggered by client in TEST PAYMENT MODE."
            : undefined,
      });

      if (outcome === "failed") {
        setStatus("failed");
        setErrorMsg(
          res.data.data.payment?.failureReason ??
            "Simulated payment failed (TEST MODE)."
        );
      } else {
        setInvoiceNumber(res.data.data.payment?.invoiceNumber ?? "");
        setTransactionId(res.data.data.payment?.transactionId ?? "");
        setStatus("success");
      }
    } catch (err: unknown) {
      setStatus("failed");
      setErrorMsg(
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Mock payment processing failed."
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleRazorpayPay = async () => {
    if (!orderData || !orderData.keyId) return;
    setErrorMsg("");
    setProcessing(true);

    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      setErrorMsg(
        "Failed to load Razorpay Checkout SDK. Check your internet connection."
      );
      setProcessing(false);
      return;
    }

    const rzp = new window.Razorpay({
      key: orderData.keyId,
      amount: orderData.amountInPaise,
      currency: orderData.currency,
      name: "CampusGig",
      description: `Contract ${orderData.contract.contractCode} — ${orderData.contract.title}`,
      order_id: orderData.orderId,
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verifyRes = await api.post("/payments/verify", response);
          setInvoiceNumber(verifyRes.data.data.payment?.invoiceNumber ?? "");
          setTransactionId(verifyRes.data.data.payment?.transactionId ?? "");
          setStatus("success");
        } catch (err: unknown) {
          setStatus("failed");
          setErrorMsg(
            (err as { response?: { data?: { message?: string } } })?.response
              ?.data?.message ?? "Payment signature verification failed."
          );
        } finally {
          setProcessing(false);
        }
      },
      modal: { ondismiss: () => setProcessing(false) },
      theme: { color: "#142C4D" },
    });

    rzp.on("payment.failed", async (resp: unknown) => {
      const desc =
        (resp as { error?: { description?: string } })?.error?.description ??
        "Payment failed in Razorpay Checkout.";
      await api
        .post(`/payments/${orderData.paymentId}/mark-failed`, { reason: desc })
        .catch(() => {});
      setStatus("failed");
      setErrorMsg(desc);
      setProcessing(false);
    });

    rzp.open();
  };

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="max-w-lg mx-auto py-12 animate-fade-in">
        <Card>
          <CardBody className="text-center space-y-4 py-10">
            <div className="w-14 h-14 rounded-full bg-[#FCE2D9] text-[#E4572E] border border-[#2A1B2D] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            {orderData?.isSimulated && (
              <Badge variant="yellow">TEST PAYMENT MODE · SIMULATED</Badge>
            )}
            <h1 className="text-2xl font-black text-[#2A1B2D]">
              {orderData?.isSimulated
                ? "Simulated Payment Confirmed!"
                : "Payment Confirmed!"}
            </h1>
            <p className="text-sm text-slate-600">
              {orderData?.isSimulated ? "[TEST MODE] " : ""}
              Payment of <strong>{formatCurrency(orderData?.amount ?? 0)}</strong>{" "}
              recorded.
              {invoiceNumber && ` Invoice: ${invoiceNumber}`}
              {transactionId && ` · Ref: ${transactionId}`}
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <Link to="/client/payments">
                <Button>View Transaction History</Button>
              </Link>
              <Link to={`/client/contracts/${contractId}`}>
                <Button variant="outline">Back to Workspace</Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  if (status === "failed") {
    return (
      <div className="max-w-lg mx-auto py-12 animate-fade-in space-y-4">
        <Card className="border-red-200">
          <CardBody className="text-center space-y-4 py-10">
            <div className="w-14 h-14 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto">
              <XCircle className="w-8 h-8" />
            </div>
            {orderData?.isSimulated && (
              <Badge variant="yellow">TEST PAYMENT MODE · SIMULATED</Badge>
            )}
            <h1 className="text-2xl font-black text-[#2A1B2D]">Payment Failed</h1>
            <p className="text-sm text-red-600">{errorMsg}</p>
            <div className="flex justify-center gap-3 pt-2">
              <Button
                onClick={initOrder}
                leftIcon={<RefreshCw className="w-4 h-4" />}
              >
                Retry Payment
              </Button>
              <Link to="/client/payments">
                <Button variant="outline">View Payment History</Button>
              </Link>
            </div>
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-xl mx-auto space-y-6 animate-fade-in">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => navigate(-1)}
        leftIcon={<ArrowLeft className="w-4 h-4" />}
      >
        Back
      </Button>

      {orderData?.isSimulated && (
        <Alert
          type="warning"
          message="TEST PAYMENT MODE (SIMULATED): No real money is transferred. Mock transactions are clearly marked as TEST/SIMULATED."
        />
      )}

      {errorMsg && (
        <Alert type="error" message={errorMsg} onClose={() => setErrorMsg("")} />
      )}

      {orderData && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#E4572E]" />
              <h2 className="text-base font-bold text-[#2A1B2D]">
                {orderData.isSimulated
                  ? "Simulated Test Checkout"
                  : "Razorpay Checkout"}
              </h2>
            </div>
            <Badge variant={orderData.isSimulated ? "yellow" : "blue"}>
              {orderData.isSimulated ? "TEST PAYMENT MODE" : "RAZORPAY"}
            </Badge>
          </CardHeader>
          <CardBody className="space-y-5">
            <div>
              <p className="text-xs text-slate-400 uppercase font-semibold">
                Contract
              </p>
              <p className="font-bold text-[#2A1B2D]">
                {orderData.contract.title} ({orderData.contract.contractCode})
              </p>
              <p className="text-2xs font-mono text-slate-400 mt-0.5">
                Order Ref: {orderData.orderId}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#F4ECE1] border-[1.5px] border-[#D8CBB8] space-y-2.5 text-sm">
              <div className="flex justify-between">
                <span className="text-[#4A354E]">Total Client Payment</span>
                <span className="font-bold text-[#2A1B2D]">
                  {formatCurrency(orderData.breakdown.grossAmount)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#6E5A72]">
                <span>
                  CampusGig Platform Commission (
                  {orderData.breakdown.commissionRate}%)
                </span>
                <span>
                  {formatCurrency(orderData.breakdown.platformCommission)}
                </span>
              </div>
              <div className="flex justify-between text-xs text-[#6E5A72]">
                <span>Student Net Earnings</span>
                <span className="text-[#2A1B2D] font-bold">
                  {formatCurrency(orderData.breakdown.studentPayout)}
                </span>
              </div>
              <div className="pt-2 border-t-[1.5px] border-[#D8CBB8] flex justify-between text-base font-extrabold text-[#2A1B2D]">
                <span>Total Payable</span>
                <span>{formatCurrency(orderData.amount)}</span>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="w-4 h-4 text-[#E4572E] shrink-0" />
              <span>
                All amounts and commissions are calculated and verified on the backend.
              </span>
            </div>

            {orderData.isSimulated ? (
              <div className="grid sm:grid-cols-2 gap-3 pt-1">
                <Button
                  variant="secondary"
                  size="lg"
                  isLoading={processing}
                  onClick={() => handleMockOutcome("success")}
                  leftIcon={<FlaskConical className="w-4 h-4" />}
                >
                  Simulate Success ({formatCurrency(orderData.amount)})
                </Button>
                <Button
                  variant="danger"
                  size="lg"
                  isLoading={processing}
                  onClick={() => handleMockOutcome("failed")}
                  leftIcon={<XCircle className="w-4 h-4" />}
                >
                  Simulate Failure
                </Button>
              </div>
            ) : (
              <Button
                className="w-full"
                size="lg"
                isLoading={processing}
                onClick={handleRazorpayPay}
              >
                Pay {formatCurrency(orderData.amount)} with Razorpay
              </Button>
            )}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
