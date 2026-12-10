import { useQuery } from "@tanstack/react-query";
import {
  ArrowUpRight,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "@/app/providers/AuthProvider";
import { StatusBadge } from "@/components/common/StatusBadge";
import { PageHeader } from "@/components/layout/PageHeader";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { internsApi } from "@/lib/api/endpoints/interns";
import { registrationsApi } from "@/lib/api/endpoints/registrations";
import { formatManilaDate } from "@/lib/date/manila";
import { cn } from "@/lib/utils";
import type { User } from "@/types/auth";

function formatFullName(user: User): string {
  const profile = user.intern_profile;
  if (!profile) return user.name;
  const middle = profile.middle_name ? ` ${profile.middle_name}` : "";
  return `${profile.last_name}, ${profile.first_name}${middle}`;
}

function getInitials(user: User): string {
  const profile = user.intern_profile;
  if (profile) {
    return `${profile.first_name[0] ?? ""}${profile.last_name[0] ?? ""}`.toUpperCase();
  }
  const parts = user.name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IN";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getTodayManilaLabel(): string {
  return new Intl.DateTimeFormat("en-PH", {
    timeZone: "Asia/Manila",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date());
}

function WavingHandIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M23.8 6.8C26 8.2 27.4 10.6 27.6 13.2"
        stroke="#F59E0B"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M26.2 4.6C28.9 6.5 30.4 9.5 30.5 12.6"
        stroke="#F59E0B"
        strokeOpacity="0.55"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M4.6 19.8C4.9 22.4 6.3 24.7 8.4 26.2"
        stroke="#F59E0B"
        strokeOpacity="0.65"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <g transform="rotate(-14 16 18)">
        <rect x="10" y="14" width="12.5" height="12" rx="5.5" fill="#FBBF24" />
        <rect
          x="10.2"
          y="6.2"
          width="2.8"
          height="10.5"
          rx="1.4"
          fill="#FBBF24"
        />
        <rect
          x="13.3"
          y="4.5"
          width="2.8"
          height="12"
          rx="1.4"
          fill="#FBBF24"
        />
        <rect
          x="16.4"
          y="5.6"
          width="2.8"
          height="11"
          rx="1.4"
          fill="#FBBF24"
        />
        <rect
          x="19.5"
          y="8.2"
          width="2.6"
          height="9.2"
          rx="1.3"
          fill="#FBBF24"
        />
        <rect
          x="6.5"
          y="14.2"
          width="2.9"
          height="8.5"
          rx="1.45"
          transform="rotate(-38 8 18.5)"
          fill="#FBBF24"
        />
        <path
          d="M13.15 11.5V15.4M16.25 11V15.4M19.35 12V15.4"
          stroke="#D97706"
          strokeOpacity="0.45"
          strokeWidth="0.9"
          strokeLinecap="round"
        />
        <path
          d="M12.2 18.2C13.8 19.4 14.3 21.3 13.5 23.2"
          stroke="#D97706"
          strokeOpacity="0.55"
          strokeWidth="1.2"
          strokeLinecap="round"
        />
      </g>
    </svg>
  );
}

type MetricTone = "amber" | "navy" | "emerald" | "violet";

const METRIC_TONES: Record<
  MetricTone,
  {
    card: string;
    well: string;
    dot: string;
    label: string;
    value: string;
    watermark: string;
    badge: string;
    footer: string;
    meta: string;
    arrowChip: string;
    progressTrack: string;
    progressIndicator: string;
  }
