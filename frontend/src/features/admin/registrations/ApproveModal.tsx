import { Check, Loader2, X } from "lucide-react";
import { useEffect, useId } from "react";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { formatManilaDate } from "@/lib/date/manila";
import type { User } from "@/types/auth";

export interface ApproveModalProps {
  open: boolean;
  applicant: User | null;
  isPending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onCancel: () => void;
}

/* Derive two-letter initials from intern profile or display name */
function getApplicantInitials(user: User): string {
  const profile = user.intern_profile;
  if (profile) {
    return `${profile.first_name[0] ?? ""}${profile.last_name[0] ?? ""}`.toUpperCase();
  }
  const parts = user.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function ApproveModal({
  open,
  applicant,
  isPending = false,
  error = null,
  onConfirm,
  onCancel,
}: ApproveModalProps) {
  const titleId = useId();
  const descId = useId();

  /* Close dialog on Escape unless approval request is in flight */
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isPending) {
        onCancel();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isPending, onCancel]);

  if (!open || !applicant) return null;

  const profile = applicant.intern_profile;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 animate-in fade-in-0 duration-150"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && !isPending) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descId}
        className="w-full max-w-[440px] overflow-hidden rounded-xl border border-border bg-card shadow-[0_12px_32px_-8px_rgba(23,37,84,0.16),0_2px_6px_rgba(23,37,84,0.06)] animate-in fade-in-0 zoom-in-[0.98] duration-150"
      >
        {/* Dialog header */}
        <div className="flex items-start justify-between gap-4 px-5 pt-5 pb-4">
          <div className="space-y-1">
            <h2
              id={titleId}
              className="text-[15px] font-semibold tracking-[-0.01em] text-foreground"
            >
              Approve registration
            </h2>
            <p id={descId} className="text-xs text-muted-foreground">
              Verify applicant details before activating their intern account.
            </p>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isPending}
            aria-label="Close dialog"
            className="cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        {/* Applicant identity and OJT summary */}
        <div className="border-y border-border/80 bg-muted/40 px-5 py-4">
          <div className="flex items-start gap-3">
            <Avatar
              size="default"
              className="mt-0.5 size-9 shrink-0 ring-1 ring-border"
            >
              <AvatarFallback className="bg-accent text-xs font-semibold text-primary">
                {getApplicantInitials(applicant)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug text-foreground">
                {applicant.name}
              </p>
              <p className="mt-0.5 break-all text-xs text-muted-foreground">
                {applicant.email}
              </p>
            </div>
          </div>

          {profile && (
            <dl className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2.5 border-t border-border/70 pt-3.5 text-xs">
              <div className="col-span-2">
                <dt className="text-[11px] font-medium text-muted-foreground">
                  School
                </dt>
                <dd className="mt-0.5 font-medium text-foreground">
                  {profile.school}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] font-medium text-muted-foreground">
                  Course
                </dt>
                <dd className="mt-0.5 text-foreground">{profile.course}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-muted-foreground">
                  Required OJT
                </dt>
                <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                  {profile.required_hours} hrs
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-medium text-muted-foreground">
                  Start date
                </dt>
                <dd className="mt-0.5 font-medium tabular-nums text-foreground">
                  {formatManilaDate(profile.start_date)}
                </dd>
              </div>
            </dl>
          )}
        </div>

        {/* Approval effects and inline API error */}
        <div className="space-y-3 px-5 py-4">
          <ul className="space-y-2 text-xs text-muted-foreground">
            <li className="flex items-start gap-2">
              <Check
                className="mt-0.5 size-3.5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>
                Account status changes to{" "}
                <span className="font-medium text-foreground">Active</span>,
                allowing the intern to sign in.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Check
                className="mt-0.5 size-3.5 shrink-0 text-emerald-600"
                aria-hidden="true"
              />
              <span>
                An official{" "}
                <span className="font-medium text-foreground">intern code</span>{" "}
                and active QR identifier are assigned automatically.
              </span>
            </li>
          </ul>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
            >
              {error}
            </div>
          )}
        </div>

        {/* Dialog actions */}
        <div className="flex items-center justify-end gap-2 border-t border-border bg-muted/25 px-5 py-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onCancel}
            disabled={isPending}
            className="cursor-pointer disabled:cursor-not-allowed"
          >
            Cancel
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onConfirm}
            disabled={isPending}
            className="cursor-pointer disabled:cursor-not-allowed"
          >
            {isPending && (
              <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
            )}
            {isPending ? "Approving…" : "Approve intern"}
          </Button>
        </div>
      </div>
    </div>
  );
}
