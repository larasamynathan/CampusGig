import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Eye, EyeOff, GraduationCap, Briefcase, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { Button } from "../../components/ui/Button";
import { Input } from "../../components/ui/Input";
import { Alert } from "../../components/ui/Alert";
import { cn } from "../../lib/utils";

const schema = z
  .object({
    name: z.string().trim().min(2, "Full name must be at least 2 characters"),
    email: z.string().trim().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    role: z.enum(["student", "client"]),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

type RegisterForm = z.infer<typeof schema>;

export default function Register() {
  const { register: authRegister } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const initRole = params.get("role") === "client" ? "client" : "student";

  const [showPw, setShowPw] = useState(false);
  const [apiErr, setApiErr] = useState("");
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<RegisterForm>({
    resolver: zodResolver(schema),
    defaultValues: { role: initRole },
  });

  const role = watch("role");

  const onSubmit = async (data: RegisterForm) => {
    setApiErr("");
    setLoading(true);
    try {
      const result = await authRegister(data);
      navigate(`/verify-otp?email=${encodeURIComponent(result.user.email)}`, {
        replace: true,
      });
    } catch (err: unknown) {
      const axiosErr = err as {
        response?: {
          data?: { message?: string; errors?: Array<{ message: string }> };
        };
      };
      if (!axiosErr.response) {
        setApiErr(
          "Unable to reach the backend server. Please make sure the server is running on http://localhost:5000."
        );
      } else {
        const resData = axiosErr.response.data;
        const msg =
          resData?.errors?.[0]?.message ??
          resData?.message ??
          "Registration failed. Please try again.";
        setApiErr(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] page-container py-10 flex items-center">
      <div className="grid lg:grid-cols-12 gap-8 w-full max-w-5xl mx-auto items-center">
        {/* Left editorial panel */}
        <div className="hidden lg:flex lg:col-span-6 flex-col justify-between p-8 rounded-2xl bg-[#2A1B2D] text-[#FBF6EE] border-[1.5px] border-[#2A1B2D] shadow-[5px_5px_0px_#F4B942] min-h-[540px]">
          <div className="space-y-5">
            <h2 className="text-3xl font-extrabold text-[#FBF6EE] leading-tight">
              Built for college students and teams who value honest work.
            </h2>
            <ul className="space-y-3 text-sm text-[#D8CBB8]">
              {[
                "Email OTP verification keeps accounts authentic",
                "Students can verify their college ID after signing up",
                "Starter gigs from Rs.100 with transparent commission",
              ].map((pt) => (
                <li key={pt} className="flex items-start gap-2.5">
                  <CheckCircle2 className="w-4 h-4 text-[#F4B942] shrink-0 mt-0.5" />
                  <span>{pt}</span>
                </li>
              ))}
            </ul>
          </div>
          <img
            src="https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?auto=format&fit=crop&w=800&q=80"
            alt="Students working on laptops"
            className="w-full h-48 object-cover rounded-xl border border-[#5A425E] mt-6"
          />
        </div>

        {/* Right form */}
        <div className="lg:col-span-6 w-full max-w-md mx-auto">
          <div className="mb-6">
            <h1 className="text-3xl font-extrabold text-[#2A1B2D]">
              Create your account
            </h1>
            <p className="text-sm text-[#4A354E] mt-1">
              Join CampusGig as a student or client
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

            <div>
              <p className="label">I want to...</p>
              <div className="grid grid-cols-2 gap-2.5">
                {[
                  {
                    v: "student" as const,
                    icon: GraduationCap,
                    label: "Earn as Student",
                  },
                  {
                    v: "client" as const,
                    icon: Briefcase,
                    label: "Hire a Student",
                  },
                ].map(({ v, icon: Icon, label }) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setValue("role", v)}
                    className={cn(
                      "flex flex-col items-center gap-1.5 p-3.5 rounded-xl border-[1.5px] transition-all text-sm font-bold",
                      role === v
                        ? "border-[#2A1B2D] bg-[#F4B942] text-[#2A1B2D] shadow-[2px_2px_0px_#2A1B2D]"
                        : "border-[#D8CBB8] bg-[#FBF6EE] text-[#4A354E] hover:border-[#2A1B2D]"
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <input type="hidden" {...register("role")} />

              <Input
                label="Full name"
                type="text"
                placeholder="Rahul Kumar"
                error={errors.name?.message}
                {...register("name")}
              />
              <Input
                label="Email address"
                type="email"
                placeholder={
                  role === "student" ? "you@college.edu.in" : "you@company.in"
                }
                hint="We will send a 6-digit OTP to verify your email"
                error={errors.email?.message}
                {...register("email")}
              />

              <Input
                label="Password"
                type={showPw ? "text" : "password"}
                placeholder="At least 8 characters"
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
              <Input
                label="Confirm password"
                type="password"
                placeholder="••••••••"
                error={errors.confirmPassword?.message}
                {...register("confirmPassword")}
              />

              <Button type="submit" className="w-full" isLoading={loading}>
                Create Account &amp; Send OTP
              </Button>
            </form>

            <p className="text-center text-xs text-[#4A354E]">
              Already have an account?{" "}
              <Link
                to="/login"
                className="text-[#E4572E] font-bold hover:underline"
              >
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