> = {
  amber: {
    card: "border-amber-300/80 hover:border-amber-400",
    well: "bg-gradient-to-br from-amber-100/95 via-amber-50/85 to-orange-100/55",
    dot: "bg-amber-500",
    label: "text-amber-900/90",
    value: "text-amber-950",
    watermark: "text-amber-500/[0.15] group-hover:text-amber-500/[0.22]",
    badge: "border-amber-300/80 bg-white/85 text-amber-800",
    footer: "border-amber-200/80 bg-card",
    meta: "text-amber-900/80",
    arrowChip:
      "bg-amber-100 text-amber-800 group-hover:bg-amber-500 group-hover:text-white",
    progressTrack: "[&_[data-slot=progress-track]]:bg-amber-500/20",
    progressIndicator: "bg-amber-500",
  },
  navy: {
    card: "border-primary/35 hover:border-primary/55",
    well: "bg-gradient-to-br from-[#0044B8] via-[#003DA5] to-[#132966]",
    dot: "bg-[#FCD116]",
    label: "text-blue-100/95",
    value: "text-white",
    watermark: "text-white/[0.12] group-hover:text-white/[0.18]",
    badge: "border-white/25 bg-white/15 text-white",
    footer: "border-border/80 bg-card",
    meta: "text-muted-foreground",
    arrowChip:
      "bg-primary/12 text-primary group-hover:bg-primary group-hover:text-primary-foreground",
    progressTrack: "[&_[data-slot=progress-track]]:bg-primary/20",
    progressIndicator: "bg-primary",
  },
  emerald: {
    card: "border-emerald-300/75 hover:border-emerald-400",
    well: "bg-gradient-to-br from-emerald-100/90 via-emerald-50/80 to-teal-100/50",
    dot: "bg-emerald-600",
    label: "text-emerald-900/90",
    value: "text-emerald-950",
    watermark: "text-emerald-600/[0.14] group-hover:text-emerald-600/[0.20]",
    badge: "border-emerald-300/80 bg-white/85 text-emerald-800",
    footer: "border-emerald-200/75 bg-card",
    meta: "text-muted-foreground",
    arrowChip:
      "bg-emerald-100 text-emerald-800 group-hover:bg-emerald-600 group-hover:text-white",
    progressTrack: "[&_[data-slot=progress-track]]:bg-emerald-500/20",
    progressIndicator: "bg-emerald-600",
  },
  violet: {
    card: "border-violet-300/75 hover:border-violet-400",
    well: "bg-gradient-to-br from-violet-100/90 via-indigo-50/80 to-sky-100/50",
    dot: "bg-violet-600",
    label: "text-violet-900/90",
    value: "text-violet-950",
    watermark: "text-violet-600/[0.14] group-hover:text-violet-600/[0.20]",
    badge: "border-violet-300/80 bg-white/85 text-violet-800",
    footer: "border-violet-200/75 bg-card",
    meta: "text-muted-foreground",
    arrowChip:
      "bg-violet-100 text-violet-800 group-hover:bg-violet-600 group-hover:text-white",
    progressTrack: "[&_[data-slot=progress-track]]:bg-violet-500/20",
    progressIndicator: "bg-violet-600",
  },
};

interface MetricCardProps {
  label: string;
  value: number | undefined;
  isLoading: boolean;
  to: string;
  meta: string;
  badgeText?: string;
  icon: LucideIcon;
  tone: MetricTone;
  progressPercent?: number;
}

function MetricCard({
  label,
  value,
  isLoading,
  to,
  meta,
  badgeText,
  icon: Icon,
  tone,
  progressPercent,
}: MetricCardProps) {
  const styles = METRIC_TONES[tone];

  return (
    <Link
      to={to}
      className="group block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
    >
      <Card
        className={cn(
          "h-full gap-0 overflow-hidden bg-transparent py-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:shadow-md",
          styles.card,
        )}
      >
        <div
          className={cn(
            "relative flex flex-1 flex-col justify-between overflow-hidden px-4 pt-4 pb-3.5",
            styles.well,
          )}
        >
          <Icon
            aria-hidden="true"
            strokeWidth={1.5}
            className={cn(
              "pointer-events-none absolute -right-2 -bottom-2.5 size-18 -rotate-12 transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6",
              styles.watermark,
            )}
          />

          <div className="relative flex items-center justify-between gap-2">
            <span
              className={cn(
                "inline-flex items-center gap-1.5 text-xs font-semibold tracking-tight",
                styles.label,
              )}
            >
              <span
                aria-hidden="true"
                className={cn("size-1.5 shrink-0 rounded-full", styles.dot)}
              />
              {label}
            </span>

            {badgeText && (
              <Badge
                variant="outline"
                className={cn(
                  "px-1.5 py-0 text-[10px] font-semibold tabular-nums backdrop-blur-xs",
                  styles.badge,
                )}
              >
                {badgeText}
              </Badge>
            )}
          </div>

          <div className="relative mt-3 flex items-end justify-between gap-2">
            {isLoading ? (
              <Skeleton
                className={cn("h-8 w-14", tone === "navy" && "bg-white/20")}
              />
            ) : (
              <span
                className={cn(
                  "text-[30px] leading-none font-bold tracking-tight tabular-nums",
                  styles.value,
                )}
              >
                {value ?? "—"}
              </span>
            )}
          </div>
        </div>

        <div className={cn("space-y-1.5 border-t px-4 py-2.5", styles.footer)}>
          {progressPercent !== undefined && (
            <Progress
              value={Math.min(100, Math.max(0, progressPercent))}
              aria-label={`${label} progress`}
              className={cn(
                "[&_[data-slot=progress-track]]:h-1",
                styles.progressTrack,
              )}
              indicatorClassName={styles.progressIndicator}
            />
          )}
          <div className="flex items-center justify-between gap-2">
            <span
              className={cn("truncate text-[11px] font-medium", styles.meta)}
            >
              {meta}
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex size-5 shrink-0 items-center justify-center rounded-full transition-colors duration-150",
                styles.arrowChip,
              )}
            >
              <ArrowUpRight className="size-3 transition-transform duration-150 group-hover:translate-x-px group-hover:-translate-y-px" />
            </span>
          </div>
        </div>
      </Card>
    </Link>
  );
}

