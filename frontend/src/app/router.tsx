import { Loader2, LogOut } from "lucide-react";
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  useLocation,
  type RouteObject,
} from "react-router-dom";
import { useAuth } from "@/app/providers/AuthProvider";
import { Button } from "@/components/ui/button";
import { LoginPage } from "@/features/auth/pages/LoginPage";
import { RegisterPage } from "@/features/auth/pages/RegisterPage";
import type { UserRole } from "@/types/auth";

function FullPageLoader() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" />
        Loading session...
      </div>
    </main>
  );
}

function RoleRedirect() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === "admin" ? "/admin" : "/intern"} replace />;
}

function AnimatedOutlet() {
  const { pathname } = useLocation();
  return (
    <div key={pathname} className="animate-page-enter">
      <Outlet />
    </div>
  );
}

function GuestRoute() {
  const { user, isLoading } = useAuth();
  if (isLoading) return <FullPageLoader />;
  if (user) {
    return (
      <Navigate to={user.role === "admin" ? "/admin" : "/intern"} replace />
    );
  }
  return <AnimatedOutlet />;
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
  return <AnimatedOutlet />;
}

function PortalPlaceholder({ title }: { title: string }) {
  const { user, logout } = useAuth();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background p-6">
      <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-sm">
        <p className="text-xs font-semibold tracking-wider text-primary uppercase">
          DSWD OJT DTR System
        </p>
        <h1 className="mt-1 text-xl font-semibold text-foreground">{title}</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Signed in as{" "}
          <span className="font-medium text-foreground">{user?.name}</span> (
          {user?.role})
        </p>
        <div className="mt-5">
          <Button variant="outline" onClick={() => void logout()}>
            <LogOut className="size-4" />
            Sign out
          </Button>
        </div>
      </div>
    </main>
  );
}

export const appRoutes: RouteObject[] = [
  { path: "/", element: <RoleRedirect /> },
  {
    element: <GuestRoute />,
    children: [
      { path: "/login", element: <LoginPage /> },
      { path: "/register", element: <RegisterPage /> },
    ],
  },
  {
    path: "/admin",
    element: <ProtectedRoute allowedRole="admin" />,
    children: [
      { index: true, element: <PortalPlaceholder title="Admin Dashboard" /> },
    ],
  },
  {
    path: "/intern",
    element: <ProtectedRoute allowedRole="intern" />,
    children: [
      { index: true, element: <PortalPlaceholder title="Intern Dashboard" /> },
    ],
  },
  { path: "*", element: <Navigate to="/" replace /> },
];

export const router = createBrowserRouter(appRoutes);
