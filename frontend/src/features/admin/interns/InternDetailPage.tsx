import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  IdCard,
  Loader2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useParams } from "react-router-dom";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { StatusBadge } from "@/components/common/StatusBadge";
import { PageHeader } from "@/components/layout/PageHeader";
import { Button } from "@/components/ui/button";
import {
  editInternSchema,
  type EditInternFormInput,
  type EditInternFormValues,
} from "@/features/admin/interns/schemas";
import { internsApi } from "@/lib/api/endpoints/interns";
import { ApiError } from "@/lib/api/errors";
import { formatManilaDate, formatManilaDateTime } from "@/lib/date/manila";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";
import type { UpdateInternPayload } from "@/types/intern";

const FIELD_CLASS =
  "h-9 w-full rounded-lg border border-input bg-card px-3 text-[13px] text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/15 disabled:opacity-60";

function toFormDefaults(intern: User): EditInternFormInput {
  const profile = intern.intern_profile;
  return {
    first_name: profile?.first_name ?? "",
    middle_name: profile?.middle_name ?? "",
    last_name: profile?.last_name ?? "",
    school: profile?.school ?? "",
    course: profile?.course ?? "",
    contact_number: profile?.contact_number ?? "",
    required_hours: profile ? Math.round(profile.required_hours) : 480,
    start_date: profile?.start_date ?? "",
    expected_end_date: profile?.expected_end_date ?? "",
    reason: "",
  };
}

