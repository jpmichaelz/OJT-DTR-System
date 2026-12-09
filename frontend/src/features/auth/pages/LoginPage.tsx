import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, Clock, Eye, EyeOff, Loader2, LogIn } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router-dom";
import dswdLogo from "@/assets/images/DSWD-logo.png";
import loginBg from "@/assets/images/login-bg.jpg";
import { useAuth } from "@/app/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { loginSchema, type LoginFormValues } from "@/features/auth/schemas";
import { ApiError } from "@/lib/api/errors";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3.5 py-2.5 text-sm text-foreground shadow-xs transition-colors placeholder:text-slate-400 hover:border-slate-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 aria-invalid:border-destructive aria-invalid:bg-red-50/30";

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<{
    message: string;
    isPending?: boolean;
  } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const user = await login(values);
      navigate(user.role === "admin" ? "/admin" : "/intern", { replace: true });
    } catch (error) {
      if (error instanceof ApiError) {
        setServerError({
          message: error.message,
          isPending: error.accountStatus === "pending",
        });
      } else {
        setServerError({
          message: "Unable to reach the server. Please try again.",
        });
      }
    }
  };

  return (
    <main className="flex min-h-screen flex-col lg:flex-row">
      {/* Left 60% — Image & System Title */}
      <section className="relative flex flex-col justify-between overflow-hidden bg-[#172554] px-8 pt-10 pb-24 text-white lg:w-[60%] lg:px-14 lg:pt-12 lg:pb-32">
        <img
          src={loginBg}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 h-full w-full object-cover"
        />

        {/* Professional dark navy/DSWD scrim for crisp text contrast */}
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-[#0f172a]/82 via-[#172554]/72 to-[#003DA5]/65"
        />

        {/* DSWD tricolor overlapping wave ribbon — bottom-left half */}
        <svg
          aria-hidden="true"
          viewBox="0 0 800 260"
          preserveAspectRatio="none"
          className="pointer-events-none absolute bottom-0 left-0 z-[5] h-32 w-[85%] sm:h-40 sm:w-[70%] lg:h-48 lg:w-[68%]"
        >
          {/* Yellow accent tapering cleanly into the bottom edge */}
          <path
            d="M300,115 C460,155 620,210 800,260 L300,260 Z"
            fill="#FCD116"
          />
          {/* Red wave sweeping from left */}
          <path
            d="M0,45 C180,15 360,85 560,215 C610,242 660,255 710,260 L0,260 Z"
            fill="#ED1C24"
          />
          {/* Deep navy-blue arch overlapping red & yellow */}
          <path
            d="M0,145 C165,68 365,92 530,195 C590,232 640,250 695,260 L0,260 Z"
            fill="#0A3A8A"
          />
          {/* Brighter royal-blue inner foreground swell */}
          <path
            d="M60,260 C195,128 395,115 545,205 C600,238 645,252 695,260 Z"
            fill="#1450B8"
          />
        </svg>

        {/* Center system title */}
        <div className="relative z-10 my-10 max-w-xl lg:my-auto">
          <h1 className="text-3xl font-bold tracking-[-0.025em] text-balance text-white sm:text-4xl lg:text-5xl lg:leading-[1.1]">
            OJT Daily Time Record System
          </h1>
          <div
            aria-hidden="true"
            className="mt-5 h-1 w-12 rounded-full bg-[var(--dswd-yellow)]"
          />
          <p className="mt-5 max-w-lg text-sm leading-relaxed text-white/85 sm:text-base">
            Official QR attendance, automated OJT hour tracking, and printable
            Daily Time Records for DSWD interns and administrators.
          </p>
        </div>
      </section>

      {/* Right 40% — Login Form */}
      <section className="flex flex-1 items-center justify-center bg-white px-6 py-10 sm:px-10 lg:w-[40%] lg:flex-none lg:px-12">
        <div className="w-full max-w-sm">
          <div className="mb-7 text-center">
            <img
              src={dswdLogo}
              alt="Department of Social Welfare and Development"
              className="mx-auto mb-6 h-14 w-auto object-contain"
            />
            <h2 className="mt-1 text-2xl font-semibold text-foreground">
              Sign in
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Enter your email and password to access your portal.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className={`mb-5 flex items-start gap-2.5 rounded-lg border p-3 text-sm ${
                serverError.isPending
                  ? "border-amber-200 bg-amber-50 text-amber-900"
                  : "border-red-200 bg-red-50 text-red-800"
              }`}
            >
              {serverError.isPending ? (
                <Clock className="mt-0.5 size-4 shrink-0 text-amber-600" />
              ) : (
                <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600" />
              )}
              <span>{serverError.message}</span>
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-4"
            noValidate
          >
            <div>
              <label
                htmlFor="email"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Email address
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="name@example.com"
                aria-invalid={Boolean(errors.email)}
                className={inputClass}
                {...register("email")}
              />
              {errors.email && (
                <p className="mt-1 text-xs text-destructive">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-1.5 block text-sm font-medium text-foreground"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  aria-invalid={Boolean(errors.password)}
                  className={`${inputClass} pr-10`}
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" />
                  ) : (
                    <Eye className="size-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-xs text-destructive">
                  {errors.password.message}
                </p>
              )}
            </div>

            <Button
              type="submit"
              size="lg"
              className="mt-2 w-full"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Signing in...
                </>
              ) : (
                <>
                  <LogIn className="size-4" />
                  Sign in
                </>
              )}
            </Button>
          </form>

          <p className="mt-7 text-center text-sm text-muted-foreground">
            New OJT intern?{" "}
            <Link
              to="/register"
              className="font-medium text-primary hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}
