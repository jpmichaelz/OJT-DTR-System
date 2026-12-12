import { ArrowLeft, Check, Clock } from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import dswdLogo from "@/assets/dswd-ojt-dtr-horizontal-logo.svg";
import { LoadingAnimation } from "@/components/Loader/LoadingAnimation";

type PendingApprovalProps = {
  email?: string;
};

type PendingApprovalLocationState = {
  email?: string;
} | null;

const APPROVAL_STEPS = [
  {
    title: "Submitted",
    status: "Completed",
    state: "done" as const,
  },
  {
    title: "Admin review",
    status: "In progress",
    state: "current" as const,
  },
  {
    title: "Portal access",
    status: "Up next",
    state: "upcoming" as const,
  },
];

export function PendingApproval({ email }: PendingApprovalProps) {
  const location = useLocation();
  const stateEmail = (location.state as PendingApprovalLocationState)?.email;
  const resolvedEmail = email ?? stateEmail;

  return (
    <main className="flex min-h-dvh flex-col justify-between overflow-x-hidden bg-background text-foreground">
      <div className="flex flex-1 items-center justify-center px-6 py-6">
        <div className="w-full max-w-[540px]">
          <div className="mx-auto max-w-[440px] text-center">
            <img
              src={dswdLogo}
              alt="Department of Social Welfare and Development"
              className="mx-auto mb-5 h-14 w-auto object-contain"
            />

            <LoadingAnimation
              fullScreen={false}
              size="lg"
              icon={<Clock className="size-5" />}
              className="mx-auto mb-4"
            />

            <h1 className="text-2xl leading-snug font-bold tracking-[-0.025em] text-balance text-foreground">
              Your registration is pending approval.
            </h1>

            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {resolvedEmail ? (
                <>
                  We received your intern registration for{" "}
                  <span className="font-semibold break-all text-foreground">
                    {resolvedEmail}
                  </span>
                  . An administrator will review and approve your account before
                  you can sign in.
                </>
              ) : (
                "An administrator is reviewing your intern registration. Once approved, you will be able to sign in and access your portal."
              )}
            </p>
          </div>

          <nav
            aria-label="Approval progress"
            className="mt-7 border-t border-slate-200/90 pt-6"
          >
            <ol className="grid grid-cols-3 gap-2">
              {APPROVAL_STEPS.map((step, index) => {
                const isLast = index === APPROVAL_STEPS.length - 1;
                const isDone = step.state === "done";
                const isCurrent = step.state === "current";
                return (
                  <li
                    key={step.title}
                    aria-current={isCurrent ? "step" : undefined}
                    className="relative flex flex-col items-center text-center"
                  >
                    {!isLast && (
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none absolute top-[15px] right-[calc(-50%+20px)] left-[calc(50%+20px)] h-0.5 rounded-full ${
                          isDone
                            ? "bg-gradient-to-r from-[var(--status-success)] to-primary"
                            : "bg-slate-300/80"
                        }`}
                      />
                    )}

                    <span className="relative flex size-8 items-center justify-center">
                      {isCurrent && (
                        <span
                          aria-hidden="true"
                          className="animate-stepper-pulse absolute inset-0 rounded-full bg-primary/30"
                        />
                      )}
                      <span
                        className={`relative flex size-8 items-center justify-center rounded-full text-xs font-semibold tabular-nums ${
                          isDone
                            ? "bg-[var(--status-success)] text-white shadow-sm shadow-emerald-600/20 ring-4 ring-emerald-500/15"
                            : isCurrent
                              ? "bg-primary text-primary-foreground shadow-sm shadow-primary/25 ring-4 ring-primary/15"
                              : "border-[1.5px] border-slate-300 bg-white text-slate-500"
                        }`}
                      >
                        {isDone ? (
                          <Check className="size-4 stroke-[2.75]" />
                        ) : (
                          index + 1
                        )}
                      </span>
                    </span>

                    <span
                      className={`mt-2.5 text-xs leading-tight font-semibold sm:text-[13px] ${
                        isCurrent
                          ? "text-foreground"
                          : isDone
                            ? "text-emerald-700"
                            : "text-slate-500"
                      }`}
                    >
                      {step.title}
                    </span>
                    <span
                      className={`mt-0.5 text-[11px] font-medium ${
                        isDone
                          ? "text-emerald-700/85"
                          : isCurrent
                            ? "text-primary"
                            : "text-slate-500"
                      }`}
                    >
                      {step.status}
                    </span>
                  </li>
                );
              })}
            </ol>
          </nav>

          <div className="mx-auto mt-7 max-w-[360px]">
            <Link
              to="/login"
              viewTransition
              className="inline-flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground shadow-xs transition-colors hover:bg-[#002F82] focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-primary/25"
            >
              <ArrowLeft className="size-4" />
              Back to sign in
            </Link>
          </div>
        </div>
      </div>

      <footer className="shrink-0 px-6 pb-4 text-center text-[11px] text-slate-500">
        DSWD OJT Daily Time Record System
      </footer>
    </main>
  );
}
