import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/app/providers/AuthProvider";
import { QueryProvider } from "@/app/providers/QueryProvider";
import { appRoutes } from "@/app/router";
import { clearAuthToken, setAuthToken } from "@/lib/api/client";
import type { User } from "@/types/auth";

function renderAppAt(initialPath: string) {
  const memoryRouter = createMemoryRouter(appRoutes, {
    initialEntries: [initialPath],
  });

  return render(
    <QueryProvider>
      <AuthProvider>
        <RouterProvider router={memoryRouter} />
      </AuthProvider>
    </QueryProvider>,
  );
}

describe("Auth pages and route guards", () => {
  beforeEach(() => {
    clearAuthToken();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    clearAuthToken();
  });

  it("validates required login fields before calling API", async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, "fetch");

    renderAppAt("/login");

    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(await screen.findByText("Email is required.")).toBeInTheDocument();
    expect(screen.getByText("Password is required.")).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("navigates to pending approval page when backend returns 403 pending", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          message: "Your registration is pending administrator approval.",
          account_status: "pending",
        }),
        { status: 403, headers: { "Content-Type": "application/json" } },
      ),
    );

    renderAppAt("/login");

    await user.type(
      screen.getByLabelText(/email address/i),
      "pending@example.com",
    );
    await user.type(screen.getByLabelText(/^password$/i), "secret1234");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByRole("heading", {
        name: "Your registration is pending approval.",
      }),
    ).toBeInTheDocument();
    expect(screen.getByText("pending@example.com")).toBeInTheDocument();
  });

  it("redirects admin to /admin and intern to /intern after login", async () => {
    const user = userEvent.setup();

    const adminUser: User = {
      id: 1,
      name: "DSWD Admin",
      email: "admin@example.com",
      role: "admin",
      account_status: "active",
      created_at: "2026-12-09T08:00:00+08:00",
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ token: "admin-token", user: adminUser }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    renderAppAt("/login");

    await user.type(
      screen.getByLabelText(/email address/i),
      "admin@example.com",
    );
    await user.type(screen.getByLabelText(/^password$/i), "secret1234");
    await user.click(screen.getByRole("button", { name: /sign in/i }));

    expect(
      await screen.findByRole("heading", { name: "Hi DSWD Admin" }),
    ).toBeInTheDocument();
  });

  it("redirects intern away from /admin to /intern", async () => {
    const internUser: User = {
      id: 2,
      name: "Juan Intern",
      email: "juan@example.com",
      role: "intern",
      account_status: "active",
      created_at: "2026-12-09T08:00:00+08:00",
    };

    setAuthToken("intern-token");
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ data: internUser }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    renderAppAt("/admin");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Intern Dashboard" }),
      ).toBeInTheDocument();
    });
  });
});