export function AdminDashboardPage() {
  const { user } = useAuth();
  const pendingQuery = useQuery({
    queryKey: [
      "admin",
      "registrations",
      { status: "pending", page: 1, per_page: 5 },
    ],
    queryFn: () => registrationsApi.list({ status: "pending", per_page: 5 }),
  });

  const internsQuery = useQuery({
    queryKey: ["admin", "interns", { page: 1, per_page: 5 }],
    queryFn: () => internsApi.list({ per_page: 5 }),
  });

  const activeInternsQuery = useQuery({
    queryKey: [
      "admin",
      "interns",
      { account_status: "active", page: 1, per_page: 1 },
    ],
    queryFn: () => internsApi.list({ account_status: "active", per_page: 1 }),
  });

  const ongoingInternsQuery = useQuery({
    queryKey: [
      "admin",
      "interns",
      { ojt_status: "ongoing", page: 1, per_page: 1 },
    ],
    queryFn: () => internsApi.list({ ojt_status: "ongoing", per_page: 1 }),
  });

  const pendingList = pendingQuery.data?.data ?? [];
  const pendingTotal = pendingQuery.data?.meta.total;
  const recentInterns = internsQuery.data?.data ?? [];
  const totalInterns = internsQuery.data?.meta.total;
  const activeTotal = activeInternsQuery.data?.meta.total;
  const ongoingTotal = ongoingInternsQuery.data?.meta.total;

  const hasPending = (pendingTotal ?? 0) > 0;
  const activePercent =
    totalInterns && totalInterns > 0 && activeTotal !== undefined
      ? Math.round((activeTotal / totalInterns) * 100)
      : undefined;
  const ongoingPercent =
    totalInterns && totalInterns > 0 && ongoingTotal !== undefined
      ? Math.round((ongoingTotal / totalInterns) * 100)
      : undefined;

  return (
    <div className="space-y-6">
      <PageHeader
        title={
          <span className="inline-flex items-center gap-2">
            <span>Hi {user?.name ?? "Admin"}</span>
            <WavingHandIcon className="size-8 shrink-0 animate-hand-wave" />
          </span>
        }
        description="Overview of intern registrations and active OJT records."
        actions={
          <Badge
            variant="outline"
            className="h-7 gap-1.5 rounded-lg bg-card px-2.5 text-xs font-medium text-muted-foreground shadow-xs"
          >
            <CalendarDays
              className="size-3.5 text-primary"
              aria-hidden="true"
            />
            <span>{getTodayManilaLabel()}</span>
          </Badge>
        }
      />

      <section
        aria-label="Summary metrics"
        className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <MetricCard
          label="Total Interns"
          value={totalInterns}
          isLoading={internsQuery.isPending}
          to="/admin/interns"
          meta="All approved & active records"
          icon={Users}
          tone="navy"
        />
        <MetricCard
          label="Pending Approvals"
          value={pendingTotal}
          isLoading={pendingQuery.isPending}
          to="/admin/registrations"
          meta={hasPending ? "Awaiting admin review" : "Queue is clear"}
          badgeText={hasPending ? "Action" : "Clear"}
          icon={Clock}
          tone={hasPending ? "amber" : "emerald"}
        />
        <MetricCard
          label="Active Accounts"
          value={activeTotal}
          isLoading={activeInternsQuery.isPending}
          to="/admin/interns"
          meta={
            activePercent !== undefined
              ? `${activePercent}% of registered interns`
              : "Enabled to sign in"
          }
          badgeText={
            activePercent !== undefined ? `${activePercent}%` : undefined
          }
          icon={ShieldCheck}
          tone="emerald"
        />
        <MetricCard
          label="Ongoing OJT"
          value={ongoingTotal}
          isLoading={ongoingInternsQuery.isPending}
          to="/admin/interns"
          meta={
            ongoingPercent !== undefined && totalInterns !== undefined
              ? `${ongoingTotal} of ${totalInterns} rendering`
              : "Currently rendering hours"
          }
          badgeText={
            ongoingPercent !== undefined ? `${ongoingPercent}%` : undefined
          }
          icon={GraduationCap}
          tone="violet"
          progressPercent={ongoingPercent}
        />
      </section>

      {/* Main dashboard split: recent intern records table and pending registration queue */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Recent intern records card */}
        <Card
          size="sm"
          className="gap-0 border-border/80 py-0 shadow-xs data-[size=sm]:gap-0 data-[size=sm]:py-0 lg:col-span-7"
        >
          {/* Card header with icon tile, live count badge, and directory shortcut */}
          <CardHeader className="border-b border-border/70 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary ring-1 ring-primary/15">
                <Users className="size-3.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <CardTitle className="flex items-center gap-1.5 text-[13px] leading-tight">
                  <span>Intern Records</span>
                  {totalInterns !== undefined && (
                    <Badge
                      variant="secondary"
                      className="h-4 rounded-md px-1.5 py-0 text-[10px] font-semibold tabular-nums"
                    >
                      {totalInterns}
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription className="mt-0.5 text-[11px] leading-tight">
                  Recently approved interns and their current OJT status.
                </CardDescription>
              </div>
            </div>
            <CardAction>
              <Link
                to="/admin/interns"
                className={cn(
                  buttonVariants({ variant: "outline", size: "xs" }),
                  "h-7 gap-1 rounded-md px-2.5 text-[11px] font-medium shadow-2xs",
                )}
              >
                <ArrowUpRight
                  className="size-3 text-muted-foreground"
                  aria-hidden="true"
                />
              </Link>
            </CardAction>
          </CardHeader>

          {/* Intern records loading, empty, and table states */}
          <CardContent className="flex-1 px-0">
            {internsQuery.isPending ? (
              <div className="divide-y divide-border/60">
                {Array.from({ length: 4 }).map((_, idx) => (
                  <div
                    key={`intern-skel-${idx}`}
                    className="flex items-center justify-between px-4 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="size-7 rounded-full" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-3 w-36" />
                        <Skeleton className="h-2.5 w-24" />
                      </div>
                    </div>
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                ))}
              </div>
            ) : recentInterns.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-8 text-center">
                <div className="flex size-9 items-center justify-center rounded-full bg-muted text-muted-foreground ring-1 ring-border/70">
                  <Users className="size-4" aria-hidden="true" />
                </div>
                <p className="mt-2.5 text-xs font-medium text-foreground">
                  No intern records yet
                </p>
                <p className="mt-0.5 max-w-xs text-[11px] text-muted-foreground">
                  Approved interns will appear here with their OJT progress.
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="border-border/60 bg-muted/35 hover:bg-muted/35">
                    <TableHead className="h-8 pl-4 text-[11px] font-medium text-muted-foreground">
                      Intern
                    </TableHead>
                    <TableHead className="hidden h-8 text-[11px] font-medium text-muted-foreground sm:table-cell">
                      School &amp; Start
                    </TableHead>
                    <TableHead className="h-8 pr-4 text-right text-[11px] font-medium text-muted-foreground">
                      Status
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="[&_tr]:border-border/60">
                  {recentInterns.map((intern) => (
                    <TableRow
                      key={intern.id}
                      className="group/row transition-colors hover:bg-muted/35"
                    >
                      <TableCell className="py-2 pl-4">
                        <Link
                          to={`/admin/interns/${intern.id}`}
                          className="flex min-w-0 items-center gap-2.5 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Avatar size="sm" className="ring-1 ring-border/70">
                            <AvatarFallback className="bg-primary/8 text-[10px] font-semibold text-primary">
                              {getInitials(intern)}
                            </AvatarFallback>
                          </Avatar>
                          <div className="min-w-0">
                            <p className="truncate text-xs font-medium text-foreground transition-colors group-hover/row:text-primary">
                              {formatFullName(intern)}
                            </p>
                            {intern.intern_profile?.intern_code && (
                              <span className="mt-0.5 inline-flex items-center rounded bg-muted/80 px-1.5 py-px font-mono text-[10px] font-medium tabular-nums text-muted-foreground ring-1 ring-border/50">
                                {intern.intern_profile.intern_code}
                              </span>
                            )}
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell className="hidden max-w-[210px] py-2 sm:table-cell">
                        <p className="truncate text-xs text-foreground">
                          {intern.intern_profile?.school ?? intern.email}
                        </p>
                        {intern.intern_profile?.start_date && (
                          <p className="mt-0.5 text-[11px] tabular-nums text-muted-foreground">
                            Started{" "}
                            {formatManilaDate(intern.intern_profile.start_date)}
                          </p>
                        )}
                      </TableCell>
                      <TableCell className="py-2 pr-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {intern.intern_profile ? (
                            <StatusBadge
                              status={intern.intern_profile.ojt_status}
                              className="text-[11px]"
                            />
                          ) : (
                            <StatusBadge
                              status={intern.account_status}
                              className="text-[11px]"
                            />
                          )}
                          <ChevronRight
                            aria-hidden="true"
                            className="size-3.5 text-muted-foreground/50 transition-transform duration-150 group-hover/row:translate-x-0.5 group-hover/row:text-foreground"
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>

          {/* Compact footer summary when intern records are loaded */}
          {!internsQuery.isPending && recentInterns.length > 0 && (
            <CardFooter className="justify-between border-t border-border/60 bg-muted/20 px-4 py-2 text-[11px] text-muted-foreground">
              <span className="tabular-nums">
                Showing {recentInterns.length} of{" "}
                {totalInterns ?? recentInterns.length} records
              </span>
              <Link
                to="/admin/interns"
                className="inline-flex items-center gap-0.5 font-medium text-foreground/80 transition-colors hover:text-primary"
              >
                <span>See all</span>
                <ChevronRight className="size-3" aria-hidden="true" />
              </Link>
            </CardFooter>
          )}
        </Card>

        {/* Pending registrations approval queue card */}
        <Card
          size="sm"
          className={cn(
            "gap-0 py-0 shadow-xs data-[size=sm]:gap-0 data-[size=sm]:py-0 lg:col-span-5",
            hasPending ? "border-amber-200/80" : "border-border/80",
          )}
        >
          {/* Queue header with status-tinted icon tile and review shortcut */}
          <CardHeader
            className={cn(
              "border-b px-4 py-3",
              hasPending
                ? "border-amber-200/70 bg-amber-50/35"
                : "border-border/70",
            )}
          >
            <div className="flex items-center gap-2.5">
              <div
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-lg ring-1",
                  hasPending
                    ? "bg-amber-500/12 text-amber-700 ring-amber-500/20"
                    : "bg-emerald-500/10 text-emerald-700 ring-emerald-500/20",
                )}
              >
                <UserCheck className="size-3.5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <CardTitle className="flex items-center gap-1.5 text-[13px] leading-tight">
                  <span>Pending Registrations</span>
                  {pendingTotal !== undefined && (
                    <Badge
                      variant={hasPending ? "outline" : "secondary"}
                      className={cn(
                        "h-4 rounded-md px-1.5 py-0 text-[10px] font-semibold tabular-nums",
                        hasPending &&
                          "border-amber-300/80 bg-amber-100/80 text-amber-800",
                      )}
                    >
                      {pendingTotal}
                    </Badge>
                  )}
                </CardTitle>
                <CardDescription className="mt-0.5 text-[11px] leading-tight">
                  Intern applications awaiting approval.
                </CardDescription>
              </div>
            </div>
            <CardAction>
              <Link
                to="/admin/registrations"
                className={cn(
                  buttonVariants({ variant: "outline", size: "xs" }),
                  "h-7 gap-1 rounded-md bg-card px-2.5 text-[11px] font-medium shadow-2xs",
                )}
              >
                <ArrowUpRight
                  className="size-3 text-muted-foreground"
                  aria-hidden="true"
                />
              </Link>
            </CardAction>
          </CardHeader>

          {/* Pending queue loading, empty, and applicant list states */}
          <CardContent className="flex-1 px-0">
            {pendingQuery.isPending ? (
              <div className="divide-y divide-border/60">
                {Array.from({ length: 3 }).map((_, idx) => (
                  <div
                    key={`pending-skel-${idx}`}
                    className="flex items-center justify-between px-4 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <Skeleton className="size-7 rounded-full" />
                      <div className="space-y-1.5">
                        <Skeleton className="h-3 w-32" />
                        <Skeleton className="h-2.5 w-40" />
                      </div>
                    </div>
                    <Skeleton className="h-5 w-16 rounded-full" />
                  </div>
                ))}
              </div>
            ) : pendingList.length === 0 ? (
              <div className="flex flex-col items-center justify-center px-5 py-8 text-center">
                <div className="flex size-9 items-center justify-center rounded-full bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20">
                  <CheckCircle2 className="size-4" aria-hidden="true" />
                </div>
                <p className="mt-2.5 text-xs font-medium text-foreground">
                  No pending registrations
                </p>
                <p className="mt-0.5 max-w-xs text-[11px] text-muted-foreground">
                  All submitted intern applications have been reviewed.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {pendingList.map((applicant) => (
                  <Link
                    key={applicant.id}
                    to="/admin/registrations"
                    className="group/item flex items-center justify-between gap-2.5 px-4 py-2.5 transition-colors hover:bg-amber-50/40 focus-visible:bg-amber-50/40 focus-visible:outline-none"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <Avatar size="sm" className="ring-1 ring-amber-200/80">
                        <AvatarFallback className="bg-amber-100/80 text-[10px] font-semibold text-amber-800">
                          {getInitials(applicant)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-medium text-foreground transition-colors group-hover/item:text-amber-900">
                          {formatFullName(applicant)}
                        </p>
                        <p className="truncate text-[11px] text-muted-foreground">
                          {applicant.intern_profile?.school ?? applicant.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      {applicant.intern_profile && (
                        <Badge
                          variant="secondary"
                          className="hidden h-5 gap-1 rounded-md px-1.5 py-0 text-[10px] font-medium tabular-nums sm:inline-flex"
                        >
                          <Clock
                            className="size-2.5 text-muted-foreground"
                            aria-hidden="true"
                          />
                          {applicant.intern_profile.required_hours}h
                        </Badge>
                      )}
                      <StatusBadge
                        status={applicant.account_status}
                        className="text-[11px]"
                      />
                      <ChevronRight
                        aria-hidden="true"
                        className="size-3.5 text-muted-foreground/50 transition-transform duration-150 group-hover/item:translate-x-0.5 group-hover/item:text-amber-800"
                      />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>

          {/* Compact footer summary when pending applications exist */}
          {!pendingQuery.isPending && pendingList.length > 0 && (
            <CardFooter className="justify-between border-t border-border/60 bg-muted/20 px-4 py-2 text-[11px] text-muted-foreground">
              <span className="tabular-nums">
                Showing {pendingList.length} of{" "}
                {pendingTotal ?? pendingList.length} pending
              </span>
              <Link
                to="/admin/registrations"
                className="inline-flex items-center gap-0.5 font-medium text-amber-800 transition-colors hover:text-amber-950"
              >
                <span>Open queue</span>
                <ChevronRight className="size-3" aria-hidden="true" />
              </Link>
            </CardFooter>
          )}
        </Card>
      </div>
    </div>
  );
}
