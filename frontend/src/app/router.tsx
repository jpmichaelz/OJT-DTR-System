import { QrCode } from "lucide-react";
import { Suspense } from "react";
import {
  createBrowserRouter,
  Link,
  Navigate,
  Outlet,
  useNavigation,
  type RouteObject,
} from "react-router-dom";
import { useAuth } from "@/app/providers/AuthProvider";
import { AppShell } from "@/components/layout/AppShell";
import {
  ADMIN_NAV_ITEMS,
  INTERN_NAV_ITEMS,
} from "@/components/layout/navItems";
import { LoadingAnimation } from "@/components/Loader/LoadingAnimation";
import { AdminDashboardPage } from "@/features/admin/dashboard/AdminDashboardPage";
import { AttendancePage } from "@/features/admin/attendance/AttendancePage";
import { AuditLogsPage } from "@/features/admin/audit/AuditLogsPage";
import { InternDetailPage } from "@/features/admin/interns/InternDetailPage";
import { InternIdCardPage } from "@/features/admin/interns/InternIdCardPage";
import { InternsPage } from "@/features/admin/interns/InternsPage";
import { RegistrationsPage } from "@/features/admin/registrations/RegistrationsPage";
import { ScannerPage } from "@/features/admin/scanner/ScannerPage";
import { SchedulesPage } from "@/features/admin/schedules/SchedulesPage";
import { SettingsPage } from "@/features/admin/settings/SettingsPage";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { PendingApproval } from "@/features/auth/pages/PendingApproval";
import { RegisterPage } from "@/features/auth/pages/RegisterPage";
import { InternProfilePage } from "@/features/intern/profile/InternProfilePage";
import type { UserRole } from "@/types/auth";

function FullPageLoader() {
  return <LoadingAnimation fullScreen label="Loading session..." />;
}

function RootLayout() {
  const navigation = useNavigation();

  return (
    <Suspense fallback={<LoadingAnimation fullScreen label="Loading..." />}>
      {navigation.state !== "idle" && (
        <LoadingAnimation overlay label="Loading..." />
      )}
      <Outlet />
    </Suspense>
  );
}

function RoleRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "admin" ? "/admin" : "/intern"} replace />;
}

function GuestRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (user) {
    return (
      <Navigate to={user.role === "admin" ? "/admin" : "/intern"} replace />
    );
  }
  return <Outlet />;
}

function ProtectedRoute({ allowedRole }: { allowedRole: UserRole }) {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  if (user.account_status !== "active") return <Navigate to="/login" replace />;
  if (user.role !== allowedRole) {
    return (
      <Navigate to={user.role === "admin" ? "/admin" : "/intern"} replace />
    );
  }
  return <Outlet />;
}

function InternDashboardPlaceholder() {
  const { user } = useAuth();

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-6 shadow-surface">
        <h1 className="text-lg font-semibold text-foreground">
          Intern Dashboard
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Welcome,{" "}
          <span className="font-medium text-foreground">{user?.name}</span>.
          Your OJT attendance summary and rendered hours will appear here once
          daily attendance tracking is enabled.
        </p>
        <div className="mt-4">
          <Link
            to="/intern/profile"
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            <QrCode className="size-4" />
            View My ID & QR Code
          </Link>
        </div>
      </div>
    </div>
  );
}

function InternDtrPlaceholder() {
  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-card p-6 shadow-surface">
        <h1 className="text-lg font-semibold text-foreground">
          Daily Time Record
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your daily time-in/time-out logs, rendered hours, and attendance
          status will appear here once attendance tracking is enabled.
        </p>
      </div>
    </div>
  );
}

export const appRoutes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { path: "/", element: <RoleRedirect /> },
      {
        element: <GuestRoute />,
        children: [
          { path: "/login", element: <LoginPage /> },
          { path: "/register", element: <RegisterPage /> },
          { path: "/pending-approval", element: <PendingApproval /> },
        ],
      },
      {
        path: "/admin",
        element: <ProtectedRoute allowedRole="admin" />,
        children: [
          { path: "scanner", element: <ScannerPage /> },
          {
            element: <AppShell navItems={ADMIN_NAV_ITEMS} />,
            children: [
              { index: true, element: <AdminDashboardPage /> },
              { path: "registrations", element: <RegistrationsPage /> },
              { path: "interns", element: <InternsPage /> },
              { path: "interns/:id", element: <InternDetailPage /> },
              { path: "interns/:id/id-card", element: <InternIdCardPage /> },
              { path: "attendance", element: <AttendancePage /> },
              { path: "schedules", element: <SchedulesPage /> },
              { path: "audit-logs", element: <AuditLogsPage /> },
              { path: "settings", element: <SettingsPage /> },
            ],
          },
        ],
      },
      {
        path: "/intern",
        element: <ProtectedRoute allowedRole="intern" />,
        children: [
          {
            element: <AppShell navItems={INTERN_NAV_ITEMS} />,
            children: [
              { index: true, element: <InternDashboardPlaceholder /> },
              { path: "dtr", element: <InternDtrPlaceholder /> },
              { path: "profile", element: <InternProfilePage /> },
            ],
          },
        ],
      },
      { path: "*", element: <Navigate to="/" replace /> },
    ],
  },
];

export const router = createBrowserRouter(appRoutes);
