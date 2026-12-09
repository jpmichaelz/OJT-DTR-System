import { zodResolver } from "@hookform/resolvers/zod";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  UserPlus,
} from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "react-router-dom";
import dswdLogo from "@/assets/images/DSWD-logo.png";
import { Button } from "@/components/ui/button";
import {
  registerSchema,
  type RegisterFormValues,
} from "@/features/auth/schemas";
import { authApi } from "@/lib/api/endpoints/auth";
import { ApiError } from "@/lib/api/errors";

const inputClass =
  "w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-2 text-sm text-foreground shadow-xs transition-colors placeholder:text-slate-400 hover:border-slate-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 aria-invalid:border-destructive aria-invalid:bg-red-50/30";

const labelClass = "mb-1 block text-xs font-medium text-foreground";

export function RegisterPage() {
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      first_name: "",
      middle_name: "",
      last_name: "",
      school: "",
      course: "",
      contact_number: "",
      required_hours: 500,
      start_date: "",
      expected_end_date: "",
      email: "",
      password: "",
      password_confirmation: "",
    },
  });

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await authApi.register({
        ...values,
        middle_name: values.middle_name || undefined,
        contact_number: values.contact_number || undefined,
        expected_end_date: values.expected_end_date || undefined,
      });
      setSubmittedEmail(values.email);
    } catch (error) {
      if (error instanceof ApiError) {
        if (error.errors) {
          for (const [field, messages] of Object.entries(error.errors)) {
            if (messages[0]) {
              setError(field as keyof RegisterFormValues, {
                message: messages[0],
              });
            }
          }
        }
        setServerError(error.message);
      } else {
        setServerError("Unable to submit registration. Please try again.");
      }
    }
  };

  if (submittedEmail) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-4">
        <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 text-center sm:p-8">
          <img
            src={dswdLogo}
            alt="Department of Social Welfare and Development"
            className="mx-auto mb-5 h-12 w-auto object-contain"
          />
          <div className="mx-auto mb-4 flex size-11 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
            <CheckCircle2 className="size-5" />
          </div>
          <h1 className="text-xl font-semibold tracking-[-0.02em] text-foreground">
            Your registration is pending approval.
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            We received your intern registration for{" "}
            <span className="font-medium text-foreground">
              {submittedEmail}
            </span>
            . An administrator will review and approve your account before you
            can sign in.
          </p>
          <div className="mt-6">
            <Link
              to="/login"
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30"
            >
              <ArrowLeft className="size-4" />
              Back to sign in
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-6 sm:py-8">
      <div className="w-full max-w-2xl rounded-xl border border-border bg-card px-5 py-6 sm:px-7 sm:py-7">
        {/* Compact Header */}
        <div className="mb-5 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-[-0.02em] text-foreground sm:text-2xl">
              Intern Registration
            </h1>
            <p className="mt-0.5 text-xs text-muted-foreground sm:text-sm">
              Fill out your OJT details. Accounts require administrator approval
              before sign in.
            </p>
          </div>
          <img
            src={dswdLogo}
            alt="Department of Social Welfare and Development"
            className="order-first h-10 w-auto object-contain sm:order-last sm:h-11 sm:shrink-0"
          />
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            <AlertCircle className="mt-0.5 size-4 shrink-0 text-red-600" />
            <span>{serverError}</span>
          </div>
        )}

        <form
          onSubmit={handleSubmit(onSubmit)}
          className="space-y-4"
          noValidate
        >
          {/* Personal Information */}
          <div
            role="group"
            aria-labelledby="section-personal"
            className="space-y-3"
          >
            <h2
              id="section-personal"
              className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
            >
              Personal Information
            </h2>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="first_name" className={labelClass}>
                  First name
                </label>
                <input
                  id="first_name"
                  autoComplete="given-name"
                  placeholder="Juan"
                  aria-invalid={Boolean(errors.first_name)}
                  className={inputClass}
                  {...register("first_name")}
                />
                {errors.first_name && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.first_name.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="middle_name" className={labelClass}>
                  Middle name{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </label>
                <input
                  id="middle_name"
                  autoComplete="additional-name"
                  placeholder="Santos"
                  aria-invalid={Boolean(errors.middle_name)}
                  className={inputClass}
                  {...register("middle_name")}
                />
                {errors.middle_name && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.middle_name.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="last_name" className={labelClass}>
                  Last name
                </label>
                <input
                  id="last_name"
                  autoComplete="family-name"
                  placeholder="Dela Cruz"
                  aria-invalid={Boolean(errors.last_name)}
                  className={inputClass}
                  {...register("last_name")}
                />
                {errors.last_name && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.last_name.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Academic & OJT Details */}
          <div
            role="group"
            aria-labelledby="section-academic"
            className="space-y-3 border-t border-border pt-3.5"
          >
            <h2
              id="section-academic"
              className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
            >
              Academic &amp; OJT Details
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="school" className={labelClass}>
                  School / University
                </label>
                <input
                  id="school"
                  placeholder="University of Cebu"
                  aria-invalid={Boolean(errors.school)}
                  className={inputClass}
                  {...register("school")}
                />
                {errors.school && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.school.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="course" className={labelClass}>
                  Course / Program
                </label>
                <input
                  id="course"
                  placeholder="BS Information Technology"
                  aria-invalid={Boolean(errors.course)}
                  className={inputClass}
                  {...register("course")}
                />
                {errors.course && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.course.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label htmlFor="required_hours" className={labelClass}>
                  Required OJT hours
                </label>
                <input
                  id="required_hours"
                  type="number"
                  min={1}
                  max={5000}
                  placeholder="500"
                  aria-invalid={Boolean(errors.required_hours)}
                  className={`${inputClass} tabular-nums`}
                  {...register("required_hours", { valueAsNumber: true })}
                />
                {errors.required_hours && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.required_hours.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="start_date" className={labelClass}>
                  OJT start date
                </label>
                <input
                  id="start_date"
                  type="date"
                  aria-invalid={Boolean(errors.start_date)}
                  className={`${inputClass} tabular-nums`}
                  {...register("start_date")}
                />
                {errors.start_date && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.start_date.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="expected_end_date" className={labelClass}>
                  Expected end date{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </label>
                <input
                  id="expected_end_date"
                  type="date"
                  aria-invalid={Boolean(errors.expected_end_date)}
                  className={`${inputClass} tabular-nums`}
                  {...register("expected_end_date")}
                />
                {errors.expected_end_date && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.expected_end_date.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Account & Contact */}
          <div
            role="group"
            aria-labelledby="section-account"
            className="space-y-3 border-t border-border pt-3.5"
          >
            <h2
              id="section-account"
              className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase"
            >
              Account &amp; Contact
            </h2>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="email" className={labelClass}>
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
                <label htmlFor="contact_number" className={labelClass}>
                  Contact number{" "}
                  <span className="font-normal text-muted-foreground">
                    (optional)
                  </span>
                </label>
                <input
                  id="contact_number"
                  type="tel"
                  autoComplete="tel"
                  placeholder="09XXXXXXXXX"
                  aria-invalid={Boolean(errors.contact_number)}
                  className={`${inputClass} tabular-nums`}
                  {...register("contact_number")}
                />
                {errors.contact_number && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.contact_number.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="password" className={labelClass}>
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimum 8 characters"
                    aria-invalid={Boolean(errors.password)}
                    className={`${inputClass} pr-9`}
                    {...register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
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

              <div>
                <label htmlFor="password_confirmation" className={labelClass}>
                  Confirm password
                </label>
                <div className="relative">
                  <input
                    id="password_confirmation"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Re-enter your password"
                    aria-invalid={Boolean(errors.password_confirmation)}
                    className={`${inputClass} pr-9`}
                    {...register("password_confirmation")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword((prev) => !prev)}
                    aria-label={
                      showConfirmPassword
                        ? "Hide password confirmation"
                        : "Show password confirmation"
                    }
                    className="absolute top-1/2 right-2.5 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="size-4" />
                    ) : (
                      <Eye className="size-4" />
                    )}
                  </button>
                </div>
                {errors.password_confirmation && (
                  <p className="mt-1 text-xs text-destructive">
                    {errors.password_confirmation.message}
                  </p>
                )}
              </div>
            </div>
          </div>

          <Button
            type="submit"
            size="lg"
            className="mt-1 w-full"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Submitting registration...
              </>
            ) : (
              <>
                <UserPlus className="size-4" />
                Submit registration
              </>
            )}
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-primary hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
