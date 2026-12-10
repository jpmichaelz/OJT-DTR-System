import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SettingsPage } from "@/features/admin/settings/SettingsPage";

const mockLogout = vi.fn().mockResolvedValue(undefined);

vi.mock("@/app/providers/AuthProvider", () => ({
  useAuth: () => ({
    user: {
      id: 1,
      name: "Juan Dela Cruz",
      email: "juan@dswd.gov.ph",
      role: "admin",
      account_status: "active",
      created_at: "2026-01-15T08:00:00Z",
    },
    logout: mockLogout,
  }),
}));

describe("SettingsPage", () => {
  beforeEach(() => {
    mockLogout.mockClear();
  });

  it("renders account profile, timezone default, and sign out action", async () => {
    const user = userEvent.setup();
    render(<SettingsPage />);

    expect(
      screen.getByRole("heading", { name: "Settings" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("Juan Dela Cruz").length).toBeGreaterThan(0);
    expect(screen.getAllByText("juan@dswd.gov.ph").length).toBeGreaterThan(0);
    expect(screen.getByText("Asia/Manila (UTC+8)")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /sign out/i }));
    expect(mockLogout).toHaveBeenCalledTimes(1);
  });
});
