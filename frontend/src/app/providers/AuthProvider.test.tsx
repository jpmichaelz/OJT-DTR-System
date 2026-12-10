import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider, useAuth } from "@/app/providers/AuthProvider";
import { QueryProvider } from "@/app/providers/QueryProvider";
import { clearAuthToken, getAuthToken, setAuthToken } from "@/lib/api/client";
import type { User } from "@/types/auth";

const mockUser: User = {
  id: 1,
  name: "Juan Dela Cruz",
  email: "juan@example.com",
  role: "intern",
  account_status: "active",
  intern_profile: null,
  created_at: "2026-12-09T08:00:00+08:00",
};

function AuthConsumer() {
  const { user, isLoading, isAuthenticated, login, logout } = useAuth();

  return (
    <div>
      <p data-testid="loading">{String(isLoading)}</p>
      <p data-testid="authenticated">{String(isAuthenticated)}</p>
      <p data-testid="email">{user?.email ?? "none"}</p>
      <button
        onClick={() =>
          void login({ email: "juan@example.com", password: "secret1234" })
        }
      >
        Login
      </button>
      <button onClick={() => void logout()}>Logout</button>
    </div>
  );
}

function renderWithProviders() {
  return render(
    <QueryProvider>
      <AuthProvider>
        <AuthConsumer />
      </AuthProvider>
    </QueryProvider>,
  );
}

describe("AuthProvider", () => {
  beforeEach(() => {
    clearAuthToken();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    clearAuthToken();
  });

  it("hydrates authenticated user from /auth/me when token exists", async () => {
    setAuthToken("existing-token");

    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ data: mockUser }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });

    expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
    expect(screen.getByTestId("email")).toHaveTextContent("juan@example.com");

    const [, init] = fetchMock.mock.calls[0];
    expect(new Headers(init?.headers).get("Authorization")).toBe(
      "Bearer existing-token",
    );
  });

  it("clears stale token when /auth/me returns 401", async () => {
    setAuthToken("stale-token");

    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(JSON.stringify({ message: "Unauthenticated." }), {
        status: 401,
        headers: { "Content-Type": "application/json" },
      }),
    );

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByTestId("loading")).toHaveTextContent("false");
    });

    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    expect(getAuthToken()).toBeNull();
  });

  it("stores token on login and clears token on logout", async () => {
    const user = userEvent.setup();

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ token: "new-bearer-token", user: mockUser }),
          {
            status: 200,
            headers: { "Content-Type": "application/json" },
          },
        ),
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ message: "Logged out successfully." }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      );

    renderWithProviders();

    await user.click(screen.getByRole("button", { name: "Login" }));

    await waitFor(() => {
      expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
    });
    expect(getAuthToken()).toBe("new-bearer-token");

    await user.click(screen.getByRole("button", { name: "Logout" }));

    await waitFor(() => {
      expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
    });
    expect(getAuthToken()).toBeNull();
  });

  it("shows LoadingAnimation overlay while logging out", async () => {
    const user = userEvent.setup();
    setAuthToken("active-token");

    let resolveLogout!: (response: Response) => void;
    const logoutPromise = new Promise<Response>((resolve) => {
      resolveLogout = resolve;
    });

    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ data: mockUser }), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        }),
      )
      .mockReturnValueOnce(logoutPromise);

    renderWithProviders();

    await waitFor(() => {
      expect(screen.getByTestId("authenticated")).toHaveTextContent("true");
    });

    await user.click(screen.getByRole("button", { name: "Logout" }));

    expect(await screen.findByText("Signing out...")).toBeInTheDocument();

    resolveLogout(
      new Response(JSON.stringify({ message: "Logged out successfully." }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    await waitFor(() => {
      expect(screen.queryByText("Signing out...")).not.toBeInTheDocument();
    });
    expect(screen.getByTestId("authenticated")).toHaveTextContent("false");
  });
});
