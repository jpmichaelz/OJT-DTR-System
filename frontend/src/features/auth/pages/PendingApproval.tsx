import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { Link } from "react-router-dom";
import dswdLogo from "@/assets/images/DSWD-logo.png";

type PendingApprovalProps = {
  email: string;
};

export function PendingApproval({ email }: PendingApprovalProps) {
  return (
    <main className="flex min-h-screen flex-col justify-between bg-white">
      <div aria-hidden="true" className="flex h-1 w-full">
        <div className="w-[56%] bg-[var(--dswd-primary)]" />
        <div className="w-[28%] bg-[var(--dswd-red)]" />
        <div className="w-[16%] bg-[var(--dswd-yellow)]" />
      </div>

      <div className="flex flex-1 items-center justify-center px-6 py-12">
        <div className="w-full max-w-md text-center">
          <img
            src={dswdLogo}
            alt="Department of Social Welfare and Development"
            className="mx-auto mb-8 h-11 w-auto object-contain"
          />
          <div className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200">
            <CheckCircle2 className="size-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-balance text-foreground">
            Your registration is pending approval.
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-600">
            We received your intern registration for{" "}
            <span className="font-semibold text-foreground">{email}</span>. An
            administrator will review and approve your account before you can
            sign in.
          </p>
          <div className="mt-7">
            <Link
              to="/login"
              viewTransition
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-colors hover:bg-[#002F82] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25"
            >
              <ArrowLeft className="size-4" />
              Back to sign in
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