export function InternDetailPage() {
  const { id } = useParams<{ id: string }>();
  const internId = Number(id);
  const isValidId = Number.isInteger(internId) && internId > 0;
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [statusDialogMode, setStatusDialogMode] = useState<
    "disable" | "enable" | null
  >(null);
  const [statusReason, setStatusReason] = useState("");
  const [statusError, setStatusError] = useState<string | null>(null);

  const internQuery = useQuery({
    queryKey: ["admin", "interns", internId],
    queryFn: () => internsApi.get(internId),
    enabled: isValidId,
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isDirty },
  } = useForm<EditInternFormInput, unknown, EditInternFormValues>({
    resolver: zodResolver(editInternSchema),
  });

  useEffect(() => {
    if (internQuery.data) {
      reset(toFormDefaults(internQuery.data));
    }
  }, [internQuery.data, reset]);

  const updateMutation = useMutation({
    mutationFn: (payload: UpdateInternPayload) =>
      internsApi.update(internId, payload),
    onSuccess: (updated) => {
      queryClient.setQueryData(["admin", "interns", internId], updated);
      void queryClient.invalidateQueries({ queryKey: ["admin", "interns"] });
      reset(toFormDefaults(updated));
      setFormError(null);
      setNotice("Intern profile updated.");
    },
    onError: (err) => {
      if (err instanceof ApiError && err.errors) {
        for (const [field, messages] of Object.entries(err.errors)) {
          const message = messages[0];
          if (message) {
            setError(field as keyof EditInternFormInput, {
              type: "server",
              message,
            });
          }
        }
        setFormError(err.message);
      } else {
        setFormError(
          err instanceof ApiError
            ? err.message
            : "Failed to update intern profile.",
        );
      }
    },
  });

  const statusMutation = useMutation({
    mutationFn: ({
      nextStatus,
      reason,
    }: {
      nextStatus: "active" | "disabled";
      reason?: string;
    }) =>
      internsApi.updateStatus(internId, {
        account_status: nextStatus,
        reason: reason || null,
      }),
    onSuccess: (updated) => {
      queryClient.setQueryData(["admin", "interns", internId], updated);
      void queryClient.invalidateQueries({ queryKey: ["admin", "interns"] });
      setStatusDialogMode(null);
      setStatusReason("");
      setStatusError(null);
      setNotice(
        updated.account_status === "disabled"
          ? "Intern account has been deactivated."
          : "Intern account has been reactivated.",
      );
    },
    onError: (err) => {
      setStatusError(
        err instanceof ApiError
          ? err.message
          : "Failed to update account status.",
      );
    },
  });

  const onSubmit = (values: EditInternFormValues) => {
    setFormError(null);
    setNotice(null);
    updateMutation.mutate({
      first_name: values.first_name,
      middle_name: values.middle_name || null,
      last_name: values.last_name,
      school: values.school,
      course: values.course,
      contact_number: values.contact_number || null,
      required_hours: values.required_hours,
      start_date: values.start_date,
      expected_end_date: values.expected_end_date || null,
      reason: values.reason || null,
    });
  };

  if (!isValidId) {
    return (
      <div className="rounded-xl border border-border bg-card shadow-surface">
        <EmptyState
          icon={AlertCircle}
          tone="error"
          title="Invalid intern record"
          description="The requested intern ID is not valid."
          action={
            <Link
              to="/admin/interns"
              className="text-xs font-medium text-primary hover:underline"
            >
              Back to Interns
            </Link>
          }
        />
      </div>
    );
  }

  if (internQuery.isPending) {
    return (
      <div className="space-y-4">
        <div className="h-4 w-28 animate-pulse rounded bg-slate-200/80" />
        <div className="h-8 w-64 animate-pulse rounded bg-slate-200/80" />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="h-80 animate-pulse rounded-xl border border-border bg-card lg:col-span-2" />
          <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
        </div>
      </div>
    );
  }

  if (internQuery.isError || !internQuery.data) {
    return (
      <div className="space-y-3">
        <Link
          to="/admin/interns"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to Interns
        </Link>
        <div className="rounded-xl border border-border bg-card shadow-surface">
          <EmptyState
            icon={AlertCircle}
            tone="error"
            title="Unable to load intern record"
            description={
              internQuery.error instanceof ApiError
                ? internQuery.error.message
                : "The intern record could not be retrieved."
            }
            action={
              <Button
                variant="outline"
                size="sm"
                onClick={() => void internQuery.refetch()}
              >
                <RefreshCw className="size-3.5" />
                Try again
              </Button>
            }
          />
        </div>
      </div>
    );
  }

  const intern = internQuery.data;
  const profile = intern.intern_profile;
  const isDisabled = intern.account_status === "disabled";

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <Link
          to="/admin/interns"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-3.5" />
          Back to Interns
        </Link>

        <PageHeader
          title={
            <span className="inline-flex flex-wrap items-center gap-2.5">
              <span>{intern.name}</span>
              {profile?.intern_code && (
                <span className="rounded-md border border-border bg-card px-2 py-0.5 font-mono text-xs font-medium tabular-nums text-muted-foreground">
                  {profile.intern_code}
                </span>
              )}
            </span>
          }
          description={
            <div className="flex flex-wrap items-center gap-1.5">
              <StatusBadge status={intern.account_status} />
              {profile && <StatusBadge status={profile.ojt_status} />}
              <span className="text-sm text-muted-foreground">
                · {intern.email}
              </span>
            </div>
          }
          actions={
            intern.account_status === "active" ||
            intern.account_status === "disabled" ? (
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  to={`/admin/interns/${intern.id}/id-card`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-xs font-medium text-foreground shadow-xs transition-colors hover:bg-muted"
                >
                  <IdCard className="size-3.5" />
                  ID Card & QR
                </Link>
                <Button
                  variant="outline"
                  size="sm"
                  className={cn(
                    !isDisabled &&
                      "text-destructive hover:border-rose-200 hover:bg-rose-50 hover:text-destructive",
                  )}
                  onClick={() => {
                    setStatusError(null);
                    setStatusReason("");
                    setStatusDialogMode(isDisabled ? "enable" : "disable");
                  }}
                >
                  {isDisabled ? (
                    <>
                      <ShieldCheck className="size-3.5" />
                      Reactivate account
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="size-3.5" />
                      Deactivate account
                    </>
                  )}
                </Button>
              </div>
            ) : null
          }
        />
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-lg border border-emerald-200 bg-emerald-50/80 px-3.5 py-2 text-xs text-emerald-800"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="size-3.5 shrink-0 text-emerald-600" />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Dismiss notice"
            className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100"
          >
            <X className="size-3.5" />
          </button>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <form
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="overflow-hidden rounded-xl border border-border bg-card shadow-surface lg:col-span-2"
        >
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-foreground">
              Profile & OJT Details
            </h2>
            <p className="text-xs text-muted-foreground">
              Changes to profile fields and required hours are recorded in the
              audit log.
            </p>
          </div>

          <div className="space-y-3.5 p-4">
            {formError && (
              <div
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700"
              >
                {formError}
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-3">
              <div className="space-y-1">
                <label
                  htmlFor="first_name"
                  className="block text-xs font-medium text-foreground"
                >
                  First name
                </label>
                <input
                  id="first_name"
                  type="text"
                  {...register("first_name")}
                  className={cn(
                    FIELD_CLASS,
                    errors.first_name && "border-destructive",
                  )}
                />
                {errors.first_name && (
                  <p className="text-xs text-destructive">
                    {errors.first_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="middle_name"
                  className="block text-xs font-medium text-foreground"
                >
                  Middle name
                </label>
                <input
                  id="middle_name"
                  type="text"
                  {...register("middle_name")}
                  className={FIELD_CLASS}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="last_name"
                  className="block text-xs font-medium text-foreground"
                >
                  Last name
                </label>
                <input
                  id="last_name"
                  type="text"
                  {...register("last_name")}
                  className={cn(
                    FIELD_CLASS,
                    errors.last_name && "border-destructive",
                  )}
                />
                {errors.last_name && (
                  <p className="text-xs text-destructive">
                    {errors.last_name.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="school"
                  className="block text-xs font-medium text-foreground"
                >
                  School / University
                </label>
                <input
                  id="school"
                  type="text"
                  {...register("school")}
                  className={cn(
                    FIELD_CLASS,
                    errors.school && "border-destructive",
                  )}
                />
                {errors.school && (
                  <p className="text-xs text-destructive">
                    {errors.school.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="course"
                  className="block text-xs font-medium text-foreground"
                >
                  Course / Program
                </label>
                <input
                  id="course"
                  type="text"
                  {...register("course")}
                  className={cn(
                    FIELD_CLASS,
                    errors.course && "border-destructive",
                  )}
                />
                {errors.course && (
                  <p className="text-xs text-destructive">
                    {errors.course.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="contact_number"
                  className="block text-xs font-medium text-foreground"
                >
                  Contact number
                </label>
                <input
                  id="contact_number"
                  type="text"
                  {...register("contact_number")}
                  className={FIELD_CLASS}
                />
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="required_hours"
                  className="block text-xs font-medium text-foreground"
                >
                  Required OJT hours
                </label>
                <input
                  id="required_hours"
                  type="number"
                  min={1}
                  max={5000}
                  step={1}
                  {...register("required_hours")}
                  className={cn(
                    FIELD_CLASS,
                    "tabular-nums",
                    errors.required_hours && "border-destructive",
                  )}
                />
                {errors.required_hours && (
                  <p className="text-xs text-destructive">
                    {errors.required_hours.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1">
                <label
                  htmlFor="start_date"
                  className="block text-xs font-medium text-foreground"
                >
                  Start date
                </label>
                <input
                  id="start_date"
                  type="date"
                  {...register("start_date")}
                  className={cn(
                    FIELD_CLASS,
                    "tabular-nums",
                    errors.start_date && "border-destructive",
                  )}
                />
                {errors.start_date && (
                  <p className="text-xs text-destructive">
                    {errors.start_date.message}
                  </p>
                )}
              </div>

              <div className="space-y-1">
                <label
                  htmlFor="expected_end_date"
                  className="block text-xs font-medium text-foreground"
                >
                  Expected end date
                </label>
                <input
                  id="expected_end_date"
                  type="date"
                  {...register("expected_end_date")}
                  className={cn(
                    FIELD_CLASS,
                    "tabular-nums",
                    errors.expected_end_date && "border-destructive",
                  )}
                />
                {errors.expected_end_date && (
                  <p className="text-xs text-destructive">
                    {errors.expected_end_date.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="reason"
                className="block text-xs font-medium text-foreground"
              >
                Audit note{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </label>
              <input
                id="reason"
                type="text"
                placeholder="Reason for profile or required hours adjustment"
                {...register("reason")}
                className={FIELD_CLASS}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border bg-slate-50/60 px-4 py-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!isDirty || updateMutation.isPending}
              onClick={() => {
                reset(toFormDefaults(intern));
                setFormError(null);
              }}
            >
              Reset
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={!isDirty || updateMutation.isPending}
            >
              {updateMutation.isPending && (
                <Loader2 className="size-3.5 animate-spin" />
              )}
              Save changes
            </Button>
          </div>
        </form>

        <aside className="h-fit overflow-hidden rounded-xl border border-border bg-card shadow-surface">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-semibold text-foreground">
              Account Summary
            </h2>
          </div>
          <dl className="divide-y divide-border/70 px-4 text-xs">
            <div className="flex items-center justify-between gap-2 py-2.5">
              <dt className="text-muted-foreground">Intern code</dt>
              <dd className="font-mono font-medium tabular-nums text-foreground">
                {profile?.intern_code ?? "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-2.5">
              <dt className="text-muted-foreground">Required hours</dt>
              <dd className="font-medium tabular-nums text-foreground">
                {profile ? `${profile.required_hours} hrs` : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-2.5">
              <dt className="text-muted-foreground">OJT status</dt>
              <dd>
                {profile ? <StatusBadge status={profile.ojt_status} /> : "—"}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-2.5">
              <dt className="text-muted-foreground">Account status</dt>
              <dd>
                <StatusBadge status={intern.account_status} />
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-2.5">
              <dt className="text-muted-foreground">Approved</dt>
              <dd className="tabular-nums text-foreground">
                {formatManilaDateTime(profile?.approved_at)}
              </dd>
            </div>
            <div className="flex items-center justify-between gap-2 py-2.5">
              <dt className="text-muted-foreground">Registered</dt>
              <dd className="tabular-nums text-foreground">
                {formatManilaDate(intern.created_at)}
              </dd>
            </div>
            {profile?.completed_at && (
              <div className="flex items-center justify-between gap-2 py-2.5">
                <dt className="text-muted-foreground">Completed</dt>
                <dd className="tabular-nums text-foreground">
                  {formatManilaDateTime(profile.completed_at)}
                </dd>
              </div>
            )}
          </dl>
        </aside>
      </div>

      <ConfirmDialog
        open={statusDialogMode !== null}
        title={
          statusDialogMode === "disable"
            ? "Deactivate intern account"
            : "Reactivate intern account"
        }
        variant={statusDialogMode === "disable" ? "destructive" : "default"}
        description={
          statusDialogMode === "disable" ? (
            <>
              Deactivating{" "}
              <span className="font-medium text-foreground">{intern.name}</span>{" "}
              blocks portal login while preserving all attendance and OJT
              records.
            </>
          ) : (
            <>
              Reactivate{" "}
              <span className="font-medium text-foreground">{intern.name}</span>
              ? They will be able to sign in again.
            </>
          )
        }
        confirmLabel={
          statusDialogMode === "disable"
            ? "Deactivate account"
            : "Reactivate account"
        }
        isPending={statusMutation.isPending}
        error={statusError}
        reason={
          statusDialogMode === "disable"
            ? {
                label: "Reason for deactivation",
                placeholder: "Enter reason for audit log...",
                value: statusReason,
                onChange: setStatusReason,
                required: true,
                minLength: 5,
              }
            : undefined
        }
        onCancel={() => {
          setStatusDialogMode(null);
          setStatusReason("");
          setStatusError(null);
        }}
        onConfirm={() => {
          if (!statusDialogMode) return;
          statusMutation.mutate({
            nextStatus: statusDialogMode === "disable" ? "disabled" : "active",
            reason: statusReason.trim() || undefined,
          });
        }}
      />
    </div>
  );
}
