import {
  Bell,
  Clock,
  Globe,
  LogOut,
  Mail,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { useAuth } from "@/app/providers/AuthProvider";
import { PageHeader } from "@/components/layout/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatManilaDate } from "@/lib/date/manila";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "AD";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function SettingsPage() {
  const { user, logout } = useAuth();

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Settings"
        description="Review your account profile, DSWD system defaults, and active session."
        actions={
          <Badge
            variant="outline"
            className="h-7 gap-1.5 rounded-lg bg-card px-2.5 text-xs font-medium capitalize text-muted-foreground shadow-xs"
          >
            <ShieldCheck className="size-3.5 text-primary" aria-hidden="true" />
            <span>{user?.role ?? "admin"}</span>
          </Badge>
        }
      />

      <section className="overflow-hidden rounded-xl border border-border bg-card shadow-surface">
        <div className="border-b border-border/80 px-6 py-4">
          <h2 className="text-sm font-semibold text-foreground">
            Account Profile
          </h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Your signed-in identity and access role in the OJT DTR System.
          </p>
        </div>

        <div className="p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <span
              aria-hidden="true"
              className="inline-flex size-14 shrink-0 items-center justify-center rounded-full bg-accent text-base font-bold tracking-tight text-accent-foreground ring-2 ring-primary/15"
            >
              {getInitials(user?.name ?? "")}
            </span>

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="truncate text-base font-semibold text-foreground">
                  {user?.name ?? "Administrator"}
                </h3>
                {user?.role && (
                  <span className="inline-flex items-center rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-semibold capitalize text-accent-foreground">
                    {user.role}
                  </span>
                )}
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium capitalize text-emerald-700 ring-1 ring-emerald-600/20">
                  <span className="size-1.5 rounded-full bg-emerald-600" />
                  {user?.account_status ?? "active"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">{user?.email}</p>
            </div>
          </div>

          <dl className="mt-6 grid gap-4 border-t border-border/80 pt-5 sm:grid-cols-3">
            <div className="rounded-lg bg-muted/45 px-3.5 py-3">
              <dt className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <UserRound className="size-3.5" />
                Full Name
              </dt>
              <dd className="mt-1 truncate text-xs font-semibold text-foreground">
                {user?.name ?? "—"}
              </dd>
            </div>

            <div className="rounded-lg bg-muted/45 px-3.5 py-3">
              <dt className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Mail className="size-3.5" />
                Email Address
              </dt>
              <dd className="mt-1 truncate text-xs font-semibold text-foreground">
                {user?.email ?? "—"}
              </dd>
            </div>

            <div className="rounded-lg bg-muted/45 px-3.5 py-3">
              <dt className="flex items-center gap-1.5 text-[11px] font-medium text-muted-foreground">
                <Clock className="size-3.5" />
                Account Created
              </dt>
              <dd className="mt-1 text-xs font-semibold text-foreground">
                {user?.created_at ? formatManilaDate(user.created_at) : "—"}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="overflow-hidden rounded-xl border border-border bg-card shadow-surface">
          <div className="border-b border-border/80 px-6 py-4">
            <h2 className="text-sm font-semibold text-foreground">
              System Defaults
            </h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Authoritative settings enforced by the backend service.
            </p>
          </div>
          <dl className="divide-y divide-border/70 px-6">
            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <Globe className="size-3.5 text-primary" />
                Official Timezone
              </dt>
              <dd className="text-xs font-semibold text-foreground">
                Asia/Manila (UTC+8)
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4 py-3.5">
              <dt className="flex items-center gap-2 text-xs text-muted-foreground">
                <Bell className="size-3.5 text-primary" />
                Notification Alerts
              </dt>
              <dd className="rounded-full bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                Coming soon
              </dd>
            </div>
          </dl>
        </section>

        <section className="flex flex-col justify-between overflow-hidden rounded-xl border border-border bg-card shadow-surface">
          <div>
            <div className="border-b border-border/80 px-6 py-4">
              <h2 className="text-sm font-semibold text-foreground">
                Session &amp; Security
              </h2>
              <p className="mt-0.5 text-xs text-muted-foreground">
                Manage your active authentication token on this browser.
              </p>
            </div>
            <div className="flex items-start gap-3 px-6 py-4">
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground"
              >
                <ShieldCheck className="size-4" />
              </span>
              <div>
                <p className="text-xs font-semibold text-foreground">
                  Authenticated Admin Session
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Sign out when stepping away from a shared workstation.
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end border-t border-border/80 bg-muted/30 px-6 py-3.5">
            <Button
              variant="destructive"
              size="sm"
              onClick={() => void logout()}
            >
              <LogOut className="size-3.5" />
              Sign out
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}
