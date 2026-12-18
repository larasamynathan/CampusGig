import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { ShieldCheck, RefreshCw, ArrowLeft } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  otp: z
    .string()
    .trim()
    .length(6, "OTP must be exactly 6 digits")
    .regex(/^\d{6}$/, "OTP must contain only numbers"),
});

type VerifyForm = z.infer<typeof schema>;

export default function VerifyOTP() {
  const { verifyOTP, resendOTP } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const emailParam = params.get("email") ?? "";

  const [apiErr, setApiErr] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<VerifyForm>({
    resolver: zodResolver(schema),
    defaultValues: { email: emailParam, otp: "" },
  });

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(id);
  }, [cooldown]);

  const onSubmit = async (data: VerifyForm) => {
    setApiErr("");
    setSuccessMsg("");
    setLoading(true);
    try {
      const user = await verifyOTP(data.email, data.otp);
      setSuccessMsg("Email verified! Redirecting to your dashboard…");
      const dash =
        user.role === "admin"
          ? "/admin"
          : user.role === "student"
          ? "/student"
          : "/client";
      setTimeout(() => navigate(dash, { replace: true }), 800);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "OTP verification failed.";
      setApiErr(message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    const email = getValues("email");
    if (!email) {
      setApiErr("Please enter your email address to resend OTP.");
      return;
    }
    setApiErr("");
    setSuccessMsg("");
    setResending(true);
    try {
      const msg = await resendOTP(email);
      setSuccessMsg(msg);
      setCooldown(60);
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: { message?: string } } })?.response?.data
          ?.message ?? "Could not resend OTP.";
      setApiErr(message);
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center py-12 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="inline-flex w-12 h-12 rounded-2xl bg-gradient-brand items-center justify-center shadow-card-md mb-4">
            <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-black text-[#2A1B2D]">
            Verify your email
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Enter the 6-digit OTP sent to your email address
          </p>
        </div>

        <div className="card card-body space-y-5">
          {apiErr && (
            <Alert type="error" message={apiErr} onClose={() => setApiErr("")} />
          )}
          {successMsg && <Alert type="success" message={successMsg} />}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <Input
              label="Email address"
              type="email"
              placeholder="you@college.edu"
              error={errors.email?.message}
              {...register("email")}
            />
            <Input
              label="6-Digit OTP"
              type="text"
              inputMode="numeric"
              maxLength={6}
              placeholder="123456"
              className="tracking-[0.3em] font-mono text-center text-base font-bold"
              error={errors.otp?.message}
              {...register("otp")}
            />

            <Button type="submit" className="w-full" isLoading={loading}>
              Verify & Activate Account
            </Button>
          </form>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={handleResend}
              disabled={resending || cooldown > 0}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E4572E] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${resending ? "animate-spin" : ""}`}
              />
              {cooldown > 0 ? `Resend in ${cooldown}s` : "Resend OTP"}
            </button>

            <Link
              to="/login"
              className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-[#2A1B2D] font-medium"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Back to login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
