import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Header } from "@/components/layout/Header";

const mockLogout = vi.fn().mockResolvedValue(undefined);

vi.mock("@/app/providers/AuthProvider", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      name: "Juan Dela Cruz",
      email: "juan@dswd.gov.ph",
      role: "admin",
      account_status: "active",
    },
    logout: mockLogout,
  }),
}));

function renderHeader() {
  return render(
    <MemoryRouter initialEntries={["/admin"]}>
      <Header onOpenMobileMenu={vi.fn()} />
      <Routes>
        <Route path="/admin" element={<div>Admin Home</div>} />
        <Route path="/admin/settings" element={<div>Settings Route</div>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("Header", () => {
  beforeEach(() => {
    mockLogout.mockClear();
  });

  it("shows notification bell and avatar trigger with name and role by default", () => {
    renderHeader();

    expect(
      screen.getByRole("button", { name: "Notifications" }),
    ).toBeInTheDocument();
    const accountTrigger = screen.getByRole("button", { name: "Account menu" });
    expect(accountTrigger).toHaveTextContent("JC");
    expect(accountTrigger).toHaveTextContent("Juan Dela Cruz");
    expect(accountTrigger).toHaveTextContent("admin");
    expect(screen.queryByText("juan@dswd.gov.ph")).not.toBeInTheDocument();
    expect(screen.queryByText("Sign out")).not.toBeInTheDocument();
  });

  it("opens notifications popover on bell click", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Notifications" }));

    expect(screen.getByText("Notifications")).toBeInTheDocument();
    expect(screen.getByText("No new notifications.")).toBeInTheDocument();
  });

  it("opens avatar dropdown with profile, settings, and sign out", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Account menu" }));

    expect(await screen.findByText("juan@dswd.gov.ph")).toBeInTheDocument();
    expect(screen.getByText("Settings")).toBeInTheDocument();

    await user.click(screen.getByRole("menuitem", { name: /sign out/i }));
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });

  it("navigates to /admin/settings when Settings is clicked", async () => {
    const user = userEvent.setup();
    renderHeader();

    await user.click(screen.getByRole("button", { name: "Account menu" }));
    await user.click(await screen.findByRole("menuitem", { name: /settings/i }));

    expect(screen.getByText("Settings Route")).toBeInTheDocument();
  });
});
