import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
});

type LoginForm = z.infer<typeof schema>;

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string } } | null)?.from
    ?.pathname;

  const [showPw, setShowPw] = useState(false);
  const [apiErr, setApiErr] = useState("");
  const [unverifiedEmail, setUnverifiedEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginForm>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: LoginForm) => {
    setApiErr("");
    setUnverifiedEmail("");
    setLoading(true);
    try {
      const user = await login(data.email, data.password);
      const dash =
        user.role === "admin"
          ? "/admin"
          : user.role === "student"
          ? "/student"
          : "/client";
      navigate(from ?? dash, { replace: true });
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: {
          data?: {
            message?: string;
            requiresVerification?: boolean;
            email?: string;
          };
        };
      };
      if (!axiosErr.response) {
        setApiErr(
          "Unable to reach the backend server. Please make sure the server is running on http://localhost:5000."
        );
      } else {
        const resData = axiosErr.response.data;
        if (resData?.requiresVerification && resData?.email) {
          setUnverifiedEmail(resData.email);
        }
        setApiErr(resData?.message ?? "Login failed. Please try again.");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] page-container py-10 flex items-center">
      <div className="grid lg:grid-cols-12 gap-8 w-full max-w-5xl mx-auto items-center">
        {/* Left editorial panel */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-8 rounded-2xl bg-[#2A1B2D] text-[#FBF6EE] border-[1.5px] border-[#2A1B2D] shadow-[5px_5px_0px_#E4572E] min-h-[480px]">
          <div className="space-y-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-[#F4B942] text-[#2A1B2D]">
              <ShieldCheck className="w-3.5 h-3.5" /> Verified Campus Marketplace
            </span>
            <h2 className="text-3xl font-extrabold text-[#FBF6EE] leading-tight">
              Pick up right where your projects left off.
            </h2>
            <p className="text-sm text-[#D8CBB8] leading-relaxed">
              Manage active contracts, submit deliverables, track earnings, or
              review student proposals—all in one workspace.
            </p>
          </div>
          <img
            src="https://images.unsplash.com/photo-1523240795612-9a054b0db644?auto=format&fit=crop&w=800&q=80"
            alt="Students working together"
            className="w-full h-48 object-cover rounded-xl border border-[#5A425E] mt-6"
          />
        </div>

        {/* Right form */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-extrabold text-[#2A1B2D]">
              Welcome back
            </h1>
            <p className="text-sm text-[#4A354E] mt-1">
              Sign in to your CampusGig account
            </p>
          </div>

          <div className="card card-body space-y-5 border-[#2A1B2D] shadow-[4px_4px_0px_#2A1B2D]">
            {apiErr && (
              <Alert
                type="error"
                message={apiErr}
                onClose={() => setApiErr("")}
              />
            )}

            {unverifiedEmail && (
              <Link
                to={`/verify-otp?email=${encodeURIComponent(unverifiedEmail)}`}
                className="block text-center text-xs font-bold text-[#E4572E] hover:underline"
              >
                Verify your email OTP now →
              </Link>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Input
                label="Email address"
                type="email"
                placeholder="you@college.edu.in"
                error={errors.email?.message}
                {...register("email")}
              />
              <Input
                label="Password"
                type={showPw ? "text" : "password"}
                placeholder="••••••••"
                error={errors.password?.message}
                rightIcon={
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="text-[#6E5A72] hover:text-[#2A1B2D]"
                  >
                    {showPw ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                }
                {...register("password")}
              />

              <div className="flex items-center justify-end">
                <Link
                  to="/forgot-password"
                  className="text-xs text-[#E4572E] hover:underline font-bold"
                >
                  Forgot password?
                </Link>
              </div>

              <Button
                type="submit"
                className="w-full"
                isLoading={loading}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Sign in
              </Button>
            </form>

            <p className="text-center text-xs text-[#4A354E]">
              Don&apos;t have an account?{" "}
              <Link
                to="/register"
                className="text-[#E4572E] font-bold hover:underline"
              >
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
